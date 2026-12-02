/*
=================================================
CALENDAR MODULE
Chainsaw Clay Academy + Business Calendar
=================================================
*/

export async function getEvents(env) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM events
        ORDER BY start_date ASC,
                 start_time ASC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
GET EVENT
=================================================
*/

export async function getEvent(
  env,
  eventId
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM events
      WHERE id = ?
    `)
    .bind(eventId)
    .first();

}

/*
=================================================
CREATE EVENT
=================================================
*/

export async function createEvent(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO events (

        id,

        title,
        description,
        short_description,

        type,
        status,

        level_required,

        location,
        address,

        instructor_id,
        sales_person_id,

        created_by,

        start_date,
        end_date,

        start_time,
        end_time,

        recurring,
        recurring_type,
        recurring_day,

        visibility,

        max_seats,

        registration_deadline,

        image_url,

        details_page,

        color,

        created_at

      )
      VALUES (

        ?, ?, ?, ?,

        ?, ?,

        ?,

        ?, ?,

        ?, ?,

        ?,

        ?, ?,

        ?, ?,

        ?, ?, ?,

        ?,

        ?,

        ?,

        ?,

        ?,

        ?,

        ?

      )
    `)
    .bind(

      id,

      data.title,
      data.description || "",
      data.short_description || "",

      data.type || "academy",
      data.status || "active",

      data.level_required || null,

      data.location || "",
      data.address || "",

      data.instructor_id || null,
      data.sales_person_id || null,

      data.created_by,

      data.start_date,
      data.end_date || null,

      data.start_time || null,
      data.end_time || null,

      data.recurring ? 1 : 0,

      data.recurring_type || null,

      data.recurring_day || null,

      data.visibility || "student",

      data.max_seats || 0,

      data.registration_deadline || null,

      data.image_url || null,

      data.details_page || null,

      data.color || null,

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    eventId: id

  };

}

/*
=================================================
UPDATE EVENT
=================================================
*/

export async function updateEvent(
  env,
  eventId,
  updates
) {

  const allowedFields = [

    "title",
    "description",
    "short_description",

    "status",

    "location",
    "address",

    "start_date",
    "end_date",

    "start_time",
    "end_time",

    "max_seats",

    "image_url",

    "details_page",

    "color"

  ];

  const setParts = [];

  const values = [];

  for (const field of allowedFields) {

    if (
      updates[field] !== undefined
    ) {

      setParts.push(
        `${field} = ?`
      );

      values.push(
        updates[field]
      );

    }

  }

  if (!setParts.length) {

    return {

      success: false,

      error:
        "No valid fields"

    };

  }

  values.push(
    new Date().toISOString()
  );

  setParts.push(
    "updated_at = ?"
  );

  values.push(
    eventId
  );

  await env.DB_chainsaw
    .prepare(`
      UPDATE events
      SET ${setParts.join(", ")}
      WHERE id = ?
    `)
    .bind(...values)
    .run();

  return {

    success: true

  };

}

/*
=================================================
DELETE EVENT
=================================================
*/

export async function deleteEvent(
  env,
  eventId
) {

  await env.DB_chainsaw
    .prepare(`
      DELETE FROM events
      WHERE id = ?
    `)
    .bind(eventId)
    .run();

  return {

    success: true

  };

}

/*
=================================================
UPCOMING EVENTS
=================================================
*/

export async function getUpcomingEvents(
  env,
  days = 7
) {

  const today =
    new Date();

  const future =
    new Date();

  future.setDate(
    future.getDate() + days
  );

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM events
        WHERE start_date
        BETWEEN ? AND ?
        ORDER BY start_date ASC
      `)
      .bind(

        today
          .toISOString()
          .split("T")[0],

        future
          .toISOString()
          .split("T")[0]

      )
      .all();

  return result.results || [];

}

/*
=================================================
ROLE FILTERING
=================================================
*/

export async function getRoleEvents(
  env,
  role
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM events
        WHERE visibility
        LIKE ?
        ORDER BY start_date ASC
      `)
      .bind(
        `%${role}%`
      )
      .all();

  return result.results || [];

}

/*
=================================================
REGISTER USER
=================================================
*/

export async function registerUserForEvent(
  env,
  eventId,
  userId
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO event_assignments (

        id,
        event_id,
        user_id,
        role,
        status,
        assigned_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      eventId,

      userId,

      "student",

      "registered",

      new Date().toISOString()

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
UNREGISTER USER
=================================================
*/

export async function unregisterUserFromEvent(
  env,
  eventId,
  userId
) {

  await env.DB_chainsaw
    .prepare(`
      DELETE
      FROM event_assignments
      WHERE event_id = ?
      AND user_id = ?
    `)
    .bind(
      eventId,
      userId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
GET EVENT PARTICIPANTS
=================================================
*/

export async function getParticipants(
  env,
  eventId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          ea.*,
          u.first_name,
          u.last_name,
          u.email
        FROM event_assignments ea
        LEFT JOIN users u
          ON ea.user_id = u.id
        WHERE ea.event_id = ?
      `)
      .bind(eventId)
      .all();

  return result.results || [];

}
