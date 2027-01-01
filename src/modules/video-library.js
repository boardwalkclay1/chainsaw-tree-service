/*
=================================================
VIDEO LIBRARY
Bulk uploads go to R2 in parts. Every viewer only
gets the videos their account is allowed to see.
=================================================
*/

import { ensureSchema, all, first, run, now, newId, HttpError } from "./academy-db.js";
import { getSession } from "./sessions.js";
import { teamUser } from "./team.js";
import { reply, body, text, oneOf, errorReply } from "./http.js";

export const AUDIENCES = ["private", "public", "students", "course", "staff", "sales"];
const PART_SIZE = 10 * 1024 * 1024;

/* Who is asking, so the list can be filtered for them. */
async function viewer(db, request) {
  if (await getSession(db, request, "admin")) return { admin: true };
  const audiences = new Set(["public"]);
  const courses = new Set();

  const session = await getSession(db, request, "student");
  if (session) {
    const rows = await all(db, `SELECT e.course FROM ac_enrollments e JOIN ac_students s ON s.id = e.student_id
      WHERE s.id = ? AND s.status = 'active' AND e.status IN ('active', 'completed')`, session.subject_id);
    if (rows.length) audiences.add("students");
    rows.forEach(row => courses.add(row.course));
  }

  const team = await teamUser(db, request);
  if (team) {
    audiences.add("staff");
    if (team.role === "sales") audiences.add("sales");
  }
  return { audiences, courses };
}

const canSee = (who, video) => who.admin || who.audiences.has(video.audience) ||
  (video.audience === "course" && who.courses.has(video.course));

const present = video => ({
  id: video.id, title: video.title, description: video.description, category: video.category,
  course: video.course, audience: video.audience, position: video.position, size: video.size,
  createdAt: video.created_at, src: video.url || `/api/videos/${video.id}/file`
});

const ORDER = "ORDER BY category, position, created_at";

