/*
=================================================
CHAINSAW CLAY
STAFF WORKER API
src/modules/staff-worker.js
=================================================
*/

import { isAdmin } from "./academy.js";
import { ensureSchema } from "./academy-db.js";
import { teamUser } from "./team.js";

/*
=================================================
RESPONSE HELPERS
=================================================
*/

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function error(message, status = 400) {
  return json({
    success: false,
    error: message
  }, status);
}

async function getRows(statement) {
  const result = await statement.all();
  return result.results || [];
}

async function getBody(request) {
  let data;

  try {
    data = await request.json();
  } catch {
    throw new Error("Invalid JSON");
  }

  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid request body");
  }

  return data;
}

function required(value, field, max = 2000) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > max
  ) {
    throw new Error(`Invalid ${field}`);
  }

  return value.trim();
}

function decodeBase64Url(value) {
  const normalized = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = normalized.padEnd(
    Math.ceil(normalized.length / 4) * 4,
    "="
  );

  return Uint8Array.from(
    atob(padded),
    character => character.charCodeAt(0)
  );
}

function decodeJWTPart(value) {
  return JSON.parse(
    new TextDecoder().decode(
      decodeBase64Url(value)
    )
  );
}

/*
=================================================
STAFF AUTHENTICATION
=================================================
*/

