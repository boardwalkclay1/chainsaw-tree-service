/*
=================================================
CHAINSAW CLAY
SALES DASHBOARD
=================================================
*/

let currentSalesId =
  localStorage.getItem(
    "userId"
  ) || "demo-sales";

document.addEventListener(
  "DOMContentLoaded",
  initSalesDashboard
);

async function initSalesDashboard() {

  await Promise.all([

    loadLeadPipeline(),

    loadLeads(),

    loadRevenue(),

    loadCommissions(),

    loadAppointments(),

    loadNotifications()

  ]);

  bindLeadForm();

}

/*
=================================================
LEADS
=================================================
*/

async function loadLeads() {

  const response =
    await fetch(
      "/api/leads"
    );

  const leads =
    await response.json();

  const container =
    document.getElementById(
      "leadContainer"
    );

  if (!container) return;

  container.innerHTML = "";

  leads
    .slice(0,10)
    .forEach(lead => {

      container.innerHTML += `

        <div class="lead-card">

          <strong>
          ${lead.client_name}
          </strong>

          <br>

          ${lead.status}

        </div>

      `;

    });

}

/*
=================================================
PIPELINE
=================================================
*/

async function loadLeadPipeline() {

  const response =
    await fetch(
      "/api/leads"
    );

  const leads =
    await response.json();

  document.getElementById(
    "newLeads"
  ).textContent =

    leads.filter(
      l => l.status === "new"
    ).length;

  document.getElementById(
    "scheduledLeads"
  ).textContent =

    leads.filter(
      l => l.status === "scheduled"
    ).length;

  document.getElementById(
    "quotedLeads"
  ).textContent =

    leads.filter(
      l => l.status === "quoted"
    ).length;

  document.getElementById(
    "wonLeads"
  ).textContent =

    leads.filter(
      l => l.status === "won"
    ).length;

  document.getElementById(
    "lostLeads"
  ).textContent =

    leads.filter(
      l => l.status === "lost"
    ).length;

}

/*
=================================================
REVENUE
=================================================
*/

async function loadRevenue() {

  const response =
    await fetch(
      "/api/leads"
    );

  const leads =
    await response.json();

  let total = 0;

  leads.forEach(lead => {

    if (
      lead.status === "won"
    ) {

      total += Number(
        lead.quote_amount || 0
      );

    }

  });

  document.getElementById(
    "closedRevenue"
  ).textContent =

    `$${total.toLocaleString()}`;

}

/*
=================================================
COMMISSIONS
=================================================
*/

async function loadCommissions() {

  const response =
    await fetch(
      "/api/leads"
    );

  const leads =
    await response.json();

  let pending = 0;
  let paid = 0;

  leads.forEach(lead => {

    const value =
      Number(
        lead.commission_amount || 0
      );

    if (
      lead.commission_paid
    ) {

      paid += value;

    }

    else {

      pending += value;

    }

  });

  document.getElementById(
    "pendingCommission"
  ).textContent =
    `$${pending.toFixed(2)}`;

  document.getElementById(
    "paidCommission"
  ).textContent =
    `$${paid.toFixed(2)}`;

}

/*
=================================================
CALENDAR PREVIEW
=================================================
*/

async function loadAppointments() {

  const response =
    await fetch(
      "/api/events"
    );

  const events =
    await response.json();

  const container =
    document.getElementById(
      "calendarPreview"
    );

  if (!container) return;

  container.innerHTML = "";

  events
    .filter(
      event =>
        event.type === "estimate"
    )
    .slice(0,10)
    .forEach(event => {

      container.innerHTML += `

        <div>

          <strong>

            ${event.title}

          </strong>

          <br>

          ${event.start_date}

        </div>

      `;

    });

}

/*
=================================================
NOTIFICATIONS
=================================================
*/

async function loadNotifications() {

  const response =
    await fetch(
      `/api/notifications?userId=${currentSalesId}`
    );

  const notices =
    await response.json();

  const container =
    document.getElementById(
      "notificationContainer"
    );

  if (!container) return;

  container.innerHTML = "";

  notices
    .slice(0,5)
    .forEach(note => {

      container.innerHTML += `

        <div>

          ${note.title}

        </div>

      `;

    });

}

/*
=================================================
NEW LEAD
=================================================
*/

function bindLeadForm() {

  const form =
    document.getElementById(
      "quickLeadForm"
    );

  if (!form) return;

  form.addEventListener(
    "submit",
    submitLead
  );

}

async function submitLead(
  e
) {

  e.preventDefault();

  const payload = {

    salesperson_id:
      currentSalesId,

    client_name:
      document.getElementById(
        "clientName"
      ).value,

    client_phone:
      document.getElementById(
        "clientPhone"
      ).value,

    client_email:
      document.getElementById(
        "clientEmail"
      ).value,

    client_address:
      document.getElementById(
        "clientAddress"
      ).value,

    service_requested:
      document.getElementById(
        "serviceRequested"
      ).value

  };

  const response =
    await fetch(
      "/api/leads",
      {
        method:"POST",
        headers:{
          "Content-Type":
          "application/json"
        },
        body:
          JSON.stringify(
            payload
          )
      }
    );

  const result =
    await response.json();

  if (
    result.success
  ) {

    alert(
      "Lead Created"
    );

    location.reload();

  }

}
