/* Admin views for the team, the sales pipeline, the video library and the helper squirrel. */

import { h, api, date, toast, act, form, table, card } from "../public/js/portal-ui.js";

const STAGES = ["new", "contacted", "scheduled", "quoted", "won", "lost"];
const dollars = value => `$${Number(value || 0).toFixed(2)}`;
const post = (path, body = {}) => api(path, { method: "POST", body });
const patch = (path, body) => api(path, { method: "PATCH", body });
const button = (text, onclick, kind = "") => h("button", { type: "button", class: `btn-sm ${kind}`, onclick }, text);
const select = (label, options, value, onchange) => h("select", {
  "aria-label": label, onchange: event => onchange(event.target.value)
}, options.map(([key, text]) => h("option", { value: key, selected: key === value }, text)));

const showLogin = (email, password) => alert(
  `Login: ${email}\nTemporary password: ${password}\n\nThey sign in at ${location.origin}/staff/index.html\nThe password is not shown again.`);

const activeTeam = async () => (await api("/admin/team")).filter(m => m.status === "active");

export async function hire(row, role) {
  const result = await post("/admin/team", {
    name: row.full_name, email: row.email, phone: row.phone || "", address: row.address || "", role
  });
  showLogin(row.email, result.temporaryPassword);
}

export async function sendToSales(estimateId) {
  const team = (await activeTeam()).filter(m => m.role === "sales");
  const list = team.map((m, i) => `${i + 1}. ${m.name}`).join("\n");
  const pick = team.length ? prompt(`Assign to which salesperson? Enter a number, or leave blank for unassigned.\n${list}`, "") : "";
  if (pick === null) return false;
  await post("/admin/leads", { estimateId, salesperson_id: team[Number(pick) - 1]?.id || "" });
  return true;
}

/* ---------- team ---------- */

