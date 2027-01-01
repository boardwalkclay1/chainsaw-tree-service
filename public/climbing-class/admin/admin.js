/*
=================================================
CHAINSAW CLAY ADMIN
One controller for every admin page.
=================================================
*/

import { h, api, loadCourses, date, money, toast, act, form, table, card } from "../public/js/portal-ui.js";

const PAGES = "/climbing-class/admin/pages";
const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "dashboard";
const params = new URLSearchParams(location.search);
const main = document.querySelector("main") || document.body.appendChild(document.createElement("main"));
let overview;

const NAV = [
  ["dashboard", "🏠 Dashboard"], ["students", "🎓 Students"], ["class-enrollments", "📝 Enrollments"],
  ["courses", "📚 Classes & Courses"], ["attendance", "✅ Attendance"], ["student-progress", "📊 Progress"],
  ["certificates", "🏆 Certificates"], ["messages", "💬 Messages"], ["estimates", "🧾 Estimates"],
  ["applications", "📥 Applications"], ["clients", "🤝 Clients"], ["lead-board", "📋 Leads"],
  ["jobs", "🌲 Jobs"], ["calendar", "📅 Calendar"], ["payments", "💰 Payments"],
  ["notifications", "🔔 Alerts"], ["wood", "🪵 Woodworks"], ["analytics", "📈 Analytics"],
  ["settings", "⚙️ Settings"]
];

const link = (name, text, query = "") => h("a", { href: `${PAGES}/${name}.html${query}` }, text);
const button = (text, onclick, kind = "") => h("button", { type: "button", class: `btn-sm ${kind}`, onclick }, text);
const studentLink = (id, name) => link("student-details", name, `?id=${encodeURIComponent(id)}`);
const reload = () => render();
const issued = (email, password) =>
  alert(`Login: ${email}\nTemporary password: ${password}\n\nSend these to the student now; the password is not shown again.`);

const choice = (options, value, onchange, label) => h("select", {
  "aria-label": label, onchange: event => onchange(event.target.value)
}, options.map(option => h("option", { value: option, selected: option === value }, option)));

const courseOptions = () => Object.entries(overview.courses);

/* A section that fails to load reports it without taking down the rest of the page. */
async function section(title, build) {
  try {
    return card(title, await build());
  } catch (error) {
    if (error.status === 401) throw error;
    return card(title, h("p", { class: "warning" }, `Could not load: ${error.message}`));
  }
}

function put(id, ...children) {
  document.getElementById(id)?.replaceChildren(...children.flat());
}

/*
=================================================
INBOXES (website forms)
=================================================
*/

const STATUSES = ["new", "contacted", "scheduled", "completed", "declined"];
const INBOXES = [
  ["estimates", "Estimate Requests"], ["applications", "Academy Applications"],
  ["commissions", "Woodwork Commissions"], ["staff-applications", "Staff Applications"],
  ["sales-applications", "Sales Applications"], ["new-hires", "New Hire Packets"], ["reviews", "Reviews"]
];

function record(kind, row) {
  return h("div", { class: "record" },
    h("strong", {}, row.full_name || row.name || "Unnamed"), " ",
    h("span", { class: "muted" }, date(row.submitted_at)),
    h("dl", {}, Object.entries(row)
      .filter(([key, value]) => !["id", "full_name", "name", "status", "submitted_at"].includes(key) && value)
      .map(([key, value]) => [h("dt", {}, key.replaceAll("_", " ")), h("dd", {}, String(value))])),
    row.email && h("a", { href: `mailto:${row.email}`, class: "btn-sm alt" }, "Email"),
    row.phone && h("a", { href: `tel:${row.phone}`, class: "btn-sm alt" }, "Call"),
    "status" in row && choice(STATUSES, row.status || "new", status =>
      act(() => api(`/admin/inbox/${kind}/${row.id}`, { method: "PATCH", body: { status } }), "Status saved", reload), "Status"),
    kind === "applications" && button("Add as student", () => act(async () => {
      const result = await api("/admin/students", {
        method: "POST", body: { name: row.full_name, email: row.email, phone: row.phone }
      });
      issued(row.email, result.temporaryPassword);
      location.href = `${PAGES}/student-details.html?id=${result.id}`;
    })),
    kind === "reviews" && button("Delete", () => confirm("Delete this review from the website?") &&
      act(() => api(`/admin/inbox/reviews/${row.id}`, { method: "DELETE" }), "Review deleted", reload), "danger"));
}

