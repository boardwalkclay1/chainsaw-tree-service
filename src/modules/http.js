/* Shared request helpers for the team, video and assistant APIs. */

import { HttpError } from "./academy-db.js";

export function reply(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }
  });
}

/* Requiring a JSON content type blocks cross-site form posts. */
export async function body(request) {
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
    throw new HttpError(415, "JSON required");
  }
  const data = await request.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "Invalid request body");
  return data;
}

export function text(value, field, { max = 500, optional = false } = {}) {
  const clean = value == null ? "" : String(value).trim();
  if (!clean && !optional) throw new HttpError(400, `${field} is required`);
  if (clean.length > max) throw new HttpError(400, `${field} is too long`);
  return clean;
}

export function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw new HttpError(400, `Invalid ${field}`);
  return value;
}

export function amount(value, field) {
  const number = Number(value || 0);
  if (!Number.isFinite(number) || number < 0) throw new HttpError(400, `Invalid ${field}`);
  return Math.round(number * 100) / 100;
}

export function errorReply(error) {
  if (error instanceof HttpError) return reply({ success: false, error: error.message }, error.status);
  console.error("API error:", error);
  return reply({ success: false, error: "Something went wrong. Please try again." }, 500);
}
