/*
==================================================
CHAINSAW CLAY
CALENDAR CORE
==================================================
*/

export class CalendarCore {

  constructor() {

    this.events = [];
    this.notifications = [];

  }

  /*
  ==================================================
  EVENT CREATION
  ==================================================
  */

  createEvent({

    id,
    title,
    description = "",
    shortDescription = "",

    type = "academy",

    startDate,
    endDate = null,

    startTime = null,
    endTime = null,

    location = "",

    visibility = ["student"],

    recurring = false,
    recurringType = null,

    maxSeats = 0,

    createdBy = null

  }) {

    const event = {

      id,

      title,

      description,

      shortDescription,

      type,

      startDate,

      endDate,

      startTime,

      endTime,

      location,

      visibility,

      recurring,

      recurringType,

      maxSeats,

      registered: [],

      attendees: [],

      createdBy,

      createdAt: new Date().toISOString()

    };

    this.events.push(event);

    return event;

  }

  /*
  ==================================================
  UPDATE EVENT
  ==================================================
  */

  updateEvent(eventId, updates) {

    const event = this.getEvent(eventId);

    if (!event) {

      return false;

    }

    Object.assign(
      event,
      updates
    );

    return true;

  }

  /*
  ==================================================
  DELETE EVENT
  ==================================================
  */

  deleteEvent(eventId) {

    this.events =
      this.events.filter(
        e => e.id !== eventId
      );

  }

  /*
  ==================================================
  GET EVENT
  ==================================================
  */

  getEvent(eventId) {

    return this.events.find(
      e => e.id === eventId
    );

  }

  /*
  ==================================================
  ROLE FILTERING
  ==================================================
  */

  getEventsForRole(role) {

    return this.events.filter(
      event =>
        event.visibility.includes(
          role
        )
    );

  }

  /*
  ==================================================
  STUDENT REGISTRATION
  ==================================================
  */

  registerUser({

    eventId,
    userId

  }) {

    const event =
      this.getEvent(eventId);

    if (!event) {

      return false;

    }

    if (
      event.maxSeats > 0 &&
      event.registered.length >= event.maxSeats
    ) {

      return false;

    }

    const alreadyRegistered =
      event.registered.includes(
        userId
      );

    if (alreadyRegistered) {

      return true;

    }

    event.registered.push(
      userId
    );

    this.createNotification({

      userId,

      title:
        "Class Registration",

      message:
        `Registered for ${event.title}`

    });

    return true;

  }

  /*
  ==================================================
  CANCEL REGISTRATION
  ==================================================
  */

  unregisterUser({

    eventId,
    userId

  }) {

    const event =
      this.getEvent(eventId);

    if (!event) {

      return false;

    }

    event.registered =
      event.registered.filter(
        id => id !== userId
      );

    return true;

  }

  /*
  ==================================================
  ATTENDANCE
  ==================================================
  */

  markAttendance({

    eventId,
    userId

  }) {

    const event =
      this.getEvent(eventId);

    if (!event) {

      return false;

    }

    if (
      !event.attendees.includes(
        userId
      )
    ) {

      event.attendees.push(
        userId
      );

    }

    return true;

  }

  /*
  ==================================================
  NOTIFICATIONS
  ==================================================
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

      createdAt:
        new Date()
          .toISOString(),

      read: false

    });

  }

  getNotifications(userId) {

    return this.notifications.filter(

      n =>
        n.userId === userId

    );

  }

  /*
  ==================================================
  UPCOMING EVENTS
  ==================================================
  */

  getUpcomingEvents(

    days = 7

  ) {

    const now =
      new Date();

    const future =
      new Date();

    future.setDate(
      future.getDate() + days
    );

    return this.events.filter(event => {

      const eventDate =
        new Date(
          event.startDate
        );

      return (

        eventDate >= now &&
        eventDate <= future

      );

    });

  }

  /*
  ==================================================
  EVENT PREVIEW
  USED FOR HOVER CARDS
  ==================================================
  */

  getPreview(eventId) {

    const event =
      this.getEvent(
        eventId
      );

    if (!event) {

      return null;

    }

    return {

      title:
        event.title,

      description:
        event.shortDescription,

      startDate:
        event.startDate,

      startTime:
        event.startTime,

      location:
        event.location,

      registered:
        event.registered.length,

      maxSeats:
        event.maxSeats

    };

  }

  /*
  ==================================================
  FUTURE DATABASE SAVE
  ==================================================
  */

  async save() {

    console.log(
      "save to D1 later"
    );

  }

  async load() {

    console.log(
      "load from D1 later"
    );

  }

}
