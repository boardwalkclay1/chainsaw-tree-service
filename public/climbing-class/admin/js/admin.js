/*
=================================================
CHAINSAW CLAY
ADMIN DASHBOARD
=================================================
*/

import {
  initStaffConnection,
  assignStaffJob,
  sendStaffNotification
} from "./admin-staff.js";

const API = "/api";

/*
=================================================
HELPERS
=================================================
*/

async function getJson(url) {
  try {
    const response = await fetch(url, {
      credentials: "same-origin"
    });

    if (!response.ok) {
      throw new Error(url);
    }

    return await response.json();
  } catch (error) {
    console.error(error);
    return [];
  }
}

function setText(id, value) {
  const el = document.getElementById(id);

  if (el) {
    el.textContent = value;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/*
=================================================
DASHBOARD
=================================================
*/

async function loadDashboard() {
  const stats = await getJson(
    `${API}/dashboard`
  );

  setText(
    "estimateCount",
    stats.estimates || 0
  );

  setText(
    "studentCount",
    stats.academy || 0
  );

  setText(
    "messageCount",
    stats.messages || 0
  );
}

/*
=================================================
CLIENTS
=================================================
*/

async function loadClients() {
  const clients = await getJson(
    `${API}/estimates`
  );

  const container =
    document.getElementById("clientList");

  if (!container) return;

  container.innerHTML = clients.map(client => `
    <div class="admin-card">
      <h3>${escapeHtml(client.name)}</h3>
      <p>${escapeHtml(client.phone)}</p>
      <p>${escapeHtml(client.email)}</p>
      <p>${escapeHtml(client.address)}</p>
      <p>${escapeHtml(client.description)}</p>
    </div>
  `).join("");
}

/*
=================================================
STUDENTS
=================================================
*/

async function loadStudents() {
  const students = await getJson(
    `${API}/academy`
  );

  const container =
    document.getElementById("studentList");

  if (!container) return;

  container.innerHTML = students.map(student => `
    <div class="admin-card">
      <h3>${escapeHtml(student.name)}</h3>
      <p>${escapeHtml(student.email)}</p>
      <p>${escapeHtml(student.phone)}</p>
      <p>${escapeHtml(student.course)}</p>
      <p>${escapeHtml(student.date)}</p>
    </div>
  `).join("");
}

/*
=================================================
ESTIMATES
=================================================
*/

async function loadEstimates() {
  const estimates = await getJson(
    `${API}/estimates`
  );

  const container =
    document.getElementById("estimateList");

  if (!container) return;

  container.innerHTML = estimates.map(item => `
    <div class="admin-card">
      <h3>${escapeHtml(item.name)}</h3>
      <p>${escapeHtml(item.phone)}</p>
      <p>${escapeHtml(item.email)}</p>
      <p>${escapeHtml(item.address)}</p>
    </div>
  `).join("");
}

/*
=================================================
ENROLLMENTS
=================================================
*/

async function loadEnrollments() {
  const enrollments = await getJson(
    `${API}/academy`
  );

  const container =
    document.getElementById("enrollmentList");

  if (!container) return;

  container.innerHTML = enrollments.map(item => `
    <div class="admin-card">
      <h3>${escapeHtml(item.name)}</h3>
      <p>${escapeHtml(item.course)}</p>
      <p>${escapeHtml(item.date)}</p>
    </div>
  `).join("");
}

/*
=================================================
MESSAGES
=================================================
*/

async function loadMessages() {
  const container =
    document.getElementById("messageList");

  if (!container) return;

  container.innerHTML = `
    <div class="admin-card">
      Messaging API Coming Soon
    </div>
  `;
}

/*
=================================================
PAYMENTS
=================================================
*/

async function loadPayments() {
  const container =
    document.getElementById("transactionList");

  if (!container) return;

  container.innerHTML = `
    <div class="admin-card">
      Payments Module Coming Soon
    </div>
  `;
}

/*
=================================================
COURSES
=================================================
*/

async function loadCourses() {
  const container =
    document.getElementById("courseList");

  if (!container) return;

  container.innerHTML = `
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

/*
=================================================
CALENDAR
=================================================
*/

async function loadCalendar() {
  const events = await getJson(
    `${API}/events`
  );

  const container =
    document.getElementById("calendarContainer");

  if (!container) return;

  container.innerHTML = events.map(event => `
    <div class="admin-card">
      <h3>${escapeHtml(event.title)}</h3>
      <p>${escapeHtml(event.start_date)}</p>
      <p>${escapeHtml(event.type)}</p>
    </div>
  `).join("");
}

/*
=================================================
NOTIFICATIONS
=================================================
*/

async function loadNotifications() {
  const container =
    document.getElementById("notificationList");

  if (!container) return;

  container.innerHTML = `
    <div class="admin-card">
      Staff notifications are managed
      through the staff connection.
    </div>
  `;
}

/*
=================================================
ADMIN STAFF ACTIONS
=================================================
*/

window.adminStaff = {
  assignJob: assignStaffJob,
  sendNotification: sendStaffNotification,
  refresh: initStaffConnection
};

/*
=================================================
AUTO LOAD
=================================================
*/

document.addEventListener(
  "DOMContentLoaded",
  async () => {
    await Promise.allSettled([
      loadDashboard(),
      loadClients(),
      loadStudents(),
      loadEstimates(),
      loadEnrollments(),
      loadMessages(),
      loadPayments(),
      loadCourses(),
      loadCalendar(),
      loadNotifications(),
      initStaffConnection()
    ]);
  }
);
