const API = "/api";

// =====================================================
// HELPERS
// =====================================================

async function getJson(url){

  try{

    const response =
    await fetch(url);

    if(!response.ok){

      throw new Error(
        url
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

  const el =
  document.getElementById(id);

  if(el){

    el.textContent =
    value;

  }

}

// =====================================================
// DASHBOARD
// =====================================================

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
    "studentCount",
    stats.enrollments || 0
  );

  setText(
    "messageCount",
    stats.messages || 0
  );

}

// =====================================================
// CLIENTS
// =====================================================

async function loadClients(){

  const clients =
  await getJson(
    `${API}/estimates`
  );

  const container =
  document.getElementById(
    "clientList"
  );

  if(!container) return;

  container.innerHTML =

  clients.map(client => `

    <div class="admin-card">

      <h3>
        ${client.name || ""}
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

      <p>
        ${client.description || ""}
      </p>

    </div>

  `).join("");

}

// =====================================================
// STUDENTS
// =====================================================

async function loadStudents(){

  const students =
  await getJson(
    `${API}/enrollments`
  );

  const container =
  document.getElementById(
    "studentList"
  );

  if(!container) return;

  container.innerHTML =

  students.map(student => `

    <div class="admin-card">

      <h3>

        ${student.name}

      </h3>

      <p>

        ${student.email}

      </p>

      <p>

        ${student.phone}

      </p>

      <p>

        ${student.course}

      </p>

      <p>

        ${student.date}

      </p>

    </div>

  `).join("");

}

// =====================================================
// ESTIMATES
// =====================================================

async function loadEstimates(){

  const estimates =
  await getJson(
    `${API}/estimates`
  );

  const container =
  document.getElementById(
    "estimateList"
  );

  if(!container) return;

  container.innerHTML =

  estimates.map(item => `

    <div class="admin-card">

      <h3>

        ${item.name}

      </h3>

      <p>

        ${item.phone}

      </p>

      <p>

        ${item.email}

      </p>

      <p>

        ${item.address}

      </p>

    </div>

  `).join("");

}

// =====================================================
// ENROLLMENTS
// =====================================================

async function loadEnrollments(){

  const enrollments =
  await getJson(
    `${API}/enrollments`
  );

  const container =
  document.getElementById(
    "enrollmentList"
  );

  if(!container) return;

  container.innerHTML =

  enrollments.map(item => `

    <div class="admin-card">

      <h3>

        ${item.name}

      </h3>

      <p>

        ${item.course}

      </p>

      <p>

        ${item.date}

      </p>

    </div>

  `).join("");

}

// =====================================================
// MESSAGES
// =====================================================

async function loadMessages(){

  const container =
  document.getElementById(
    "messageList"
  );

  if(!container) return;

  container.innerHTML =

  `
  <div class="admin-card">

    Messaging API
    Coming Soon

  </div>
  `;

}

// =====================================================
// PAYMENTS
// =====================================================

async function loadPayments(){

  const container =
  document.getElementById(
    "transactionList"
  );

  if(!container) return;

  container.innerHTML =

  `
  <div class="admin-card">

    Payments Module
    Coming Soon

  </div>
  `;

}

// =====================================================
// COURSES
// =====================================================

async function loadCourses(){

  const container =
  document.getElementById(
    "courseList"
  );

  if(!container) return;

  container.innerHTML =

  `
  <div class="admin-card">
    Gear & Safety Fundamentals
  </div>

  <div class="admin-card">
    Throwline Mastery
  </div>

  <div class="admin-card">
    Knots & Hitches
  </div>

  <div class="admin-card">
    Rigging
  </div>
  `;

}

// =====================================================
// CALENDAR
// =====================================================

async function loadCalendar(){

  const container =
  document.getElementById(
    "calendarContainer"
  );

  if(!container) return;

  container.innerHTML =

  `
  <div class="admin-card">

    Academy Calendar

    Connect Classes API
    Next

  </div>
  `;

}

// =====================================================
// NOTIFICATIONS
// =====================================================

async function loadNotifications(){

  const container =
  document.getElementById(
    "notificationList"
  );

  if(!container) return;

  container.innerHTML =

  `
  <div class="admin-card">

    Notifications

  </div>
  `;

}

// =====================================================
// AUTO LOAD
// =====================================================

document.addEventListener(
  "DOMContentLoaded",
  () => {

    loadDashboard();

    loadClients();

    loadStudents();

    loadEstimates();

    loadEnrollments();

    loadMessages();

    loadPayments();

    loadCourses();

    loadCalendar();

    loadNotifications();

  }
);
