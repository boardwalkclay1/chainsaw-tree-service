/*
=================================================
STUDENT PROGRESS MODULE
=================================================
*/

/*
=================================================
GET PROGRESS
=================================================
*/

export async function getProgress(
  env,
  userId
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM student_progress
      WHERE user_id = ?
    `)
    .bind(userId)
    .first();

}

/*
=================================================
CREATE PROGRESS RECORD
=================================================
*/

export async function createProgress(
  env,
  userId
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO student_progress (

        id,

        user_id,

        current_level,

        updated_at

      )
      VALUES (

        ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      userId,

      "beginner",

      new Date().toISOString()

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
UPDATE LEVEL
=================================================
*/

export async function updateLevel(
  env,
  userId,
  level
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        current_level = ?,

        updated_at = ?

      WHERE user_id = ?
    `)
    .bind(

      level,

      new Date().toISOString(),

      userId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
UPDATE PROGRESS CATEGORY
=================================================
*/

export async function updateSkillProgress(
  env,
  userId,
  updates
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        throwline_progress = ?,

        climbing_progress = ?,

        rigging_progress = ?,

        chainsaw_progress = ?,

        safety_progress = ?,

        business_progress = ? ,

        overall_progress = ? ,

        updated_at = ?

      WHERE user_id = ?
    `)
    .bind(

      updates.throwline_progress || 0,

      updates.climbing_progress || 0,

      updates.rigging_progress || 0,

      updates.chainsaw_progress || 0,

      updates.safety_progress || 0,

      updates.business_progress || 0,

      updates.overall_progress || 0,

      new Date().toISOString(),

      userId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
INSTRUCTOR NOTES
=================================================
*/

export async function saveInstructorNotes(
  env,
  userId,
  notes
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        instructor_notes = ?,

        updated_at = ?

      WHERE user_id = ?
    `)
    .bind(

      notes,

      new Date().toISOString(),

      userId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
COMPLETE COURSE
=================================================
*/

export async function completeCourse(
  env,
  userId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        completed_courses =
        completed_courses + 1,

        updated_at = ?

      WHERE user_id = ?
    `)
    .bind(

      new Date().toISOString(),

      userId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
ADD TRAINING HOURS
=================================================
*/

export async function addTrainingHours(
  env,
  userId,
  hours
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        completed_hours =
        completed_hours + ?,

        updated_at = ?

      WHERE user_id = ?
    `)
    .bind(

      hours,

      new Date().toISOString(),

      userId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
CERTIFICATE COUNT
=================================================
*/

export async function refreshCertificates(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM certificates
        WHERE user_id = ?
      `)
      .bind(userId)
      .first();

  const count =
    result?.total || 0;

  await env.DB_chainsaw
    .prepare(`
      UPDATE student_progress
      SET

        certificates_earned = ?

      WHERE user_id = ?
    `)
    .bind(
      count,
      userId
    )
    .run();

  return count;

}

/*
=================================================
ROADMAP
=================================================
*/

export function getRoadmap(
  level
) {

  return {

    beginner: [

      "Throwline",
      "Gear & Safety",
      "Basic Climbing"

    ],

    intermediate: [

      "Advanced Climbing",
      "Canopy Flow",
      "Rigging Basics"

    ],

    advanced: [

      "Master Rigging",
      "Heavy Wood",
      "Production Climbing"

    ],

    master: [

      "Business Systems",
      "Crew Leadership",
      "Instructor Path"

    ]

  }[
    level
  ] || [];

}

/*
=================================================
RECOMMENDATIONS
=================================================
*/

export function getRecommendations(
  level
) {

  switch (
    level
  ) {

    case "beginner":

      return [

        "Intermediate Climbing",

        "Throwline Mastery",

        "Gear & Safety"

      ];

    case "intermediate":

      return [

        "Advanced Rigging",

        "Speedline Systems",

        "Canopy Flow"

      ];

    case "advanced":

      return [

        "Master Rigging",

        "Lumberjacking",

        "Industry Survival"

      ];

    case "master":

      return [

        "Instructor Program",

        "Crew Leadership",

        "Business Systems"

      ];

    default:

      return [];

  }

}

/*
=================================================
DASHBOARD DATA
=================================================
*/

export async function getDashboardData(
  env,
  userId
) {

  const progress =
    await getProgress(
      env,
      userId
    );

  const roadmap =
    getRoadmap(
      progress?.current_level
    );

  const recommendations =
    getRecommendations(
      progress?.current_level
    );

  return {

    progress,

    roadmap,

    recommendations

  };

}
