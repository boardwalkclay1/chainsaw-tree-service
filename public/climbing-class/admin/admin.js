const API = "/api";

/*
=====================================================
HELPERS
=====================================================
*/

async function getJson(url){

  try{

    const response =
    await fetch(url);

    if(!response.ok){

      throw new Error(
        response.status
      );

    }

    return await response.json();

  }

  catch(error){

    console.error(error);

    return [];

  }

}

function setText(
  id,
  value
){

  const element =
  document.getElementById(id);

  if(element){

    element.textContent =
    value;

  }

}

function renderCards(
  containerId,
  items,
  renderer
){

  const container =
  document.getElementById(
    containerId
  );

  if(!container){

    return;

  }

  if(
    !items ||
    !items.length
  ){

    container.innerHTML =

    `
      <div class="admin-card">
        No Records Found
      </div>
    `;

    return;

  }

  container.innerHTML =

  items
  .map(renderer)
  .join("");

}

/*
=====================================================
DASHBOARD
=====================================================
*/

async function loadDashboard(){

  const stats =
  await getJson(
    `${API}/dashboard`
  );

  setText(
    "estimateCount",
    stats.estimates || 0
  );

  setText(
    "academyCount",
    stats.academy || 0
  );

  setText(
    "commissionCount",
    stats.commissions || 0
  );

  setText(
    "reviewCount",
    stats.reviews || 0
  );

}

/*
=====================================================
ESTIMATES
=====================================================
*/

async function loadEstimates(){

  const estimates =
  await getJson(
    `${API}/estimates`
  );

  renderCards(

    "estimateList",

    estimates,

    estimate => `

      <div class="admin-card">

        <h3>
          ${estimate.full_name || ""}
        </h3>

        <p>
          ${estimate.phone || ""}
        </p>

        <p>
          ${estimate.email || ""}
        </p>

        <p>
          ${estimate.address || ""}
        </p>

        <p>
          ${estimate.service || ""}
        </p>

        <p>
          ${estimate.status || "new"}
        </p>

      </div>

    `

  );

}

/*
=====================================================
ACADEMY APPLICATIONS
=====================================================
*/

async function loadAcademyApplications(){

  const applications =
  await getJson(
    `${API}/academy`
  );

  renderCards(

    "academyList",

    applications,

    application => `

      <div class="admin-card">

        <h3>
          ${application.full_name || ""}
        </h3>

        <p>
          ${application.phone || ""}
        </p>

        <p>
          ${application.email || ""}
        </p>

        <p>
          ${application.training_interest || ""}
        </p>

        <p>
          ${application.experience_level || ""}
        </p>

        <p>
          ${application.status || "new"}
        </p>

      </div>

    `

  );

}

/*
=====================================================
WOODWORK COMMISSIONS
=====================================================
*/

async function loadWoodworkCommissions(){

  const commissions =
  await getJson(
    `${API}/commissions`
  );

  renderCards(

    "commissionList",

    commissions,

    commission => `

      <div class="admin-card">

        <h3>
          ${commission.full_name || ""}
        </h3>

        <p>
          ${commission.project_type || ""}
        </p>

        <p>
          ${commission.budget || ""}
        </p>

        <p>
          ${commission.phone || ""}
        </p>

        <p>
          ${commission.email || ""}
        </p>

        <p>
          ${commission.status || "new"}
        </p>

      </div>

    `

  );

}

/*
=====================================================
REVIEWS
=====================================================
*/

async function loadReviews(){

  const reviews =
  await getJson(
    `${API}/reviews`
  );

  renderCards(

    "reviewList",

    reviews,

    review => `

      <div class="admin-card">

        <h3>
          ${review.name || ""}
        </h3>

        <p>
          ${"⭐".repeat(
            review.stars || 5
          )}
        </p>

        <p>
          ${review.text || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
CLIENTS
=====================================================
*/

async function loadClients(){

  const clients =
  await getJson(
    `${API}/estimates`
  );

  renderCards(

    "clientList",

    clients,

    client => `

      <div class="admin-card">

        <h3>
          ${client.full_name || ""}
        </h3>

        <p>
          ${client.phone || ""}
        </p>

        <p>
          ${client.email || ""}
        </p>

        <p>
          ${client.address || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
EVENTS
=====================================================
*/

async function loadEvents(){

  const events =
  await getJson(
    `${API}/events`
  );

  renderCards(

    "eventList",

    events,

    event => `

      <div class="admin-card">

        <h3>
          ${event.title || ""}
        </h3>

        <p>
          ${event.date || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
LEADS
=====================================================
*/

async function loadLeads(){

  const leads =
  await getJson(
    `${API}/leads`
  );

  renderCards(

    "leadList",

    leads,

    lead => `

      <div class="admin-card">

        <h3>
          ${lead.name || ""}
        </h3>

        <p>
          ${lead.phone || ""}
        </p>

        <p>
          ${lead.email || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
NOTIFICATIONS
=====================================================
*/

async function loadNotifications(){

  const notices =
  await getJson(
    `${API}/notifications`
  );

  renderCards(

    "notificationList",

    notices,

    notice => `

      <div class="admin-card">

        <h3>
          ${notice.title || ""}
        </h3>

        <p>
          ${notice.customer_name || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
PAYROLL
=====================================================
*/

async function loadPayroll(){

  const payroll =
  await getJson(
    `${API}/payroll`
  );

  renderCards(

    "payrollList",

    payroll,

    item => `

      <div class="admin-card">

        <h3>
          ${item.employee_name || ""}
        </h3>

        <p>
          ${item.amount || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
EQUIPMENT
=====================================================
*/

async function loadEquipment(){

  const inventory =
  await getJson(
    `${API}/equipment`
  );

  renderCards(

    "equipmentList",

    inventory,

    item => `

      <div class="admin-card">

        <h3>
          ${item.name || ""}
        </h3>

        <p>
          ${item.status || ""}
        </p>

      </div>

    `

  );

}

/*
=====================================================
AUTO LOAD
=====================================================
*/

document.addEventListener(

  "DOMContentLoaded",

  () => {

    loadDashboard();

    loadClients();

    loadEstimates();

    loadAcademyApplications();

    loadWoodworkCommissions();

    loadReviews();

    loadEvents();

    loadLeads();

    loadNotifications();

    loadPayroll();

    loadEquipment();

  }

);
