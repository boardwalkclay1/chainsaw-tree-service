/*
=================================================
NOTIFICATIONS MODULE
=================================================
*/

export async function getNotifications(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT *
        FROM notifications
        WHERE user_id = ?
        ORDER BY created_at DESC
      `)
      .bind(userId)
      .all();

  return result.results || [];

}

/*
=================================================
UNREAD COUNT
=================================================
*/

export async function getUnreadCount(
  env,
  userId
) {

  const result =
    await env.DB_chainsaw
      .prepare(`
        SELECT COUNT(*) as total
        FROM notifications
        WHERE user_id = ?
        AND is_read = 0
      `)
      .bind(userId)
      .first();

  return result?.total || 0;

}

/*
=================================================
CREATE NOTIFICATION
=================================================
*/

export async function createNotification(
  env,
  data
) {

  const id =
    crypto.randomUUID();

  await env.DB_chainsaw
    .prepare(`
      INSERT INTO notifications (

        id,

        user_id,

        title,

        message,

        notification_type,

        related_id,

        related_type,

        action_url,

        created_at

      )
      VALUES (

        ?, ?, ?, ?, ?, ?, ?, ?, ?

      )
    `)
    .bind(

      id,

      data.user_id,

      data.title,

      data.message,

      data.notification_type || null,

      data.related_id || null,

      data.related_type || null,

      data.action_url || null,

      new Date().toISOString()

    )
    .run();

  return {

    success: true,

    notificationId: id

  };

}

/*
=================================================
MARK READ
=================================================
*/

export async function markRead(
  env,
  notificationId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE id = ?
    `)
    .bind(notificationId)
    .run();

  return {

    success: true

  };

}

/*
=================================================
MARK ALL READ
=================================================
*/

export async function markAllRead(
  env,
  userId
) {

  await env.DB_chainsaw
    .prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE user_id = ?
    `)
    .bind(userId)
    .run();

  return {

    success: true

  };

}

/*
=================================================
DELETE NOTIFICATION
=================================================
*/

export async function deleteNotification(
  env,
  notificationId
) {

  await env.DB_chainsaw
    .prepare(`
      DELETE
      FROM notifications
      WHERE id = ?
    `)
    .bind(notificationId)
    .run();

  return {

    success: true

  };

}

/*
=================================================
USER BROADCAST
=================================================
*/

export async function broadcastToUsers(
  env,
  userIds,
  title,
  message,
  type = "announcement"
) {

  const now =
    new Date().toISOString();

  for (const userId of userIds) {

    await env.DB_chainsaw
      .prepare(`
        INSERT INTO notifications (

          id,
          user_id,

          title,
          message,

          notification_type,

          created_at

        )
        VALUES (

          ?, ?, ?, ?, ?, ?

        )
      `)
      .bind(

        crypto.randomUUID(),

        userId,

        title,

        message,

        type,

        now

      )
      .run();

  }

  return {

    success: true,

    recipients:
      userIds.length

  };

}

/*
=================================================
ROLE BROADCAST
=================================================
*/

export async function broadcastToRole(
  env,
  role,
  title,
  message
) {

  const users =
    await env.DB_chainsaw
      .prepare(`
        SELECT id
        FROM users
        WHERE role = ?
      `)
      .bind(role)
      .all();

  const userIds =

    (users.results || [])

    .map(
      user => user.id
    );

  return await broadcastToUsers(

    env,

    userIds,

    title,

    message,

    "role_broadcast"

  );

}

/*
=================================================
EVENT NOTIFICATION
=================================================
*/

export async function notifyEventParticipants(

  env,

  eventId,

  title,

  message

) {

  const users =
    await env.DB_chainsaw
      .prepare(`
        SELECT user_id
        FROM event_assignments
        WHERE event_id = ?
      `)
      .bind(eventId)
      .all();

  const userIds =

    (users.results || [])

    .map(
      row => row.user_id
    );

  return await broadcastToUsers(

    env,

    userIds,

    title,

    message,

    "event"

  );

}