export async function authenticate(request, env) {
  await ensureSchema(env.DB_chainsaw);
  const member = await teamUser(env.DB_chainsaw, request);
  if (member) {
    return member;
  }

  const token = request.headers.get(
    "Cf-Access-Jwt-Assertion"
  );

  if (
    !token ||
    !env.ACCESS_TEAM_DOMAIN ||
    !env.ACCESS_AUD
  ) {
    return null;
  }

  const parts = token.split(".");

  if (parts.length !== 3) {
    return null;
  }

  let header;
  let payload;

  try {
    header = decodeJWTPart(parts[0]);
    payload = decodeJWTPart(parts[1]);
  } catch {
    return null;
  }

  if (
    header.alg !== "RS256" ||
    !header.kid
  ) {
    return null;
  }

  const domain = env.ACCESS_TEAM_DOMAIN
    .replace(/\/$/, "");

  if (!domain.startsWith("https://")) {
    return null;
  }

  const issuer = `${domain}/cdn-cgi/access`;

  const validAudience = Array.isArray(payload.aud)
    ? payload.aud.includes(env.ACCESS_AUD)
    : payload.aud === env.ACCESS_AUD;

  const now = Math.floor(Date.now() / 1000);

  if (
    payload.iss !== issuer ||
    !validAudience ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= now ||
    !Number.isFinite(payload.iat) ||
    payload.iat > now + 60 ||
    !payload.email
  ) {
    return null;
  }

  const response = await fetch(
    `${domain}/cdn-cgi/access/certs`
  );

  if (!response.ok) {
    return null;
  }

  const certificates = await response.json();

  const jwk = (certificates.keys || []).find(
    key =>
      key.kid === header.kid &&
      key.kty === "RSA"
  );

  if (!jwk) {
    return null;
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256"
    },
    false,
    ["verify"]
  );

  const verified = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(
      `${parts[0]}.${parts[1]}`
    )
  );

  if (!verified) {
    return null;
  }

  return env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM staff_users
      WHERE LOWER(email) = LOWER(?)
      AND status = 'active'
    `)
    .bind(payload.email)
    .first();
}

/*
=================================================
STAFF DATA HELPERS
=================================================
*/

async function getActiveShift(db, userId) {
  return db.prepare(`
    SELECT *
    FROM time_entries
    WHERE user_id = ?
    AND clock_out IS NULL
    ORDER BY created_at DESC
    LIMIT 1
  `)
    .bind(userId)
    .first();
}

async function getOwnEntry(db, entryId, userId) {
  return db.prepare(`
    SELECT *
    FROM time_entries
    WHERE id = ?
    AND user_id = ?
  `)
    .bind(entryId, userId)
    .first();
}

async function getStaffJobs(db, userId) {
  return getRows(
    db.prepare(`
      SELECT e.*
      FROM events e
      JOIN event_assignments a
        ON a.event_id = e.id
      WHERE a.user_id = ?
      AND e.type = 'job'
      ORDER BY e.start_date ASC
    `).bind(userId)
  );
}

async function getStaffSchedule(db, userId) {
  return getRows(
    db.prepare(`
      SELECT DISTINCT e.*
      FROM events e
      JOIN event_assignments a
        ON a.event_id = e.id
      WHERE a.user_id = ?
      ORDER BY e.start_date ASC
    `).bind(userId)
  );
}

async function getStaffPayroll(db, userId) {
  return getRows(
    db.prepare(`
      SELECT *
      FROM payroll
      WHERE user_id = ?
      ORDER BY pay_period_end DESC
    `).bind(userId)
  );
}

async function getStaffEquipment(db, userId) {
  return getRows(
    db.prepare(`
      SELECT *
      FROM equipment
      WHERE assigned_to = ?
    `).bind(userId)
  );
}

/*
=================================================
MAIN STAFF API
=================================================
*/

export async function handleStaffApi(request, env) {
  const url = new URL(request.url);

  const path = url.pathname;
  const method = request.method;
  const db = env.DB_chainsaw;

  if (!db) {
    return error("Database unavailable", 503);
  }

  /*
  ================================================
  AUTHENTICATE
  ================================================
  */

  let user;

  try {
    /* a crew sign-in wins on crew routes; admin screens ask for the admin identity */
    const asAdmin = path.startsWith("/api/admin/") || url.searchParams.get("as") === "admin";
    const member = asAdmin ? null : await authenticate(request, env);
    user = member || (await isAdmin(request, env)
      ? { id: "admin", name: "Admin", email: "", role: "admin", status: "active" }
      : asAdmin ? await authenticate(request, env) : null);
  } catch (authError) {
    console.error("Staff authentication:", authError);

    return error(
      "Authentication unavailable",
      503
    );
  }

  if (!user) {
    return error("Sign in required", 401);
  }

  /*
  ================================================
  ADMIN PERMISSIONS
  ================================================
  */

  if (
    path.startsWith("/api/admin/") &&
    user.role !== "admin"
  ) {
    return error(
      "Admin permission required",
      403
    );
  }

  try {

    /*
    =========================================
    STAFF PROFILE
    =========================================
    */

    if (
      path === "/api/staff/profile" &&
      method === "GET"
    ) {
      return json({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        status: user.status
      });
    }

    /*
    =========================================
    UPDATE STAFF PROFILE
    =========================================
    */

    if (
      path === "/api/staff/profile" &&
      method === "PATCH"
    ) {
      const data = await getBody(request);

      const email = required(
        data.email,
        "email",
        254
      );

      if (
        email.toLowerCase() !==
        user.email.toLowerCase()
      ) {
        return error(
          "Email changes require administrator verification"
        );
      }

      const phone = String(
        data.phone || ""
      ).slice(0, 60);

      const address = String(
        data.address || ""
      ).slice(0, 500);

      await db.prepare(`
        UPDATE staff_users
        SET phone = ?,
            address = ?
        WHERE id = ?
      `)
        .bind(phone, address, user.id)
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    STAFF JOBS
    =========================================
    */

    if (
      path === "/api/staff/jobs" &&
      method === "GET"
    ) {
      return json(
        await getStaffJobs(db, user.id)
      );
    }

    /*
    =========================================
    STAFF SCHEDULE
    =========================================
    */

    if (
      path === "/api/staff/schedule" &&
      method === "GET"
    ) {
      return json(
        await getStaffSchedule(db, user.id)
      );
    }

    /*
    =========================================
    STAFF EQUIPMENT
    =========================================
    */

    if (
      path === "/api/staff/equipment" &&
      method === "GET"
    ) {
      return json(
        await getStaffEquipment(db, user.id)
      );
    }

    /*
    =========================================
    EQUIPMENT ISSUE REPORT
    =========================================
    */

    if (
      path === "/api/staff/equipment-reports" &&
      method === "POST"
    ) {
      const data = await getBody(request);

      const equipmentId = required(
        data.equipment_id,
        "equipment",
        100
      );

      const issueType = required(
        data.issue_type,
        "issue type",
        30
      );

      const description = required(
        data.description,
        "description",
        2000
      );

      const assigned = await db.prepare(`
        SELECT id
        FROM equipment
        WHERE id = ?
        AND assigned_to = ?
      `)
        .bind(equipmentId, user.id)
        .first();

      if (!assigned) {
        return error(
          "Equipment not assigned to you",
          403
        );
      }

      await db.prepare(`
        INSERT INTO staff_equipment_reports (
          id,
          user_id,
          equipment_id,
          issue_type,
          description,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `)
        .bind(
          crypto.randomUUID(),
          user.id,
          equipmentId,
          issueType,
          description,
          new Date().toISOString()
        )
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    STAFF PAYROLL
    =========================================
    */

    if (
      path === "/api/staff/payroll" &&
      method === "GET"
    ) {
      return json(
        await getStaffPayroll(db, user.id)
      );
    }

    /*
    =========================================
    NEXT PAYDAY
    =========================================
    */

    if (
      path === "/api/staff/next-payday" &&
      method === "GET"
    ) {
      const payday = await db.prepare(`
        SELECT *
        FROM events
        WHERE type = 'payday'
        AND start_date >= date('now')
        ORDER BY start_date ASC
        LIMIT 1
      `).first();

      return json(payday);
    }

    /*
    =========================================
    STAFF NOTIFICATIONS
    =========================================
    */

    if (
      path === "/api/staff/notifications" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT *
            FROM staff_notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 100
          `).bind(user.id)
        )
      );
    }

    /*
    =========================================
    MARK ALL NOTIFICATIONS READ
    =========================================
    */

    if (
      path === "/api/staff/notifications/read-all" &&
      method === "POST"
    ) {
      await db.prepare(`
        UPDATE staff_notifications
        SET is_read = 1
        WHERE user_id = ?
      `)
        .bind(user.id)
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    MARK NOTIFICATION READ
    =========================================
    */

    const readMatch = path.match(
      /^\/api\/staff\/notifications\/([^/]+)\/read$/
    );

    if (
      readMatch &&
      method === "POST"
    ) {
      const notificationId = decodeURIComponent(
        readMatch[1]
      );

      await db.prepare(`
        UPDATE staff_notifications
        SET is_read = 1
        WHERE id = ?
        AND user_id = ?
      `)
        .bind(notificationId, user.id)
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    ACTIVE SHIFT
    =========================================
    */

    if (
      path === "/api/staff/active-shift" &&
      method === "GET"
    ) {
      const shift = await getActiveShift(
        db,
        user.id
      );

      return json({ shift });
    }

    /*
    =========================================
    TIME ENTRY HISTORY
    =========================================
    */

    if (
      path === "/api/staff/time-entries" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT *
            FROM time_entries
            WHERE user_id = ?
            ORDER BY date_worked DESC,
                     clock_in DESC
            LIMIT 100
          `).bind(user.id)
        )
      );
    }

    /*
    =========================================
    EMPLOYEE HOURS
    =========================================
    */

    if (
      path === "/api/staff/hours" &&
      method === "GET"
    ) {
      const total = await db.prepare(`
        SELECT COALESCE(
          SUM(total_hours), 0
        ) AS hours
        FROM time_entries
        WHERE user_id = ?
      `)
        .bind(user.id)
        .first();

      const weekly = await db.prepare(`
        SELECT COALESCE(
          SUM(total_hours), 0
        ) AS hours
        FROM time_entries
        WHERE user_id = ?
        AND date_worked >= date('now', '-6 days')
      `)
        .bind(user.id)
        .first();

      return json({
        total_hours: total.hours,
        weekly_hours: weekly.hours
      });
    }

    /*
    =========================================
    CLOCK IN
    =========================================
    */

    if (
      path === "/api/staff/clock-in" &&
      method === "POST"
    ) {
      const existing = await getActiveShift(
        db,
        user.id
      );

      if (existing) {
        return error("Already clocked in", 409);
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      await db.prepare(`
        INSERT INTO time_entries (
          id,
          user_id,
          date_worked,
          clock_in,
          created_at
        )
        VALUES (?, ?, ?, ?, ?)
      `)
        .bind(
          id,
          user.id,
          now.slice(0, 10),
          now,
          now
        )
        .run();

      return json({
        success: true,
        timeEntryId: id
      });
    }

    /*
    =========================================
    CLOCK OUT
    =========================================
    */

    if (
      path === "/api/staff/clock-out" &&
      method === "POST"
    ) {
      const data = await getBody(request);

      const entryId = required(
        data.entryId,
        "entryId",
        100
      );

      const entry = await getOwnEntry(
        db,
        entryId,
        user.id
      );

      if (!entry || entry.clock_out) {
        return error("No active shift", 409);
      }

      const now = new Date().toISOString();

      const elapsed = (
        Date.parse(now) -
        Date.parse(entry.clock_in)
      ) / 3600000;

      if (!Number.isFinite(elapsed) || elapsed < 0) {
        return error("Invalid shift timestamps");
      }

      const hours = Number(
        elapsed.toFixed(3)
      );

      const result = await db.prepare(`
        UPDATE time_entries
        SET clock_out = ?,
            total_hours = ?
        WHERE id = ?
        AND user_id = ?
        AND clock_out IS NULL
      `)
        .bind(
          now,
          hours,
          entryId,
          user.id
        )
        .run();

      if (!result.meta?.changes) {
        return error("Shift already closed", 409);
      }

      return json({
        success: true,
        total_hours: hours
      });
    }

    /*
    =========================================
    BREAK START / END
    =========================================
    */

    if (
      method === "POST" &&
      (
        path === "/api/staff/break-start" ||
        path === "/api/staff/break-end"
      )
    ) {
      const data = await getBody(request);

      const entryId = required(
        data.entryId,
        "entryId",
        100
      );

      const entry = await getOwnEntry(
        db,
        entryId,
        user.id
      );

      if (!entry || entry.clock_out) {
        return error("No active shift", 409);
      }

      const label = path.endsWith("break-start")
        ? "BREAK_START"
        : "BREAK_END";

      const notes = String(entry.notes || "");

      const starts = (
        notes.match(/BREAK_START:/g) || []
      ).length;

      const ends = (
        notes.match(/BREAK_END:/g) || []
      ).length;

      if (label === "BREAK_START" && starts > ends) {
        return error("Break already started", 409);
      }

      if (label === "BREAK_END" && starts <= ends) {
        return error("No active break", 409);
      }

      const note =
        `\n${label}:${new Date().toISOString()}`;

      await db.prepare(`
        UPDATE time_entries
        SET notes = COALESCE(notes, '') || ?
        WHERE id = ?
        AND user_id = ?
        AND clock_out IS NULL
      `)
        .bind(note, entryId, user.id)
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    MESSAGE RECIPIENTS
    =========================================
    */

    if (
      path === "/api/staff/message-recipients" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT id, name
            FROM staff_users
            WHERE status = 'active'
            AND id <> ?
            ORDER BY name
          `).bind(user.id)
        ).then(people => user.id === "admin"
          ? people
          : [{ id: "admin", name: "Clay (Admin)" }, ...people])
      );
    }

    /*
    =========================================
    STAFF MESSAGES
    =========================================
    */

    if (
      path === "/api/staff/messages" &&
      method === "GET"
    ) {
      const folder =
        url.searchParams.get("folder") === "sent"
          ? "sent"
          : "inbox";

      const column = folder === "sent"
        ? "sender_id"
        : "recipient_id";

      return json(
        await getRows(
          db.prepare(`
            SELECT *
            FROM staff_messages
            WHERE ${column} = ?
            ORDER BY created_at DESC
            LIMIT 100
          `).bind(user.id)
        )
      );
    }

    /*
    =========================================
    SEND MESSAGE
    =========================================
    */

    if (
      path === "/api/staff/messages" &&
      method === "POST"
    ) {
      const data = await getBody(request);

      const recipient = required(
        data.recipient_id,
        "recipient",
        100
      );

      const subject = required(
        data.subject,
        "subject",
        150
      );

      const message = required(
        data.body,
        "message",
        5000
      );

      const target = recipient === "admin" || await db.prepare(`
        SELECT id
        FROM staff_users
        WHERE id = ?
        AND status = 'active'
      `)
        .bind(recipient)
        .first();

      if (!target) {
        return error("Recipient not found", 404);
      }

      await db.prepare(`
        INSERT INTO staff_messages (
          id,
          sender_id,
          recipient_id,
          subject,
          body,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `)
        .bind(
          crypto.randomUUID(),
          user.id,
          recipient,
          subject,
          message,
          new Date().toISOString()
        )
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    ADMIN STAFF DIRECTORY
    =========================================
    */

    if (
      path === "/api/admin/staff" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT
              id,
              name,
              email,
              phone,
              role,
              status,
              address
            FROM staff_users
            ORDER BY name
          `)
        )
      );
    }

    /*
    =========================================
    ADMIN JOBS
    =========================================
    */

    if (
      path === "/api/admin/jobs" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT
              e.*,
              a.user_id,
              u.name AS staff_name
            FROM events e
            LEFT JOIN event_assignments a
              ON a.event_id = e.id
            LEFT JOIN staff_users u
              ON u.id = a.user_id
            WHERE e.type = 'job'
            ORDER BY e.start_date ASC
          `)
        )
      );
    }

    /*
    =========================================
    ADMIN TIME ENTRIES
    =========================================
    */

    if (
      path === "/api/admin/time-entries" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT
              t.*,
              u.name AS staff_name
            FROM time_entries t
            LEFT JOIN staff_users u
              ON u.id = t.user_id
            ORDER BY t.date_worked DESC
            LIMIT 300
          `)
        )
      );
    }

    /*
    =========================================
    ADMIN PAYROLL
    =========================================
    */

    if (
      path === "/api/admin/payroll" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT
              p.*,
              u.name AS staff_name
            FROM payroll p
            LEFT JOIN staff_users u
              ON u.id = p.user_id
            ORDER BY p.pay_period_end DESC
            LIMIT 300
          `)
        )
      );
    }

    /*
    =========================================
    ADMIN NOTIFICATIONS
    =========================================
    */

    if (
      path === "/api/admin/notifications" &&
      method === "GET"
    ) {
      return json(
        await getRows(
          db.prepare(`
            SELECT *
            FROM staff_notifications
            ORDER BY created_at DESC
            LIMIT 300
          `)
        )
      );
    }

    /*
    =========================================
    SEND ADMIN NOTIFICATION
    =========================================
    */

    if (
      path === "/api/admin/notifications" &&
      method === "POST"
    ) {
      const data = await getBody(request);

      const userId = required(
        data.user_id,
        "recipient",
        100
      );

      const title = required(
        data.title,
        "title",
        150
      );

      const message = required(
        data.message,
        "message",
        2000
      );

      const target = await db.prepare(`
        SELECT id
        FROM staff_users
        WHERE id = ?
        AND status = 'active'
      `)
        .bind(userId)
        .first();

      if (!target) {
        return error("Staff member not found", 404);
      }

      await db.prepare(`
        INSERT INTO staff_notifications (
          id,
          user_id,
          title,
          message,
          is_read,
          created_at
        )
        VALUES (?, ?, ?, ?, 0, ?)
      `)
        .bind(
          crypto.randomUUID(),
          userId,
          title,
          message,
          new Date().toISOString()
        )
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    ADMIN JOB ASSIGNMENTS
    =========================================
    */

    if (
      path === "/api/admin/job-assignments" &&
      method === "POST"
    ) {
      const data = await getBody(request);

      const eventId = required(
        data.event_id,
        "event",
        100
      );

      const userId = required(
        data.user_id,
        "staff member",
        100
      );

      const job = await db.prepare(`
        SELECT id
        FROM events
        WHERE id = ?
        AND type = 'job'
      `)
        .bind(eventId)
        .first();

      if (!job) {
        return error("Job not found", 404);
      }

      const staff = await db.prepare(`
        SELECT id
        FROM staff_users
        WHERE id = ?
        AND status = 'active'
      `)
        .bind(userId)
        .first();

      if (!staff) {
        return error("Staff member not found", 404);
      }

      await db.prepare(`
        INSERT INTO event_assignments (
          event_id,
          user_id
        )
        SELECT ?, ?
        WHERE NOT EXISTS (
          SELECT 1
          FROM event_assignments
          WHERE event_id = ?
          AND user_id = ?
        )
      `)
        .bind(
          eventId,
          userId,
          eventId,
          userId
        )
        .run();

      return json({ success: true });
    }

    /*
    =========================================
    NOT FOUND
    =========================================
    */

    return error("Not Found", 404);

  } catch (err) {
    console.error("Staff Worker Error:", err);

    if (err.message?.startsWith("Invalid ")) {
      return error(err.message, 400);
    }

    return error(
      "Staff service error. Check Worker logs and D1 schema.",
      500
    );
  }
}