export async function teamView(reload) {
  const [team, hours, payroll, gear, inbox, jobs] = await Promise.all([
    api("/admin/team"), api("/admin/time-entries"), api("/admin/payroll"),
    api("/admin/gear"), api("/staff/messages?as=admin"), api("/admin/jobs")
  ]);
  const active = team.filter(m => m.status === "active");
  const people = active.map(m => [m.id, m.name]);
  const names = new Map(team.map(m => [m.id, m.name]));
  const run = (work, done) => act(work, done, reload);
  const needPeople = build => people.length ? build() : h("p", { class: "muted" }, "Add someone to the team first.");

  return [
    card("Add Team Member", form([
      ["name", "Name", "text", { required: true }],
      ["email", "Email", "email", { required: true }],
      ["phone", "Phone", "tel"],
      ["role", "Job", "select", { options: [["staff", "Tree crew"], ["sales", "Sales"]] }]
    ], "Add and create login", async body => {
      const result = await post("/admin/team", body);
      showLogin(body.email, result.temporaryPassword);
      await reload();
    })),

    card("Team", table(["Name", "Email", "Phone", "Job", "Status", "Login"], team.map(m => [
      m.name, m.email, m.phone,
      select("Job", [["staff", "Tree crew"], ["sales", "Sales"]], m.role,
        role => run(() => patch(`/admin/team/${m.id}`, { role }), "Saved")),
      select("Status", [["active", "Active"], ["inactive", "Inactive"]], m.status,
        status => run(() => patch(`/admin/team/${m.id}`, { status }), "Saved")),
      button(m.has_login ? "Reset password" : "Create login", () => run(async () => {
        const result = await post(`/admin/team/${m.id}/password`);
        showLogin(m.email, result.temporaryPassword);
      }), "alt")
    ]), "No team members yet. Hire from Applications or add one above.")),

    card("Assign a Job", needPeople(() => jobs.length ? form([
      ["event_id", "Job", "select", { options: [...new Map(jobs.map(j => [j.id, `${j.title} ${j.start_date || ""}`]))] }],
      ["user_id", "Crew member", "select", { options: people }]
    ], "Assign", async body => {
      await post("/admin/job-assignments", body);
      toast("Assigned");
      await reload();
    }) : h("p", { class: "muted" }, "Schedule a job on the Jobs page first."))),

    card("Send a Notice", needPeople(() => form([
      ["user_id", "To", "select", { options: people }],
      ["title", "Title", "text", { required: true }],
      ["message", "Message", "textarea", { required: true }]
    ], "Send", async (body, node) => {
      await post("/admin/notifications", body);
      node.reset();
      toast("Sent");
    }))),

    card("Messages from the Team",
      table(["From", "Subject", "Message", "When"],
        inbox.map(m => [names.get(m.sender_id), m.subject, m.body, date(m.created_at)]), "No messages."),
      needPeople(() => form([
        ["recipient_id", "To", "select", { options: people }],
        ["subject", "Subject", "text", { required: true }],
        ["body", "Message", "textarea", { required: true }]
      ], "Send message", async (body, node) => {
        await post("/staff/messages?as=admin", body);
        node.reset();
        toast("Sent");
      }))),

    card("Time Clock", table(["Name", "Date", "In", "Out", "Hours"], hours.map(t => [
      t.staff_name, t.date_worked, date(t.clock_in), date(t.clock_out), t.total_hours
    ]), "No shifts recorded yet.")),

    card("Record Pay", needPeople(() => form([
      ["user_id", "Who", "select", { options: people }],
      ["pay_period_start", "Period start", "date", { required: true }],
      ["pay_period_end", "Period end", "date", { required: true }],
      ["regular_hours", "Regular hours", "number", { min: 0, step: "0.01", required: true }],
      ["overtime_hours", "Overtime hours", "number", { min: 0, step: "0.01" }],
      ["hourly_rate", "Hourly rate ($)", "number", { min: 0, step: "0.01", required: true }],
      ["bonuses", "Bonus ($)", "number", { min: 0, step: "0.01" }],
      ["deductions", "Deductions ($)", "number", { min: 0, step: "0.01" }]
    ], "Save pay record", async body => {
      await post("/admin/pay", body);
      toast("Pay recorded");
      await reload();
    }))),

    card("Payroll", table(["Name", "Period", "Net pay", "Status"], payroll.map(p => [
      p.staff_name, `${p.pay_period_start} – ${p.pay_period_end}`, dollars(p.net_pay),
      select("Status", [["pending", "pending"], ["paid", "paid"]], p.payroll_status,
        payroll_status => run(() => patch(`/admin/pay/${p.id}`, { payroll_status }), "Saved"))
    ]), "No pay records yet.")),

    card("Equipment",
      table(["Item", "Serial", "Inspection due", "Checked out to"], gear.items.map(e => [
        e.equipment_name, e.serial_number, e.inspection_due,
        select("Checked out to", [["", "Nobody"], ...people], e.assigned_to || "",
          assigned_to => run(() => patch(`/admin/gear/${e.id}`, { assigned_to }), "Saved"))
      ]), "No equipment listed."),
      form([
        ["equipment_name", "Item", "text", { required: true }],
        ["equipment_type", "Type"],
        ["serial_number", "Serial number"],
        ["inspection_due", "Inspection due", "date"]
      ], "Add equipment", async body => {
        await post("/admin/gear", body);
        await reload();
      })),

    card("Equipment Reports", table(["When", "Who", "Item", "Problem", "Details"], gear.reports.map(r => [
      date(r.created_at), r.staff_name, r.equipment_name, r.issue_type, r.description
    ]), "No problems reported."))
  ];
}

/* ---------- sales pipeline ---------- */

export async function pipelineView(reload) {
  const [leads, team] = await Promise.all([api("/admin/leads"), activeTeam()]);
  const sellers = team.filter(m => m.role === "sales");
  const who = [["", "Unassigned"], ...sellers.map(m => [m.id, m.name])];
  const run = (work, done) => act(work, done, reload);
  const due = leads.filter(l => l.status === "won" && !l.commission_paid);

  const stage = (lead, status) => {
    const changes = { status };
    if (status === "won" && !lead.quote_amount) {
      const value = prompt("Sale amount in dollars?");
      if (!value) return reload();
      changes.quote_amount = value;
    }
    return run(() => patch(`/admin/leads/${lead.id}`, changes), "Lead updated");
  };

  return [
    card("Add Lead", form([
      ["client_name", "Name", "text", { required: true }],
      ["client_phone", "Phone", "tel"],
      ["client_email", "Email", "email"],
      ["client_address", "Address"],
      ["service_requested", "Service"],
      ["salesperson_id", "Salesperson", "select", { options: who }]
    ], "Add lead", async body => {
      await post("/admin/leads", body);
      toast("Lead added");
      await reload();
    })),

    card("Pipeline", table(["Client", "Phone", "Service", "Salesperson", "Stage", "Sale", "Follow up"], leads.map(l => [
      l.client_name, l.client_phone, l.service_requested,
      select("Salesperson", who, l.salesperson_id || "",
        salesperson_id => run(() => patch(`/admin/leads/${l.id}`, { salesperson_id }), "Assigned")),
      select("Stage", STAGES.map(s => [s, s]), l.status || "new", status => stage(l, status)),
      l.quote_amount ? dollars(l.quote_amount) : "", l.follow_up_date
    ]), "No leads yet.")),

    card("Commissions Due", table(["Salesperson", "Client", "Sale", "Commission", ""], due.map(l => [
      l.salesperson_name || "Unassigned", l.client_name, dollars(l.quote_amount), dollars(l.commission_amount),
      button("Mark paid", () => confirm("Mark this commission as paid?") &&
        run(() => patch(`/admin/leads/${l.id}`, { commission_paid: true }), "Marked paid"))
    ]), "Nothing owed."))
  ];
}

