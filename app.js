const API_BASE = "/api";
const colors = [
  "#4488ff",
  "#aa55ff",
  "#ff6b35",
  "#44ff88",
  "#e8ff47",
  "#ff9944",
];
let currentAdmin = null;
let currentBranch = "Virudu Nagar";
let selectedViewId = null;
let recipientIds = new Set();
let recipients = [];
let members = [];
let filterBranch = "";
let filterStatus = "";
let filterSearch = "";

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("f-join").valueAsDate = new Date();
  document.addEventListener("click", (event) => {
    const dropdown = document.getElementById("recip-dropdown");
    if (
      !event.target.closest("#recip-dropdown") &&
      !event.target.closest("#recip-search")
    ) {
      dropdown.style.display = "none";
    }
  });
});

function selectBranch(branch, btn) {
  currentBranch = branch;
  document
    .querySelectorAll(".branch-btn")
    .forEach((x) => x.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.getElementById("sb-branch").textContent = currentBranch;
}

async function doLogin() {
  const user = document.getElementById("l-user").value.trim();
  const pass = document.getElementById("l-pass").value;
  const err = document.getElementById("l-err");
  err.textContent = "";
  if (!user || !pass) {
    err.textContent = "Enter username and password.";
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, pass }),
    });
    if (!response.ok) {
      const data = await response.json();
      err.textContent = data.error || "Invalid credentials.";
      return;
    }
    const data = await response.json();
    currentAdmin = data.admin;
    document.getElementById("login-screen").style.display = "none";
    document.getElementById("app").style.display = "flex";
    document.getElementById("sb-branch").textContent = currentBranch;
    document.getElementById("av-initials").textContent = currentAdmin.name
      .split(" ")
      .map((x) => x[0])
      .join("")
      .toUpperCase();
    document.getElementById("av-name").textContent = currentAdmin.name;
    document.getElementById("av-role").textContent = currentAdmin.role;
    document.getElementById("f-join").valueAsDate = new Date();
    await refreshAll();
  } catch (error) {
    err.textContent = "Unable to login. Check backend server.";
    console.error(error);
  }
}

function doLogout() {
  currentAdmin = null;
  document.getElementById("app").style.display = "none";
  document.getElementById("login-screen").style.display = "flex";
  document.getElementById("l-user").value = "";
  document.getElementById("l-pass").value = "";
}

async function fetchMembers() {
  try {
    const response = await fetch(`${API_BASE}/members`);
    if (!response.ok) throw new Error("Failed to load members");
    members = await response.json();
    return members;
  } catch (error) {
    toast("Unable to load members from server.");
    console.error(error);
    members = [];
    return members;
  }
}

function getNextId() {
  const max = members.reduce((currentMax, item) => {
    const idNum = parseInt((item.id || "").replace(/^MM-/, ""), 10);
    return Number.isFinite(idNum) ? Math.max(currentMax, idNum) : currentMax;
  }, 1000);
  return max + 1;
}

function showPage(page, el) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));
  document
    .querySelectorAll(".nav-item")
    .forEach((n) => n.classList.remove("active"));
  const pageEl = document.getElementById("page-" + page);
  if (pageEl) pageEl.classList.add("active");
  const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navEl) navEl.classList.add("active");

  const titles = {
    dashboard: ["Dashboard", "Overview of all gym activity"],
    members: ["All Members", "Manage and view member profiles"],
    "add-member": ["Add Member", "Register a new gym member"],
    fitness: ["Fitness Tests", "Physical assessment records"],
    memberships: ["Memberships", "Track membership status and payments"],
    "import-export": ["Import / Export", "Bulk manage member data"],
    messaging: ["WhatsApp Blast", "Send messages to your members"],
  };
  const [title, subtitle] = titles[page] || ["", ""];
  document.getElementById("page-title").textContent = title;
  document.getElementById("page-sub").textContent = subtitle;

  if (page === "members") renderMembers();
  if (page === "fitness") renderFitness();
  if (page === "memberships") renderMemberships();
  if (page === "dashboard") renderDashboard();
  if (page === "import-export")
    document.getElementById("exp-count").textContent = members.length;
  if (page === "add-member") {
    clearForm();
    document.getElementById("f-mid").value = "MM-" + getNextId();
    document.getElementById("f-branch").value = currentBranch;
  }
}

function switchTab(tab, el) {
  document
    .querySelectorAll(".tab-content")
    .forEach((t) => t.classList.remove("active"));
  document
    .querySelectorAll(".tab")
    .forEach((t) => t.classList.remove("active"));
  document.getElementById("tab-" + tab).classList.add("active");
  if (el) el.classList.add("active");
}

function calcBMI() {
  const height = parseFloat(document.getElementById("f-height").value);
  const weight = parseFloat(document.getElementById("f-weight").value);
  if (height && weight) {
    document.getElementById("f-bmi").value = (
      weight /
      (height / 100) ** 2
    ).toFixed(1);
  }
}

