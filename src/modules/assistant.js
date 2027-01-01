/*
=================================================
HELPER SQUIRREL KNOWLEDGE
Private know-how lives here, on the server, so each
person only receives what their account may see.
=================================================
*/

import { ensureSchema, all, run, now, newId, HttpError } from "./academy-db.js";
import { getSession } from "./sessions.js";
import { teamUser } from "./team.js";
import { reply, body, text, oneOf, errorReply } from "./http.js";

export const AUDIENCES = ["public", "student", "staff", "sales", "admin"];

const STUDENT = "/climbing-class/public/student/index.html";
const STAFF = "/staff/index.html";
const SALES = "/sales/index.html";
const ADMIN = "/climbing-class/admin/pages";

const entry = (keywords, answer, link) => ({ keywords, answer, link });

const GUIDES = {
  student: [
    entry("my dashboard progress percent courses", "Your student dashboard shows each course, your guide chapters, signed-off skills and quiz scores.", STUDENT),
    entry("book class schedule spot waitlist cancel booking", "Open your dashboard, find Classes and press Book. If a class is full you can join the waitlist, and you can cancel there too.", STUDENT),
    entry("sign waiver before climbing", "You must sign the waiver, using your student email, before any climbing.", "/climbing-class/public/pages/waiver.html"),
    entry("certificate certified finished", "Certificates appear on your dashboard when your instructor issues them.", STUDENT),
    entry("message instructor clay ask question", "Use Messages with Your Instructor on your dashboard.", STUDENT),
    entry("password forgot change account", "Change your password under Account on your dashboard. If you forgot it, ask your instructor for a temporary one.", STUDENT),
    entry("guide chapter quiz study read", "The guide library has every course. Finish the chapters and quizzes; your progress saves when you are signed in.", "/climbing-class/public/guides/html/index.html"),
    entry("my videos watch lesson", "Videos shared with your courses are listed on your dashboard.", STUDENT)
  ],
  staff: [
    entry("clock in out hours shift break time", "Clock in, take breaks and clock out on the staff dashboard. Your weekly hours show there too.", STAFF),
    entry("my jobs today schedule where address", "Your assigned jobs are under My Jobs. If one is missing, message Clay.", STAFF),
    entry("pay payday paycheck payroll", "Your pay records and next payday are on the staff dashboard. Questions about pay go to Clay.", STAFF),
    entry("equipment broken damaged gear report inspect", "Never climb on damaged gear. Tag it out, then use Report a Problem under My Equipment.", STAFF),
    entry("message boss clay manager coworker", "Use Messages on the staff dashboard.", STAFF),
    entry("jobsite safety ppe briefing dropzone", "Before work: PPE on, job briefing, check for power lines, mark the drop zone, agree on commands and the rescue plan. Anyone can stop the job.", "/climbing-class/public/guides/html/index.html"),
    entry("power line electric utility", "Stay at least 10 feet from power lines unless you are a qualified line-clearance arborist. Stop and call Clay."),
    entry("accident injury near miss incident", "Call 911 first for any injury. Make the scene safe, then tell Clay right away and write down what happened.")
  ],
  sales: [
    entry("add lead new customer prospect", "Use Add Lead on your sales dashboard. Record name, phone, address and what they need while you are still with them.", SALES),
    entry("update lead status stage follow up pipeline", "Change a lead's stage as it moves: new, contacted, scheduled, quoted, won or lost. Set a follow up date so nothing goes cold.", SALES),
    entry("commission how much earn paid won", "You earn 10% of the sale amount when a lead is marked won. Your pending and paid commission show on your dashboard.", SALES),
    entry("pitch script opening say to customer", "Opening: 'Hi, I'm with Chainsaw Clay Tree Service. I noticed your trees and wanted to offer a free estimate.' Then ask what worries them, listen, and book the estimate.", SALES),
    entry("objection too expensive price shopping think about it", "Agree it is worth comparing, then explain what is included: careful climbing, rigging to protect the property and cleanup. Offer a written quote and set a follow up date.", SALES),
    entry("price quote promise discount", "Do not promise a final price or discount. Book the free estimate and let Clay set the price."),
    entry("hazard dangerous tree urgent storm", "If a tree or limb is on a house, car or power line, keep people back, call 911 for immediate danger and call Clay now.")
  ],
  admin: [
    entry("hire applicant application new employee salesperson", "Open Applications and press Hire on a staff or sales application, or add someone on the Team page. Give them the temporary password.", `${ADMIN}/applications.html`),
    entry("team staff password reset deactivate fire", "The Team page adds people, resets passwords and deactivates accounts. Deactivated people lose access at once.", `${ADMIN}/team.html`),
    entry("assign job crew", "Schedule the job, then assign a crew member on the Jobs page.", `${ADMIN}/jobs.html`),
    entry("payroll pay staff record hours timesheet", "Review time entries and record pay on the Team page.", `${ADMIN}/team.html`),
    entry("sales lead assign commission pay salesperson", "The Lead Board assigns leads to salespeople and marks commissions paid.", `${ADMIN}/lead-board.html`),
    entry("upload video videos organize bulk library", "The Video Library uploads many videos at once. Select several to move them to a folder or change who can watch.", `${ADMIN}/videos.html`),
    entry("student enroll approve add climber", "Students and enrollments are managed on the Students and Class Enrollments pages.", `${ADMIN}/students.html`),
    entry("estimate request quote customer", "New website requests are on the Estimates page. From there you can send one to a salesperson.", `${ADMIN}/estimates.html`),
    entry("squirrel teach knowledge answer", "Add your own answers, and choose who hears them, on the Squirrel page.", `${ADMIN}/squirrel.html`),
    entry("password admin login change", "Change your admin password under Settings.", `${ADMIN}/settings.html`)
  ]
};

