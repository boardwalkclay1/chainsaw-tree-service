/*
=================================================
CHAINSAW CLAY
SALES ENGINE
=================================================
*/

export class SalesCalendar {

  constructor(core, admin) {

    this.core = core;
    this.admin = admin;

    this.leads = [];

  }

  /*
  =================================================
  CREATE LEAD
  =================================================
  */

  createLead({

    salespersonId,

    clientName,

    phone,

    email,

    address,

    service,

    notes = ""

  }) {

    const lead = {

      id:
        crypto.randomUUID(),

      salespersonId,

      clientName,

      phone,

      email,

      address,

      service,

      notes,

      status:
        "new",

      quoteAmount:
        0,

      commission:
        0,

      commissionPaid:
        false,

      createdAt:
        new Date().toISOString()

    };

    this.leads.push(
      lead
    );

    return lead;

  }

  /*
  =================================================
  SCHEDULE ESTIMATE
  =================================================
  */

  scheduleEstimate({

    leadId,

    date,

    time

  }) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    lead.status =
      "scheduled";

    return this.admin.createEstimate({

      salesperson:
        lead.salespersonId,

      clientName:
        lead.clientName,

      phone:
        lead.phone,

      address:
        lead.address,

      service:
        lead.service,

      date

    });

  }

  /*
  =================================================
  FOLLOWUP
  =================================================
  */

  createFollowUp({

    leadId,

    date,

    notes

  }) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    return this.core.createEvent({

      id:
        crypto.randomUUID(),

      title:
        `Follow Up: ${lead.clientName}`,

      description:
        notes,

      type:
        "followup",

      startDate:
        date,

      visibility: [

        "sales",

        "admin"

      ]

    });

  }

  /*
  =================================================
  MARK WON
  =================================================
  */

  markWon({

    leadId,

    jobAmount

  }) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    lead.status =
      "won";

    lead.quoteAmount =
      jobAmount;

    lead.commission =
      parseFloat(
        (
          jobAmount * .10
        ).toFixed(2)
      );

    this.core.createNotification({

      userId:
        "admin",

      title:
        "Job Won",

      message:
        `${lead.clientName} accepted estimate`

    });

    return lead;

  }

  /*
  =================================================
  CREATE JOB FROM WON LEAD
  =================================================
  */

  convertLeadToJob({

    leadId,

    date,

    crew = []

  }) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    if (
      lead.status !==
      "won"
    ) {

      return false;

    }

    return this.admin.createJob({

      title:
        `${lead.clientName} - ${lead.service}`,

      address:
        lead.address,

      crew,

      date,

      description:
        lead.notes

    });

  }

  /*
  =================================================
  MARK LOST
  =================================================
  */

  markLost(

    leadId,

    reason = ""

  ) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    lead.status =
      "lost";

    lead.lossReason =
      reason;

    return true;

  }

  /*
  =================================================
  PAY COMMISSION
  =================================================
  */

  markCommissionPaid(

    leadId

  ) {

    const lead =
      this.getLead(
        leadId
      );

    if (!lead) {

      return false;

    }

    lead.commissionPaid =
      true;

    lead.commissionPaidAt =
      new Date()
      .toISOString();

    return true;

  }

  /*
  =================================================
  GET LEAD
  =================================================
  */

  getLead(
    leadId
  ) {

    return this.leads.find(

      lead =>

        lead.id ===
        leadId

    );

  }

  /*
  =================================================
  SALESPERSON LEADS
  =================================================
  */

  getSalespersonLeads(

    salespersonId

  ) {

    return this.leads.filter(

      lead =>

        lead.salespersonId ===
        salespersonId

    );

  }

  /*
  =================================================
  PENDING COMMISSIONS
  =================================================
  */

  getPendingCommissions(

    salespersonId

  ) {

    return this.leads

      .filter(

        lead =>

          lead.salespersonId ===
          salespersonId &&

          lead.status ===
          "won" &&

          !lead.commissionPaid

      )

      .reduce(

        (
          total,
          lead
        ) =>

          total +
          lead.commission,

        0

      );

  }

  /*
  =================================================
  PAID COMMISSIONS
  =================================================
  */

  getPaidCommissions(

    salespersonId

  ) {

    return this.leads

      .filter(

        lead =>

          lead.salespersonId ===
          salespersonId &&

          lead.commissionPaid

      )

      .reduce(

        (
          total,
          lead
        ) =>

          total +
          lead.commission,

        0

      );

  }

  /*
  =================================================
  REVENUE
  =================================================
  */

  getRevenue() {

    return this.leads

      .filter(

        lead =>

          lead.status ===
          "won"

      )

      .reduce(

        (
          total,
          lead
        ) =>

          total +
          lead.quoteAmount,

        0

      );

  }

  /*
  =================================================
  CONVERSION RATE
  =================================================
  */

  getConversionRate() {

    const won =
      this.leads.filter(
        l =>
          l.status ===
          "won"
      ).length;

    const lost =
      this.leads.filter(
        l =>
          l.status ===
          "lost"
      ).length;

    const total =
      won + lost;

    if (!total) {

      return 0;

    }

    return (
      (
        won /
        total
      ) * 100
    ).toFixed(1);

  }

  /*
  =================================================
  LEADERBOARD
  =================================================
  */

  getLeaderboard() {

    const board = {};

    this.leads.forEach(

      lead => {

        if (
          lead.status !==
          "won"
        ) {

          return;

        }

        if (
          !board[
            lead.salespersonId
          ]
        ) {

          board[
            lead.salespersonId
          ] = {

            revenue: 0,

            commissions: 0

          };

        }

        board[
          lead.salespersonId
        ].revenue +=

          lead.quoteAmount;

        board[
          lead.salespersonId
        ].commissions +=

          lead.commission;

      }

    );

    return board;

  }

}
