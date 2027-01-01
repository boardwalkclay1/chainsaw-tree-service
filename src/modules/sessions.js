import { first, run, newId, HttpError } from "./academy-db.js";

const ITERATIONS = 100000; // Workers' PBKDF2 ceiling
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const MAX_ATTEMPTS = 10;
const WINDOW_SECONDS = 15 * 60;

const COOKIES = { admin: "cc_admin", student: "cc_student", team: "cc_team" };

const DEFAULT_ADMIN = { username: "chainsaw", password: "clay" };

const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");

export async function hashPassword(password, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: ITERATIONS },
    key, 256
  );
  return { hash: hex(bits), salt };
}

export async function verifyPassword(password, row) {
  if (!row?.password_hash) return false;
  const { hash } = await hashPassword(password, row.salt);
  let diff = hash.length ^ row.password_hash.length;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ row.password_hash.charCodeAt(i);
  return diff === 0;
}

const sha256 = async value => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

export async function ensureAdmin(db) {
  if (await first(db, "SELECT id FROM ac_admin WHERE id = 1")) return;
  const { hash, salt } = await hashPassword(DEFAULT_ADMIN.password);
  await run(db,
    "INSERT OR IGNORE INTO ac_admin (id, username, password_hash, salt, is_default) VALUES (1, ?, ?, ?, 1)",
    DEFAULT_ADMIN.username, hash, salt);
}

export async function throttle(db, key) {
  const seconds = Math.floor(Date.now() / 1000);
  const row = await first(db, `
    INSERT INTO ac_login_attempts (key, count, window_start) VALUES (?1, 1, ?2)
    ON CONFLICT(key) DO UPDATE SET
      count = CASE WHEN window_start < ?2 - ${WINDOW_SECONDS} THEN 1 ELSE count + 1 END,
      window_start = CASE WHEN window_start < ?2 - ${WINDOW_SECONDS} THEN ?2 ELSE window_start END
    RETURNING count`, key, seconds);
  if (row.count > MAX_ATTEMPTS) throw new HttpError(429, "Too many attempts. Try again in 15 minutes.");
}

export const clearThrottle = (db, key) => run(db, "DELETE FROM ac_login_attempts WHERE key = ?", key);

function cookie(request, name, value, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${name}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

function readCookie(request, name) {
  const match = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match?.[1] || null;
}

export async function createSession(db, request, kind, subjectId) {
  const token = `${newId()}${newId()}`.replace(/-/g, "");
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  await run(db, "INSERT INTO ac_sessions (token_hash, kind, subject_id, expires_at) VALUES (?, ?, ?, ?)",
    await sha256(token), kind, String(subjectId), expires);
  return cookie(request, COOKIES[kind], token, SESSION_SECONDS);
}

export async function getSession(db, request, kind) {
  const token = readCookie(request, COOKIES[kind]);
  if (!token) return null;
  return first(db, "SELECT * FROM ac_sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?",
    await sha256(token), kind, Math.floor(Date.now() / 1000));
}

export async function destroySession(db, request, kind) {
  const token = readCookie(request, COOKIES[kind]);
  if (token) await run(db, "DELETE FROM ac_sessions WHERE token_hash = ?", await sha256(token));
  return cookie(request, COOKIES[kind], "", 0);
}

export const destroyAllSessions = (db, kind, subjectId) =>
  run(db, "DELETE FROM ac_sessions WHERE kind = ? AND subject_id = ?", kind, String(subjectId));