/* The roles this visitor holds right now. */
async function roles(db, request) {
  if (await getSession(db, request, "admin")) return [...AUDIENCES];
  const held = ["public"];
  if (await getSession(db, request, "student")) held.push("student");
  const team = await teamUser(db, request);
  if (team) held.push("staff");
  if (team?.role === "sales") held.push("sales");
  return held;
}

async function knowledge(db, request) {
  const held = await roles(db, request);
  const custom = await all(db, "SELECT audience, keywords, answer, link FROM ac_knowledge ORDER BY created_at DESC");
  return {
    roles: held,
    /* custom answers come first so they win over the built-in ones */
    entries: [
      ...custom.filter(row => held.includes(row.audience)),
      ...held.flatMap(role => GUIDES[role] || [])
    ].map(({ keywords, answer, link }) => ({ keywords, answer, link }))
  };
}

async function adminRoutes(request, db, id, method) {
  if (!id && method === "GET") return all(db, "SELECT * FROM ac_knowledge ORDER BY created_at DESC");
  if (!id && method === "POST") {
    const data = await body(request);
    const link = text(data.link, "Link", { max: 300, optional: true });
    if (link && !/^\/(?!\/)/.test(link) && !link.startsWith("https://")) {
      throw new HttpError(400, "Link must start with / or https://");
    }
    await run(db, "INSERT INTO ac_knowledge (id, audience, keywords, answer, link, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      newId(), oneOf(data.audience, AUDIENCES, "audience"),
      text(data.keywords, "Keywords", { max: 300 }),
      text(data.answer, "Answer", { max: 2000 }), link, now());
    return { success: true };
  }
  if (id && method === "DELETE") {
    await run(db, "DELETE FROM ac_knowledge WHERE id = ?", id);
    return { success: true };
  }
  throw new HttpError(404, "Not Found");
}

/* Returns null when the request belongs to another handler. */
export async function handleAssistantApi(request, env) {
  const path = new URL(request.url).pathname;
  const isAdminPath = path === "/api/admin/knowledge" || path.startsWith("/api/admin/knowledge/");
  if (path !== "/api/assistant" && !isAdminPath) return null;

  try {
    const db = env.DB_chainsaw;
    await ensureSchema(db);
    if (!isAdminPath) return reply(await knowledge(db, request));
    if (!(await getSession(db, request, "admin"))) throw new HttpError(401, "Sign in required");
    return reply(await adminRoutes(request, db, path.split("/")[4], request.method));
  } catch (error) {
    return errorReply(error);
  }
}
