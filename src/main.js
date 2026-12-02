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

window.auth = auth;

window.clients = clients;

window.students = students;

window.payments = payments;

window.messages = messages;

window.dashboard = dashboard;

window.calendar = calendar;

window.notifications = notifications;

window.employees = employees;

window.sales = sales;

window.payroll = payroll;

window.progress = progress;

window.certificates = certificates;

window.equipment = equipment;

console.log(
  "Chainsaw Clay System Loaded"
);

console.log({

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

});