const inbox = (kind, title) => section(title, async () => {
  const rows = await api(`/admin/inbox/${kind}`);
  return rows.length ? h("div", {}, rows.map(row => record(kind, row))) : h("p", { class: "muted" }, "Nothing here yet.");
});

/*
=================================================
STUDENTS
=================================================
*/

async function studentsView() {
  return [
    card("Add a Student", form([
      ["name", "Full name", "text", { required: true }],
      ["email", "Email", "email", { required: true }],
      ["phone", "Phone", "tel"]
    ], "Create account", async data => {
      const result = await api("/admin/students", { method: "POST", body: data });
      issued(data.email, result.temporaryPassword);
      location.href = `${PAGES}/student-details.html?id=${result.id}`;
    })),
    await section("Students", async () => table(
      ["Name", "Email", "Phone", "Status", "Level", "Courses", "Completed", "Login"],
      (await api("/admin/students")).map(s => [
        studentLink(s.id, s.name), s.email, s.phone, s.status, s.level, s.courses, s.completed, s.has_login ? "Yes" : "Not issued"
      ]), "No students yet."))
  ];
}

async function studentView() {
  const id = params.get("id");
  if (!id) return studentsView();
  const [data, courses] = await Promise.all([api(`/admin/students/${encodeURIComponent(id)}`), loadCourses()]);
  const { student, enrollments, progress, quizzes, certificates, bookings, messages, waivers } = data;
  const base = `/admin/students/${student.id}`;
  const post = (action, body, done) => act(() => api(`${base}/${action}`, { method: "POST", body }), done, reload);
  const has = (course, kind, item) => progress.some(p => p.course === course && p.kind === kind && p.item === item);

  const profile = card(student.name,
    h("p", {}, h("a", { href: `mailto:${student.email}` }, student.email), " ",
      h("span", { class: "muted" }, `Joined ${date(student.created_at)} · Experience: ${student.experience || "not given"} · Emergency: ${student.emergency_contact || "not given"}`)),
    form([
      ["name", "Name", "text", { value: student.name, required: true }],
      ["phone", "Phone", "tel", { value: student.phone }],
      ["level", "Level", "select", { value: student.level, options: ["Beginner", "Intermediate", "Advanced", "Master", "Instructor"].map(x => [x, x]) }],
      ["status", "Account", "select", { value: student.status, options: [["pending", "pending approval"], ["active", "active"], ["inactive", "inactive"]] }],
      ["notes", "Private instructor notes", "textarea", { value: student.notes }]
    ], "Save", async body => {
      await api(base, { method: "PATCH", body });
      toast("Saved");
      await reload();
    }),
    button(student.has_login ? "Reset password" : "Create login & approve", () => act(async () => {
      if (!confirm("Issue a new temporary password? This also activates the account.")) return;
      const result = await api(`${base}/password`, { method: "POST", body: {} });
      issued(student.email, result.temporaryPassword);
      await reload();
    })),
    student.has_login && student.status === "pending" && button("Approve account", () =>
      act(() => api(base, { method: "PATCH", body: { status: "active" } }), "Account approved", reload)));

  const waiver = card("Waiver", waivers.length
    ? waivers.map(w => h("details", { class: "record" },
      h("summary", {}, `${w.type} waiver signed ${date(w.created_at)}`),
      h("dl", {}, Object.entries(JSON.parse(w.data)).map(([key, value]) => [h("dt", {}, key), h("dd", {}, String(value))])),
      h("img", { src: w.signature, alt: "Signature", style: "background:#fff;max-width:100%" })))
    : h("p", { class: "warning" }, "No signed waiver on file. Do not let this student climb until one is signed."));

  const courseCards = courses.filter(course => enrollments.some(e => e.course === course.key && e.status !== "cancelled"))
    .map(course => {
      const enrollment = enrollments.find(e => e.course === course.key);
      const done = course.lessons.filter(lesson => has(course.key, "lesson", lesson.id)).length;
      const read = course.chapters.filter(chapter => has(course.key, "chapter", chapter.id)).length;
      const certified = certificates.some(c => c.course === course.key);
      return card(course.title,
        h("p", {}, `Enrollment: ${enrollment.status} · Lessons signed off ${done}/${course.lessons.length} · Chapters read ${read}/${course.chapters.length}`),
        enrollment.status === "requested" && button("Approve enrollment", () =>
          act(() => api(`/admin/enrollments/${enrollment.id}`, { method: "PATCH", body: { status: "active" } }), "Enrollment approved", reload)),
        h("details", {}, h("summary", {}, "Sign off practical lessons"),
          course.lessons.map(lesson => h("label", { class: "record", style: "display:block" },
            h("input", {
              type: "checkbox", checked: has(course.key, "lesson", lesson.id),
              onchange: event => post("progress", { course: course.key, item: lesson.id, done: event.target.checked }, "Progress saved")
            }), " ", lesson.title, " ", h("a", { href: lesson.page, target: "_blank" }, "lesson plan")))),
        form([
          ["item", "Quiz", "select", { options: course.chapters.filter(c => c.quiz).map(c => [c.id, c.title]) }],
          ["score", "Score", "number", { required: true, min: 0 }],
          ["max_score", "Out of", "number", { required: true, min: 1 }]
        ], "Record quiz", body => post("quiz", { course: course.key, item: body.item, score: Number(body.score), max_score: Number(body.max_score) }, "Score saved")),
        certified
          ? h("p", {}, "🏆 Certificate issued")
          : button("Issue certificate", () => confirm(`Certify ${student.name} in ${course.title}?`) &&
            post("certificate", { course: course.key }, "Certificate issued")));
    });

  return [
    profile,
    waiver,
    card("Enroll in a Course", form([["course", "Course", "select", { options: courseOptions() }]], "Enroll",
      body => post("enroll", body, "Enrolled"))),
    ...courseCards,
    card("Quiz Scores", table(["Course", "Quiz", "Score", "Date"],
      quizzes.map(q => [overview.courses[q.course], q.item, `${q.score}/${q.max_score}`, date(q.created_at)]))),
    card("Classes", table(["Class", "Date", "Status", "Attendance"],
      bookings.map(b => [b.title, `${b.date} ${b.time || ""}`, b.status, b.attendance]))),
    card("Messages",
      messages.map(m => h("div", { class: `msg ${m.sender === "admin" ? "mine" : ""}` }, m.body, h("div", { class: "muted" }, date(m.created_at)))),
      form([["body", "Message", "textarea", { required: true }]], "Send", body => post("message", body, "Sent")))
  ];
}

