/*
=================================================
CHAINSAW CLAY
SYSTEM MODULE LOADER
=================================================
*/

import * as auth
from "./modules/auth.js";

import * as clients
from "./modules/clients.js";

import * as students
from "./modules/students.js";

import * as payments
from "./modules/payments.js";

import * as messages
from "./modules/messages.js";

import * as dashboard
from "./modules/dashboard.js";

import * as calendar
from "./modules/calendar.js";

import * as notifications
from "./modules/notifications.js";

import * as employees
from "./modules/employees.js";

import * as sales
from "./modules/sales.js";

import * as payroll
from "./modules/payroll.js";

import * as progress
from "./modules/progress.js";

import * as certificates
from "./modules/certificates.js";

import * as equipment
from "./modules/equipment.js";

/*
=================================================
SYSTEM MODULE REGISTRY
=================================================
*/

const modules = {
  auth,
  clients,
  students,
  payments,
  messages,
  dashboard,
  calendar,
  notifications,
  employees,
  sales,
  payroll,
  progress,
  certificates,
  equipment
};

/*
=================================================
BROWSER GLOBALS
=================================================
*/

if (typeof window !== "undefined") {

  Object.assign(window, modules);

  window.chainsawClay = modules;

  console.log(
    "Chainsaw Clay System Loaded"
  );

}

/*
=================================================
MODULE EXPORTS
=================================================
*/

export {
  auth,
  clients,
  students,
  payments,
  messages,
  dashboard,
  calendar,
  notifications,
  employees,
  sales,
  payroll,
  progress,
  certificates,
  equipment
};

export default modules;
