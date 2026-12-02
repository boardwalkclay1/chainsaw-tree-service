/*
=================================================
SALES MODULE
=================================================
*/

/*
=================================================
GET ALL LEADS
=================================================
*/

export async function getLeads(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM leads
        ORDER BY created_at DESC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
GET SINGLE LEAD
=================================================
*/

export async function getLead(
  env,
  leadId
) {

  return await env.DB_chainsaw
    .prepare(`
      SELECT *
      FROM leads
      WHERE id = ?
    `)
    .bind(leadId)
    .first();

}

/*
=================================================
CREATE LEAD
=================================================
*/

export async function createLead(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO leads (

        id,

        salesperson_id,

        client_name,
        client_phone,
        client_email,
        client_address,

        service_requested,

        lead_source,

        notes,

        status,

        created_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?,

        ?,

        ?,

        ?,

        ?,

        ?

      )
    `)
    .bind(

      id,

      data.salesperson_id,

      data.client_name,

      data.client_phone,

      data.client_email,

      data.client_address,

      data.service_requested,

      data.lead_source || null,

      data.notes || "",

      "new",

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    leadId: id

  };

}

/*
=================================================
UPDATE LEAD
=================================================
*/

export async function updateLead(
  env,
  leadId,
  updates
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE leads
      SET

        notes = ?,

        service_requested = ?,

        client_phone = ?,

        client_email = ?

      WHERE id = ?
    `)
    .bind(

      updates.notes,

      updates.service_requested,

      updates.client_phone,

      updates.client_email,

      leadId

    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
SCHEDULE ESTIMATE
=================================================
*/

export async function assignEstimateDate(
  env,
  leadId,
  estimateDate
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE leads
      SET
        estimate_date = ?,
        status = 'scheduled'
      WHERE id = ?
    `)
    .bind(
      estimateDate,
      leadId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
MARK WON
=================================================
*/

export async function markLeadWon(
  env,
  leadId,
  amount
) {

  const commission =
    Number(amount) * 0.10;

  await env.DB_chainsaw
    .prepare(`
      UPDATE leads
      SET

        status = 'won',

        quote_amount = ?,

        commission_amount = ?

      WHERE id = ?
    `)
    .bind(
      amount,
      commission,
      leadId
    )
    .run();

  return {

    success: true,

    commission

  };

}

/*
=================================================
MARK LOST
=================================================
*/

export async function markLeadLost(
  env,
  leadId,
  reason
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE leads
      SET

        status = 'lost',

        loss_reason = ?

      WHERE id = ?
    `)
    .bind(
      reason,
      leadId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
MARK COMMISSION PAID
=================================================
*/

export async function markCommissionPaid(
  env,
  leadId
) {

  const now =
    new Date().toISOString();

  await env.DB_chainsaw
    .prepare(`
      UPDATE leads
      SET

        commission_paid = 1,

        commission_paid_date = ?

      WHERE id = ?
    `)
    .bind(
      now,
      leadId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
PENDING COMMISSIONS
=================================================
*/

export async function getPendingCommissions(
  env,
  salespersonId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(commission_amount)
          as total
        FROM leads
        WHERE salesperson_id = ?
        AND commission_paid = 0
        AND status = 'won'
      `)
      .bind(
        salespersonId
      )
      .first();

  return result?.total || 0;

}

/*
=================================================
PAID COMMISSIONS
=================================================
*/

export async function getPaidCommissions(
  env,
  salespersonId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(commission_amount)
          as total
        FROM leads
        WHERE salesperson_id = ?
        AND commission_paid = 1
      `)
      .bind(
        salespersonId
      )
      .first();

  return result?.total || 0;

}

/*
=================================================
REVENUE
=================================================
*/

export async function getRevenue(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(quote_amount)
          as total
        FROM leads
        WHERE status = 'won'
      `)
      .first();

  return result?.total || 0;

}

/*
=================================================
CONVERSION RATE
=================================================
*/

export async function getConversionRate(
  env
) {

  const won =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM leads
        WHERE status = 'won'
      `)
      .first();

  const lost =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM leads
        WHERE status = 'lost'
      `)
      .first();

  const total =
    (won?.total || 0)
    +
    (lost?.total || 0);

  if (!total) {

    return 0;

  }

  return Number(

    (
      (
        won.total /
        total
      ) * 100
    ).toFixed(1)

  );

}

/*
=================================================
SALESPERSON DASHBOARD
=================================================
*/

export async function getSalesDashboard(
  env,
  salespersonId
) {

  const pending =
    await getPendingCommissions(
      env,
      salespersonId
    );

  const paid =
    await getPaidCommissions(
      env,
      salespersonId
    );

  const leads =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM leads
        WHERE salesperson_id = ?
      `)
      .bind(
        salespersonId
      )
      .first();

  return {

    leads:
      leads?.total || 0,

    pendingCommission:
      pending,

    paidCommission:
      paid

  };

}
