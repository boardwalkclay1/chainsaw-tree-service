/*
=================================================
EMPLOYEE MODULE
=================================================
*/

/*
=================================================
CLOCK IN
=================================================
*/

export async function clockIn(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  const now =
    new Date().toISOString();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO time_entries (

        id,

        user_id,

        event_id,

        date_worked,

        clock_in,

        created_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      data.user_id,

      data.event_id || null,

      now.split("T")[0],

      now,

      now

    )
    .run();

  return {

    success: true,

    timeEntryId: id

  };

}

/*
=================================================
START BREAK
=================================================
*/

export async function startBreak(
  env,
  entryId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE time_entries
      SET notes =
        COALESCE(notes,'')
        || '\nBREAK_START:'
        || ?
      WHERE id = ?
    `)
    .bind(

      new Date().toISOString(),

      entryId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
END BREAK
=================================================
*/

export async function endBreak(
  env,
  entryId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE time_entries
      SET notes =
        COALESCE(notes,'')
        || '\nBREAK_END:'
        || ?
      WHERE id = ?
    `)
    .bind(

      new Date().toISOString(),

      entryId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
CLOCK OUT
=================================================
*/

export async function clockOut(
  env,
  entryId
) {

  const now =
    new Date().toISOString();

  await env.DB_chainsaw
    .prepare(`
      UPDATE time_entries
      SET clock_out = ?
      WHERE id = ?
    `)
    .bind(

      now,

      entryId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
GET ACTIVE SHIFT
=================================================
*/

export async function getActiveShift(
  env,
  userId
) {

  return await env.DB_chainsaw
    .prepare(`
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

/*
=================================================
ASSIGNED JOBS
=================================================
*/

export async function getAssignedJobs(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          e.*
        FROM events e
        JOIN event_assignments ea
        ON e.id = ea.event_id
        WHERE ea.user_id = ?
        AND e.type = 'job'
        ORDER BY e.start_date ASC
      `)
      .bind(userId)
      .all();

  return result.results || [];

}

/*
=================================================
TODAYS JOBS
=================================================
*/

export async function getTodaysJobs(
  env,
  userId
) {

  const today =
    new Date()
      .toISOString()
      .split("T")[0];

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          e.*
        FROM events e
        JOIN event_assignments ea
        ON e.id = ea.event_id
        WHERE ea.user_id = ?
        AND e.start_date = ?
        AND e.type = 'job'
      `)
      .bind(
        userId,
        today
      )
      .all();

  return result.results || [];

}

/*
=================================================
EMPLOYEE HOURS
=================================================
*/

export async function getHours(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(total_hours)
          AS total
        FROM time_entries
        WHERE user_id = ?
      `)
      .bind(userId)
      .first();

  return result?.total || 0;

}

/*
=================================================
WEEKLY HOURS
=================================================
*/

export async function getWeeklyHours(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(total_hours)
          AS total
        FROM time_entries
        WHERE user_id = ?
        AND date_worked >=
        date('now','-7 day')
      `)
      .bind(userId)
      .first();

  return result?.total || 0;

}

/*
=================================================
PAYROLL
=================================================
*/

export async function getPayroll(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM payroll
        WHERE user_id = ?
        ORDER BY pay_period_end DESC
      `)
      .bind(userId)
      .all();

  return result.results || [];

}

/*
=================================================
NEXT PAYDAY
=================================================
*/

export async function getNextPayday(
  env
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM events
      WHERE type = 'payday'
      AND start_date >= date('now')
      ORDER BY start_date ASC
      LIMIT 1
    `)
    .first();

}

/*
=================================================
ASSIGNED EQUIPMENT
=================================================
*/

export async function getAssignedEquipment(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM equipment
        WHERE assigned_to = ?
      `)
      .bind(userId)
      .all();

  return result.results || [];

}
