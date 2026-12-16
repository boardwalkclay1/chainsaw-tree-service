/*
=================================================
CHAINSAW CLAY
STAFF NOTIFICATIONS
=================================================
*/

import {
  api,
  post,
  list,
  text,
  render,
  heading,
  field,
  wire,
  run
} from "./core.js";

let notices = [];
let unreadOnly = false;

/*
=================================================
CHECK UNREAD STATUS
=================================================
*/

function unread(notification) {

  if (notification.is_read !== undefined) {
    return (
      notification.is_read === 0 ||
      notification.is_read === false
    );
  }

  return !notification.read_at;
}

/*
=================================================
RENDER NOTIFICATIONS
=================================================
*/

function drawNotifications() {

  text(
    "notificationCount",
    notices.length
  );

  text(
    "unreadCount",
    notices.filter(unread).length
  );

  const filtered = unreadOnly
    ? notices.filter(unread)
    : notices;

  render(
    "notificationList",
    filtered,
    (card, notification) => {

      heading(
        card,
        notification.title
      );

      field(
        card,
        "Message",
        notification.message
      );

      field(
        card,
        "Date",
        notification.created_at
      );

      if (unread(notification)) {

        card.classList.add("unread");

        const button =
          document.createElement("button");

        button.type = "button";
        button.textContent = "Mark Read";

        button.addEventListener(
          "click",
          () => run(
            "notificationStatus",
            async () => {

              await post(
                `/staff/notifications/${
                  encodeURIComponent(notification.id)
                }/read`,
                {}
              );

              await loadNotifications();

            }
          )
        );

        card.appendChild(button);

      }

    }
  );
}

/*
=================================================
LOAD NOTIFICATIONS
=================================================
*/

export async function loadNotifications() {

  notices = list(
    await api("/staff/notifications")
  );

  drawNotifications();

  return notices;
}

/*
=================================================
SHOW ALL
=================================================
*/

wire(
  "showAllNotifications",
  () => {

    unreadOnly = false;

    drawNotifications();

  }
);

/*
=================================================
SHOW UNREAD
=================================================
*/

wire(
  "showUnreadNotifications",
  () => {

    unreadOnly = true;

    drawNotifications();

  }
);

/*
=================================================
MARK ALL READ
=================================================
*/

wire(
  "markAllRead",
  () => run(
    "notificationStatus",
    async () => {

      await post(
        "/staff/notifications/read-all",
        {}
      );

      await loadNotifications();

    }
  )
);

/*
=================================================
REFRESH
=================================================
*/

wire(
  "refreshNotifications",
  () => run(
    "notificationStatus",
    loadNotifications
  )
);

/*
=================================================
INITIAL LOAD
=================================================
*/

run(
  "notificationStatus",
  loadNotifications
);