async function progressView() {
  return [
    await section("Student Progress", async () => table(["Student", "Courses", "Items completed", "Level"],
      (await api("/admin/students")).map(s => [studentLink(s.id, s.name), s.courses, s.completed, s.level]), "No students yet.")),
    await section("Recent Quiz Scores", async () => table(["Student", "Course", "Quiz", "Score", "Date"],
      (await api("/admin/quiz-results")).map(q => [studentLink(q.student_id, q.name), overview.courses[q.course], q.item, `${q.score}/${q.max_score}`, date(q.created_at)])))
  ];
}

/*
=================================================
ENROLLMENTS, CLASSES, ATTENDANCE, CERTIFICATES
=================================================
*/

const setEnrollment = (id, status) => act(() => api(`/admin/enrollments/${id}`, { method: "PATCH", body: { status } }), `Enrollment ${status}`, reload);

async function enrollmentsView() {
  return [
    await section("Enrollments", async () => table(["Student", "Course", "Status", "Preferred date", "Notes", "Actions"],
      (await api("/admin/enrollments")).map(e => [
        studentLink(e.student_id, e.name),
        `${overview.courses[e.course]}${e.program && e.program !== e.course ? ` (${e.program})` : ""}`,
        e.status, e.preferred_date, e.notes,
        e.status === "requested"
          ? [button("Approve", () => setEnrollment(e.id, "active")), button("Decline", () => setEnrollment(e.id, "cancelled"), "danger")]
          : choice(["requested", "active", "completed", "cancelled"], e.status, status => setEnrollment(e.id, status), "Status")
      ]), "No enrollment requests yet.")),
    card("Next step", h("p", {}, "After approving, open the student to check their waiver and create their login."))
  ];
}

