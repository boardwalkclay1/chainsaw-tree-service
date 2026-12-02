/*
=================================================
CHAINSAW CLAY
EMPLOYEE CALENDAR ENGINE
=================================================
*/

export class EmployeeCalendar {

  constructor(core) {

    this.core = core;

    this.timeEntries = [];

  }

  /*
  ================================================
  CLOCK IN
  ================================================
  */

  clockIn({

    userId,

    eventId,

    gps = null

  }) {

    const record = {

      id:
        crypto.randomUUID(),

      userId,

      eventId,

      clockIn:
        new Date()
          .toISOString(),

      breaks: [],

      clockOut:
        null,

      totalHours:
        0,

      status:
        "working",

      gpsClockIn:
        gps

    };

    this.timeEntries.push(
      record
    );

    return record;

  }

  /*
  ================================================
  BREAK START
  ================================================
  */

  startBreak(userId) {

    const active =
      this.getActiveShift(
        userId
      );

    if (!active) {

      return false;

    }

    active.breaks.push({

      start:
        new Date()
        .toISOString(),

      end:
        null

    });

    active.status =
      "break";

    return true;

  }

  /*
  ================================================
  BREAK END
  ================================================
  */

  endBreak(userId) {

    const active =
      this.getActiveShift(
        userId
      );

    if (!active) {

      return false;

    }

    const openBreak =

      active.breaks.find(

        b =>
          !b.end

      );

    if (!openBreak) {

      return false;

    }

    openBreak.end =
      new Date()
      .toISOString();

    active.status =
      "working";

    return true;

  }

  /*
  ================================================
  CLOCK OUT
  ================================================
  */

  clockOut({

    userId,

    gps = null

  }) {

    const active =
      this.getActiveShift(
        userId
      );

    if (!active) {

      return false;

    }

    active.clockOut =
      new Date()
      .toISOString();

    active.status =
      "completed";

    active.gpsClockOut =
      gps;

    active.totalHours =
      this.calculateHours(
        active
      );

    return active;

  }

  /*
  ================================================
  ACTIVE SHIFT
  ================================================
  */

  getActiveShift(
    userId
  ) {

    return this.timeEntries.find(

      entry =>

        entry.userId === userId &&

        !entry.clockOut

    );

  }

  /*
  ================================================
  HOURLY CALCULATOR
  ================================================
  */

  calculateHours(
    shift
  ) {

    const start =
      new Date(
        shift.clockIn
      );

    const end =
      new Date(
        shift.clockOut
      );

    const totalMs =
      end - start;

    let breakMs =
      0;

    shift.breaks.forEach(
      b => {

        if (
          b.start &&
          b.end
        ) {

          breakMs +=

            new Date(
              b.end
            ) -

            new Date(
              b.start
            );

        }

      }
    );

    return (

      (
        totalMs - breakMs
      )

      /

      1000

      /

      60

      /

      60

    ).toFixed(2);

  }

  /*
  ================================================
  EMPLOYEE HOURS
  ================================================
  */

  getUserHours(
    userId
  ) {

    return this.timeEntries

      .filter(

        entry =>

          entry.userId ===
          userId

      )

      .reduce(

        (
          total,
          entry
        ) =>

          total +

          parseFloat(
            entry.totalHours || 0
          ),

        0

      );

  }

  /*
  ================================================
  CURRENT WEEK
  ================================================
  */

  getWeeklyHours(
    userId
  ) {

    const weekAgo =
      new Date();

    weekAgo.setDate(
      weekAgo.getDate() - 7
    );

    return this.timeEntries

      .filter(

        entry => {

          return (

            entry.userId ===
            userId &&

            new Date(
              entry.clockIn
            ) >= weekAgo

          );

        }

      )

      .reduce(

        (
          total,
          entry
        ) =>

          total +

          parseFloat(
            entry.totalHours || 0
          ),

        0

      );

  }

  /*
  ================================================
  PAY PERIOD
  ================================================
  */

  getPayPeriodHours({

    userId,

    start,

    end

  }) {

    return this.timeEntries

      .filter(

        entry => {

          const shiftDate =

            new Date(
              entry.clockIn
            );

          return (

            entry.userId ===
            userId &&

            shiftDate >=
            new Date(start) &&

            shiftDate <=
            new Date(end)

          );

        }

      )

      .reduce(

        (
          total,
          shift
        ) =>

          total +

          parseFloat(
            shift.totalHours || 0
          ),

        0

      );

  }

  /*
  ================================================
  ESTIMATED PAY
  ================================================
  */

  getEstimatedPay({

    userId,

    hourlyRate

  }) {

    const hours =
      this.getWeeklyHours(
        userId
      );

    return (

      hours *

      hourlyRate

    ).toFixed(2);

  }

  /*
  ================================================
  ASSIGNED JOBS
  ================================================
  */

  getAssignedJobs(
    userId
  ) {

    return this.core.events.filter(

      event =>

        event.type ===
        "job" &&

        event.crew?.includes(
          userId
        )

    );

  }

  /*
  ================================================
  ASSIGNED EQUIPMENT
  ================================================
  */

  getAssignedEquipment(
    userId
  ) {

    return this.core.events.filter(

      event =>

        event.type ===
        "equipment" &&

        event.assignedTo ===
        userId

    );

  }

  /*
  ================================================
  EMPLOYEE STATUS
  ================================================
  */

  getStatus(
    userId
  ) {

    const active =
      this.getActiveShift(
        userId
      );

    if (

      !active

    ) {

      return "off";

    }

    return active.status;

  }

}
