/* The staff and sales dashboard. Both roles sign in here; sales also get the pipeline. */

import { h, api, date, toast, act, form, table, card } from "./portal-ui.js";

const main = document.querySelector("main");
const STATUSES = ["new", "contacted", "scheduled", "quoted", "won", "lost"];
const post = (path, body = {}) => api(path, { method: "POST", body });
const dollars = value => `$${Number(value || 0).toFixed(2)}`;

function greet(message) {
  document.getElementById("greeting").textContent = message;
}

function signInView() {
  greet("Team Sign In");
  main.replaceChildren(card("Sign In", form([
    ["email", "Email", "email", { required: true, autocomplete: "username" }],
    ["password", "Password", "password", { required: true, autocomplete: "current-password" }]
  ], "Sign in", async body => {
    const { role } = await post("/team/login", body);
    const home = role === "sales" ? "/sales/index.html" : "/staff/index.html";
    if (location.pathname.startsWith(home.replace("index.html", ""))) await render();
    else location.assign(home);
  }), h("p", { class: "muted" }, "Forgot your password? Ask Clay for a temporary one.")),
  card("Want to join the crew?", h("a", { class: "btn-sm", href: "/pages/careers.html" }, "Apply now")));
}

/* A section that cannot load says so without hiding the rest of the dashboard. */
async function section(title, build) {
  try {
    return card(title, await build());
  } catch (error) {
    if (error.status === 401) throw error;
    return card(title, h("p", { class: "warning" }, `Could not load: ${error.message}`));
  }
}

/* ---------- sales ---------- */

function leadCard(lead) {
  const status = h("select", { name: "status" },
    STATUSES.map(s => h("option", { value: s, selected: s === (lead.status || "new") }, s)));
  return h("details", { class: "record" },
    h("summary", {}, `${lead.client_name} · ${lead.status || "new"}${lead.follow_up_date ? ` · follow up ${lead.follow_up_date}` : ""}`),
    h("p", {},
      lead.client_phone && h("a", { class: "btn-sm alt", href: `tel:${lead.client_phone}` }, "Call"), " ",
      lead.client_email && h("a", { class: "btn-sm alt", href: `mailto:${lead.client_email}` }, "Email")),
    (() => {
      const node = form([
        ["client_phone", "Phone", "tel", { value: lead.client_phone }],
        ["client_email", "Email", "email", { value: lead.client_email }],
        ["client_address", "Address", "text", { value: lead.client_address }],
        ["service_requested", "Service", "text", { value: lead.service_requested }],
        ["estimate_date", "Appointment date", "date", { value: lead.estimate_date }],
        ["follow_up_date", "Follow up date", "date", { value: lead.follow_up_date }],
        ["quote_amount", "Quote / sale amount ($)", "number", { value: lead.quote_amount || "", min: 0, step: "0.01" }],
        ["notes", "Notes", "textarea", { value: lead.notes }],
        ["loss_reason", "If lost, why?", "text", { value: lead.loss_reason }]
      ], "Save lead", async body => {
        await api(`/sales/leads/${lead.id}`, { method: "PATCH", body: { ...body, status: status.value } });
        toast("Lead saved");
        await render();
      });
      node.prepend(h("label", {}, h("span", {}, "Stage"), status));
      return node;
    })());
}

async function salesSections() {
  let leads = [];
  try {
    leads = await api("/sales/leads");
  } catch (error) {
    return [card("Leads", h("p", { class: "warning" }, `Could not load: ${error.message}`))];
  }
  const won = leads.filter(l => l.status === "won");
  const total = list => dollars(list.reduce((sum, l) => sum + Number(l.commission_amount || 0), 0));
  const appointments = leads.filter(l => l.estimate_date && !["won", "lost"].includes(l.status))
    .sort((a, b) => a.estimate_date.localeCompare(b.estimate_date));

  return [
    card("My Numbers", table(["Leads", "Won", "Sales", "Commission due", "Commission paid"], [[
      leads.length, won.length,
      dollars(won.reduce((sum, l) => sum + Number(l.quote_amount || 0), 0)),
      total(won.filter(l => !l.commission_paid)), total(won.filter(l => l.commission_paid))
    ]])),
    card("Add Lead", form([
      ["client_name", "Client name", "text", { required: true }],
      ["client_phone", "Phone", "tel"],
      ["client_email", "Email", "email"],
      ["client_address", "Address"],
      ["service_requested", "Service wanted"],
      ["notes", "Notes", "textarea"]
    ], "Add lead", async body => {
      await post("/sales/leads", body);
      toast("Lead added");
      await render();
    })),
    card("Appointments", table(["Date", "Client", "Address"],
      appointments.map(l => [l.estimate_date, l.client_name, l.client_address]), "No appointments set.")),
    card("My Pipeline", leads.length ? leads.map(leadCard) : h("p", { class: "muted" }, "No leads yet. Add your first one above."))
  ];
}

/* ---------- everyone on the team ---------- */