async function coursesView() {
  const [courses, students] = await Promise.all([loadCourses(), api("/admin/students")]);
  return [
    card("Schedule a Class", form([
      ["course", "Course", "select", { options: courseOptions() }],
      ["title", "Title (optional)"],
      ["date", "Date", "date", { required: true }],
      ["time", "Time", "time"],
      ["location", "Location"],
      ["capacity", "Seats", "number", { value: 6, min: 1 }],
      ["price", "Price ($)", "number", { min: 0, step: "0.01" }]
    ], "Add class", async body => {
      await api("/admin/classes", { method: "POST", body });
      toast("Class added");
      await reload();
    })),
    await section("Classes", async () => {
      const classes = await api("/admin/classes");
      if (!classes.length) return h("p", { class: "muted" }, "No classes scheduled.");
      return h("div", {}, classes.map(c => {
        const roster = h("div", {});
        const show = async () => {
          const rows = await api(`/admin/classes/${c.id}`);
          roster.replaceChildren(
            table(["Student", "Phone", "Status"], rows.map(b => [studentLink(b.student_id, b.name), b.phone, b.status]), "Nobody booked yet."));
          if (students.length) {
            roster.append(form([["studentId", "Add student", "select", { options: students.map(s => [s.id, s.name]) }]], "Book", async body => {
              const result = await api(`/admin/classes/${c.id}/book`, { method: "POST", body });
              toast(`Student ${result.status}`);
              await reload();
            }));
          }
        };
        return h("div", { class: "record" },
          h("strong", {}, c.title), h("p", {}, `${c.date} ${c.time || ""} · ${c.location || "Location TBD"} · ${c.booked}/${c.capacity} booked · ${money(c.price_cents)}`),
          button("Roster", () => act(show)),
          button("Delete", () => confirm("Delete this class and its bookings?") &&
            act(() => api(`/admin/classes/${c.id}`, { method: "DELETE" }), "Class deleted", reload), "danger"),
          roster);
      }));
    }),
    card("Courses", table(["Course", "Chapters", "Lesson plans", "Open"],
      courses.map(c => [c.title, c.chapters.length, c.lessons.length, [
        h("a", { class: "btn-sm alt", href: c.guidePage }, "Guide"),
        h("a", { class: "btn-sm alt", href: c.planPage }, "Lesson plans")
      ]])))
  ];
}

async function attendanceView() {
  return [await section("Attendance", async () => table(["Date", "Class", "Student", "Booking", "Attendance"],
    (await api("/admin/attendance")).map(b => [
      b.date, b.title, studentLink(b.student_id, b.name), b.status,
      ["present", "absent"].map(value => button(value, () =>
        act(() => api(`/admin/bookings/${b.id}`, { method: "PATCH", body: { attendance: value } }), "Attendance saved", reload),
        b.attendance === value ? "" : "alt"))
    ]), "No class bookings yet."))];
}

async function certificatesView() {
  const students = await api("/admin/students");
  return [
    students.length > 0 && card("Issue Certificate", form([
      ["student", "Student", "select", { options: students.map(s => [s.id, s.name]) }],
      ["course", "Course", "select", { options: courseOptions() }]
    ], "Issue", async body => {
      await api(`/admin/students/${body.student}/certificate`, { method: "POST", body: { course: body.course } });
      toast("Certificate issued");
      await reload();
    })),
    await section("Certificates", async () => table(["Student", "Course", "Issued", ""],
      (await api("/admin/certificates")).map(c => [
        studentLink(c.student_id, c.name), overview.courses[c.course], date(c.issued_at),
        button("Revoke", () => confirm("Revoke this certificate?") &&
          act(() => api(`/admin/certificates/${c.id}`, { method: "DELETE" }), "Certificate revoked", reload), "danger")
      ]), "No certificates issued yet."))
  ];
}

/*
=================================================
MESSAGES AND ALERTS
=================================================
*/

async function messagesView() {
  const students = await api("/admin/students");
  return [
    await section("Student Conversations", async () => table(["Student", "Last message", "When", "Unread"],
      (await api("/admin/messages")).map(m => [studentLink(m.student_id, m.name), m.body, date(m.created_at), m.unread || ""]),
      "No messages yet.")),
    students.length > 0 && card("New Message", form([
      ["student", "Student", "select", { options: students.map(s => [s.id, s.name]) }],
      ["body", "Message", "textarea", { required: true }]
    ], "Send", async body => {
      await api(`/admin/students/${body.student}/message`, { method: "POST", body: { body: body.body } });
      toast("Sent");
      await reload();
    }))
  ];
}