/* ---------- video library ---------- */

const AUDIENCE = [
  ["private", "Only me"], ["public", "Everyone (public)"], ["students", "All approved students"],
  ["course", "Students in one course"], ["staff", "Staff and sales"], ["sales", "Sales only"]
];

async function upload(file, details, onProgress) {
  const { id, partSize } = await post("/admin/videos", {
    ...details, filename: file.name, type: file.type, size: file.size
  });
  try {
    const parts = [];
    for (let start = 0, number = 1; start < file.size; start += partSize, number++) {
      const response = await fetch(`/api/admin/videos/${id}/part?n=${number}`, {
        method: "PUT", credentials: "same-origin",
        headers: { "Content-Type": "application/octet-stream" },
        body: file.slice(start, start + partSize)
      });
      const part = await response.json().catch(() => null);
      if (!response.ok) throw new Error(part?.error || `Upload failed (${response.status})`);
      parts.push(part);
      onProgress(Math.min(1, (start + partSize) / file.size));
    }
    await post(`/admin/videos/${id}/complete`, { parts });
  } catch (error) {
    await api(`/admin/videos/${id}`, { method: "DELETE" }).catch(() => {});
    throw error;
  }
}

function uploader(folders, courses, reload) {
  const folder = h("input", { list: "folders", placeholder: "e.g. Rappelling Fundamentals", maxlength: 80 });
  const audience = h("select", {}, AUDIENCE.map(([key, text]) => h("option", { value: key }, text)));
  const course = h("select", {}, courses.map(([key, text]) => h("option", { value: key }, text)));
  const picker = h("input", { type: "file", accept: "video/*", multiple: true, hidden: true });
  const progress = h("div", { "aria-live": "polite" });
  let busy = false;

  async function start(files) {
    if (busy) return toast("Wait for the current upload to finish");
    busy = true;
    const details = { category: folder.value, audience: audience.value, course: course.value };
    const queue = [...files].map(file => {
      const bar = h("progress", { max: 1, value: 0 });
      const state = h("span", {}, " waiting");
      progress.append(h("p", {}, `${file.name} `, bar, state));
      return { file, bar, state };
    });
    let failed = 0;
    for (const { file, bar, state } of queue) {
      state.textContent = " uploading";
      try {
        await upload(file, details, done => { bar.value = done; });
        state.textContent = " ✅ done";
      } catch (error) {
        failed++;
        state.textContent = ` ❌ ${error.message}`;
      }
    }
    busy = false;
    toast(failed ? `${failed} upload(s) failed` : "All videos uploaded");
    if (!failed) await reload();
  }

  const zone = h("div", {
    class: "dropzone", role: "button", tabindex: 0,
    onclick: () => picker.click(),
    onkeydown: event => (event.key === "Enter" || event.key === " ") && picker.click(),
    ondragover: event => { event.preventDefault(); zone.classList.add("over"); },
    ondragleave: () => zone.classList.remove("over"),
    ondrop: event => { event.preventDefault(); zone.classList.remove("over"); start(event.dataTransfer.files); }
  }, "Drop videos here, or tap to choose as many as you want");
  picker.addEventListener("change", () => { start(picker.files); });

  return card("Upload Videos",
    h("datalist", { id: "folders" }, folders.map(name => h("option", { value: name }))),
    h("div", { class: "portal-form" },
      h("label", {}, h("span", {}, "Folder"), folder),
      h("label", {}, h("span", {}, "Who can watch"), audience),
      h("label", {}, h("span", {}, "Course (if limited to one)"), course)),
    zone, picker, progress,
    h("p", { class: "muted" }, "Keep this page open until every video says done."));
}

