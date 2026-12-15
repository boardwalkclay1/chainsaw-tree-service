/*
=================================================
CHAINSAW CLAY
ADMIN / STAFF CONNECTION
=================================================
*/

const STAFF_API = "/api";

/*
=================================================
API HELPER
=================================================
*/

async function staffRequest(endpoint, options = {}) {

  const response = await fetch(
    `${STAFF_API}${endpoint}`,
    {
      credentials: "same-origin",
      ...options
    }
  );

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Invalid API response from ${endpoint}`
    );
  }

  const data = await response.json();

  if (!response.ok || data?.success === false) {
    throw new Error(
      data?.error || `Request failed: ${response.status}`
    );
  }

  return data;
}

/*
=================================================
ELEMENT HELPERS
=================================================
*/

function staffElement(id) {
  return document.getElementById(id);
}

function staffText(id, value) {

  const element = staffElement(id);

  if (element) {
    element.textContent = value ?? "";
  }

}

function staffRender(id, items, renderItem) {

  const container = staffElement(id);

  if (!container) return;

  container.replaceChildren();

  if (!Array.isArray(items) || !items.length) {
    container.textContent = "No records found.";
    return;
  }

  items.forEach(item => {

    const card = document.createElement("div");

    card.className = "admin-card";

    renderItem(card, item);

    container.appendChild(card);

  });

}

function staffField(card, label, value) {

  const paragraph = document.createElement("p");

  paragraph.textContent =
    `${label}: ${value ?? ""}`;

  card.appendChild(paragraph);

}

function staffHeading(card, text) {

  const heading = document.createElement("h3");

  heading.textContent = text || "Untitled";

  card.appendChild(heading);

}

/*
=================================================
STAFF DIRECTORY
=================================================
*/

export async function loadStaff() {

  const staff = await staffRequest(
    "/admin/staff"
  );

  if (!Array.isArray(staff)) {
    throw new Error("Invalid staff data");
  }

  staffText("staffCount", staff.length);

  staffRender(
    "staffList",
    staff,
    (card, employee) => {

      staffHeading(
        card,
        employee.name || employee.id
      );

      staffField(
        card,
        "Employee ID",
        employee.id
      );

      staffField(
        card,
        "Role",
        employee.role
      );

      staffField(
        card,
        "Status",
        employee.status
      );

      staffField(
        card,
        "Email",
        employee.email
      );

      staffField(
        card,
        "Phone",
        employee.phone
      );

      if (employee.id) {

        const link = document.createElement("a");

        link.href =
          `/admin/pages/staff/profile.html?userId=${
            encodeURIComponent(employee.id)
          }`;

        link.textContent = "View Profile";

        card.appendChild(link);

      }

    }
  );

  return staff;

}

/*
=================================================
EMPLOYEE PROFILE
=================================================
*/

export async function getStaffProfile(userId) {

  if (!userId) {
    throw new Error("Employee ID required");
  }

  const staff = await loadStaff();

  return staff.find(
    employee => String(employee.id) === String(userId)
  ) || null;

}

/*
=================================================
STAFF JOBS
=================================================
*/

export async function loadStaffJobs() {

  const jobs = await staffRequest(
    "/admin/jobs"
  );

  if (!Array.isArray(jobs)) {
    throw new Error("Invalid jobs data");
  }

  staffText(
    "staffJobCount",
    jobs.length
  );

  staffRender(
    "staffJobList",
    jobs,
    (card, job) => {

      staffHeading(card, job.title);

      staffField(
        card,
        "Location",
        job.location
      );

      staffField(
        card,
        "Date",
        job.start_date
      );

      staffField(
        card,
        "Assigned Staff",
        job.staff_name || job.user_id
      );

    }
  );

  return jobs;

}

/*
=================================================
ASSIGN STAFF TO JOB
=================================================
*/

export async function assignStaffJob(
  eventId,
  userId
) {

  if (!eventId || !userId) {
    throw new Error(
      "Job and employee are required"
    );
  }

  return staffRequest(
    "/admin/job-assignments",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        event_id: eventId,
        user_id: userId
      })
    }
  );

}

/*
=================================================
STAFF HOURS
=================================================
*/

export async function loadStaffHours() {

  const entries = await staffRequest(
    "/admin/time-entries"
  );

  if (!Array.isArray(entries)) {
    throw new Error("Invalid time entries");
  }

  staffRender(
    "staffHoursList",
    entries,
    (card, entry) => {

      staffHeading(
        card,
        entry.staff_name || entry.user_id
      );

      staffField(
        card,
        "Date",
        entry.date_worked
      );

      staffField(
        card,
        "Clock In",
        entry.clock_in
      );

      staffField(
        card,
        "Clock Out",
        entry.clock_out || "Active"
      );

      staffField(
        card,
        "Hours",
        entry.total_hours ?? 0
      );

    }
  );

  return entries;

}

/*
=================================================
ACTIVE SHIFTS
=================================================
*/

export async function loadActiveShifts() {

  const entries = await loadStaffHours();

  const active = entries.filter(
    entry => entry.clock_in && !entry.clock_out
  );

  staffText(
    "activeShiftCount",
    active.length
  );

  staffRender(
    "activeShifts",
    active,
    (card, entry) => {

      staffHeading(
        card,
        entry.staff_name || entry.user_id
      );

      staffField(
        card,
        "Clock In",
        entry.clock_in
      );

      staffField(
        card,
        "Date",
        entry.date_worked
      );

      staffField(
        card,
        "Job",
        entry.event_id
      );

    }
  );

  return active;

}

/*
=================================================
TIME CLOCK SUMMARY
=================================================
*/

export async function loadTimeClockSummary() {

  const entries = await loadStaffHours();

  const active = entries.filter(
    entry => entry.clock_in && !entry.clock_out
  );

  const completed = entries.filter(
    entry => Boolean(entry.clock_out)
  );

  const totalHours = entries.reduce(
    (total, entry) => {

      const hours = Number(
        entry.total_hours
      );

      return total + (
        Number.isFinite(hours) && hours > 0
          ? hours
          : 0
      );

    },
    0
  );

  staffText(
    "activeShiftCount",
    active.length
  );

  staffText(
    "completedShiftCount",
    completed.length
  );

  staffText(
    "totalHours",
    totalHours.toFixed(1)
  );

  return {
    active,
    completed,
    totalHours
  };

}

/*
=================================================
STAFF PAYROLL
=================================================
*/

export async function loadStaffPayroll() {

  const payroll = await staffRequest(
    "/admin/payroll"
  );

  if (!Array.isArray(payroll)) {
    throw new Error("Invalid payroll data");
  }

  staffRender(
    "staffPayrollList",
    payroll,
    (card, record) => {

      staffHeading(
        card,
        record.staff_name || record.user_id
      );

      staffField(
        card,
        "Period Ending",
        record.pay_period_end
      );

      staffField(
        card,
        "Regular Hours",
        record.regular_hours
      );

      staffField(
        card,
        "Net Pay",
        record.net_pay
      );

    }
  );

  return payroll;

}

/*
=================================================
EQUIPMENT
=================================================
*/

export async function loadStaffEquipment() {

  const equipment = await staffRequest(
    "/equipment"
  );

  if (!Array.isArray(equipment)) {
    throw new Error("Invalid equipment data");
  }

  staffRender(
    "staffEquipmentList",
    equipment,
    (card, item) => {

      staffHeading(
        card,
        item.equipment_name
      );

      staffField(
        card,
        "Assigned To",
        item.assigned_to || "Unassigned"
      );

      staffField(
        card,
        "Status",
        item.status
      );

    }
  );

  return equipment;

}

/*
=================================================
STAFF SCHEDULE
=================================================
*/

export async function loadStaffSchedule() {

  const events = await staffRequest(
    "/events"
  );

  if (!Array.isArray(events)) {
    throw new Error("Invalid schedule data");
  }

  staffRender(
    "staffScheduleList",
    events,
    (card, event) => {

      staffHeading(card, event.title);

      staffField(
        card,
        "Date",
        event.start_date
      );

      staffField(
        card,
        "Type",
        event.type
      );

      staffField(
        card,
        "Description",
        event.short_description ||
        event.description
      );

    }
  );

  return events;

}

/*
=================================================
STAFF NOTIFICATIONS
=================================================
*/

export async function loadStaffNotifications() {

  const notifications = await staffRequest(
    "/admin/notifications"
  );

  if (!Array.isArray(notifications)) {
    throw new Error("Invalid notifications data");
  }

  staffRender(
    "staffNotificationList",
    notifications,
    (card, notification) => {

      staffHeading(
        card,
        notification.title
      );

      staffField(
        card,
        "Recipient",
        notification.user_id
      );

      staffField(
        card,
        "Message",
        notification.message
      );

    }
  );

  return notifications;

}

/*
=================================================
SEND STAFF NOTIFICATION
=================================================
*/

export async function sendStaffNotification(
  userId,
  title,
  message
) {

  if (!userId || !title || !message) {
    throw new Error(
      "Recipient, title, and message required"
    );
  }

  return staffRequest(
    "/admin/notifications",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        user_id: userId,
        title,
        message
      })
    }
  );

}

/*
=================================================
INITIALIZE STAFF CONNECTION
=================================================
*/

export async function initStaffConnection() {

  const loaders = [
    loadStaff,
    loadStaffJobs,
    loadStaffHours,
    loadStaffPayroll,
    loadStaffEquipment,
    loadStaffSchedule,
    loadStaffNotifications
  ];

  const results = await Promise.allSettled(
    loaders.map(loader => loader())
  );

  results.forEach((result, index) => {

    if (result.status === "rejected") {

      console.error(
        `Staff module ${loaders[index].name}:`,
        result.reason
      );

    }

  });

  return results;

}