async function alertsView() {
  return [await section("Alerts", async () => {
    const rows = await api("/admin/alerts");
    return h("div", {},
      button("Mark all read", () => act(() => api("/admin/alerts", { method: "POST", body: {} }), "Marked read", reload)),
      table(["", "Alert", "Details", "When"], rows.map(n => [n.is_read ? "" : "🔔", n.title, n.message, date(n.created_at)])));
  })];
}

/*
=================================================
BUSINESS: CLIENTS, LEADS, ESTIMATES, JOBS
=================================================
*/

function groupClients(estimates) {
  const clients = new Map();
  for (const e of estimates) {
    const key = (e.email || e.phone || e.id).toLowerCase();
    const client = clients.get(key) || { ...e, requests: [] };
    client.requests.push(e);
    clients.set(key, client);
  }
  return [...clients.values()];
}

const clientTable = clients => table(["Client", "Phone", "Email", "Address", "Requests"],
  clients.map(c => [link("client-details", c.full_name, `?email=${encodeURIComponent(c.email)}`), c.phone, c.email, c.address, c.requests.length]),
  "No clients yet.");

async function clientsPage() {
  const [estimates, leads, messages] = await Promise.all([
    api("/admin/inbox/estimates"), api("/admin/inbox/leads"), api("/admin/messages")
  ]);
  const clients = groupClients(estimates);
  const search = document.getElementById("clientSearch");
  const draw = () => {
    const query = (search?.value || "").toLowerCase();
    put("clientList", clientTable(clients.filter(c => `${c.full_name} ${c.email} ${c.phone} ${c.address}`.toLowerCase().includes(query))));
  };
  if (search) search.oninput = draw;
  draw();
  const count = status => String(estimates.filter(e => (e.status || "new") === status).length);
  put("leadCount", count("new"));
  put("contactedCount", count("contacted"));
  put("activeJobCount", count("scheduled"));
  put("completedCount", count("completed"));
  put("newLeads", table(["Name", "Phone", "Service"], leads.filter(l => (l.status || "new") === "new").map(l => [l.client_name, l.client_phone, l.service_requested])));
  put("upcomingJobs", table(["Client", "Service", "Address"], estimates.filter(e => e.status === "scheduled").map(e => [e.full_name, e.service, e.address])));
  put("clientMessages", table(["Student", "Message"], messages.slice(0, 5).map(m => [studentLink(m.student_id, m.name), m.body])));
}

async function clientView() {
  const email = (params.get("email") || "").toLowerCase();
  const estimates = await api("/admin/inbox/estimates");
  const mine = estimates.filter(e => (e.email || "").toLowerCase() === email);
  if (!mine.length) return [card("Clients", clientTable(groupClients(estimates)))];
  return [card(mine[0].full_name, mine.map(row => record("estimates", row)))];
}

async function estimateView() {
  const rows = await api("/admin/inbox/estimates");
  const row = rows.find(e => e.id === params.get("id"));
  if (!row) return [await inbox("estimates", "Estimate Requests")];
  return [
    card("Estimate Request", record("estimates", row)),
    card("Send Estimate", form([
      ["amount", "Amount ($)", "number", { min: 0, step: "0.01", required: true }],
      ["notes", "Notes", "textarea"]
    ], "Open in email", async ({ amount, notes }) => {
      const body = `Hi ${row.full_name},\n\nYour estimate for ${row.service || "tree service"} is $${amount}.\n\n${notes}\n\nThanks,\nChainsaw Clay`;
      location.href = `mailto:${row.email}?subject=${encodeURIComponent("Your estimate from Chainsaw Clay")}&body=${encodeURIComponent(body)}`;
    }))
  ];
}

