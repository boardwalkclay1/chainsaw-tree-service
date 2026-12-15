/*
=================================================
CHAINSAW CLAY
STAFF TIME CLOCK
=================================================
*/

import {
  api,
  post,
  list,
  el,
  text,
  render,
  heading,
  field,
  wire,
  run
} from "./core.js";

let active = null;

/*
=================================================
LOAD TIME CLOCK
=================================================
*/

export async function loadTimeClock() {

  const [shift, entries, hours] =
    await Promise.all([
      api("/staff/active-shift"),
      api("/staff/time-entries"),
      api("/staff/hours")
    ]);

  active =
    shift?.shift ??
    (shift?.id ? shift : null);

  const rows = list(entries);

  text(
    "shiftStatus",
    active ? "Clocked In" : "Not Clocked In"
  );

  text(
    "clockInTime",
    active?.clock_in || "--"
  );

  text("clockOutTime", "--");

  text(
    "weeklyHours",
    Number(hours.weekly_hours || 0).toFixed(1)
  );

  text(
    "totalHours",
    Number(hours.total_hours || 0).toFixed(1)
  );

  render(
    "timeEntryList",
    rows,
    (card, row) => {

      heading(card, row.date_worked);

      field(
        card,
        "Clock In",
        row.clock_in
      );

      field(
        card,
        "Clock Out",
        row.clock_out || "Active"
      );

      field(
        card,
        "Hours",
        row.total_hours ?? "Pending"
      );

    }
  );

  if (el("clockInBtn")) {
    el("clockInBtn").disabled = !!active;
  }

  if (el("clockOutBtn")) {
    el("clockOutBtn").disabled = !active;
  }

  if (el("startBreakBtn")) {
    el("startBreakBtn").disabled = !active;
  }

  if (el("endBreakBtn")) {
    el("endBreakBtn").disabled = !active;
  }

  return {
    active,
    entries: rows,
    hours
  };
}

/*
=================================================
CLOCK ACTIONS
=================================================
*/

async function action(path, body = {}) {

  await post(path, body);

  await loadTimeClock();
}

/*
=================================================
CLOCK IN
=================================================
*/

wire(
  "clockInBtn",
  () => run(
    "clockStatus",
    () => action("/staff/clock-in")
  )
);

/*
=================================================
CLOCK OUT
=================================================
*/

wire(
  "clockOutBtn",
  () => run(
    "clockStatus",
    () => action(
      "/staff/clock-out",
      {
        entryId: active?.id
      }
    )
  )
);

/*
=================================================
START BREAK
=================================================
*/

wire(
  "startBreakBtn",
  () => run(
    "clockStatus",
    () => action(
      "/staff/break-start",
      {
        entryId: active?.id
      }
    )
  )
);

/*
=================================================
END BREAK
=================================================
*/

wire(
  "endBreakBtn",
  () => run(
    "clockStatus",
    () => action(
      "/staff/break-end",
      {
        entryId: active?.id
      }
    )
  )
);

/*
=================================================
REFRESH
=================================================
*/

wire(
  "refreshTimeClock",
  () => run(
    "clockStatus",
    loadTimeClock
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "clockStatus",
  loadTimeClock
);
