/*
=================================================
CHAINSAW CLAY
STAFF DASHBOARD
=================================================
*/

let currentUserId = localStorage.getItem(
  "userId"
) || "demo-user";

document.addEventListener(
  "DOMContentLoaded",
  initDashboard
);

async function initDashboard() {

  await Promise.all([

    loadNotifications(),

    loadSchedule(),

    loadJobs(),

    loadEquipment(),

    loadPayroll(),

    loadMessages(),

    loadWeeklyHours(),

    loadNextPayday()

  ]);

  bindClockButtons();

}

/*
=================================================
JOBS
=================================================
*/

async function loadJobs() {

  try {

    const response =
      await fetch(
        `/api/jobs?userId=${currentUserId}`
      );

    const jobs =
      await response.json();

    const currentJob =
      document.getElementById(
        "currentJob"
      );

    const jobCount =
      document.getElementById(
        "jobCount"
      );

    if (jobCount) {

      jobCount.textContent =
        jobs.length;

    }

    if (
      currentJob &&
      jobs.length
    ) {

      currentJob.innerHTML = `

        <strong>
        ${jobs[0].title}
        </strong>

        <br>

        ${jobs[0].location || ""}

      `;

    }

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
CALENDAR PREVIEW
=================================================
*/

async function loadSchedule() {

  try {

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

      .slice(0,7)

      .forEach(event => {

        const item =
          document.createElement(
            "div"
          );

        item.className =
          "calendar-preview-item";

        item.innerHTML = `

          <strong>
          ${event.title}
          </strong>

          <br>

          ${event.start_date}

        `;

        item.title =

          event.short_description ||

          event.description ||

          "";

        item.onclick = () => {

          if (
            event.details_page
          ) {

            window.location =
              event.details_page;

          }

        };

        container.appendChild(
          item
        );

      });

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
NOTIFICATIONS
=================================================
*/

async function loadNotifications() {

  try {

    const response =
      await fetch(
        `/api/notifications?userId=${currentUserId}`
      );

    const notifications =
      await response.json();

    const preview =
      document.getElementById(
        "notificationPreview"
      );

    if (!preview) return;

    preview.innerHTML = "";

    notifications
      .slice(0,5)
      .forEach(notification => {

        preview.innerHTML += `

          <div class="notice">

            ${notification.title}

          </div>

        `;

      });

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
PAYROLL
=================================================
*/

async function loadPayroll() {

  try {

    const response =
      await fetch(
        `/api/payroll?userId=${currentUserId}`
      );

    const payroll =
      await response.json();

    const estimate =
      document.getElementById(
        "estimatedPay"
      );

    if (

      estimate &&
      payroll.length

    ) {

      estimate.textContent =
        `$${payroll[0].net_pay || 0}`;

    }

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
NEXT PAYDAY
=================================================
*/

async function loadNextPayday() {

  try {

    const response =
      await fetch(
        "/api/events"
      );

    const events =
      await response.json();

    const payday =
      events.find(
        e => e.type === "payday"
      );

    const box =
      document.getElementById(
        "nextPayday"
      );

    if (

      box &&
      payday

    ) {

      box.textContent =
        payday.start_date;

    }

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
WEEKLY HOURS
=================================================
*/

async function loadWeeklyHours() {

  try {

    const response =
      await fetch(
        `/api/payroll?userId=${currentUserId}`
      );

    const data =
      await response.json();

    let total = 0;

    data.forEach(item => {

      total += Number(
        item.regular_hours || 0
      );

    });

    const display =
      document.getElementById(
        "weeklyHours"
      );

    if (display) {

      display.textContent =
        total.toFixed(1);

    }

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
EQUIPMENT
=================================================
*/

async function loadEquipment() {

  try {

    const response =
      await fetch(
        "/api/equipment"
      );

    const equipment =
      await response.json();

    const container =
      document.getElementById(
        "equipmentPreview"
      );

    if (!container) return;

    container.innerHTML = "";

    equipment
      .slice(0,5)
      .forEach(item => {

        container.innerHTML += `

          <div>

            ${item.equipment_name}

          </div>

        `;

      });

  }

  catch(error) {

    console.error(error);

  }

}

/*
=================================================
MESSAGES
=================================================
*/

async function loadMessages() {

  const preview =
    document.getElementById(
      "messagePreview"
    );

  if (!preview) return;

  preview.innerHTML =
    "Check the message center for crew updates.";

}

/*
=================================================
CLOCK CONTROLS
=================================================
*/

function bindClockButtons() {

  const clockIn =
    document.getElementById(
      "clockInBtn"
    );

  const clockOut =
    document.getElementById(
      "clockOutBtn"
    );

  const startBreak =
    document.getElementById(
      "startBreakBtn"
    );

  const endBreak =
    document.getElementById(
      "endBreakBtn"
    );

  clockIn?.addEventListener(
    "click",
    clockInHandler
  );

  clockOut?.addEventListener(
    "click",
    clockOutHandler
  );

  startBreak?.addEventListener(
    "click",
    startBreakHandler
  );

  endBreak?.addEventListener(
    "click",
    endBreakHandler
  );

}

async function clockInHandler() {

  alert(
    "Clock In Submitted"
  );

}

async function clockOutHandler() {

  alert(
    "Clock Out Submitted"
  );

}

async function startBreakHandler() {

  alert(
    "Break Started"
  );

}

async function endBreakHandler() {

  alert(
    "Break Ended"
  );

}