async function leadsView() {
  const leads = await api("/admin/inbox/leads");
  const column = (status, title) => card(title, table(["Name", "Phone", "Service", "Stage"],
    leads.filter(l => (l.status || "new") === status).map(l => [
      l.client_name, l.client_phone, l.service_requested,
      choice(["new", "contacted", "converted", "declined"], status, next =>
        act(() => api(`/admin/inbox/leads/${l.id}`, { method: "PATCH", body: { status: next } }), "Lead moved", reload), "Stage")
    ])));
  return [
    card("Add Lead", form([
      ["client_name", "Name", "text", { required: true }],
      ["client_phone", "Phone", "tel"],
      ["client_email", "Email", "email"],
      ["service_requested", "Service"]
    ], "Add lead", async body => {
      await api("/leads", { method: "POST", body: { ...body, status: "new", lead_source: "admin" } });
      toast("Lead added");
      await reload();
    })),
    column("new", "New"), column("contacted", "Contacted"), column("converted", "Converted"), column("declined", "Declined")
  ];
}

const addEvent = (data, type) => api("/events", {
  method: "POST",
  body: { ...data, type, status: "active", created_by: "admin", end_date: data.start_date, visibility: "staff" }
});

async function jobsView() {
  const id = params.get("id");
  return [
    !id && card("Schedule a Job", form([
      ["title", "Job", "text", { required: true }],
      ["start_date", "Date", "date", { required: true }],
      ["start_time", "Time", "time"],
      ["address", "Address"],
      ["description", "Details", "textarea"]
    ], "Add job", async body => {
      await addEvent(body, "job");
      toast("Job scheduled");
      await reload();
    })),
    await section("Jobs", async () => table(["Job", "Date", "Address", "Details", "Crew"],
      (await api("/admin/jobs")).filter(j => !id || j.id === id).map(j => [
        link("job-details", j.title, `?id=${j.id}`), `${j.start_date || ""} ${j.start_time || ""}`, j.address, j.description, j.staff_name || "Unassigned"
      ]), "No jobs scheduled.")),
    card("Crew", h("a", { class: "btn-sm alt", href: `${PAGES}/staff/index.html` }, "Assign crew in staff tools"))
  ];
}

async function calendarPage() {
  const [classes, events] = await Promise.all([api("/admin/classes"), api("/events")]);
  const items = [
    ...classes.map(c => ({ date: c.date, time: c.time, title: c.title, type: "class" })),
    ...events.map(e => ({ date: e.start_date, time: e.start_time, title: e.title, type: e.type }))
  ].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const today = new Date().toLocaleDateString("en-CA");
  const list = rows => table(["Date", "Time", "Title", "Type"], rows.map(i => [i.date, i.time, i.title, i.type]), "Nothing scheduled.");
  const upcoming = items.filter(i => i.date >= today);
  const ofType = type => upcoming.filter(i => i.type === type);
  const todayCount = type => String(items.filter(i => i.date === today && i.type === type).length);

  put("todaysJobs", todayCount("job"));
  put("todaysClasses", todayCount("class"));
  put("todaysConsults", todayCount("consultation"));
  put("upcomingEvents", String(upcoming.length));
  put("jobSchedule", list(ofType("job")));
  put("classSchedule", list(ofType("class")));
  put("consultSchedule", list(ofType("consultation")));
  put("eventList", list(upcoming));

  const month = today.slice(0, 7);
  for (const cell of document.querySelectorAll("#calendarBody td")) {
    const day = cell.firstChild?.textContent.trim();
    if (!day) continue;
    const full = `${month}-${day.padStart(2, "0")}`;
    cell.replaceChildren(day, ...items.filter(i => i.date === full).map(i => h("div", { class: "muted" }, i.title)));
    cell.onclick = () => { document.getElementById("eventDate").value = full; };
  }

  const bind = (id, handler) => {
    const node = document.getElementById(id);
    if (node) node.onclick = handler;
  };
  let type = "event";
  const pick = value => () => {
    type = value;
    toast(`New ${value}: fill in the event form and save`);
    document.getElementById("eventTitle")?.focus();
  };
  bind("newJobBtn", pick("job"));
  bind("newEstimateBtn", pick("consultation"));
  bind("newEventBtn", pick("event"));
  bind("newClassBtn", () => { location.href = `${PAGES}/courses.html`; });
  bind("saveEventBtn", () => act(async () => {
    const value = id => document.getElementById(id).value.trim();
    if (!value("eventTitle") || !value("eventDate")) throw new Error("Title and date are required");
    await addEvent({
      title: value("eventTitle"), start_date: value("eventDate"),
      start_time: value("eventTime"), description: value("eventNotes")
    }, type);
  }, "Saved", reload));
}

