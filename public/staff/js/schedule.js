/*
=================================================
CHAINSAW CLAY
STAFF SCHEDULE
=================================================
*/

import {
  api,
  list,
  render,
  heading,
  field,
  wire,
  run
} from "./core.js";

/*
=================================================
LOAD STAFF SCHEDULE
=================================================
*/

export async function loadSchedule() {

  const events = list(
    await api("/staff/schedule")
  );

  render(
    "scheduleList",
    events,
    (card, event) => {

      heading(
        card,
        event.title
      );

      field(
        card,
        "Date",
        event.start_date
      );

      field(
        card,
        "Type",
        event.type
      );

      field(
        card,
        "Details",
        event.short_description ||
        event.description
      );

    }
  );

  return events;
}

/*
=================================================
REFRESH SCHEDULE
=================================================
*/

wire(
  "refreshSchedule",
  () => run(
    "scheduleStatus",
    loadSchedule
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "scheduleStatus",
  loadSchedule
);
