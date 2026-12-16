const enrollBtn =
document.getElementById(
"floatingEnrollBtn"
);

const enrollDrawer =
document.getElementById(
"enrollDrawer"
);

enrollBtn.addEventListener(
"click",
()=>{

enrollDrawer.classList.toggle(
"open"
);

}
);