export async function videosView(reload, courses) {
  const videos = await api("/admin/videos");
  const folders = [...new Set(videos.map(v => v.category).filter(Boolean))];
  const courseList = courses.map(([key, value]) => [key, value.title || value]);
  const run = (work, done) => act(work, done, reload);
  const selected = new Set();
  const boxes = [];

  const bulk = (changes, done) => {
    if (!selected.size) return toast("Select some videos first");
    return run(() => patch("/admin/videos", { ids: [...selected], ...changes }), done);
  };

  const row = video => {
    const box = h("input", { type: "checkbox", "aria-label": `Select ${video.title}`,
      onchange: () => box.checked ? selected.add(video.id) : selected.delete(video.id) });
    boxes.push({ box, id: video.id });
    return h("div", { class: "record video-row" }, box,
      video.uploading
        ? h("p", { class: "warning" }, "Upload not finished. Delete it and try again.")
        : h("video", { src: video.src, controls: true, preload: "metadata", playsinline: true }),
      form([
        ["title", "Title", "text", { value: video.title, required: true }],
        ["category", "Folder", "text", { value: video.category }],
        ["audience", "Who can watch", "select", { options: AUDIENCE, value: video.audience }],
        ["course", "Course", "select", { options: courseList, value: video.course }],
        ["position", "Order", "number", { value: video.position }]
      ], "Save", async body => {
        await patch(`/admin/videos/${video.id}`, body);
        toast("Saved");
        await reload();
      }),
      button("Delete", () => confirm(`Delete "${video.title}" for good?`) &&
        run(() => api(`/admin/videos/${video.id}`, { method: "DELETE" }), "Deleted"), "danger"));
  };

  const search = h("input", { type: "search", placeholder: "Search videos...", "aria-label": "Search videos" });
  const library = h("div", {}, [...new Set(videos.map(v => v.category || "Unsorted"))].map(name => {
    const items = videos.filter(v => (v.category || "Unsorted") === name);
    return h("details", { open: true }, h("summary", {}, `${name} (${items.length})`),
      items.map(video => Object.assign(row(video), { title: video.title })));
  }));
  search.addEventListener("input", () => library.querySelectorAll(".video-row").forEach(node => {
    node.hidden = !node.title.toLowerCase().includes(search.value.toLowerCase());
    node.style.display = node.hidden ? "none" : "";
  }));

  const moveTo = h("input", { list: "folders", placeholder: "Folder name", "aria-label": "Folder to move to" });
  const shareWith = h("select", { "aria-label": "Audience for selected" }, AUDIENCE.map(([k, t]) => h("option", { value: k }, t)));
  const shareCourse = h("select", { "aria-label": "Course for selected" }, courseList.map(([k, t]) => h("option", { value: k }, t)));

  return [
    uploader(folders, courseList, reload),
    card("Library", videos.length ? [
      h("div", { class: "portal-form" }, search,
        button("Select all", () => boxes.forEach(({ box, id }) => { box.checked = true; selected.add(id); }), "alt"),
        moveTo, button("Move selected", () => bulk({ category: moveTo.value }, "Moved")),
        shareWith, shareCourse,
        button("Set who can watch", () => bulk({ audience: shareWith.value, course: shareCourse.value }, "Updated")),
        button("Delete selected", () => confirm("Delete the selected videos for good?") && bulk({ remove: true }, "Deleted"), "danger")),
      library
    ] : h("p", { class: "muted" }, "No videos yet. Upload your first ones above."))
  ];
}

/* ---------- helper squirrel ---------- */

export async function squirrelView(reload) {
  const rows = await api("/admin/knowledge");
  return [
    card("Teach the Squirrel", form([
      ["audience", "Who should hear this", "select", { options: [
        ["public", "Everyone (customers)"], ["student", "Students"], ["staff", "Staff and sales"],
        ["sales", "Sales only"], ["admin", "Only me"]
      ] }],
      ["keywords", "Words that trigger it (spaces or commas)", "text", { required: true, maxlength: 300 }],
      ["answer", "Answer", "textarea", { required: true, maxlength: 2000 }],
      ["link", "Page link (optional, starts with / or https://)"]
    ], "Teach", async body => {
      await post("/admin/knowledge", body);
      toast("The squirrel learned it");
      await reload();
    }), h("p", { class: "muted" }, "Never put passwords or private customer details here.")),
    card("What You Have Taught", table(["Who", "Trigger words", "Answer", ""], rows.map(k => [
      k.audience, k.keywords, k.answer,
      button("Remove", () => act(() => api(`/admin/knowledge/${k.id}`, { method: "DELETE" }), "Removed", reload), "danger")
    ]), "Nothing added yet. The squirrel already knows the built-in answers."))
  ];
}
