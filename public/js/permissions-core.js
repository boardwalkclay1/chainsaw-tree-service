/*
=================================================
CHAINSAW CLAY
PERMISSIONS CORE
=================================================
*/

export class PermissionsCore {

  constructor() {

    this.roles = {

      admin: {

        dashboard: true,

        calendar: true,

        payroll: true,

        sales: true,

        students: true,

        employees: true,

        instructors: true,

        contractors: true,

        messaging: true,

        certificates: true,

        settings: true

      },

      instructor: {

        dashboard: true,

        calendar: true,

        students: true,

        attendance: true,

        certificates: true,

        messaging: true

      },

      student: {

        dashboard: true,

        calendar: true,

        guides: true,

        videos: true,

        certificates: true,

        messaging: true

      },

      employee: {

        dashboard: true,

        calendar: true,

        jobs: true,

        clockIn: true,

        clockOut: true,

        payroll: true,

        messaging: true

      },

      sales: {

        dashboard: true,

        calendar: true,

        leads: true,

        estimates: true,

        commissions: true,

        messaging: true

      },

      contractor: {

        dashboard: true,

        calendar: true,

        jobs: true,

        clockIn: true,

        clockOut: true

      }

    };

  }

  /*
  ================================================
  CHECK PERMISSION
  ================================================
  */

  can(

    role,

    permission

  ) {

    const permissions =
      this.roles[
        role
      ];

    if (
      !permissions
    ) {

      return false;

    }

    return !!permissions[
      permission
    ];

  }

  /*
  ================================================
  PAGE ACCESS
  ================================================
  */

  canAccessPage({

    role,

    page

  }) {

    return this.can(
      role,
      page
    );

  }

  /*
  ================================================
  EVENT ACCESS
  ================================================
  */

  canViewEvent({

    role,

    event

  }) {

    if (
      role ===
      "admin"
    ) {

      return true;

    }

    if (
      !event.visibility
    ) {

      return false;

    }

    return event.visibility.includes(
      role
    );

  }

  /*
  ================================================
  FILTER EVENTS
  ================================================
  */

  getVisibleEvents({

    role,

    events

  }) {

    return events.filter(

      event =>

        this.canViewEvent({

          role,

          event

        })

    );

  }

  /*
  ================================================
  NAVIGATION
  ================================================
  */

  getNavigation(

    role

  ) {

    const nav = [];

    if (
      this.can(
        role,
        "dashboard"
      )
    ) {

      nav.push(
        "dashboard"
      );

    }

    if (
      this.can(
        role,
        "calendar"
      )
    ) {

      nav.push(
        "calendar"
      );

    }

    if (
      this.can(
        role,
        "students"
      )
    ) {

      nav.push(
        "students"
      );

    }

    if (
      this.can(
        role,
        "employees"
      )
    ) {

      nav.push(
        "employees"
      );

    }

    if (
      this.can(
        role,
        "leads"
      )
    ) {

      nav.push(
        "leads"
      );

    }

    if (
      this.can(
        role,
        "payroll"
      )
    ) {

      nav.push(
        "payroll"
      );

    }

    if (
      this.can(
        role,
        "guides"
      )
    ) {

      nav.push(
        "guides"
      );

    }

    if (
      this.can(
        role,
        "videos"
      )
    ) {

      nav.push(
        "videos"
      );

    }

    if (
      this.can(
        role,
        "messaging"
      )
    ) {

      nav.push(
        "messages"
      );

    }

    return nav;

  }

  /*
  ================================================
  LEVEL COLORS
  ================================================
  */

  getLevelClass(

    level

  ) {

    switch (

      level?.toLowerCase()

    ) {

      case "beginner":
        return "level-beginner";

      case "intermediate":
        return "level-intermediate";

      case "advanced":
        return "level-advanced";

      case "master":
        return "level-master";

      case "instructor":
        return "level-instructor";

      default:
        return "level-default";

    }

  }

  /*
  ================================================
  ROLE HOMEPAGE
  ================================================
  */

  getLandingPage(

    role

  ) {

    const pages = {

      admin:
        "/admin/index.html",

      student:
        "/student/index.html",

      employee:
        "/employee/index.html",

      sales:
        "/sales/index.html",

      instructor:
        "/instructor/index.html",

      contractor:
        "/contractor/index.html"

    };

    return pages[
      role
    ] || "/";

  }

}
