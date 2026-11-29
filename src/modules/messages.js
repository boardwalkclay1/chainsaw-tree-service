const API = "/api";

export async function sendMessage(data){

const response =
await fetch(`${API}/message`,{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}

export async function getMessages(){

const response =
await fetch(`${API}/messages`);

return response.json();

}
