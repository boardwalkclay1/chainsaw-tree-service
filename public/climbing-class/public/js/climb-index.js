/* ============================
   SIDEBAR OPEN/CLOSE
   ============================ */
function toggleSidebar() {
  const bar = document.getElementById("sidebar");
  bar.classList.toggle("open");
}

document.addEventListener("DOMContentLoaded", () => {
  const sidebar = document.getElementById("sidebar");

  // Add close button once
  const closeBtn = document.createElement("div");
  closeBtn.id = "sidebar-close";
  closeBtn.textContent = "✕";
  closeBtn.onclick = () => sidebar.classList.remove("open");
  sidebar.appendChild(closeBtn);
});

/* ============================
   FLOATING LEAVES
   ============================ */
(function generateLeaves() {
  const container = document.getElementById("leaf-container");
  if (!container) return;

  for (let i = 0; i < 25; i++) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.style.left = Math.random() * 100 + "vw";
    leaf.style.animationDuration = (4 + Math.random() * 6) + "s";
    container.appendChild(leaf);
  }
})();