const clock = () => section("Time Clock", async () => {
  const [{ shift }, hours] = await Promise.all([api("/staff/active-shift"), api("/staff/hours")]);
  const press = (action, label) => h("button", {
    class: "btn-sm", type: "button",
    onclick: () => act(() => post(`/staff/${action}`, { entryId: shift?.id }), `${label} saved`, render)
  }, label);
  return [
    h("p", {}, shift ? `Clocked in since ${new Date(shift.clock_in).toLocaleString()}` : "You are clocked out."),
    h("p", {}, shift
      ? [press("break-start", "Start break"), " ", press("break-end", "End break"), " ", press("clock-out", "Clock out")]
      : press("clock-in", "Clock in")),
    h("p", { class: "muted" }, `This week: ${Number(hours.weekly_hours).toFixed(2)} hrs · All time: ${Number(hours.total_hours).toFixed(2)} hrs`)
  ];
});

const jobs = () => section("My Jobs", async () => table(["Job", "When", "Where", "Details"],
  (await api("/staff/jobs")).map(j => [j.title, `${j.start_date || ""} ${j.start_time || ""}`, j.address, j.description]),
  "No jobs assigned yet."));

const pay = () => section("My Pay", async () => {
  const records = await api("/staff/payroll");
  /* no payday on the calendar comes back as null */
  const payday = await api("/staff/next-payday").catch(() => null);
  return [
    h("p", {}, payday ? `Next payday: ${payday.start_date}` : "No payday on the calendar yet."),
    table(["Period", "Hours", "Overtime", "Net pay", "Status"], records.map(p => [
      `${p.pay_period_start} – ${p.pay_period_end}`, p.regular_hours, p.overtime_hours, dollars(p.net_pay), p.payroll_status
    ]), "No pay records yet.")
  ];
});

const gear = () => section("My Equipment", async () => {
  const items = await api("/staff/equipment");
  if (!items.length) return h("p", { class: "muted" }, "No equipment is checked out to you.");
  return [
    table(["Item", "Type", "Serial", "Inspection due"],
      items.map(i => [i.equipment_name, i.equipment_type, i.serial_number, i.inspection_due])),
    h("h3", {}, "Report a Problem"),
    form([
      ["equipment_id", "Item", "select", { options: items.map(i => [i.id, i.equipment_name]) }],
      ["issue_type", "Problem", "select", { options: [["damaged", "Damaged"], ["lost", "Lost"], ["inspection", "Needs inspection"]] }],
      ["description", "What happened?", "textarea", { required: true }]
    ], "Send report", async (body, node) => {
      await post("/staff/equipment-reports", body);
      node.reset();
      toast("Report sent");
    })
  ];
});

const alerts = () => section("Notifications", async () => {
  const rows = await api("/staff/notifications");
  return [
    table(["When", "Title", "Message"], rows.map(n => [
      date(n.created_at), n.is_read ? n.title : h("strong", {}, n.title), n.message
    ]), "No notifications."),
    rows.some(n => !n.is_read) && h("button", {
      class: "btn-sm alt", type: "button",
      onclick: () => act(() => post("/staff/notifications/read-all"), "Marked read", render)
    }, "Mark all read")
  ];
});

const messages = () => section("Messages", async () => {
  const [inbox, people] = await Promise.all([api("/staff/messages"), api("/staff/message-recipients")]);
  const names = new Map(people.map(p => [p.id, p.name]));
  return [
    table(["From", "Subject", "Message", "When"],
      inbox.map(m => [names.get(m.sender_id) || "Team member", m.subject, m.body, date(m.created_at)]), "No messages."),
    form([
      ["recipient_id", "To", "select", { options: people.map(p => [p.id, p.name]) }],
      ["subject", "Subject", "text", { required: true }],
      ["body", "Message", "textarea", { required: true }]
    ], "Send message", async (body, node) => {
      await post("/staff/messages", body);
      node.reset();
      toast("Sent");
    })
  ];
});

const videos = () => section("Training Videos", async () => {
  const rows = (await api("/videos")).filter(v => v.audience !== "public");
  return rows.length
    ? h("div", { class: "video-grid" }, rows.map(v => h("figure", {},
      h("video", { src: v.src, controls: true, preload: "metadata", playsinline: true }),
      h("figcaption", {}, v.title))))
    : h("p", { class: "muted" }, "No team videos yet.");
});

const account = user => card("My Account",
  form([
    ["phone", "Phone", "tel", { value: user.phone }],
    ["address", "Address", "text", { value: user.address }]
  ], "Save details", async body => {
    await api("/staff/profile", { method: "PATCH", body: { ...body, email: user.email } });
    toast("Saved");
  }),
  form([
    ["current", "Current password", "password", { required: true, autocomplete: "current-password" }],
    ["password", "New password (8+ characters)", "password", { required: true, minlength: 8, autocomplete: "new-password" }]
  ], "Change password", async (body, node) => {
    await post("/team/password", body);
    node.reset();
    toast("Password changed");
  }),
  h("button", { class: "btn-sm alt", type: "button", onclick: () => act(async () => {
    await post("/team/logout");
    signInView();
  }) }, "Sign out"));

async function render() {
  try {
    await api("/team/me");
    const user = await api("/staff/profile");
    greet(`Welcome, ${user.name} · ${user.role === "sales" ? "Sales" : "Crew"}`);
    const work = user.role === "sales"
      ? [...await salesSections(), await messages(), await alerts(), await pay()]
      : [await clock(), await jobs(), await alerts(), await messages(), await gear(), await pay()];
    main.replaceChildren(...work, await videos(), account(user));
  } catch (error) {
    if (error.status === 401) return signInView();
    main.replaceChildren(h("p", { class: "warning" }, `Could not load your dashboard: ${error.message}`));
  }
}

render();