function buildMemberPayload() {
  return {
    name: document.getElementById("f-name").value.trim(),
    phone: document.getElementById("f-phone").value.trim(),
    age: document.getElementById("f-age").value,
    gender: document.getElementById("f-gender").value,
    email: document.getElementById("f-email").value,
    branch: document.getElementById("f-branch").value,
    goal: document.getElementById("f-goal").value,
    joinDate: document.getElementById("f-join").value,
    membershipId: document.getElementById("f-mid").value,
    membershipType: document.getElementById("f-mtype").value,
    membershipStatus: document.getElementById("f-mstatus").value,
    expiryDate: document.getElementById("f-expiry").value,
    fee: document.getElementById("f-fee").value,
    emergency: document.getElementById("f-emergency").value,
    height: document.getElementById("f-height").value,
    weight: document.getElementById("f-weight").value,
    bmi: document.getElementById("f-bmi").value,
    fat: document.getElementById("f-fat").value,
    hrBefore: document.getElementById("f-hr-before").value,
    hrAfter: document.getElementById("f-hr-after").value,
    km: document.getElementById("f-km").value,
    pushup: document.getElementById("f-pushup").value,
    squat: document.getElementById("f-squat").value,
    situp: document.getElementById("f-situp").value,
    flex: document.getElementById("f-flex").value,
    testNotes: document.getElementById("f-test-notes").value,
    medical: document.getElementById("f-medical").value,
    meds: document.getElementById("f-meds").value,
    allergies: document.getElementById("f-allergies").value,
    doctor: document.getElementById("f-doctor").value,
    docPhone: document.getElementById("f-doc-phone").value,
    report: document.getElementById("f-report").value,
    notes: document.getElementById("f-notes").value,
    addedBy: currentAdmin?.name || "System",
    addedAt: new Date().toISOString(),
  };
}

