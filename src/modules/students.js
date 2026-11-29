const API = "/api";

export async function createEnrollment(data){

const response =
await fetch(`${API}/enroll`,{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}

export async function getEnrollments(){

const response =
await fetch(`${API}/enrollments`);

return response.json();

}

export async function updateEnrollment(id,data){

const response =
await fetch(`${API}/enrollments/${id}`,{

method:"PUT",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}
