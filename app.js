const saved = localStorage.getItem("med_tracker_ping") || "GitHub Pages + localStorage ready.";
localStorage.setItem("med_tracker_ping", saved);
document.getElementById("status").textContent = saved;