/*
=================================================
MONEY, ANALYTICS, SETTINGS, DASHBOARD
=================================================
*/

async function paymentsView() {
  const payments = await api("/admin/payments");
  const month = new Date().toISOString().slice(0, 7);
  const total = rows => money(rows.reduce((sum, p) => sum + p.amount_cents, 0));
  return [
    card("Revenue", h("p", {}, `This month: ${total(payments.filter(p => p.created_at.startsWith(month)))} · Recorded total: ${total(payments)}`),
      h("p", { class: "muted" }, "Payments are recorded here by hand; the website does not charge cards.")),
    card("Record a Payment", form([
      ["payer", "From", "text", { required: true }],
      ["amount", "Amount ($)", "number", { required: true, min: "0.01", step: "0.01" }],
      ["method", "Method", "select", { options: ["Cash", "Zelle", "Cash App", "Venmo", "Check", "Card"].map(x => [x, x]) }],
      ["note", "For"]
    ], "Record", async body => {
      await api("/admin/payments", { method: "POST", body });
      toast("Payment recorded");
      await reload();
    })),
    card("Transactions", table(["Date", "From", "Amount", "Method", "For", ""], payments.map(p => [
      date(p.created_at), p.payer, money(p.amount_cents), p.method, p.note,
      button("Delete", () => confirm("Delete this payment record?") &&
        act(() => api(`/admin/payments/${p.id}`, { method: "DELETE" }), "Deleted", reload), "danger")
    ])))
  ];
}

async function analyticsView() {
  const c = overview.counts;
  return [card("Totals", table(["Measure", "Count"], [
    ["Estimate requests", c.estimates], ["Clients", c.clients], ["Active students", c.students],
    ["Accounts waiting for approval", c.pending], ["Enrollment requests", c.enrollments], ["Unread student messages", c.messages]
  ]))];
}

async function settingsView() {
  const [account, settings] = await Promise.all([api("/admin/account"), api("/admin/settings")]);
  return [
    card("Admin Login", form([
      ["username", "Username", "text", { value: account.username, required: true, autocomplete: "username" }],
      ["current", "Current password", "password", { required: true, autocomplete: "current-password" }],
      ["password", "New password (8+ characters)", "password", { required: true, minlength: 8, autocomplete: "new-password" }],
      ["confirm", "Repeat new password", "password", { required: true, autocomplete: "new-password" }]
    ], "Change login", async body => {
      if (body.password !== body.confirm) throw new Error("New passwords do not match");
      await api("/admin/account", { method: "POST", body });
      toast("Login changed");
      overview = await api("/admin/overview");
      document.getElementById("defaultPassword")?.remove();
      await reload();
    })),
    card("Business Information", form([
      ["business_name", "Business name", "text", { value: settings.business_name }],
      ["phone", "Phone", "tel", { value: settings.phone }],
      ["email", "Email", "email", { value: settings.email }],
      ["service_area", "Service area (cities)", "textarea", { value: settings.service_area }]
    ], "Save", async body => {
      await api("/admin/settings", { method: "POST", body });
      toast("Saved");
    }))
  ];
}

async function dashboardPage() {
  const c = overview.counts;
  put("estimateCount", String(c.estimates));
  put("clientCount", String(c.clients));
  put("studentCount", String(c.students));
  put("messageCount", String(c.messages));
  put("recentLeads", table(["Name", "Service", "Status"],
    overview.recentEstimates.map(e => [link("estimates", e.full_name), e.service, e.status]), "No estimate requests yet."));
  put("recentStudents", table(["Student", "Status", "Level", "Completed"],
    overview.recentStudents.map(s => [studentLink(s.id, s.name), s.status, s.level, s.completed]), "No students yet."));
  put("recentMessages", table(["From", "Message", "When"],
    overview.recentMessages.map(m => [studentLink(m.student_id, m.name), m.body, date(m.created_at)]), "No messages yet."));
  put("activityFeed", table(["Activity", "Details", "When"],
    overview.activity.map(a => [a.title, a.message, date(a.created_at)]), "No activity yet."));

  const attention = card("Needs Your Attention",
    h("p", {}, link("students", `${c.pending} account(s) to approve`)),
    h("p", {}, link("class-enrollments", `${c.enrollments} enrollment request(s)`)),
    h("p", {}, link("messages", `${c.messages} unread message(s)`)),
    h("p", {}, link("notifications", `${c.unread} unread alert(s)`)));
  document.getElementById("needsAttention")?.remove();
  attention.id = "needsAttention";
  main.prepend(attention);
}

