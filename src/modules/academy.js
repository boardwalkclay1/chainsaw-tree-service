/*
=================================================
CHAINSAW CLAY ACADEMY API
Admin login, student accounts, enrollment, progress,
and the admin dashboard data.
=================================================
*/

import { ensureSchema, all, first, run, now, newId, HttpError } from "./academy-db.js";
import {
  hashPassword, verifyPassword, ensureAdmin, throttle, clearThrottle,
  createSession, getSession, destroySession, destroyAllSessions
} from "./sessions.js";

export const COURSES = {
  "gear-and-safety": "Gear & Safety Fundamentals",
  "throwline": "Throwline & Throwball Mastery",
  "knots": "Knots & Hitches Academy",
  "styles": "Climbing Styles Academy",
  "rappelling": "Professional Rappelling Academy",
  "rigging": "Rigging Academy",
  "cutting": "Cutting & Saw Operations",
  "business": "Arborist Business Academy"
};

/* Maps the ?course= values used by the public enrollment links to a course. */
export function courseFromProgram(program) {
  const value = String(program || "").toLowerCase();
  if (COURSES[value]) return value;
  const aliases = [
    [/rappel/, "rappelling"], [/throw/, "throwline"], [/knot|hitch/, "knots"],
    [/footlock|style/, "styles"], [/rig/, "rigging"], [/cut/, "cutting"], [/business/, "business"]
  ];
  return aliases.find(([pattern]) => pattern.test(value))?.[1] || "gear-and-safety";
}

const INBOX = {
  estimates: "estimate_requests",
  applications: "academy_applications",
  commissions: "woodwork_commissions",
  "staff-applications": "staff_applications",
  "sales-applications": "sales_applications",
  "new-hires": "new_hire_packets",
  reviews: "reviews",
  leads: "leads"
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reply(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }
  });
}

/* Requiring a JSON content type blocks cross-site form posts. */
async function body(request) {
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    throw new HttpError(415, "JSON required");
  }
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "Invalid request body");
  return data;
}

function text(value, field, { max = 500, optional = false } = {}) {
  const clean = typeof value === "string" ? value.trim() : value == null ? "" : String(value);
  if (!clean && !optional) throw new HttpError(400, `${field} is required`);
  if (clean.length > max) throw new HttpError(400, `${field} is too long`);
  return clean;
}

function email(value) {
  const clean = text(value, "Email", { max: 254 }).toLowerCase();
  if (!EMAIL.test(clean)) throw new HttpError(400, "Enter a valid email");
  return clean;
}

function courseKey(value) {
  if (!COURSES[value]) throw new HttpError(400, "Unknown course");
  return value;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${field}`);
  return value;
}

function newPassword(value) {
  const clean = String(value || "");
  if (clean.length < 8 || clean.length > 200) throw new HttpError(400, "Password must be at least 8 characters");
  return clean;
}

const clientKey = request => request.headers.get("CF-Connecting-IP") || "local";

async function notify(db, title, message, type, relatedId) {
  await run(db, `INSERT INTO notifications
    (id, user_id, title, message, notification_type, related_id, related_type, is_read, action_url, created_at)
    VALUES (?, 'admin', ?, ?, ?, ?, ?, 0, '', ?)`,
    newId(), title, message, type, relatedId, type, now());
}

export async function isAdmin(request, env) {
  await ensureSchema(env.DB_chainsaw);
  return Boolean(await getSession(env.DB_chainsaw, request, "admin"));
}

/*
=================================================
PUBLIC: CLASSES, ENROLLMENT, WAIVERS
=================================================
*/

const CLASS_SELECT = `
  SELECT c.*, (SELECT COUNT(*) FROM ac_bookings b WHERE b.class_id = c.id AND b.status = 'booked') AS booked
  FROM ac_classes c`;

const upcomingClasses = db =>
  all(db, `${CLASS_SELECT} WHERE c.date >= ? ORDER BY c.date, c.time`, now().slice(0, 10));

async function findOrCreateStudent(db, data) {
  const address = email(data.email);
  const existing = await first(db, "SELECT * FROM ac_students WHERE email = ?", address);
  if (existing) return existing;

  const id = newId();
  await run(db, `INSERT INTO ac_students
    (id, email, name, phone, emergency_contact, experience, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
    id, address,
    text(data.name, "Name", { max: 120 }),
    text(data.phone, "Phone", { max: 40, optional: true }),
    text(data.emergency, "Emergency contact", { max: 200, optional: true }),
    text(data.experience, "Experience", { max: 200, optional: true }),
    now());
  return first(db, "SELECT * FROM ac_students WHERE id = ?", id);
}

