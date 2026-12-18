
const STORAGE_KEY = "smart_med_tracker_v1";
const LOG_KEY="smart_med_tracker_v1";
let logs=JSON.parse(localStorage.getItem(LOG_KEY||"{}"));

function saveLogs(){
  localStorage.setItem(LOG_KEY,JSON.stringify(logs));
}

function renderLogs(){
  const box=document.getElementById("log-list");
  if(!logs.length){
    box.InnerHtML='<div class="meta">No doses logged yet.</div>';
    return;
  }
  box.innerHTML = logs.map((entry) => `
    <div class="log-item">
      <span><strong>${escapeHtml(entry.name)}</strong> — ${entry.stockLeft} left</span>
      <span class="log-time">${escapeHtml(entry.takenAt)}</span>
    </div>
  `).join("");
}

  
  

let role = "patient";
let filter = "all";

function shiftDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function defaultMeds() {
  return [
    { id: "1", name: "Telma 40", dosage: "1 tab before breakfast", time: "08:00", stock: 12, expiry: shiftDays(120), critical: true, taken: false },
    { id: "2", name: "Dolo 650", dosage: "1 tab after lunch", time: "13:30", stock: 2, expiry: shiftDays(90), critical: false, taken: false },
    { id: "3", name: "Benadryl Syrup", dosage: "10 ml at night", time: "21:30", stock: 6, expiry: shiftDays(14), critical: false, taken: true },
    { id: "4", name: "Vitamin D3", dosage: "1 cap after dinner", time: "20:30", stock: 8, expiry: shiftDays(-5), critical: false, taken: false }
  ];
}

function loadMeds() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = defaultMeds();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  return JSON.parse(raw);
}

let meds = loadMeds();

function saveMeds() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(meds));
}

function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.ceil((target - today) / 86400000);
}

function getFlags(m) {
  const days = daysUntil(m.expiry);
  return {
    expired: days < 0,
    expiringSoon: days >= 0 && days <= 30,
    lowStock: m.stock <= 3,
    days
  };
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function render() {
  document.getElementById("patientBtn").classList.toggle("active", role === "patient");
  document.getElementById("caregiverBtn").classList.toggle("active", role === "caregiver");
  document.getElementById("addSection").hidden = role === "caregiver";

  const banner = document.getElementById("alertBanner");
  const missedCritical = meds.filter((m) => m.critical && !m.taken);
  if (role === "caregiver") {
    banner.hidden = false;
    if (missedCritical.length) {
      banner.className = "banner warn";
      banner.textContent = `Caregiver alert: ${missedCritical.map((m) => m.name).join(", ")} not marked taken yet.`;
    } else {
      banner.className = "banner ok";
      banner.textContent = "All critical doses marked taken today.";
    }
  } else {
    banner.hidden = true;
  }

  const visible = meds.filter((m) => {
    if (filter === "all") return true;
    const f = getFlags(m);
    return f.expired || f.expiringSoon || f.lowStock;
  });

  const list = document.getElementById("medList");
  if (!visible.length) {
    list.innerHTML = `<div class="card">No medicines in this view.</div>`;
    return;
  }

  list.innerHTML = visible.map((m) => {
    const f = getFlags(m);
    const flagged = f.expired || f.expiringSoon || f.lowStock;
    const expiryLabel = f.expired
      ? "Expired"
      : f.expiringSoon
        ? `Expires in ${f.days}d`
        : `Exp ${m.expiry}`;

    return `
      <article class="card ${flagged ? "flagged" : ""}">
        <div class="row">
          <div>
            <strong>${escapeHtml(m.name)}</strong>
            <div class="meta">${escapeHtml(m.dosage)} · ${m.time} · ${m.stock} left</div>
            <div class="badges">
              <span class="badge ${m.taken ? "green" : ""}">${m.taken ? "Taken" : "Pending"}</span>
              <span class="badge ${f.expired || f.expiringSoon ? "red" : ""}">${expiryLabel}</span>
              ${f.lowStock ? `<span class="badge red">Low stock</span>` : ""}
              ${m.critical ? `<span class="badge">Critical</span>` : ""}
            </div>
          </div>
          <div class="actions">
            ${role === "patient" ? `<button class="btn primary" data-action="take" data-id="${m.id}" ${m.taken || m.stock === 0 ? "disabled" : ""}>Mark taken</button>` : ""}
            ${role === "patient" ? `<button class="btn" data-action="delete" data-id="${m.id}">Delete</button>` : ""}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

document.getElementById("patientBtn").addEventListener("click", () => {
  role = "patient";
  render();
});

document.getElementById("caregiverBtn").addEventListener("click", () => {
  role = "caregiver";
  render();
});

document.querySelectorAll(".chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    filter = btn.dataset.filter;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
    render();
  });
});

document.getElementById("medForm").addEventListener("submit", (e) => {
  e.preventDefault();
  meds.unshift({
    id: String(Date.now()),
    name: document.getElementById("name").value.trim(),
    dosage: document.getElementById("dosage").value.trim(),
    time: document.getElementById("time").value,
    stock: Number(document.getElementById("stock").value),
    expiry: document.getElementById("expiry").value,
    critical: document.getElementById("critical").checked,
    taken: false
  });
  saveMeds();
  e.target.reset();
  document.getElementById("time").value = "09:00";
  document.getElementById("stock").value = "10";
  document.getElementById("expiry").value = shiftDays(60);
  render();
});

document.getElementById("medList").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const med = meds.find((m) => m.id === btn.dataset.id);
  if (!med) return;

  if (btn.dataset.action === "take" && !med.taken && med.stock > 0) {
    med.taken = true;
    med.stock -= 1;
    logs.unshift({
      name:med.name,
      stockLeft:med.stock,
      takenAt:new Date().toLocaleString([], {day:"2-digit", month: "short", hour: "2-digit", minute: "2-digit"})
    });
    saveLogs();

  } else if (btn.dataset.action === "delete") {
    meds = meds.filter((m) => m.id !== btn.dataset.id);
  }
  saveMeds();
  render();
});

document.getElementById("newDayBtn").addEventListener("click", () => {
  meds.forEach((m) => {
    m.taken = false;
  });
  saveMeds();
  render();
});

document.getElementById("demoBtn").addEventListener("click", () => {
  meds = defaultMeds();
  saveMeds();
  render();
});

document.getElementById("expiry").value = shiftDays(60);
document.getElementById("clearLogsBtn").addEventListener("click",()=>{
  logs=[];
  saveLogs();
  renderLogs();
});
render();

