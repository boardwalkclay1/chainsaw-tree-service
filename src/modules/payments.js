const API = "/api";

export async function createPayment(data){

const response =
await fetch(`${API}/payment`,{

method:"POST",

headers:{
"Content-Type":"application/json"
},

body:JSON.stringify(data)

});

return response.json();

}

export async function verifyPayment(id){

const response =
await fetch(`${API}/payment/${id}`);

return response.json();

}