async function stream(request, env, video) {
  if (video.url) return Response.redirect(video.url, 302);
  const range = request.headers.get("Range");
  const object = await env.VIDEOS_BUCKET.get(video.r2_key, range ? { range: request.headers } : undefined);
  if (!object) throw new HttpError(404, "Video file not found");

  const headers = new Headers({
    "Content-Type": video.mime || "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": video.audience === "public" ? "public, max-age=3600" : "private, no-store",
    "X-Content-Type-Options": "nosniff",
    ETag: object.httpEtag
  });
  if (range && object.range) {
    const offset = object.range.offset ?? Math.max(0, object.size - object.range.suffix);
    const length = object.range.length ?? object.size - offset;
    headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
    headers.set("Content-Length", String(length));
    return new Response(object.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(object.size));
  return new Response(object.body, { headers });
}

async function publicRoutes(request, env, db, path) {
  const who = await viewer(db, request);
  const match = path.match(/^\/api\/videos\/([^/]+)\/file$/);
  if (match) {
    const video = await first(db, "SELECT * FROM ac_videos WHERE id = ? AND upload_id IS NULL", match[1]);
    if (!video || !canSee(who, video)) throw new HttpError(404, "Video not found");
    return stream(request, env, video);
  }
  if (path !== "/api/videos") throw new HttpError(404, "Not Found");
  const videos = await all(db, `SELECT * FROM ac_videos WHERE upload_id IS NULL ${ORDER}`);
  return reply(videos.filter(video => canSee(who, video)).map(present));
}

const details = (data, current = {}) => {
  const next = { ...current, ...data };
  return [
    text(next.title, "Title", { max: 200 }),
    text(next.description, "Description", { max: 2000, optional: true }),
    text(next.category, "Folder", { max: 80, optional: true }),
    text(next.course, "Course", { max: 40, optional: true }),
    oneOf(next.audience || "private", AUDIENCES, "audience"),
    Math.trunc(Number(next.position) || 0)
  ];
};

const save = (db, id, data, current) => run(db, `UPDATE ac_videos SET title = ?, description = ?, category = ?,
  course = ?, audience = ?, position = ? WHERE id = ?`, ...details(data, current), id);

async function remove(env, db, video) {
  if (video.r2_key) {
    if (video.upload_id) {
      await env.VIDEOS_BUCKET.resumeMultipartUpload(video.r2_key, video.upload_id).abort().catch(() => {});
    }
    await env.VIDEOS_BUCKET.delete(video.r2_key);
  }
  await run(db, "DELETE FROM ac_videos WHERE id = ?", video.id);
}

async function find(db, id) {
  const video = await first(db, "SELECT * FROM ac_videos WHERE id = ?", id);
  if (!video) throw new HttpError(404, "Video not found");
  return video;
}

async function startUpload(env, db, data) {
  const filename = text(data.filename, "File name", { max: 250 });
  const mime = text(data.type, "File type", { max: 80 });
  const size = Number(data.size);
  if (!mime.startsWith("video/")) throw new HttpError(400, `${filename} is not a video`);
  if (!Number.isFinite(size) || size <= 0) throw new HttpError(400, `${filename} is empty`);

  const values = details({ title: filename.replace(/\.[^.]+$/, ""), ...data });
  const id = newId();
  const key = `library/${id}/${filename.replace(/[^\w.-]+/g, "_")}`;
  const upload = await env.VIDEOS_BUCKET.createMultipartUpload(key, { httpMetadata: { contentType: mime } });
  await run(db, `INSERT INTO ac_videos (id, title, description, category, course, audience, position,
    r2_key, mime, size, upload_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, ...values, key, mime, size, upload.uploadId, now());
  return { success: true, id, partSize: PART_SIZE };
}

async function adminRoutes(request, env, db, path, method) {
  const [, , , , id, action] = path.split("/");

  if (!id && method === "GET") {
    const videos = await all(db, `SELECT * FROM ac_videos ${ORDER}`);
    return reply(videos.map(video => ({ ...present(video), uploading: Boolean(video.upload_id) })));
  }

  if (!id && method === "POST") return reply(await startUpload(env, db, await body(request)));

  /* change or delete many at once */
  if (!id && method === "PATCH") {
    const { ids, remove: deleting, ...changes } = await body(request);
    if (!Array.isArray(ids) || !ids.length || ids.length > 200) throw new HttpError(400, "Select some videos first");
    const allowed = Object.fromEntries(Object.entries(changes)
      .filter(([key]) => ["audience", "category", "course"].includes(key)));
    for (const videoId of ids) {
      const video = await find(db, String(videoId));
      if (deleting) await remove(env, db, video);
      else await save(db, video.id, allowed, video);
    }
    return reply({ success: true, count: ids.length });
  }

  const video = await find(db, id);

  if (action === "part" && method === "PUT") {
    const number = Number(new URL(request.url).searchParams.get("n"));
    if (!video.upload_id || !Number.isInteger(number) || number < 1 || number > 10000) {
      throw new HttpError(400, "Invalid upload part");
    }
    const bytes = await request.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > PART_SIZE) throw new HttpError(413, "Invalid part size");
    const part = await env.VIDEOS_BUCKET.resumeMultipartUpload(video.r2_key, video.upload_id).uploadPart(number, bytes);
    return reply({ partNumber: part.partNumber, etag: part.etag });
  }

  if (action === "complete" && method === "POST") {
    const { parts } = await body(request);
    if (!video.upload_id || !Array.isArray(parts) || !parts.length) throw new HttpError(400, "Nothing to finish");
    await env.VIDEOS_BUCKET.resumeMultipartUpload(video.r2_key, video.upload_id).complete(parts);
    await run(db, "UPDATE ac_videos SET upload_id = NULL WHERE id = ?", video.id);
    return reply({ success: true });
  }

  if (!action && method === "PATCH") {
    await save(db, video.id, await body(request), video);
    return reply({ success: true });
  }

  if (!action && method === "DELETE") {
    await remove(env, db, video);
    return reply({ success: true });
  }

  throw new HttpError(404, "Not Found");
}

/* Returns null when the request belongs to another handler. */
export async function handleVideoApi(request, env) {
  const path = new URL(request.url).pathname;
  const isAdminPath = path === "/api/admin/videos" || path.startsWith("/api/admin/videos/");
  const isViewer = path === "/api/videos" || path.startsWith("/api/videos/");
  if (!isAdminPath && !isViewer) return null;

  try {
    const db = env.DB_chainsaw;
    await ensureSchema(db);
    if (isViewer) return await publicRoutes(request, env, db, path);
    if (!(await getSession(db, request, "admin"))) throw new HttpError(401, "Sign in required");
    return await adminRoutes(request, env, db, path, request.method);
  } catch (error) {
    return errorReply(error);
  }
}
