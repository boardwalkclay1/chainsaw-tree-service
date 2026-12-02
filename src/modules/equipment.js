/*
=================================================
EQUIPMENT MODULE
=================================================
*/

/*
=================================================
GET ALL EQUIPMENT
=================================================
*/

export async function getEquipment(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM equipment
        ORDER BY equipment_name ASC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
GET SINGLE EQUIPMENT
=================================================
*/

export async function getEquipmentItem(
  env,
  equipmentId
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM equipment
      WHERE id = ?
    `)
    .bind(equipmentId)
    .first();

}

/*
=================================================
CREATE EQUIPMENT
=================================================
*/

export async function createEquipment(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO equipment (

        id,

        equipment_name,
        equipment_type,

        serial_number,

        manufacturer,

        purchase_date,

        purchase_cost,

        inspection_due,

        status,

        location,

        notes,

        created_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      data.equipment_name,

      data.equipment_type,

      data.serial_number || null,

      data.manufacturer || null,

      data.purchase_date || null,

      data.purchase_cost || 0,

      data.inspection_due || null,

      data.status || "active",

      data.location || null,

      data.notes || "",

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    equipmentId: id

  };

}

/*
=================================================
ASSIGN EQUIPMENT
=================================================
*/

export async function assignEquipment(
  env,
  equipmentId,
  userId
) {

  const assignmentId =
    crypto.randomUUID();

  const now =
    new Date().toISOString();

  await env.DB_chainsaw
    .prepare(`
      UPDATE equipment
      SET

        assigned_to = ?,

        assigned_date = ?

      WHERE id = ?
    `)
    .bind(

      userId,

      now,

      equipmentId

    )
    .run();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO equipment_assignments (

        id,

        equipment_id,

        user_id,

        assigned_at

      )
      VALUES (

        ?, ?, ?, ?

      )
    `)
    .bind(

      assignmentId,

      equipmentId,

      userId,

      now

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
RETURN EQUIPMENT
=================================================
*/

export async function returnEquipment(
  env,
  equipmentId
) {

  const now =
    new Date().toISOString();

  await env.DB_chainsaw
    .prepare(`
      UPDATE equipment
      SET

        assigned_to = NULL,

        assigned_date = NULL

      WHERE id = ?
    `)
    .bind(equipmentId)
    .run();

  await env.DB_chainsaw
    .prepare(`
      UPDATE equipment_assignments
      SET returned_at = ?
      WHERE equipment_id = ?
      AND returned_at IS NULL
    `)
    .bind(
      now,
      equipmentId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
USER EQUIPMENT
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

/*
=================================================
INSPECTION DUE
=================================================
*/

export async function getInspectionDue(
  env,
  days = 30
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM equipment
        WHERE

          inspection_due IS NOT NULL

        AND

          inspection_due <=

          date(
            'now',
            '+' || ? || ' day'
          )

      `)
      .bind(days)
      .all();

  return result.results || [];

}

/*
=================================================
UPDATE INSPECTION
=================================================
*/

export async function updateInspection(
  env,
  equipmentId,
  nextInspection
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE equipment
      SET inspection_due = ?
      WHERE id = ?
    `)
    .bind(
      nextInspection,
      equipmentId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
MAINTENANCE
=================================================
*/

export async function addMaintenanceNote(
  env,
  equipmentId,
  note
) {

  const item =
    await getEquipmentItem(
      env,
      equipmentId
    );

  const existing =

    item?.notes || "";

  const updated =
    existing +
    "\n\n" +
    new Date()
      .toISOString() +
    "\n" +
    note;

  await env.DB_chainsaw
    .prepare(`
      UPDATE equipment
      SET notes = ?
      WHERE id = ?
    `)
    .bind(
      updated,
      equipmentId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
EQUIPMENT HISTORY
=================================================
*/

export async function getHistory(
  env,
  equipmentId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM equipment_assignments
        WHERE equipment_id = ?
        ORDER BY assigned_at DESC
      `)
      .bind(equipmentId)
      .all();

  return result.results || [];

}

/*
=================================================
EQUIPMENT DASHBOARD
=================================================
*/

export async function getEquipmentDashboard(
  env
) {

  const active =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM equipment
        WHERE status = 'active'
      `)
      .first();

  const assigned =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM equipment
        WHERE assigned_to IS NOT NULL
      `)
      .first();

  const inspections =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM equipment
        WHERE inspection_due <=
        date('now','+30 day')
      `)
      .first();

  return {

    active:
      active?.total || 0,

    assigned:
      assigned?.total || 0,

    inspectionsDue:
      inspections?.total || 0

  };

}
