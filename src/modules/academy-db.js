/*
  Tables are created on first use so a deploy needs no manual migration.
  CREATE IF NOT EXISTS leaves any table that already exists untouched.
*/

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ac_admin (
    id INTEGER PRIMARY KEY CHECK (id = 1), username TEXT NOT NULL,
    password_hash TEXT NOT NULL, salt TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS ac_sessions (
    token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, subject_id TEXT NOT NULL, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_login_attempts (
    key TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_students (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, phone TEXT,
    emergency_contact TEXT, experience TEXT, level TEXT NOT NULL DEFAULT 'Beginner', notes TEXT,
    password_hash TEXT, salt TEXT, status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_waivers (
    id TEXT PRIMARY KEY, email TEXT NOT NULL, type TEXT NOT NULL, data TEXT NOT NULL,
    signature TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_enrollments (
    id TEXT PRIMARY KEY, student_id TEXT NOT NULL, course TEXT NOT NULL, program TEXT,
    status TEXT NOT NULL DEFAULT 'requested', preferred_date TEXT, notes TEXT, created_at TEXT NOT NULL,
    UNIQUE (student_id, course))`,
  `CREATE TABLE IF NOT EXISTS ac_classes (
    id TEXT PRIMARY KEY, course TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, time TEXT,
    location TEXT, capacity INTEGER NOT NULL DEFAULT 6, price_cents INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_bookings (
    id TEXT PRIMARY KEY, class_id TEXT NOT NULL, student_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked', attendance TEXT, created_at TEXT NOT NULL,
    UNIQUE (class_id, student_id))`,
  `CREATE TABLE IF NOT EXISTS ac_progress (
    student_id TEXT NOT NULL, course TEXT NOT NULL, kind TEXT NOT NULL, item TEXT NOT NULL,
    completed_at TEXT NOT NULL, PRIMARY KEY (student_id, course, kind, item))`,
  `CREATE TABLE IF NOT EXISTS ac_quiz_results (
    id TEXT PRIMARY KEY, student_id TEXT NOT NULL, course TEXT NOT NULL, item TEXT NOT NULL,
    score INTEGER NOT NULL, max_score INTEGER NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_certificates (
    id TEXT PRIMARY KEY, student_id TEXT NOT NULL, course TEXT NOT NULL, issued_at TEXT NOT NULL,
    UNIQUE (student_id, course))`,
  `CREATE TABLE IF NOT EXISTS ac_messages (
    id TEXT PRIMARY KEY, student_id TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_payments (
    id TEXT PRIMARY KEY, student_id TEXT, payer TEXT NOT NULL, amount_cents INTEGER NOT NULL,
    method TEXT, note TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ac_settings (key TEXT PRIMARY KEY, value TEXT)`,

  /* public form tables written by forms-worker.js */
  `CREATE TABLE IF NOT EXISTS estimate_requests (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, address TEXT, service TEXT,
    description TEXT, status TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS academy_applications (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, city TEXT, state TEXT,
    experience_level TEXT, training_interest TEXT, goals TEXT, status TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS woodwork_commissions (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, project_type TEXT, budget TEXT,
    project_description TEXT, status TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS staff_applications (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, address TEXT, birth_date TEXT,
    drivers_license TEXT, cdl TEXT, years_experience TEXT, climbing_experience TEXT,
    rigging_experience TEXT, crane_experience TEXT, chainsaw_experience TEXT, desired_pay TEXT,
    available_start_date TEXT, work_history TEXT, why_hire TEXT, status TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS sales_applications (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, address TEXT, city TEXT, state TEXT,
    experience_years TEXT, industry_experience TEXT, sales_history TEXT, largest_sale TEXT,
    desired_pay TEXT, available_start_date TEXT, why_hire TEXT, status TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS new_hire_packets (
    id TEXT PRIMARY KEY, full_name TEXT, email TEXT, phone TEXT, address TEXT, emergency_contact TEXT,
    emergency_phone TEXT, hire_date TEXT, payment_method TEXT, zelle_email TEXT, cash_app TEXT,
    venmo TEXT, shirt_size TEXT, boot_size TEXT, submitted_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, reference_id TEXT, message TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT, title TEXT, message TEXT, notification_type TEXT,
    related_id TEXT, related_type TEXT, is_read INTEGER DEFAULT 0, action_url TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT, stars INTEGER, text TEXT)`,
  `CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY, salesperson_id TEXT, client_name TEXT, client_phone TEXT, client_email TEXT,
    client_address TEXT, service_requested TEXT, lead_source TEXT, notes TEXT, status TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, title TEXT, description TEXT, short_description TEXT, type TEXT, status TEXT,
    level_required TEXT, location TEXT, address TEXT, instructor_id TEXT, sales_person_id TEXT,
    created_by TEXT, start_date TEXT, end_date TEXT, start_time TEXT, end_time TEXT, recurring INTEGER,
    recurring_type TEXT, recurring_day TEXT, visibility TEXT, max_seats INTEGER,
    registration_deadline TEXT, image_url TEXT, details_page TEXT, color TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS staff_users (
    id TEXT PRIMARY KEY, name TEXT, email TEXT, phone TEXT, role TEXT, status TEXT, address TEXT)`,
  `CREATE TABLE IF NOT EXISTS event_assignments (event_id TEXT, user_id TEXT)`
];

const ready = new WeakMap();

export function ensureSchema(db) {
  if (!ready.has(db)) {
    const pending = db.batch(SCHEMA.map(sql => db.prepare(sql))).catch(error => {
      ready.delete(db);
      throw error;
    });
    ready.set(db, pending);
  }
  return ready.get(db);
}

export async function all(db, sql, ...params) {
  const result = await db.prepare(sql).bind(...params).all();
  return result.results || [];
}

export const first = (db, sql, ...params) => db.prepare(sql).bind(...params).first();
export const run = (db, sql, ...params) => db.prepare(sql).bind(...params).run();
export const now = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
