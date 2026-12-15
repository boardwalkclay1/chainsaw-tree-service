/*
=================================================
CHAINSAW CLAY
STAFF PAYROLL
=================================================
*/

import {
  api,
  list,
  text,
  render,
  heading,
  field,
  wire,
  run,
  money
} from "./core.js";

/*
=================================================
LOAD PAYROLL
=================================================
*/

export async function loadPayroll() {

  const [rows, payday] =
    await Promise.all([
      api("/staff/payroll"),
      api("/staff/next-payday")
    ]);

  const records = list(rows);

  const latest = records[0] || {};

  text(
    "estimatedPay",
    money(latest.net_pay ?? 0)
  );

  text(
    "regularHours",
    Number(
      latest.regular_hours || 0
    ).toFixed(1)
  );

  text(
    "overtimeHours",
    Number(
      latest.overtime_hours || 0
    ).toFixed(1)
  );

  text(
    "nextPayday",
    payday?.start_date || "Not scheduled"
  );

  render(
    "payrollList",
    records,
    (card, row) => {

      heading(
        card,
        row.pay_period_end || "Pay Record"
      );

      field(
        card,
        "Regular Hours",
        row.regular_hours
      );

      field(
        card,
        "Overtime Hours",
        row.overtime_hours
      );

      field(
        card,
        "Net Pay",
        money(row.net_pay)
      );

    }
  );

  return records;
}

/*
=================================================
REFRESH PAYROLL
=================================================
*/

wire(
  "refreshPayroll",
  () => run(
    "payrollStatus",
    loadPayroll
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "payrollStatus",
  loadPayroll
);
