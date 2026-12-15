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

async function staffRequest(
  endpoint,
  options = {}
) {
  const response = await fetch(
    `${STAFF_API}${endpoint}`,
    {
      credentials: "same-origin",
      ...options
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Request failed"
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
    element.textContent = value;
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
    }
  );

  return staff;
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
STAFF HOURS
=================================================
*/

export async function loadStaffHours() {
  const entries = await staffRequest(
    "/admin/time-entries"
  );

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
STAFF PAYROLL
=================================================
*/

export async function loadStaffPayroll() {
  const payroll = await staffRequest(
    "/admin/payroll"
  );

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
    "/api-placeholder"
  ).catch(() => null);

  // Existing equipment endpoint
  const records = equipment ||
    await staffRequest("/equipment");

  staffRender(
    "staffEquipmentList",
    records,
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

  return records;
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
    }
  );

  return events;
}

/*
=================================================
NOTIFICATIONS
=================================================
*/

export async function loadStaffNotifications() {
  const notifications = await staffRequest(
    "/admin/notifications"
  );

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
ADMIN ACTIONS
=================================================
*/

export async function assignStaffJob(
  eventId,
  userId
) {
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

export async function sendStaffNotification(
  userId,
  title,
  message
) {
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
}
