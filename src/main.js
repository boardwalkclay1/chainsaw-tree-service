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

window.auth = auth;

window.clients = clients;

window.students = students;

window.payments = payments;

window.messages = messages;

window.dashboard = dashboard;

console.log(
"Chainsaw Clay System Loaded"
);
