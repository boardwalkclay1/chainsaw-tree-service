/*
=================================================
CHAINSAW CLAY
MESSAGING CORE
=================================================
*/

export class MessagingCore {

  constructor() {

    this.conversations = [];

    this.messages = [];

    this.notifications = [];

  }

  /*
  =================================================
  CREATE CONVERSATION
  =================================================
  */

  createConversation({

    title = "",

    type = "direct",

    participants = []

  }) {

    const conversation = {

      id:
        crypto.randomUUID(),

      title,

      type,

      participants,

      createdAt:
        new Date()
        .toISOString(),

      archived:
        false

    };

    this.conversations.push(
      conversation
    );

    return conversation;

  }

  /*
  =================================================
  SEND MESSAGE
  =================================================
  */

  sendMessage({

    conversationId,

    senderId,

    message

  }) {

    const msg = {

      id:
        crypto.randomUUID(),

      conversationId,

      senderId,

      message,

      timestamp:
        new Date()
        .toISOString(),

      edited:
        false

    };

    this.messages.push(
      msg
    );

    const convo =
      this.getConversation(
        conversationId
      );

    if (convo) {

      convo.participants.forEach(

        participant => {

          if (
            participant !==
            senderId
          ) {

            this.createNotification({

              userId:
                participant,

              title:
                "New Message",

              message:
                "You received a new message"

            });

          }

        }

      );

    }

    return msg;

  }

  /*
  =================================================
  EDIT MESSAGE
  =================================================
  */

  editMessage({

    messageId,

    content

  }) {

    const msg =
      this.messages.find(

        m =>
          m.id ===
          messageId

      );

    if (!msg) {

      return false;

    }

    msg.message =
      content;

    msg.edited =
      true;

    msg.editedAt =
      new Date()
      .toISOString();

    return true;

  }

  /*
  =================================================
  DELETE MESSAGE
  =================================================
  */

  deleteMessage(
    messageId
  ) {

    this.messages =
      this.messages.filter(

        m =>
          m.id !==
          messageId

      );

  }

  /*
  =================================================
  GET CONVERSATION
  =================================================
  */

  getConversation(
    conversationId
  ) {

    return this.conversations.find(

      c =>
        c.id ===
        conversationId

    );

  }

  /*
  =================================================
  GET CONVERSATION MESSAGES
  =================================================
  */

  getMessages(
    conversationId
  ) {

    return this.messages.filter(

      message =>
        message.conversationId ===
        conversationId

    );

  }

  /*
  =================================================
  USER INBOX
  =================================================
  */

  getInbox(
    userId
  ) {

    return this.conversations.filter(

      convo =>

        convo.participants.includes(
          userId
        )

    );

  }

  /*
  =================================================
  JOB CHAT
  =================================================
  */

  createJobChat({

    eventId,

    crew

  }) {

    return this.createConversation({

      title:
        `Job ${eventId}`,

      type:
        "job",

      participants:
        crew

    });

  }

  /*
  =================================================
  CLASS CHAT
  =================================================
  */

  createClassChat({

    eventId,

    students

  }) {

    return this.createConversation({

      title:
        `Class ${eventId}`,

      type:
        "academy",

      participants:
        students

    });

  }

  /*
  =================================================
  ESTIMATE CHAT
  =================================================
  */

  createEstimateChat({

    estimateId,

    users

  }) {

    return this.createConversation({

      title:
        `Estimate ${estimateId}`,

      type:
        "estimate",

      participants:
        users

    });

  }

  /*
  =================================================
  BROADCAST
  =================================================
  */

  broadcast({

    users,

    title,

    message

  }) {

    users.forEach(

      userId =>

        this.createNotification({

          userId,

          title,

          message

        })

    );

  }

  /*
  =================================================
  NOTIFICATIONS
  =================================================
  */

  createNotification({

    userId,

    title,

    message

  }) {

    this.notifications.push({

      id:
        crypto.randomUUID(),

      userId,

      title,

      message,

      read:
        false,

      createdAt:
        new Date()
        .toISOString()

    });

  }

  /*
  =================================================
  USER NOTIFICATIONS
  =================================================
  */

  getNotifications(
    userId
  ) {

    return this.notifications.filter(

      n =>
        n.userId ===
        userId

    );

  }

  /*
  =================================================
  MARK READ
  =================================================
  */

  markRead(
    notificationId
  ) {

    const note =
      this.notifications.find(

        n =>
          n.id ===
          notificationId

      );

    if (!note) {

      return false;

    }

    note.read =
      true;

    return true;

  }

}
