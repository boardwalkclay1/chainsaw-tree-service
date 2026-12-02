/*
=================================================
CHAINSAW CLAY
ADMIN CALENDAR ENGINE
=================================================
*/

export class CalendarAdmin {

  constructor(core) {

    this.core = core;

  }

  /*
  =================================================
  ACADEMY CLASS
  =================================================
  */

  createClass({

    title,

    description,

    date,

    startTime,

    endTime,

    instructor,

    level,

    seats

  }) {

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title,

      description,

      shortDescription:
        `${level} Class`,

      type:
        "academy",

      startDate:
        date,

      startTime,

      endTime,

      maxSeats:
        seats,

      instructor,

      visibility: [

        "student",
        "instructor",
        "admin"

      ]

    });

  }

  /*
  =================================================
  JOB ASSIGNMENT
  =================================================
  */

  createJob({

    title,

    address,

    crew,

    date,

    description

  }) {

    const job =

      this.core.createEvent({

        id:
          crypto.randomUUID(),

        title,

        description,

        type:
          "job",

        location:
          address,

        startDate:
          date,

        visibility: [

          "employee",
          "admin"

        ]

      });

    job.crew = crew;

    return job;

  }

  /*
  =================================================
  SALES ESTIMATE
  =================================================
  */

  createEstimate({

    salesperson,

    clientName,

    phone,

    address,

    service,

    date

  }) {

    const estimate =

      this.core.createEvent({

        id:
          crypto.randomUUID(),

        title:
          `Estimate: ${clientName}`,

        description:
          service,

        type:
          "estimate",

        startDate:
          date,

        location:
          address,

        visibility: [

          "sales",
          "admin"

        ]

      });

    estimate.salesperson =
      salesperson;

    estimate.clientName =
      clientName;

    estimate.phone =
      phone;

    estimate.status =
      "scheduled";

    estimate.quoteAmount =
      0;

    estimate.commission =
      0;

    estimate.commissionPaid =
      false;

    return estimate;

  }

  /*
  =================================================
  MARK ESTIMATE WON
  =================================================
  */

  markEstimateWon(

    estimateId,

    jobAmount

  ) {

    const event =

      this.core.getEvent(
        estimateId
      );

    if (!event) {

      return false;

    }

    event.status =
      "won";

    event.quoteAmount =
      jobAmount;

    event.commission =
      jobAmount * 0.10;

    return event;

  }

  /*
  =================================================
  MARK ESTIMATE LOST
  =================================================
  */

  markEstimateLost(

    estimateId

  ) {

    const event =
      this.core.getEvent(
        estimateId
      );

    if (!event) {

      return false;

    }

    event.status =
      "lost";

    return true;

  }

  /*
  =================================================
  MARK COMMISSION PAID
  =================================================
  */

  markCommissionPaid(

    estimateId,

    datePaid

  ) {

    const event =

      this.core.getEvent(
        estimateId
      );

    if (!event) {

      return false;

    }

    event.commissionPaid =
      true;

    event.datePaid =
      datePaid;

    return true;

  }

  /*
  =================================================
  WEEKLY RECURRING CLASS
  =================================================
  */

  createWeeklyClass({

    title,

    description,

    weekday,

    level,

    seats

  }) {

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title,

      description,

      recurring:
        true,

      recurringType:
        "weekly",

      weekday,

      level,

      maxSeats:
        seats,

      visibility: [

        "student",
        "instructor",
        "admin"

      ],

      type:
        "academy"

    });

  }

  /*
  =================================================
  MONTHLY EVENT
  =================================================
  */

  createMonthlyEvent({

    title,

    description,

    day

  }) {

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title,

      description,

      recurring:
        true,

      recurringType:
        "monthly",

      recurringDay:
        day,

      type:
        "meeting",

      visibility: [

        "admin"

      ]

    });

  }

  /*
  =================================================
  ANNOUNCEMENT
  =================================================
  */

  createAnnouncement({

    title,

    message,

    visibility

  }) {

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title,

      description:
        message,

      type:
        "announcement",

      visibility

    });

  }

  /*
  =================================================
  PAYDAY
  =================================================
  */

  createPayday(

    date

  ) {

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title:
        "Payday",

      type:
        "payday",

      startDate:
        date,

      visibility: [

        "employee",
        "sales",
        "admin"

      ]

    });

  }

}
