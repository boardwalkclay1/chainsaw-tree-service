/*
=================================================
CHAINSAW CLAY
STAFF JOBS
=================================================
*/

import {
  api,
  list,
  text,
  render,
  field,
  heading,
  wire,
  run
} from "./core.js";

/*
=================================================
LOAD ASSIGNED JOBS
=================================================
*/

export async function loadJobs() {

  const jobs = list(
    await api("/staff/jobs")
  );

  text(
    "jobCount",
    jobs.length
  );

  render(
    "jobList",
    jobs,
    (card, job) => {

      heading(
        card,
        job.title
      );

      field(
        card,
        "Location",
        job.location
      );

      field(
        card,
        "Date",
        job.start_date
      );

      field(
        card,
        "Description",
        job.short_description ||
        job.description
      );

    }
  );

  return jobs;
}

/*
=================================================
REFRESH JOBS
=================================================
*/

wire(
  "refreshJobs",
  () => run(
    "jobStatus",
    loadJobs
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "jobStatus",
  loadJobs
);
