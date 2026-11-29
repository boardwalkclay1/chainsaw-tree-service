import { getLeads }
from "./clients.js";

import { getEnrollments }
from "./students.js";

export async function loadDashboard(){

const leads =
await getLeads();

const students =
await getEnrollments();

return {

leadCount:
leads.length,

studentCount:
students.length,

leads,

students

};

}
