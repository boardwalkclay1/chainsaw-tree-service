const AUTH_KEY = "chainsaw_auth";

export function login(user){

localStorage.setItem(
AUTH_KEY,
JSON.stringify(user)
);

}

export function logout(){

localStorage.removeItem(
AUTH_KEY
);

window.location.reload();

}

export function getUser(){

return JSON.parse(
localStorage.getItem(AUTH_KEY) || "null"
);

}

export function isLoggedIn(){

return !!getUser();

}
