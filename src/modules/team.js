/*
=================================================
STAFF AND SALES
Logins, hiring, the sales pipeline, pay and equipment.
=================================================
*/

import { ensureSchema, all, first, run, now, newId, HttpError } from "./academy-db.js";
import {
  hashPassword, verifyPassword, throttle, clearThrottle,
  createSession, getSession, destroySession, destroyAllSessions
} from "./sessions.js";
import { reply, body, text, oneOf, amount, errorReply } from "./http.js";

export const COMMISSION_RATE = 0.10;
export const LEAD_STATUSES = ["new", "contacted", "scheduled", "quoted", "won", "lost"];
const ROLES = ["staff", "sales"];

/* The signed-in staff or sales member, or null. Deactivated people lose access at once. */
export async function teamUser(db, request) {
  const session = await getSession(db, request, "team");
  return session
    ? first(db, "SELECT * FROM staff_users WHERE id = ? AND status = 'active'", session.subject_id)
    : null;
}

const profile = user => ({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role });

function password(value) {
  const clean = String(value || "");
  if (clean.length < 8 || clean.length > 200) throw new HttpError(400, "Password must be at least 8 characters");
  return clean;
}

async function setPassword(db, userId, value) {
  const { hash, salt } = await hashPassword(value);
  await run(db, "INSERT OR REPLACE INTO ac_team_logins (user_id, password_hash, salt) VALUES (?, ?, ?)", userId, hash, salt);
  await destroyAllSessions(db, "team", userId);
}

async function temporaryPassword(db, userId) {
  const value = newId().replace(/-/g, "").slice(0, 10);
  await setPassword(db, userId, value);
  return value;
}

const notifyAdmin = (db, title, message, relatedId) => run(db, `INSERT INTO notifications
  (id, user_id, title, message, notification_type, related_id, related_type, is_read, action_url, created_at)
  VALUES (?, 'admin', ?, ?, 'sales', ?, 'lead', 0, '', ?)`, newId(), title, message, relatedId, now());

const notifyTeam = (db, userId, title, message) => run(db,
  "INSERT INTO staff_notifications (id, user_id, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)",
  newId(), userId, title, message, now());

async function member(db, id) {
  const user = await first(db, "SELECT * FROM staff_users WHERE id = ?", id);
  if (!user) throw new HttpError(404, "Team member not found");
  return user;
}

/*
=================================================
SIGN IN
=================================================
*/

async function authRoutes(request, db, path, method) {
  if (path === "/api/team/login" && method === "POST") {
    const data = await body(request);
    const email = text(data.email, "Email", { max: 254 }).toLowerCase();
    const key = `team:${request.headers.get("CF-Connecting-IP") || "local"}:${email}`;
    await throttle(db, key);
    const user = await first(db, `SELECT u.*, l.password_hash, l.salt FROM staff_users u
      JOIN ac_team_logins l ON l.user_id = u.id WHERE LOWER(u.email) = ? AND u.status = 'active'`, email);
    if (!(await verifyPassword(String(data.password || ""), user))) throw new HttpError(401, "Wrong email or password");
    await clearThrottle(db, key);
    return reply({ success: true, role: user.role }, 200,
      { "Set-Cookie": await createSession(db, request, "team", user.id) });
  }

  if (path === "/api/team/logout" && method === "POST") {
    return reply({ success: true }, 200, { "Set-Cookie": await destroySession(db, request, "team") });
  }

  const user = await teamUser(db, request);
  if (!user) throw new HttpError(401, "Sign in required");

  if (path === "/api/team/me" && method === "GET") return reply(profile(user));

  if (path === "/api/team/password" && method === "POST") {
    const data = await body(request);
    const login = await first(db, "SELECT * FROM ac_team_logins WHERE user_id = ?", user.id);
    if (!(await verifyPassword(String(data.current || ""), login))) throw new HttpError(403, "Current password is wrong");
    await setPassword(db, user.id, password(data.password));
    return reply({ success: true }, 200, { "Set-Cookie": await createSession(db, request, "team", user.id) });
  }

  throw new HttpError(404, "Not Found");
}