async function requestEnrollment(db, student, data) {
  const course = courseFromProgram(data.course);
  await run(db, `INSERT INTO ac_enrollments
    (id, student_id, course, program, status, preferred_date, notes, created_at)
    VALUES (?, ?, ?, ?, 'requested', ?, ?, ?)
    ON CONFLICT(student_id, course) DO UPDATE SET status = 'requested', program = excluded.program
    WHERE ac_enrollments.status = 'cancelled'`,
    newId(), student.id, course,
    text(data.course, "Course", { max: 120, optional: true }),
    text(data.date, "Date", { max: 40, optional: true }),
    text(data.notes, "Notes", { max: 1000, optional: true }),
    now());
  await notify(db, "New Enrollment Request", `${student.name} requested ${COURSES[course]}.`, "enrollment", student.id);
}

async function publicRoutes(request, env, path, method) {
  const db = env.DB_chainsaw;

  if (path === "/api/classes" && method === "GET") {
    return reply(await upcomingClasses(db));
  }

  if (path === "/api/enroll" && method === "POST") {
    await throttle(db, `enroll:${clientKey(request)}`);
    const data = await body(request);
    await requestEnrollment(db, await findOrCreateStudent(db, data), data);
    return reply({ success: true });
  }

  if (path === "/api/waiver" && method === "POST") {
    await throttle(db, `waiver:${clientKey(request)}`);
    const { type, signature, ...fields } = await body(request);
    oneOf(type, ["adult", "minor"], "waiver type");
    const address = email(type === "minor" ? fields.parentEmail : fields.email);
    const name = text(type === "minor" ? fields.childName : fields.fullName, "Name", { max: 120 });
    if (typeof signature !== "string" || !signature.startsWith("data:image/png;base64,") || signature.length > 300000) {
      throw new HttpError(400, "Signature is required");
    }
    const details = JSON.stringify(fields);
    if (details.length > 20000) throw new HttpError(400, "Waiver is too long");
    const id = newId();
    await run(db, "INSERT INTO ac_waivers (id, email, type, data, signature, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id, address, type, details, signature, now());
    await notify(db, "Waiver Signed", `${name} submitted a ${type} waiver.`, "waiver", id);
    return reply({ success: true });
  }

  return null;
}

/*
=================================================
STUDENT PORTAL
=================================================
*/

const publicStudent = ({ password_hash, salt, notes, ...student }) => student;

async function studentData(db, studentId) {
  const student = await first(db, "SELECT * FROM ac_students WHERE id = ?", studentId);
  const [enrollments, progress, quizzes, certificates, bookings, messages, waiver, classes] = await Promise.all([
    all(db, "SELECT * FROM ac_enrollments WHERE student_id = ? ORDER BY created_at", studentId),
    all(db, "SELECT course, kind, item, completed_at FROM ac_progress WHERE student_id = ?", studentId),
    all(db, "SELECT * FROM ac_quiz_results WHERE student_id = ? ORDER BY created_at DESC", studentId),
    all(db, "SELECT * FROM ac_certificates WHERE student_id = ? ORDER BY issued_at", studentId),
    all(db, `SELECT b.id, b.class_id, b.status, b.attendance, c.title, c.course, c.date, c.time, c.location
             FROM ac_bookings b JOIN ac_classes c ON c.id = b.class_id
             WHERE b.student_id = ? ORDER BY c.date DESC`, studentId),
    all(db, "SELECT * FROM ac_messages WHERE student_id = ? ORDER BY created_at", studentId),
    first(db, "SELECT type, created_at FROM ac_waivers WHERE email = ? ORDER BY created_at DESC LIMIT 1", student.email),
    upcomingClasses(db)
  ]);
  return { student, courses: COURSES, enrollments, progress, quizzes, certificates, bookings, messages, waiver, classes };
}

async function bookClass(db, classId, studentId) {
  const session = await first(db, "SELECT * FROM ac_classes WHERE id = ?", classId);
  if (!session) throw new HttpError(404, "Class not found");
  /* the spot count is evaluated inside the insert so two bookings cannot take the last seat */
  await run(db, `INSERT INTO ac_bookings (id, class_id, student_id, status, created_at)
    SELECT ?1, ?2, ?3,
      CASE WHEN (SELECT COUNT(*) FROM ac_bookings WHERE class_id = ?2 AND status = 'booked') < ?4
      THEN 'booked' ELSE 'waitlist' END, ?5
    WHERE true
    ON CONFLICT(class_id, student_id) DO UPDATE SET status = excluded.status
    WHERE ac_bookings.status = 'cancelled'`,
    newId(), classId, studentId, session.capacity, now());
  return first(db, "SELECT * FROM ac_bookings WHERE class_id = ? AND student_id = ?", classId, studentId);
}

async function studentRoutes(request, env, path, method) {
  const db = env.DB_chainsaw;

  if (path === "/api/student/register" && method === "POST") {
    await throttle(db, `register:${clientKey(request)}`);
    const data = await body(request);
    const address = email(data.email);
    const password = newPassword(data.password);
    /* Existing records are never claimed by email alone; the instructor issues their login. */
    if (!(await first(db, "SELECT id FROM ac_students WHERE email = ?", address))) {
      const student = await findOrCreateStudent(db, data);
      const { hash, salt } = await hashPassword(password);
      await run(db, "UPDATE ac_students SET password_hash = ?, salt = ? WHERE id = ?", hash, salt, student.id);
      await notify(db, "New Student Account", `${student.name} is waiting for approval.`, "student", student.id);
    }
    return reply({
      success: true,
      message: "Request received. You can sign in once Clay approves your account. If you enrolled before, he will send your login."
    });
  }

  if (path === "/api/student/login" && method === "POST") {
    const data = await body(request);
    const address = email(data.email);
    const key = `student:${clientKey(request)}:${address}`;
    await throttle(db, key);
    const student = await first(db, "SELECT * FROM ac_students WHERE email = ?", address);
    if (!(await verifyPassword(String(data.password || ""), student))) {
      throw new HttpError(401, "Wrong email or password");
    }
    if (student.status !== "active") throw new HttpError(403, "Your account is waiting for instructor approval");
    await clearThrottle(db, key);
    return reply({ success: true }, 200, { "Set-Cookie": await createSession(db, request, "student", student.id) });
  }

  if (path === "/api/student/logout" && method === "POST") {
    return reply({ success: true }, 200, { "Set-Cookie": await destroySession(db, request, "student") });
  }

  const session = await getSession(db, request, "student");
  const student = session &&
    await first(db, "SELECT * FROM ac_students WHERE id = ? AND status = 'active'", session.subject_id);
  if (!student) throw new HttpError(401, "Sign in required");

  if (path === "/api/student/me" && method === "GET") {
    const data = await studentData(db, student.id);
    data.student = publicStudent(data.student);
    return reply(data);
  }

  if (method !== "POST") throw new HttpError(404, "Not Found");
  const data = await body(request);

  if (path === "/api/student/password") {
    if (!(await verifyPassword(String(data.current || ""), student))) throw new HttpError(403, "Current password is wrong");
    const { hash, salt } = await hashPassword(newPassword(data.password));
    await run(db, "UPDATE ac_students SET password_hash = ?, salt = ? WHERE id = ?", hash, salt, student.id);
    await destroyAllSessions(db, "student", student.id);
    return reply({ success: true }, 200, { "Set-Cookie": await createSession(db, request, "student", student.id) });
  }

  if (path === "/api/student/progress") {
    const course = courseKey(data.course);
    const item = text(data.item, "Chapter", { max: 120 });
    const enrolled = await first(db,
      "SELECT id FROM ac_enrollments WHERE student_id = ? AND course = ? AND status IN ('active','completed')",
      student.id, course);
    if (!enrolled) throw new HttpError(403, "You are not enrolled in this course");
    /* students track guide reading only; practical lessons are signed off by the instructor */
    if (data.done === false) {
      await run(db, "DELETE FROM ac_progress WHERE student_id = ? AND course = ? AND kind = 'chapter' AND item = ?",
        student.id, course, item);
    } else {
      await run(db, "INSERT OR IGNORE INTO ac_progress (student_id, course, kind, item, completed_at) VALUES (?, ?, 'chapter', ?, ?)",
        student.id, course, item, now());
    }
    return reply({ success: true });
  }

  if (path === "/api/student/enroll") {
    await requestEnrollment(db, student, { course: courseKey(data.course) });
    return reply({ success: true });
  }

  if (path === "/api/student/book") {
    const booking = await bookClass(db, text(data.classId, "Class"), student.id);
    await notify(db, "Class Booking", `${student.name} is ${booking.status} for a class.`, "booking", booking.id);
    return reply({ success: true, status: booking.status });
  }

  if (path === "/api/student/cancel") {
    await run(db, "UPDATE ac_bookings SET status = 'cancelled' WHERE class_id = ? AND student_id = ?",
      text(data.classId, "Class"), student.id);
    return reply({ success: true });
  }

  if (path === "/api/student/message") {
    const message = text(data.body, "Message", { max: 2000 });
    await run(db, "INSERT INTO ac_messages (id, student_id, sender, body, created_at) VALUES (?, ?, 'student', ?, ?)",
      newId(), student.id, message, now());
    await notify(db, "Student Message", `${student.name}: ${message.slice(0, 100)}`, "message", student.id);
    return reply({ success: true });
  }

  throw new HttpError(404, "Not Found");
}

/*
=================================================
ADMIN LOGIN
=================================================
*/

async function adminAuthRoutes(request, env, path, method) {
  const db = env.DB_chainsaw;

  if (path === "/api/admin/login" && method === "POST") {
    const data = await body(request);
    await ensureAdmin(db);
    const key = `admin:${clientKey(request)}`;
    await throttle(db, key);
    const admin = await first(db, "SELECT * FROM ac_admin WHERE id = 1");
    const valid = await verifyPassword(String(data.password || ""), admin);
    if (!valid || String(data.username || "").trim().toLowerCase() !== admin.username.toLowerCase()) {
      throw new HttpError(401, "Wrong username or password");
    }
    await clearThrottle(db, key);
    return reply({ success: true, isDefault: Boolean(admin.is_default) }, 200,
      { "Set-Cookie": await createSession(db, request, "admin", 1) });
  }

  if (path === "/api/admin/logout" && method === "POST") {
    return reply({ success: true }, 200, { "Set-Cookie": await destroySession(db, request, "admin") });
  }

  return null;
}

/*
=================================================
ADMIN DASHBOARD DATA
Returns null for paths handled by staff-worker.js.
=================================================
*/

const count = async (db, sql, ...params) => (await first(db, sql, ...params))?.total || 0;

async function overview(db) {
  const [estimates, clients, students, pending, messages, enrollments, unread, recentEstimates, recentStudents, recentMessages, activity, admin] =
    await Promise.all([
      count(db, "SELECT COUNT(*) total FROM estimate_requests"),
      count(db, "SELECT COUNT(DISTINCT LOWER(email)) total FROM estimate_requests"),
      count(db, "SELECT COUNT(*) total FROM ac_students WHERE status = 'active'"),
      count(db, "SELECT COUNT(*) total FROM ac_students WHERE status = 'pending'"),
      count(db, "SELECT COUNT(*) total FROM ac_messages WHERE sender = 'student' AND is_read = 0"),
      count(db, "SELECT COUNT(*) total FROM ac_enrollments WHERE status = 'requested'"),
      count(db, "SELECT COUNT(*) total FROM notifications WHERE user_id = 'admin' AND is_read = 0"),
      all(db, "SELECT full_name, service, status, submitted_at FROM estimate_requests ORDER BY submitted_at DESC LIMIT 5"),
      all(db, `SELECT s.id, s.name, s.status, s.level,
                 (SELECT COUNT(*) FROM ac_progress p WHERE p.student_id = s.id) AS completed
               FROM ac_students s ORDER BY s.created_at DESC LIMIT 5`),
      all(db, `SELECT m.body, m.created_at, m.student_id, s.name FROM ac_messages m
               JOIN ac_students s ON s.id = m.student_id WHERE m.sender = 'student' ORDER BY m.created_at DESC LIMIT 5`),
      all(db, "SELECT title, message, created_at FROM notifications WHERE user_id = 'admin' ORDER BY created_at DESC LIMIT 10"),
      first(db, "SELECT is_default FROM ac_admin WHERE id = 1")
    ]);
  return {
    counts: { estimates, clients, students, pending, messages, enrollments, unread },
    recentEstimates, recentStudents, recentMessages, activity,
    defaultPassword: Boolean(admin?.is_default), courses: COURSES
  };
}

async function studentAction(db, id, action, data) {
  const student = await first(db, "SELECT * FROM ac_students WHERE id = ?", id);
  if (!student) throw new HttpError(404, "Student not found");

  if (action === "password") {
    const temporary = newId().replace(/-/g, "").slice(0, 10);
    const { hash, salt } = await hashPassword(temporary);
    await run(db, "UPDATE ac_students SET password_hash = ?, salt = ?, status = 'active' WHERE id = ?", hash, salt, id);
    await destroyAllSessions(db, "student", id);
    return { success: true, temporaryPassword: temporary };
  }

  if (action === "enroll") {
    const course = courseKey(data.course);
    await run(db, `INSERT INTO ac_enrollments (id, student_id, course, status, created_at) VALUES (?, ?, ?, 'active', ?)
      ON CONFLICT(student_id, course) DO UPDATE SET status = 'active'`, newId(), id, course, now());
    return { success: true };
  }

  if (action === "progress") {
    const course = courseKey(data.course);
    const item = text(data.item, "Lesson", { max: 120 });
    if (data.done === false) {
      await run(db, "DELETE FROM ac_progress WHERE student_id = ? AND course = ? AND kind = 'lesson' AND item = ?", id, course, item);
    } else {
      await run(db, "INSERT OR IGNORE INTO ac_progress (student_id, course, kind, item, completed_at) VALUES (?, ?, 'lesson', ?, ?)",
        id, course, item, now());
    }
    return { success: true };
  }

  if (action === "quiz") {
    const max = Number(data.max_score);
    const score = Number(data.score);
    if (!Number.isInteger(max) || !Number.isInteger(score) || max < 1 || score < 0 || score > max) {
      throw new HttpError(400, "Enter a score between 0 and the maximum");
    }
    await run(db, "INSERT INTO ac_quiz_results (id, student_id, course, item, score, max_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      newId(), id, courseKey(data.course), text(data.item, "Quiz", { max: 120 }), score, max, now());
    return { success: true };
  }

  if (action === "certificate") {
    const course = courseKey(data.course);
    await run(db, "INSERT OR IGNORE INTO ac_certificates (id, student_id, course, issued_at) VALUES (?, ?, ?, ?)",
      newId(), id, course, now());
    await run(db, "UPDATE ac_enrollments SET status = 'completed' WHERE student_id = ? AND course = ?", id, course);
    return { success: true };
  }

  if (action === "message") {
    await run(db, "INSERT INTO ac_messages (id, student_id, sender, body, created_at) VALUES (?, ?, 'admin', ?, ?)",
      newId(), id, text(data.body, "Message", { max: 2000 }), now());
    return { success: true };
  }

  throw new HttpError(404, "Not Found");
}

async function adminRoutes(request, env, path, method) {
  const db = env.DB_chainsaw;
  const [resource, id, action] = path.slice("/api/admin/".length).split("/");
  const read = method === "GET";

  if (resource === "overview" && read) return overview(db);

  if (resource === "account" && method === "POST") {
    const data = await body(request);
    const admin = await first(db, "SELECT * FROM ac_admin WHERE id = 1");
    if (!(await verifyPassword(String(data.current || ""), admin))) throw new HttpError(403, "Current password is wrong");
    const username = text(data.username || admin.username, "Username", { max: 60 });
    const { hash, salt } = await hashPassword(newPassword(data.password));
    await run(db, "UPDATE ac_admin SET username = ?, password_hash = ?, salt = ?, is_default = 0 WHERE id = 1", username, hash, salt);
    await destroyAllSessions(db, "admin", 1);
    return reply({ success: true }, 200, { "Set-Cookie": await createSession(db, request, "admin", 1) });
  }

  if (resource === "account" && read) return first(db, "SELECT username, is_default FROM ac_admin WHERE id = 1");

  if (resource === "inbox" && INBOX[id]) {
    const table = INBOX[id];
    if (read) return all(db, `SELECT * FROM ${table} ORDER BY ${id === "reviews" ? "id" : id === "leads" ? "created_at" : "submitted_at"} DESC LIMIT 500`);
    if (method === "PATCH" && action && !["reviews", "new-hires"].includes(id)) {
      const data = await body(request);
      await run(db, `UPDATE ${table} SET status = ? WHERE id = ?`,
        oneOf(data.status, ["new", "contacted", "scheduled", "converted", "completed", "declined"], "status"), action);
      return { success: true };
    }
    if (method === "DELETE" && action && id === "reviews") {
      await run(db, "DELETE FROM reviews WHERE id = ?", action);
      return { success: true };
    }
  }

  if (resource === "students") {
    if (!id && read) {
      return all(db, `SELECT s.id, s.name, s.email, s.phone, s.level, s.status, s.created_at,
          s.password_hash IS NOT NULL AS has_login,
          (SELECT COUNT(*) FROM ac_enrollments e WHERE e.student_id = s.id AND e.status != 'cancelled') AS courses,
          (SELECT COUNT(*) FROM ac_progress p WHERE p.student_id = s.id) AS completed
        FROM ac_students s ORDER BY s.status = 'pending' DESC, s.name`);
    }
    if (!id && method === "POST") {
      const data = await body(request);
      if (await first(db, "SELECT id FROM ac_students WHERE email = ?", email(data.email))) {
        throw new HttpError(409, "A student with that email already exists");
      }
      const student = await findOrCreateStudent(db, data);
      return { success: true, id: student.id, ...(await studentAction(db, student.id, "password", {})) };
    }
    if (id && !action && read) {
      if (!(await first(db, "SELECT id FROM ac_students WHERE id = ?", id))) throw new HttpError(404, "Student not found");
      await run(db, "UPDATE ac_messages SET is_read = 1 WHERE student_id = ? AND sender = 'student'", id);
      const data = await studentData(db, id);
      data.student = { ...publicStudent(data.student), notes: data.student.notes, has_login: Boolean(data.student.password_hash) };
      data.waivers = await all(db, "SELECT * FROM ac_waivers WHERE email = ? ORDER BY created_at DESC", data.student.email);
      return data;
    }
    if (id && !action && method === "PATCH") {
      const data = await body(request);
      const current = await first(db, "SELECT * FROM ac_students WHERE id = ?", id);
      if (!current) throw new HttpError(404, "Student not found");
      const next = { ...current, ...data };
      await run(db, "UPDATE ac_students SET name = ?, phone = ?, level = ?, status = ?, notes = ? WHERE id = ?",
        text(next.name, "Name", { max: 120 }),
        text(next.phone, "Phone", { max: 40, optional: true }),
        oneOf(next.level, ["Beginner", "Intermediate", "Advanced", "Master", "Instructor"], "level"),
        oneOf(next.status, ["pending", "active", "inactive"], "status"),
        text(next.notes, "Notes", { max: 4000, optional: true }), id);
      if (next.status !== "active") await destroyAllSessions(db, "student", id);
      return { success: true };
    }
    if (id && action && method === "POST") return studentAction(db, id, action, await body(request));
  }

  if (resource === "enrollments") {
    if (read) {
      return all(db, `SELECT e.*, s.name, s.email FROM ac_enrollments e
        JOIN ac_students s ON s.id = e.student_id ORDER BY e.status = 'requested' DESC, e.created_at DESC`);
    }
    if (id && method === "PATCH") {
      const data = await body(request);
      await run(db, "UPDATE ac_enrollments SET status = ? WHERE id = ?",
        oneOf(data.status, ["requested", "active", "completed", "cancelled"], "status"), id);
      return { success: true };
    }
  }

  if (resource === "classes") {
    if (!id && read) return all(db, `${CLASS_SELECT} ORDER BY c.date DESC, c.time`);
    if (!id && method === "POST") {
      const data = await body(request);
      const date = text(data.date, "Date", { max: 10 });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "Invalid date");
      const capacity = Number(data.capacity || 6);
      const price = Math.round(Number(data.price || 0) * 100);
      if (!Number.isInteger(capacity) || capacity < 1 || !(price >= 0)) throw new HttpError(400, "Invalid capacity or price");
      const course = courseKey(data.course);
      await run(db, `INSERT INTO ac_classes (id, course, title, date, time, location, capacity, price_cents, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newId(), course, text(data.title || COURSES[course], "Title", { max: 160 }), date,
        text(data.time, "Time", { max: 20, optional: true }),
        text(data.location, "Location", { max: 200, optional: true }), capacity, price, now());
      return { success: true };
    }
    if (id && !action && read) {
      return all(db, `SELECT b.*, s.name, s.email, s.phone FROM ac_bookings b
        JOIN ac_students s ON s.id = b.student_id WHERE b.class_id = ? ORDER BY b.created_at`, id);
    }
    if (id && !action && method === "DELETE") {
      await db.batch([
        db.prepare("DELETE FROM ac_bookings WHERE class_id = ?").bind(id),
        db.prepare("DELETE FROM ac_classes WHERE id = ?").bind(id)
      ]);
      return { success: true };
    }
    if (id && action === "book" && method === "POST") {
      const data = await body(request);
      const student = await first(db, "SELECT id FROM ac_students WHERE id = ?", text(data.studentId, "Student"));
      if (!student) throw new HttpError(404, "Student not found");
      return { success: true, status: (await bookClass(db, id, student.id)).status };
    }
  }

  if (resource === "bookings" && id && method === "PATCH") {
    const data = await body(request);
    if (data.status !== undefined) {
      await run(db, "UPDATE ac_bookings SET status = ? WHERE id = ?",
        oneOf(data.status, ["booked", "waitlist", "cancelled"], "status"), id);
    }
    if (data.attendance !== undefined) {
      await run(db, "UPDATE ac_bookings SET attendance = ? WHERE id = ?",
        oneOf(data.attendance, ["present", "absent", null], "attendance"), id);
    }
    return { success: true };
  }

  if (resource === "attendance" && read) {
    return all(db, `SELECT b.id, b.status, b.attendance, s.name, s.id AS student_id, c.title, c.date
      FROM ac_bookings b JOIN ac_students s ON s.id = b.student_id JOIN ac_classes c ON c.id = b.class_id
      WHERE b.status != 'cancelled' ORDER BY c.date DESC, s.name LIMIT 500`);
  }

  if (resource === "certificates") {
    if (read) {
      return all(db, `SELECT c.*, s.name FROM ac_certificates c
        JOIN ac_students s ON s.id = c.student_id ORDER BY c.issued_at DESC`);
    }
    if (id && method === "DELETE") {
      await run(db, "DELETE FROM ac_certificates WHERE id = ?", id);
      return { success: true };
    }
  }

  if (resource === "quiz-results" && read) {
    return all(db, `SELECT q.*, s.name FROM ac_quiz_results q
      JOIN ac_students s ON s.id = q.student_id ORDER BY q.created_at DESC LIMIT 500`);
  }

  if (resource === "messages" && read) {
    return all(db, `SELECT s.id AS student_id, s.name, m.body, m.sender, m.created_at,
        (SELECT COUNT(*) FROM ac_messages u WHERE u.student_id = s.id AND u.sender = 'student' AND u.is_read = 0) AS unread
      FROM ac_students s JOIN ac_messages m ON m.id =
        (SELECT id FROM ac_messages WHERE student_id = s.id ORDER BY created_at DESC LIMIT 1)
      ORDER BY m.created_at DESC`);
  }

  if (resource === "alerts") {
    if (read) return all(db, "SELECT * FROM notifications WHERE user_id = 'admin' ORDER BY created_at DESC LIMIT 300");
    if (method === "POST") {
      await run(db, "UPDATE notifications SET is_read = 1 WHERE user_id = 'admin'");
      return { success: true };
    }
  }

  if (resource === "payments") {
    if (read) return all(db, "SELECT * FROM ac_payments ORDER BY created_at DESC LIMIT 500");
    if (method === "POST") {
      const data = await body(request);
      const cents = Math.round(Number(data.amount) * 100);
      if (!(cents > 0)) throw new HttpError(400, "Enter an amount");
      await run(db, "INSERT INTO ac_payments (id, payer, amount_cents, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        newId(), text(data.payer, "Payer", { max: 120 }), cents,
        text(data.method, "Method", { max: 60, optional: true }),
        text(data.note, "Note", { optional: true }), now());
      return { success: true };
    }
    if (id && method === "DELETE") {
      await run(db, "DELETE FROM ac_payments WHERE id = ?", id);
      return { success: true };
    }
  }

  if (resource === "settings") {
    if (read) {
      return Object.fromEntries((await all(db, "SELECT key, value FROM ac_settings")).map(row => [row.key, row.value]));
    }
    if (method === "POST") {
      const data = await body(request);
      for (const key of ["business_name", "phone", "email", "service_area"]) {
        await run(db, "INSERT OR REPLACE INTO ac_settings (key, value) VALUES (?, ?)",
          key, text(data[key], key, { optional: true }));
      }
      return { success: true };
    }
  }

  return null;
}

/*
=================================================
ENTRY POINT
Returns null when the request belongs to another handler.
=================================================
*/

const OWNED = new Set(["overview", "account", "inbox", "students", "enrollments", "classes", "bookings",
  "attendance", "certificates", "quiz-results", "messages", "alerts", "payments", "settings"]);

export async function handleAcademyApi(request, env) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  const isStudent = path.startsWith("/api/student/");
  const isAdminPath = path.startsWith("/api/admin/");
  const isPublic = ["/api/classes", "/api/enroll", "/api/waiver"].includes(path);

  if (!isStudent && !isAdminPath && !isPublic) return null;

  try {
    if (!env.DB_chainsaw) throw new HttpError(503, "Database unavailable");
    await ensureSchema(env.DB_chainsaw);

    if (isPublic) return await publicRoutes(request, env, path, method);
    if (isStudent) return await studentRoutes(request, env, path, method);

    const auth = await adminAuthRoutes(request, env, path, method);
    if (auth) return auth;

    if (!OWNED.has(path.split("/")[3])) return null;
    if (!(await isAdmin(request, env))) throw new HttpError(401, "Sign in required");

    const result = await adminRoutes(request, env, path, method);
    if (result === null) throw new HttpError(404, "Not Found");
    return result instanceof Response ? result : reply(result);
  } catch (error) {
    if (error instanceof HttpError) return reply({ success: false, error: error.message }, error.status);
    console.error("Academy API:", error);
    return reply({ success: false, error: "Something went wrong. Please try again." }, 500);
  }
}
