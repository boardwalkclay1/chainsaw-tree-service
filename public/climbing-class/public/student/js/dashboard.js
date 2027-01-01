import { h, api, loadCourses, date, money, toast, act, form, table, card } from "../../js/portal-ui.js";

const main = document.querySelector("main");
const post = (action, body = {}) => api(`/student/${action}`, { method: "POST", body });

function signInView() {
  document.getElementById("greeting").textContent = "Student Portal";
  main.replaceChildren(
    card("Sign In", form([
      ["email", "Email", "email", { required: true, autocomplete: "username" }],
      ["password", "Password", "password", { required: true, autocomplete: "current-password" }]
    ], "Sign in", async body => {
      await post("login", body);
      await render();
    }), h("p", { class: "muted" }, "Forgot your password? Ask your instructor for a temporary one.")),
    card("New Student", form([
      ["name", "Full name", "text", { required: true, autocomplete: "name" }],
      ["email", "Email", "email", { required: true, autocomplete: "email" }],
      ["phone", "Phone", "tel", { autocomplete: "tel" }],
      ["emergency", "Emergency contact and phone", "text", { required: true }],
      ["experience", "Climbing experience"],
      ["password", "Choose a password (8+ characters)", "password", { required: true, minlength: 8, autocomplete: "new-password" }]
    ], "Request account", async (body, node) => {
      const result = await post("register", body);
      node.replaceWith(h("p", { class: "warning" }, result.message));
    })));
}

function courseCard(course, data) {
  const done = kind => new Set(data.progress.filter(p => p.course === course.key && p.kind === kind).map(p => p.item));
  const read = done("chapter");
  const signedOff = done("lesson");
  const total = course.chapters.length + course.lessons.length;
  const complete = course.chapters.filter(c => read.has(c.id)).length + course.lessons.filter(l => signedOff.has(l.id)).length;
  const percent = total ? Math.round(complete / total * 100) : 0;
  const scores = data.quizzes.filter(q => q.course === course.key);
  const next = course.chapters.find(c => !read.has(c.id));

  return card(course.title,
    h("div", { class: "meter", role: "progressbar", "aria-valuenow": percent, "aria-valuemin": 0, "aria-valuemax": 100 },
      h("div", { style: `width:${percent}%` })),
    h("p", {}, `${percent}% complete`),
    h("a", { class: "btn-sm", href: next ? `${course.guidePage}&chapter=${next.id}` : course.guidePage }, next ? "Continue guide" : "Review guide"),
    h("details", {}, h("summary", {}, `Guide chapters (${read.size}/${course.chapters.length} read)`),
      course.chapters.map(c => h("p", {}, read.has(c.id) ? "✅ " : "⬜ ",
        h("a", { href: `${course.guidePage}&chapter=${c.id}` }, c.title)))),
    h("details", {}, h("summary", {}, `Practical skills (${signedOff.size}/${course.lessons.length} signed off by instructor)`),
      course.lessons.map(l => h("p", {}, signedOff.has(l.id) ? "✅ " : "⬜ ", l.title))),
    scores.length > 0 && table(["Quiz", "Score", "Date"], scores.map(q => [
      course.chapters.find(c => c.id === q.item)?.title || q.item, `${q.score}/${q.max_score}`, date(q.created_at)
    ])));
}

async function dashboard(data) {
  const courses = await loadCourses();
  const { student, enrollments, certificates, bookings, messages, classes, waiver } = data;
  const active = courses.filter(c => enrollments.some(e => e.course === c.key && ["active", "completed"].includes(e.status)));
  const requested = enrollments.filter(e => e.status === "requested");
  const open = courses.filter(c => !enrollments.some(e => e.course === c.key && e.status !== "cancelled"));
  const booked = new Map(bookings.filter(b => b.status !== "cancelled").map(b => [b.class_id, b.status]));
  const run = (action, body, done) => act(() => post(action, body), done, render);

  document.getElementById("greeting").textContent = `Welcome, ${student.name} · Level: ${student.level}`;

  const videos = (await api("/videos").catch(() => [])).filter(v => v.audience !== "public");

  main.replaceChildren(...[
    !waiver && h("p", { class: "warning" }, "You must sign a waiver before any climbing. ",
      h("a", { href: "/climbing-class/public/pages/waiver.html" }, "Sign it now"), " using this same email address."),

    active.length
      ? active.map(course => courseCard(course, data))
      : card("My Courses", h("p", { class: "muted" }, "You have no approved courses yet.")),

    requested.length > 0 && card("Waiting for Approval", requested.map(e => h("p", {}, data.courses[e.course]))),

    open.length > 0 && card("Request Another Course", form([
      ["course", "Course", "select", { options: open.map(c => [c.key, c.title]) }]
    ], "Request enrollment", body => run("enroll", body, "Request sent"))),

    card("Classes", table(["Class", "When", "Where", "Price", "Spots", ""],
      classes.map(c => [
        c.title, `${c.date} ${c.time || ""}`, c.location, money(c.price_cents), `${Math.max(0, c.capacity - c.booked)} left`,
        booked.has(c.id)
          ? [booked.get(c.id), " ", h("button", { class: "btn-sm danger", type: "button", onclick: () => confirm("Cancel this booking?") && run("cancel", { classId: c.id }, "Booking cancelled") }, "Cancel")]
          : h("button", { class: "btn-sm", type: "button", onclick: () => run("book", { classId: c.id }, "Booking saved") }, c.booked < c.capacity ? "Book" : "Join waitlist")
      ]), "No upcoming classes yet.")),

    videos.length > 0 && card("My Videos", h("div", { class: "video-grid" }, videos.map(v => h("figure", {},
      h("video", { src: v.src, controls: true, preload: "metadata", playsinline: true }),
      h("figcaption", {}, v.title))))),

    card("Certificates", table(["Course", "Issued"],
      certificates.map(c => [data.courses[c.course], date(c.issued_at)]), "Certificates appear here when your instructor issues them.")),

    card("Messages with Your Instructor",
      messages.map(m => h("div", { class: `msg ${m.sender === "student" ? "mine" : ""}` }, m.body, h("div", { class: "muted" }, date(m.created_at)))),
      form([["body", "Message", "textarea", { required: true }]], "Send", async body => {
        await post("message", body);
        toast("Sent");
        await render();
      })),

    card("Account",
      form([
        ["current", "Current password", "password", { required: true, autocomplete: "current-password" }],
        ["password", "New password (8+ characters)", "password", { required: true, minlength: 8, autocomplete: "new-password" }]
      ], "Change password", async (body, node) => {
        await post("password", body);
        node.reset();
        toast("Password changed");
      }),
      h("button", { class: "btn-sm alt", type: "button", onclick: () => act(async () => { await post("logout"); signInView(); }) }, "Sign out"))
  ].flat().filter(Boolean));
}

async function render() {
  try {
    await dashboard(await api("/student/me"));
  } catch (error) {
    if (error.status === 401) return signInView();
    main.replaceChildren(h("p", { class: "warning" }, `Could not load your dashboard: ${error.message}`));
  }
}

render();