/*
=================================================
SALES PIPELINE
A salesperson only ever sees and changes their own leads.
=================================================
*/

const LEADS = `SELECT l.*, u.name AS salesperson_name FROM leads l
  LEFT JOIN staff_users u ON u.id = l.salesperson_id`;

async function createLead(db, data, salespersonId, source) {
  const id = newId();
  await run(db, `INSERT INTO leads (id, salesperson_id, client_name, client_phone, client_email,
    client_address, service_requested, lead_source, notes, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    id, salespersonId,
    text(data.client_name, "Client name", { max: 120 }),
    text(data.client_phone, "Phone", { max: 40, optional: true }),
    text(data.client_email, "Email", { max: 254, optional: true }),
    text(data.client_address, "Address", { optional: true }),
    text(data.service_requested, "Service", { optional: true }),
    source,
    text(data.notes, "Notes", { max: 4000, optional: true }), now());
  return id;
}

async function updateLead(db, lead, data) {
  const next = { ...lead, ...data };
  const status = oneOf(next.status || "new", LEAD_STATUSES, "status");
  const quote = amount(next.quote_amount, "quote");
  if (status === "won" && !quote) throw new HttpError(400, "Enter the sale amount before marking a lead won");

  /* a paid commission is final */
  if (lead.commission_paid && (status !== "won" || quote !== lead.quote_amount)) {
    throw new HttpError(409, "Commission was already paid on this sale");
  }
  const commission = lead.commission_paid ? lead.commission_amount
    : status === "won" ? amount(quote * COMMISSION_RATE, "commission") : 0;

  await run(db, `UPDATE leads SET status = ?, quote_amount = ?, commission_amount = ?, client_phone = ?,
    client_email = ?, client_address = ?, service_requested = ?, notes = ?, follow_up_date = ?,
    estimate_date = ?, loss_reason = ? WHERE id = ?`,
    status, quote, commission,
    text(next.client_phone, "Phone", { max: 40, optional: true }),
    text(next.client_email, "Email", { max: 254, optional: true }),
    text(next.client_address, "Address", { optional: true }),
    text(next.service_requested, "Service", { optional: true }),
    text(next.notes, "Notes", { max: 4000, optional: true }),
    text(next.follow_up_date, "Follow up date", { max: 10, optional: true }),
    text(next.estimate_date, "Appointment date", { max: 10, optional: true }),
    text(next.loss_reason, "Reason", { optional: true }), lead.id);

  if (status === "won" && lead.status !== "won") {
    await notifyAdmin(db, "Sale Won", `${lead.client_name}: $${quote.toFixed(2)}`, lead.id);
  }
}

async function salesRoutes(request, db, path, method) {
  const user = await teamUser(db, request);
  if (!user) throw new HttpError(401, "Sign in required");
  if (user.role !== "sales") throw new HttpError(403, "Sales access only");
  const [resource, id] = path.slice("/api/sales/".length).split("/");

  if (resource !== "leads") throw new HttpError(404, "Not Found");
  if (!id && method === "GET") {
    return reply(await all(db, `${LEADS} WHERE l.salesperson_id = ? ORDER BY l.created_at DESC`, user.id));
  }
  if (!id && method === "POST") {
    const leadId = await createLead(db, await body(request), user.id, "sales");
    await notifyAdmin(db, "New Sales Lead", `${user.name} added a lead.`, leadId);
    return reply({ success: true, id: leadId });
  }
  if (id && method === "PATCH") {
    const lead = await first(db, "SELECT * FROM leads WHERE id = ? AND salesperson_id = ?", id, user.id);
    if (!lead) throw new HttpError(404, "Lead not found");
    const { salesperson_id, commission_paid, ...changes } = await body(request);
    await updateLead(db, lead, changes);
    return reply({ success: true });
  }
  throw new HttpError(404, "Not Found");
}

/*
=================================================
ADMIN: HIRING, LEADS, PAY, EQUIPMENT
=================================================
*/

async function adminTeam(request, db, id, action, method) {
  if (!id && method === "GET") {
    return all(db, `SELECT u.id, u.name, u.email, u.phone, u.role, u.status,
      (SELECT COUNT(*) FROM ac_team_logins l WHERE l.user_id = u.id) AS has_login
      FROM staff_users u ORDER BY u.status, u.name`);
  }
  if (!id && method === "POST") {
    const data = await body(request);
    const email = text(data.email, "Email", { max: 254 }).toLowerCase();
    if (await first(db, "SELECT id FROM staff_users WHERE LOWER(email) = ?", email)) {
      throw new HttpError(409, "Someone with that email is already on the team");
    }
    const userId = newId();
    await run(db, "INSERT INTO staff_users (id, name, email, phone, role, status, address) VALUES (?, ?, ?, ?, ?, 'active', ?)",
      userId, text(data.name, "Name", { max: 120 }), email,
      text(data.phone, "Phone", { max: 40, optional: true }),
      oneOf(data.role, ROLES, "role"),
      text(data.address, "Address", { optional: true }));
    return { success: true, id: userId, temporaryPassword: await temporaryPassword(db, userId) };
  }
  if (id && action === "password" && method === "POST") {
    await member(db, id);
    return { success: true, temporaryPassword: await temporaryPassword(db, id) };
  }
  if (id && !action && method === "PATCH") {
    const next = { ...await member(db, id), ...await body(request) };
    await run(db, "UPDATE staff_users SET role = ?, status = ? WHERE id = ?",
      oneOf(next.role, ROLES, "role"), oneOf(next.status, ["active", "inactive"], "status"), id);
    if (next.status !== "active") await destroyAllSessions(db, "team", id);
    return { success: true };
  }
  return null;
}

async function adminLeads(request, db, id, method) {
  if (!id && method === "GET") return all(db, `${LEADS} ORDER BY l.created_at DESC LIMIT 500`);

  if (!id && method === "POST") {
    const data = await body(request);
    let lead = data;
    if (data.estimateId) {
      const estimate = await first(db, "SELECT * FROM estimate_requests WHERE id = ?", data.estimateId);
      if (!estimate) throw new HttpError(404, "Estimate not found");
      lead = {
        client_name: estimate.full_name, client_phone: estimate.phone, client_email: estimate.email,
        client_address: estimate.address, service_requested: estimate.service, notes: estimate.description
      };
      await run(db, "UPDATE estimate_requests SET status = 'converted' WHERE id = ?", data.estimateId);
    }
    const salesperson = data.salesperson_id ? await member(db, data.salesperson_id) : null;
    const leadId = await createLead(db, lead, salesperson?.id || null, data.estimateId ? "website" : "admin");
    if (salesperson) await notifyTeam(db, salesperson.id, "New lead assigned", lead.client_name);
    return { success: true, id: leadId };
  }

  if (id && method === "PATCH") {
    const lead = await first(db, "SELECT * FROM leads WHERE id = ?", id);
    if (!lead) throw new HttpError(404, "Lead not found");
    const data = await body(request);
    if (data.salesperson_id !== undefined) {
      const salesperson = data.salesperson_id ? await member(db, data.salesperson_id) : null;
      await run(db, "UPDATE leads SET salesperson_id = ? WHERE id = ?", salesperson?.id || null, id);
      if (salesperson) await notifyTeam(db, salesperson.id, "New lead assigned", lead.client_name);
    }
    if (data.commission_paid) {
      if (lead.status !== "won") throw new HttpError(409, "Only won sales earn commission");
      await run(db, "UPDATE leads SET commission_paid = 1, commission_paid_date = ? WHERE id = ?", now(), id);
    }
    const { salesperson_id, commission_paid, ...changes } = data;
    if (Object.keys(changes).length) await updateLead(db, lead, changes);
    return { success: true };
  }
  return null;
}

async function adminPay(request, db, id, method) {
  if (!id && method === "POST") {
    const data = await body(request);
    const user = await member(db, data.user_id);
    const regular = amount(data.regular_hours, "hours");
    const overtime = amount(data.overtime_hours, "overtime");
    const rate = amount(data.hourly_rate, "rate");
    const overtimeRate = amount(rate * 1.5, "rate");
    const bonuses = amount(data.bonuses, "bonus");
    const deductions = amount(data.deductions, "deductions");
    const gross = amount(regular * rate + overtime * overtimeRate + bonuses, "pay");
    await run(db, `INSERT INTO payroll (id, user_id, pay_period_start, pay_period_end, regular_hours,
      overtime_hours, hourly_rate, overtime_rate, bonuses, deductions, gross_pay, net_pay, payroll_status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
      newId(), user.id, text(data.pay_period_start, "Start date", { max: 10 }),
      text(data.pay_period_end, "End date", { max: 10 }),
      regular, overtime, rate, overtimeRate, bonuses, deductions, gross,
      amount(Math.max(0, gross - deductions), "pay"), now());
    return { success: true };
  }
  if (id && method === "PATCH") {
    const data = await body(request);
    await run(db, "UPDATE payroll SET payroll_status = ? WHERE id = ?",
      oneOf(data.payroll_status, ["pending", "paid"], "status"), id);
    return { success: true };
  }
  return null;
}

