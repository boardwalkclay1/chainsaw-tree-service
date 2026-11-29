const API = "/api";

export async function createLead(data){

const response =
await fetch(`${API}/lead`,{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}

export async function getLeads(){

const response =
await fetch(`${API}/lead`);

return response.json();

}

export async function updateLead(id,data){

const response =
await fetch(`${API}/lead/${id}`,{

method:"PUT",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}