async function saveMember() {
  const name = document.getElementById("f-name").value.trim();
  const phone = document.getElementById("f-phone").value.trim();
  if (!name) return toast("Please enter member name");
  if (!phone) return toast("Please enter phone number");

  const editingId = document.getElementById("f-mid").dataset.editing;
  const payload = buildMemberPayload();

  try {
    let response;
    if (editingId) {
      response = await fetch(`${API_BASE}/members/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      response = await fetch(`${API_BASE}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    const data = await response.json();
    if (!response.ok) {
      return toast(data.error || "Unable to save member");
    }
    await fetchMembers();
    toast(editingId ? "Member updated!" : "Member added!");
    clearForm();
    document.getElementById("f-mid").value = "MM-" + getNextId();
    showPage(
      "members",
      document.querySelector('.nav-item[data-page="members"]'),
    );
  } catch (error) {
    console.error(error);
    toast("Save failed. Check server.");
  }
}

function clearForm() {
  const fields = [
    "f-name",
    "f-phone",
    "f-age",
    "f-gender",
    "f-email",
    "f-branch",
    "f-goal",
    "f-join",
    "f-mid",
    "f-mtype",
    "f-mstatus",
    "f-expiry",
    "f-fee",
    "f-emergency",
    "f-height",
    "f-weight",
    "f-bmi",
    "f-fat",
    "f-hr-before",
    "f-hr-after",
    "f-km",
    "f-pushup",
    "f-squat",
    "f-situp",
    "f-flex",
    "f-test-notes",
    "f-medical",
    "f-meds",
    "f-allergies",
    "f-doctor",
    "f-doc-phone",
    "f-report",
    "f-notes",
  ];
  fields.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  document.getElementById("f-mid").dataset.editing = "";
  document.getElementById("f-mid").value = "MM-" + getNextId();
  document.getElementById("f-join").valueAsDate = new Date();
}

function editMember(id) {
  const member = members.find((m) => m.id === id);
  if (!member) return;
  closeModal("modal-view");
  showPage("add-member", null);
  setTimeout(() => {
    const fields = {
      "f-name": member.name,
      "f-phone": member.phone,
      "f-age": member.age,
      "f-gender": member.gender,
      "f-email": member.email,
      "f-branch": member.branch,
      "f-goal": member.goal,
      "f-join": member.joinDate,
      "f-mid": member.membershipId,
      "f-mtype": member.membershipType,
      "f-mstatus": member.membershipStatus,
      "f-expiry": member.expiryDate,
      "f-fee": member.fee,
      "f-emergency": member.emergency,
      "f-height": member.height,
      "f-weight": member.weight,
      "f-bmi": member.bmi,
      "f-fat": member.fat,
      "f-hr-before": member.hrBefore,
      "f-hr-after": member.hrAfter,
      "f-km": member.km,
      "f-pushup": member.pushup,
      "f-squat": member.squat,
      "f-situp": member.situp,
      "f-flex": member.flex,
      "f-test-notes": member.testNotes,
      "f-medical": member.medical,
      "f-meds": member.meds,
      "f-allergies": member.allergies,
      "f-doctor": member.doctor,
      "f-doc-phone": member.docPhone,
      "f-report": member.report,
      "f-notes": member.notes,
    };
    Object.entries(fields).forEach(([fieldId, value]) => {
      const el = document.getElementById(fieldId);
      if (el) el.value = value || "";
    });
    document.getElementById("f-mid").dataset.editing = member.id;
  }, 100);
}

async function deleteMember(id) {
  if (!confirm("Delete this member permanently?")) return;
  try {
    const response = await fetch(`${API_BASE}/members/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const data = await response.json();
      return toast(data.error || "Delete failed");
    }
    await fetchMembers();
    toast("Member deleted");
    renderMembers();
    refreshAll();
    closeModal("modal-view");
  } catch (error) {
    console.error(error);
    toast("Delete failed.");
  }
}

function viewMember(id) {
  const member = members.find((m) => m.id === id);
  if (!member) return;
  selectedViewId = id;
  const initials = member.name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  const color = colors[member.name.charCodeAt(0) % colors.length];
  const bmiValue = parseFloat(member.bmi);
  let bmiCategory = "";
  let bmiColor = "var(--text)";
  if (bmiValue > 0) {
    if (bmiValue < 18.5) {
      bmiCategory = "Underweight";
      bmiColor = "var(--blue)";
    } else if (bmiValue < 25) {
      bmiCategory = "Normal";
      bmiColor = "var(--green)";
    } else if (bmiValue < 30) {
      bmiCategory = "Overweight";
      bmiColor = "var(--orange)";
    } else {
      bmiCategory = "Obese";
      bmiColor = "var(--red)";
    }
  }
  document.getElementById("modal-view-body").innerHTML = `
    <div class="profile-header">
      <div class="profile-avatar" style="background:${color}22;color:${color}">${initials}</div>
      <div class="profile-meta">
        <h2>${member.name}</h2>
        <div style="font-size:13px;color:var(--text3);margin-top:4px">${member.phone}${member.email ? " · " + member.email : ""}</div>
        <div class="profile-tags">
          <span class="badge ${member.membershipStatus === "Active" ? "badge-active" : member.membershipStatus === "Expired" ? "badge-expired" : "badge-pending"}">${member.membershipStatus || "—"}</span>
          <span class="badge ${member.branch === "Virudu Nagar" ? "badge-vn" : "badge-sa"}">${member.branch || "—"}</span>
          <span class="badge ${member.gender === "Male" ? "badge-m" : "badge-f"}">${member.gender || "—"}</span>
          <span class="badge" style="background:rgba(255,255,255,0.06);color:var(--text2)">${member.goal || "No goal set"}</span>
        </div>
      </div>
      <div style="margin-left:auto;text-align:right">
        <div class="membership-card" style="min-width:220px">
          <div class="mc-gym">MUSCLE MONSTER</div>
          <div class="mc-name">${member.name}</div>
          <div class="mc-id">${member.membershipId || "—"}</div>
          <div class="mc-row">
            <div><div class="mc-field-label">Branch</div><div class="mc-field-val">${member.branch || "—"}</div></div>
            <div><div class="mc-field-label">Type</div><div class="mc-field-val">${member.membershipType || "—"}</div></div>
            <div><div class="mc-field-label">Expires</div><div class="mc-field-val">${member.expiryDate || "—"}</div></div>
          </div>
        </div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div class="section-block">
        <h3>Personal Details</h3>
        <div class="detail-row"><span class="dr-key">Age</span><span class="dr-val">${member.age || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Joined</span><span class="dr-val">${member.joinDate || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Emergency</span><span class="dr-val">${member.emergency || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Fee Paid</span><span class="dr-val">₹${member.fee || "0"}</span></div>
      </div>
      <div class="section-block">
        <h3>Body Metrics</h3>
        <div class="detail-row"><span class="dr-key">Height</span><span class="dr-val">${member.height || "—"} cm</span></div>
        <div class="detail-row"><span class="dr-key">Weight</span><span class="dr-val">${member.weight || "—"} kg</span></div>
        <div class="detail-row"><span class="dr-key">BMI</span><span class="dr-val" style="color:${bmiColor}">${member.bmi || "—"} <span style="font-size:11px">${bmiCategory}</span></span></div>
        <div class="detail-row"><span class="dr-key">Body Fat</span><span class="dr-val">${member.fat || "—"} %</span></div>
      </div>
      <div class="section-block">
        <h3>12-Min Run Test</h3>
        <div class="detail-row"><span class="dr-key">HR Before</span><span class="dr-val">${member.hrBefore || "—"} bpm</span></div>
        <div class="detail-row"><span class="dr-key">HR After</span><span class="dr-val">${member.hrAfter || "—"} bpm</span></div>
        <div class="detail-row"><span class="dr-key">Distance</span><span class="dr-val">${member.km || "—"} km</span></div>
      </div>
      <div class="section-block">
        <h3>Strength Tests</h3>
        <div class="detail-row"><span class="dr-key">Push-ups</span><span class="dr-val">${member.pushup || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Squats</span><span class="dr-val">${member.squat || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Sit-ups</span><span class="dr-val">${member.situp || "—"}</span></div>
        <div class="detail-row"><span class="dr-key">Flexibility</span><span class="dr-val">${member.flex || "—"} cm</span></div>
      </div>
    </div>
    ${
      member.medical || member.meds || member.allergies
        ? `<div class="section-block"><h3>Medical Information</h3>
      ${member.medical ? `<div class="detail-row"><span class="dr-key">History</span><span class="dr-val" style="max-width:60%;text-align:right">${member.medical}</span></div>` : ""}
      ${member.meds ? `<div class="detail-row"><span class="dr-key">Medications</span><span class="dr-val">${member.meds}</span></div>` : ""}
      ${member.allergies ? `<div class="detail-row"><span class="dr-key">Allergies</span><span class="dr-val">${member.allergies}</span></div>` : ""}
      ${member.doctor ? `<div class="detail-row"><span class="dr-key">Doctor</span><span class="dr-val">${member.doctor} ${member.docPhone || ""}</span></div>` : ""}
    </div>`
        : ""
    }
    ${
      member.report || member.notes
        ? `<div class="section-block"><h3>Trainer Notes</h3>
      ${member.report ? `<div style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:10px">${member.report}</div>` : ""}
      ${member.notes ? `<div style="font-size:12px;color:var(--text3);font-style:italic">${member.notes}</div>` : ""}
    </div>`
        : ""
    }
  `;
  document.getElementById("modal-view").classList.add("open");
}

function editFromView() {
  editMember(selectedViewId);
}
function deleteFromView() {
  deleteMember(selectedViewId);
}
function waFromView() {
  const member = members.find((m) => m.id === selectedViewId);
  if (member) {
    closeModal("modal-view");
    showPage("messaging", null);
    setTimeout(() => addRecipientById(member.id), 200);
  }
}

function avatarHtml(name, size = 34) {
  const initials = name
    .split(" ")
    .map((x) => x[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const color = colors[name.charCodeAt(0) % colors.length];
  return `<div class="m-avatar" style="width:${size}px;height:${size}px;background:${color}22;color:${color}">${initials}</div>`;
}

function getFiltered() {
  return members.filter((member) => {
    if (filterBranch && member.branch !== filterBranch) return false;
    if (filterStatus && member.membershipStatus !== filterStatus) return false;
    if (filterSearch) {
      const token = filterSearch.toLowerCase();
      if (
        !member.name.toLowerCase().includes(token) &&
        !member.phone.includes(token) &&
        !(member.membershipId || "").toLowerCase().includes(token)
      )
        return false;
    }
    return true;
  });
}

function renderMembers() {
  const data = getFiltered();
  const tbody = document.getElementById("members-tbody");
  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty"><div class="empty-icon">👥</div><div class="empty-text">No members found</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = data
    .map(
      (member) => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:10px">${avatarHtml(member.name)}<div><div class="td-name">${member.name}</div><div style="font-size:11px;color:var(--text3)">${member.membershipId || ""}</div></div></div></td>
      <td>${member.phone}</td>
      <td>${member.age || "—"}${member.age ? " yrs" : ""} / ${member.gender ? member.gender[0] : "—"}</td>
      <td><span class="badge ${member.branch === "Virudu Nagar" ? "badge-vn" : "badge-sa"}">${member.branch || "—"}</span></td>
      <td>${member.membershipType || "—"}</td>
      <td>${member.joinDate || "—"}</td>
      <td><span class="badge ${member.membershipStatus === "Active" ? "badge-active" : member.membershipStatus === "Expired" ? "badge-expired" : "badge-pending"}">${member.membershipStatus || "—"}</span></td>
      <td><div style="display:flex;gap:6px">
        <button class="btn btn-secondary btn-sm" onclick="viewMember('${member.id}')">View</button>
        <button class="btn btn-secondary btn-sm" onclick="editMember('${member.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteMember('${member.id}')">Del</button>
      </div></td>
    </tr>
  `,
    )
    .join("");
}

function renderFitness() {
  const tbody = document.getElementById("fitness-tbody");
  const data = members.filter(
    (member) => member.height || member.weight || member.pushup,
  );
  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="12"><div class="empty"><div class="empty-icon">💪</div><div class="empty-text">No fitness data yet</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = data
    .filter((member) => {
      if (!filterSearch) return true;
      const token = filterSearch.toLowerCase();
      return (
        member.name.toLowerCase().includes(token) ||
        member.phone.includes(token)
      );
    })
    .map((member) => {
      const bmi = parseFloat(member.bmi);
      let color = "var(--text)";
      if (!Number.isNaN(bmi)) {
        if (bmi < 18.5) color = "var(--blue)";
        else if (bmi < 25) color = "var(--green)";
        else if (bmi < 30) color = "var(--orange)";
        else color = "var(--red)";
      }
      return `
      <tr>
        <td><div style="display:flex;align-items:center;gap:8px">${avatarHtml(member.name, 28)}<span class="td-name">${member.name}</span></div></td>
        <td>${member.height || "—"} cm</td><td>${member.weight || "—"} kg</td>
        <td><span style="color:${color};font-weight:600">${member.bmi || "—"}</span></td>
        <td>${member.fat || "—"} %</td><td>${member.hrBefore || "—"}</td><td>${member.hrAfter || "—"}</td>
        <td>${member.km || "—"}</td><td>${member.pushup || "—"}</td><td>${member.squat || "—"}</td>
        <td>${member.situp || "—"}</td><td>${member.flex || "—"}</td>
      </tr>
    `;
    })
    .join("");
}

function renderMemberships() {
  const active = members.filter(
    (member) => member.membershipStatus === "Active",
  ).length;
  const expired = members.filter(
    (member) => member.membershipStatus === "Expired",
  ).length;
  const pending = members.filter(
    (member) => member.membershipStatus === "Pending",
  ).length;
  const revenue = members.reduce(
    (sum, member) => sum + (parseFloat(member.fee) || 0),
    0,
  );
  document.getElementById("ms-active").textContent = active;
  document.getElementById("ms-expired").textContent = expired;
  document.getElementById("ms-pending").textContent = pending;
  document.getElementById("ms-revenue").textContent = revenue.toLocaleString();
  const tbody = document.getElementById("membership-tbody");
  if (!members.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty"><div class="empty-icon">🪪</div><div class="empty-text">No members yet</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = members
    .map(
      (member) => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:8px">${avatarHtml(member.name, 28)}<span class="td-name">${member.name}</span></div></td>
      <td><span style="font-family:'Space Mono',monospace;font-size:11px;color:var(--text3)">${member.membershipId || "—"}</span></td>
      <td>${member.membershipType || "—"}</td><td>${member.joinDate || "—"}</td>
      <td>${member.expiryDate || "—"}</td><td>₹${member.fee || "0"}</td>
      <td><span class="badge ${member.membershipStatus === "Active" ? "badge-active" : member.membershipStatus === "Expired" ? "badge-expired" : "badge-pending"}">${member.membershipStatus || "—"}</span></td>
      <td><div style="display:flex;gap:6px">
        <button class="btn btn-secondary btn-sm" onclick="viewMember('${member.id}')">View</button>
        <button class="btn btn-secondary btn-sm" onclick="renewMembership('${member.id}')">Renew</button>
      </div></td>
    </tr>
  `,
    )
    .join("");
}

function renewMembership(id) {
  const member = members.find((item) => item.id === id);
  if (!member) return;
  const newExpiry = prompt(
    "Enter new expiry date (YYYY-MM-DD):",
    member.expiryDate || "",
  );
  if (!newExpiry) return;
  member.expiryDate = newExpiry;
  member.membershipStatus = "Active";
  fetch(`${API_BASE}/members/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(member),
  })
    .then(async (response) => {
      if (response.ok) {
        await fetchMembers();
        renderMemberships();
        toast("Membership renewed!");
      } else {
        const data = await response.json();
        toast(data.error || "Renew failed");
      }
    })
    .catch(() => toast("Server error while renewing."));
}

function renderDashboard() {
  const total = members.length;
  const active = members.filter(
    (member) => member.membershipStatus === "Active",
  ).length;
  const branchCount = members.filter(
    (member) => member.branch === currentBranch,
  ).length;
  const today = new Date();
  const expiring = members.filter((member) => {
    if (!member.expiryDate) return false;
    const d = new Date(member.expiryDate);
    const diff = (d - today) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 7;
  }).length;
  document.getElementById("d-total").textContent = total;
  document.getElementById("d-active").textContent = active;
  document.getElementById("d-branch").textContent = branchCount;
  document.getElementById("d-expiring").textContent = expiring;
  document.getElementById("d-branch-name").textContent = currentBranch;

  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const counts = Array(12).fill(0);
  members.forEach((member) => {
    if (member.joinDate) {
      const monthIndex = new Date(member.joinDate).getMonth();
      if (!Number.isNaN(monthIndex)) counts[monthIndex] += 1;
    }
  });
  const maxCount = Math.max(...counts, 1);
  document.getElementById("monthly-bars").innerHTML = counts
    .map(
      (count, idx) =>
        `<div class="bar" style="height:${Math.max(4, (count / maxCount) * 100)}px;background:${idx % 2 ? "var(--accent)" : "var(--accent2)"}" title="${months[idx]}: ${count}"></div>`,
    )
    .join("");
  document.getElementById("monthly-labels").innerHTML = months
    .map((month) => `<div class="bar-lbl">${month.slice(0, 1)}</div>`)
    .join("");

  const vn = members.filter(
    (member) => member.branch === "Virudu Nagar",
  ).length;
  const sa = members.filter((member) => member.branch === "Sattur").length;
  const exp = members.filter(
    (member) => member.membershipStatus === "Expired",
  ).length;
  document.getElementById("lg-vn").textContent = `Virudu Nagar: ${vn}`;
  document.getElementById("lg-sa").textContent = `Sattur: ${sa}`;
  document.getElementById("lg-active").textContent = `Active: ${active}`;
  document.getElementById("lg-exp").textContent = `Expired: ${exp}`;
  drawDonut(vn, sa, active, exp);

  const recent = [...members]
    .sort((a, b) => new Date(b.addedAt || 0) - new Date(a.addedAt || 0))
    .slice(0, 5);
  document.getElementById("activity-list").innerHTML = recent.length
    ? recent
        .map(
          (member) => `
    <div class="activity-item">
      ${avatarHtml(member.name, 32)}
      <div style="flex:1"><div class="activity-text">${member.name} joined as member</div><div class="activity-time">${member.branch} · ${member.joinDate || "—"}</div></div>
      <span class="badge ${member.membershipStatus === "Active" ? "badge-active" : "badge-expired"}">${member.membershipStatus || "—"}</span>
    </div>
  `,
        )
        .join("")
    : '<div class="activity-text" style="padding:16px;color:var(--text3)">No activity yet. Add your first member!</div>';
}

function drawDonut(vn, sa, active, exp) {
  const canvas = document.getElementById("donut-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const data = [vn, sa, active, exp];
  const colorsArr = ["#4488ff", "#aa55ff", "#44ff88", "#ff4444"];
  const total = data.reduce((sum, value) => sum + value, 0) || 1;
  let startAngle = -Math.PI / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  data.forEach((value, idx) => {
    const angle = (value / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(50, 50);
    ctx.arc(50, 50, 40, startAngle, startAngle + angle);
    ctx.closePath();
    ctx.fillStyle = colorsArr[idx];
    ctx.fill();
    startAngle += angle;
  });
  ctx.beginPath();
  ctx.arc(50, 50, 22, 0, 2 * Math.PI);
  ctx.fillStyle = "#161616";
  ctx.fill();
  ctx.fillStyle = "#f0f0f0";
  ctx.font = "bold 14px Space Mono";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(total, 50, 50);
}

function filterMembers(value) {
  filterSearch = value;
  renderMembers();
}
function filterByBranch(value) {
  filterBranch = value;
  renderMembers();
}
function filterByStatus(value) {
  filterStatus = value;
  renderMembers();
}
function filterFitness(value) {
  filterSearch = value;
  renderFitness();
}

async function refreshAll() {
  await fetchMembers();
  renderDashboard();
}

function downloadTemplate() {
  const headers = [
    "name",
    "phone",
    "age",
    "gender",
    "email",
    "branch",
    "goal",
    "joinDate",
    "membershipType",
    "membershipStatus",
    "expiryDate",
    "fee",
    "height",
    "weight",
    "bmi",
    "fat",
    "hrBefore",
    "hrAfter",
    "km",
    "pushup",
    "squat",
    "situp",
    "flex",
    "medical",
    "notes",
  ];
  const sample = [
    "John Doe",
    "+91 98765 43210",
    "28",
    "Male",
    "john@email.com",
    "Virudu Nagar",
    "Weight Loss",
    "2025-01-01",
    "Monthly",
    "Active",
    "2025-02-01",
    "1200",
    "175",
    "75",
    "24.5",
    "20",
    "72",
    "130",
    "1.8",
    "25",
    "40",
    "30",
    "15",
    "",
    "Friendly member",
  ];
  const csv = [headers.join(","), sample.join(",")].join("\n");
  dlFile("muscle_monster_template.csv", "text/csv", csv);
  toast("Template downloaded!");
}

function importCSV(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (event) => {
    const lines = event.target.result.split("\n").filter((line) => line.trim());
    const headers = lines[0].split(",").map((header) => header.trim());
    let added = 0;
    let skipped = 0;
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i]
        .split(",")
        .map((value) => value.trim().replace(/^"|"$/g, ""));
      if (row.length < 2) continue;
      const record = {};
      headers.forEach((header, index) => (record[header] = row[index] || ""));
      if (!record.name || !record.phone) {
        skipped++;
        continue;
      }
      if (members.some((member) => member.phone === record.phone)) {
        skipped++;
        continue;
      }
      const payload = {
        ...record,
        membershipId: record.membershipId || `MM-${getNextId()}`,
        addedBy: currentAdmin?.name || "System",
        addedAt: new Date().toISOString(),
      };
      const response = await fetch(`${API_BASE}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        added++;
        await response.json();
      } else {
        skipped++;
      }
    }
    await fetchMembers();
    document.getElementById("import-result").textContent =
      `✓ Imported ${added} members. Skipped: ${skipped} (duplicates/invalid).`;
    toast(`Imported ${added} members!`);
  };
  reader.readAsText(file);
}

async function exportCSV(filter) {
  let data = members;
  if (filter === "vn")
    data = members.filter((member) => member.branch === "Virudu Nagar");
  else if (filter === "sa")
    data = members.filter((member) => member.branch === "Sattur");
  else if (filter === "active")
    data = members.filter((member) => member.membershipStatus === "Active");
  else if (filter === "expired")
    data = members.filter((member) => member.membershipStatus === "Expired");
  const headers = [
    "name",
    "phone",
    "age",
    "gender",
    "email",
    "branch",
    "goal",
    "joinDate",
    "membershipId",
    "membershipType",
    "membershipStatus",
    "expiryDate",
    "fee",
    "height",
    "weight",
    "bmi",
    "fat",
    "hrBefore",
    "hrAfter",
    "km",
    "pushup",
    "squat",
    "situp",
    "flex",
    "medical",
    "notes",
  ];
  const csvBody = data
    .map((member) =>
      headers
        .map((key) => `"${(member[key] || "").toString().replace(/"/g, '""')}"`)
        .join(","),
    )
    .join("\n");
  dlFile(
    `muscle_monster_${filter}_${new Date().toISOString().slice(0, 10)}.csv`,
    "text/csv",
    [headers.join(","), csvBody].join("\n"),
  );
  document.getElementById("exp-date").textContent = new Date().toLocaleString();
  document.getElementById("exp-count").textContent = members.length;
  toast("Exported successfully!");
}

function dlFile(name, type, content) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([content], { type }));
  anchor.download = name;
  anchor.click();
}

function addGroup(group) {
  let list = [];
  if (group === "all") list = members;
  else if (group === "vn")
    list = members.filter((member) => member.branch === "Virudu Nagar");
  else if (group === "sa")
    list = members.filter((member) => member.branch === "Sattur");
  else if (group === "active")
    list = members.filter((member) => member.membershipStatus === "Active");
  else if (group === "expired")
    list = members.filter((member) => member.membershipStatus === "Expired");
  else if (group === "expiring") {
    const today = new Date();
    list = members.filter((member) => {
      if (!member.expiryDate) return false;
      const expiry = new Date(member.expiryDate);
      const diff = (expiry - today) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 7;
    });
  }
  list.forEach((member) => addRecipientById(member.id));
}

function addRecipientById(id) {
  const member = members.find((item) => item.id === id);
  if (!member || recipientIds.has(member.id)) return;
  recipientIds.add(member.id);
  recipients.push(member);
  renderRecipients();
}

function removeRecipient(id) {
  recipientIds.delete(id);
  recipients = recipients.filter((member) => member.id !== id);
  renderRecipients();
}

function renderRecipients() {
  document.getElementById("recip-count").textContent = recipients.length;
  const tags = recipients
    .slice(0, 20)
    .map(
      (member) => `
    <div class="rtag">${member.name.split(" ")[0]}<span class="rtag-x" onclick="removeRecipient('${member.id}')">✕</span></div>
  `,
    )
    .join("");
  document.getElementById("recip-tags").innerHTML =
    tags +
    (recipients.length > 20
      ? `<div class="rtag">+${recipients.length - 20} more</div>`
      : "");
  updateWaLinks();
}

function searchRecipients(value) {
  const dropdown = document.getElementById("recip-dropdown");
  if (!value) {
    dropdown.style.display = "none";
    return;
  }
  const found = members.filter(
    (member) =>
      member.name.toLowerCase().includes(value.toLowerCase()) ||
      member.phone.includes(value),
  );
  dropdown.innerHTML = found
    .slice(0, 6)
    .map(
      (member) => `
    <div onclick="addRecipientById('${member.id}'); document.getElementById('recip-search').value=''; document.getElementById('recip-dropdown').style.display='none'" style="padding:10px 14px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--border);color:var(--text2)" onmouseover="this.style.background='var(--bg4)'" onmouseout="this.style.background=''">
      <b style="color:var(--text)">${member.name}</b> · ${member.phone}
    </div>
  `,
    )
    .join("");
  dropdown.style.display = found.length ? "block" : "none";
}

const TEMPLATES = {
  renewal: `Hi {name}! 👋\n\nYour Muscle Monster gym membership is expiring on {expiry}. Don't miss a day of your fitness journey!\n\nRenew now at your nearest branch:\n📍 Virudu Nagar | Sattur\n\nFor queries, contact us anytime. 💪\n\n— Muscle Monster Gym`,
  welcome: `Welcome to Muscle Monster! 🎉\n\nHi {name}, we're thrilled to have you as part of our gym family!\n\nYour membership is now active. Come in anytime and let's start your transformation journey! 💪\n\nBranch: Virudu Nagar | Sattur\n\n— Muscle Monster Gym`,
  offer: `Special Offer for Members! 🔥\n\nHi {name}! Exclusive deal just for you — Renew your membership this month and get 1 month FREE! 🎁\n\nOffer valid for limited time. Visit your branch today!\n\n— Muscle Monster Gym`,
  holiday: `Holiday Notice 🎄\n\nDear {name},\n\nOur gym will remain closed on [date] for the holiday. We'll be back in full swing right after!\n\nHappy holidays from all of us at Muscle Monster! 💪\n\n— Muscle Monster Gym`,
};

function loadTemplate(key) {
  if (TEMPLATES[key]) {
    document.getElementById("wa-msg").value = TEMPLATES[key];
    updatePreview();
  }
}

function updatePreview() {
  const msg = document.getElementById("wa-msg").value;
  document.getElementById("char-count").textContent = msg.length;
  const previewText = msg
    .replace(/{name}/g, recipients[0]?.name || "Member")
    .replace(/{expiry}/g, recipients[0]?.expiryDate || "soon");
  document.getElementById("wa-preview-text").textContent =
    previewText || "Your message will appear here...";
  updateWaLinks();
}

function updateWaLinks() {
  const msg = document.getElementById("wa-msg").value;
  const container = document.getElementById("wa-links");
  if (!recipients.length || !msg) {
    container.innerHTML =
      '<div style="color:var(--text3);font-size:12px">Add recipients and compose a message to generate WhatsApp links.</div>';
    return;
  }
  container.innerHTML =
    recipients
      .slice(0, 10)
      .map((member) => {
        const personalized = msg
          .replace(/{name}/g, member.name)
          .replace(/{expiry}/g, member.expiryDate || "soon");
        const phone = member.phone.replace(/\D/g, "");
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
        return `<a href="${url}" target="_blank" style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--bg3);border-radius:8px;text-decoration:none;border:1px solid var(--border);transition:border-color .2s" onmouseover="this.style.borderColor='var(--green)'" onmouseout="this.style.borderColor='var(--border)'"><div class="m-avatar" style="width:28px;height:28px;background:var(--accent)22;color:var(--accent)">${member.name
          .split(" ")
          .map((x) => x[0])
          .join("")
          .slice(
            0,
            2,
          )}</div><div style="flex:1;min-width:0"><div style="font-size:13px;color:var(--text);font-weight:500">${member.name}</div><div style="font-size:11px;color:var(--text3)">${member.phone}</div></div><span style="color:var(--green);font-size:12px">Open ↗</span></a>`;
      })
      .join("") +
    (recipients.length > 10
      ? `<div style="font-size:12px;color:var(--text3);padding:8px">+ ${recipients.length - 10} more links. Click "Open WhatsApp Blast" to send all.</div>`
      : "");
}

function sendWhatsApp() {
  const msg = document.getElementById("wa-msg").value;
  if (!msg) return toast("Please compose a message first!");
  if (!recipients.length) return toast("Please add recipients first!");
  recipients.forEach((member, index) => {
    const personalized = msg
      .replace(/{name}/g, member.name)
      .replace(/{expiry}/g, member.expiryDate || "soon");
    const phone = member.phone.replace(/\D/g, "");
    setTimeout(
      () =>
        window.open(
          `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`,
          "_blank",
        ),
      index * 500,
    );
  });
  toast(`Opening ${recipients.length} WhatsApp chats...`);
}

function copyLinks() {
  const msg = document.getElementById("wa-msg").value;
  const links = recipients
    .map((member) => {
      const personalized = msg
        .replace(/{name}/g, member.name)
        .replace(/{expiry}/g, member.expiryDate || "soon");
      return `${member.name}: https://wa.me/${member.phone.replace(/\D/g, "")}?text=${encodeURIComponent(personalized)}`;
    })
    .join("\n");
  navigator.clipboard
    .writeText(links)
    .then(() => toast("Links copied to clipboard!"))
    .catch(() => toast("Copy failed"));
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

document.querySelectorAll(".modal-overlay").forEach((overlay) =>
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) overlay.classList.remove("open");
  }),
);

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}