async function adminGear(request, db, id, method) {
  if (!id && method === "GET") {
    return {
      items: await all(db, `SELECT e.*, u.name AS staff_name FROM equipment e
        LEFT JOIN staff_users u ON u.id = e.assigned_to ORDER BY e.equipment_name`),
      reports: await all(db, `SELECT r.*, u.name AS staff_name, e.equipment_name FROM staff_equipment_reports r
        LEFT JOIN staff_users u ON u.id = r.user_id LEFT JOIN equipment e ON e.id = r.equipment_id
        ORDER BY r.created_at DESC LIMIT 100`)
    };
  }
  if (!id && method === "POST") {
    const data = await body(request);
    await run(db, `INSERT INTO equipment (id, equipment_name, equipment_type, serial_number, inspection_due,
      status, created_at) VALUES (?, ?, ?, ?, ?, 'available', ?)`,
      newId(), text(data.equipment_name, "Name", { max: 120 }),
      text(data.equipment_type, "Type", { max: 60, optional: true }),
      text(data.serial_number, "Serial number", { max: 80, optional: true }),
      text(data.inspection_due, "Inspection date", { max: 10, optional: true }), now());
    return { success: true };
  }
  if (id && method === "PATCH") {
    const data = await body(request);
    const holder = data.assigned_to ? (await member(db, data.assigned_to)).id : null;
    await run(db, "UPDATE equipment SET assigned_to = ?, status = ? WHERE id = ?",
      holder, holder ? "assigned" : "available", id);
    return { success: true };
  }
  return null;
}

const ADMIN = {
  team: (request, db, id, action, method) => adminTeam(request, db, id, action, method),
  leads: (request, db, id, action, method) => adminLeads(request, db, id, method),
  pay: (request, db, id, action, method) => adminPay(request, db, id, method),
  gear: (request, db, id, action, method) => adminGear(request, db, id, method)
};

/* Returns null when the request belongs to another handler. */
export async function handleTeamApi(request, env) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  const [, , scope, resource, id, action] = path.split("/");
  const isAdminRoute = scope === "admin" && Object.hasOwn(ADMIN, resource);
  if (scope !== "team" && scope !== "sales" && !isAdminRoute) return null;

  try {
    const db = env.DB_chainsaw;
    await ensureSchema(db);
    if (scope === "team") return await authRoutes(request, db, path, method);
    if (scope === "sales") return await salesRoutes(request, db, path, method);
    if (!(await getSession(db, request, "admin"))) throw new HttpError(401, "Sign in required");
    const result = await ADMIN[resource](request, db, id, action, method);
    return result === null ? reply({ success: false, error: "Not Found" }, 404) : reply(result);
  } catch (error) {
    return errorReply(error);
  }
}