async function woodPage() {
  const rows = await api("/admin/inbox/commissions");
  put("recentOrders", rows.length ? rows.map(row => record("commissions", row)) : h("p", { class: "muted" }, "No commission requests yet."));
  put("orderCount", String(rows.length));
  put("customerCount", String(new Set(rows.map(r => r.email)).size));
}

/* Views return the content of <main>; "keep" pages fill the existing markup. */
const VIEWS = {
  "students": studentsView,
  "student-details": studentView,
  "student-progress": progressView,
  "class-enrollments": enrollmentsView,
  "reservations": enrollmentsView,
  "courses": coursesView,
  "course-details": coursesView,
  "lessons": coursesView,
  "academy-dashboard": async () => [...await analyticsView(), ...await enrollmentsView(), ...await attendanceView()],
  "attendance": attendanceView,
  "certificates": certificatesView,
  "quiz-manager": progressView,
  "messages": messagesView,
  "notifications": alertsView,
  "estimates": async () => [await inbox("estimates", "Estimate Requests")],
  "estimate-details": estimateView,
  "applications": () => Promise.all(INBOXES.slice(1).map(([kind, title]) => inbox(kind, title))),
  "client-details": clientView,
  "lead-board": leadsView,
  "jobs": jobsView,
  "job-details": jobsView,
  "payments": paymentsView,
  "analytics": analyticsView,
  "settings": settingsView,
  "cities": settingsView,
  "site-manager": async () => [...await analyticsView(), card("Tools", NAV.map(([name, text]) => h("p", {}, link(name, text))))]
};

const KEEP = { dashboard: dashboardPage, clients: clientsPage, calendar: calendarPage, wood: woodPage };

async function render() {
  try {
    if (page === "dashboard") overview = await api("/admin/overview");
    if (KEEP[page]) {
      await KEEP[page]();
    } else if (VIEWS[page]) {
      main.replaceChildren(...(await VIEWS[page]()).filter(Boolean));
    }
  } catch (error) {
    if (error.status === 401) return toLogin();
    toast(error.message);
  }
}

function toLogin() {
  location.replace(`${PAGES}/login.html?next=${encodeURIComponent(location.pathname + location.search)}`);
}

function chrome() {
  const links = () => NAV.map(([name, text]) => link(name, text));
  const signOut = () => button("Sign out", () => act(async () => {
    await api("/admin/logout", { method: "POST", body: {} });
    toLogin();
  }));
  const sideNav = document.querySelector("#sideMenu nav");
  if (sideNav) sideNav.replaceChildren(...links(), signOut());
  else main.before(h("nav", { class: "portal-nav", "aria-label": "Admin" }, links(), signOut()));
  if (overview.defaultPassword) {
    main.before(h("p", { class: "warning", id: "defaultPassword" }, "You are still using the starter password. ", link("settings", "Change it now")));
  }
}

function loginPage() {
  main.replaceChildren(card("Admin Sign In", form([
    ["username", "Username", "text", { required: true, autocomplete: "username", autocapitalize: "none" }],
    ["password", "Password", "password", { required: true, autocomplete: "current-password" }]
  ], "Sign in", async body => {
    await api("/admin/login", { method: "POST", body });
    /* only ever return to a page inside the admin area */
    const next = params.get("next");
    const target = next && new URL(next, location.origin);
    location.replace(target && target.origin === location.origin && target.pathname.startsWith("/climbing-class/admin/")
      ? target.href : `${PAGES}/dashboard.html`);
  })));
}

async function start() {
  if (!document.querySelector('link[href$="portal.css"]')) {
    document.head.append(h("link", { rel: "stylesheet", href: "/climbing-class/public/css/portal.css" }));
  }
  if (page === "login") return loginPage();
  try {
    overview = await api("/admin/overview");
  } catch (error) {
    if (error.status === 401) return toLogin();
    return main.prepend(h("p", { class: "warning" }, `The admin server is not reachable: ${error.message}`));
  }
  chrome();
  await render();
}

start();
