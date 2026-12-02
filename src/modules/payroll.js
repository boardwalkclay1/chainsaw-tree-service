/*
=================================================
PAYROLL MODULE
=================================================
*/

/*
=================================================
GET PAYROLL RECORDS
=================================================
*/

export async function getPayroll(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM payroll
        ORDER BY pay_period_end DESC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
GET USER PAYROLL
=================================================
*/

export async function getUserPayroll(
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
GENERATE PAYROLL
=================================================
*/

export async function generatePayroll(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO payroll (

        id,

        user_id,

        pay_period_start,
        pay_period_end,

        regular_hours,
        overtime_hours,

        hourly_rate,
        overtime_rate,

        bonuses,
        deductions,

        gross_pay,
        net_pay,

        payroll_status,

        created_at

      )
      VALUES (

        ?, ?, ?, ?,

        ?, ?,

        ?, ?,

        ?, ?,

        ?, ?,

        ?, ?

      )
    `)
    .bind(

      id,

      data.user_id,

      data.pay_period_start,
      data.pay_period_end,

      data.regular_hours || 0,
      data.overtime_hours || 0,

      data.hourly_rate || 0,
      data.overtime_rate || 0,

      data.bonuses || 0,
      data.deductions || 0,

      data.gross_pay || 0,
      data.net_pay || 0,

      "pending",

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    payrollId: id

  };

}

/*
=================================================
MARK PAID
=================================================
*/

export async function markPayrollPaid(
  env,
  payrollId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE payroll
      SET

        payroll_status = 'paid',

        paid_date = ?

      WHERE id = ?
    `)
    .bind(
      new Date().toISOString(),
      payrollId
    )
    .run();

  return {

    success: true

  };

}

/*
=================================================
EMPLOYEE HOURS
=================================================
*/

export async function calculateHours(
  env,
  userId,
  startDate,
  endDate
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(total_hours)
          AS total
        FROM time_entries
        WHERE user_id = ?
        AND date_worked >= ?
        AND date_worked <= ?
      `)
      .bind(
        userId,
        startDate,
        endDate
      )
      .first();

  return result?.total || 0;

}

/*
=================================================
OVERTIME CALCULATION
=================================================
*/

export function calculateOvertime(
  hours
) {

  if (hours <= 40) {

    return {

      regular: hours,

      overtime: 0

    };

  }

  return {

    regular: 40,

    overtime:
      hours - 40

  };

}

/*
=================================================
CALCULATE GROSS PAY
=================================================
*/

export function calculateGrossPay({

  regularHours,

  overtimeHours,

  hourlyRate,

  overtimeRate,

  bonus = 0

}) {

  const regularPay =

    regularHours *
    hourlyRate;

  const overtimePay =

    overtimeHours *
    overtimeRate;

  return Number(

    (
      regularPay +
      overtimePay +
      bonus
    ).toFixed(2)

  );

}

/*
=================================================
CALCULATE NET PAY
=================================================
*/

export function calculateNetPay({

  grossPay,

  deductions = 0

}) {

  return Number(

    (
      grossPay -
      deductions
    ).toFixed(2)

  );

}

/*
=================================================
PENDING PAYROLL
=================================================
*/

export async function getPendingPayroll(
  env
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM payroll
        WHERE payroll_status = 'pending'
        ORDER BY pay_period_end ASC
      `)
      .all();

  return result.results || [];

}

/*
=================================================
PAYROLL DASHBOARD
=================================================
*/

export async function getPayrollDashboard(
  env
) {

  const pending =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          COUNT(*) as total
        FROM payroll
        WHERE payroll_status = 'pending'
      `)
      .first();

  const paid =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          COUNT(*) as total
        FROM payroll
        WHERE payroll_status = 'paid'
      `)
      .first();

  const payrollValue =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(net_pay)
          AS total
        FROM payroll
      `)
      .first();

  return {

    pending:
      pending?.total || 0,

    paid:
      paid?.total || 0,

    totalPayroll:
      payrollValue?.total || 0

  };

}

/*
=================================================
SALES COMMISSIONS
=================================================
*/

export async function getCommissionPayroll(
  env,
  salespersonId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT
          SUM(commission_amount)
          AS total
        FROM leads
        WHERE salesperson_id = ?
        AND commission_paid = 0
        AND status = 'won'
      `)
      .bind(salespersonId)
      .first();

  return result?.total || 0;

}
