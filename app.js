import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  collection,
  getDocs,
  getFirestore,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const ADMIN_EMAIL = "asraful2853949101@gmail.com";
const FIRESTORE_DATABASE_ID = "ai-studio-android-dataexpe-9420dcc4-2172-4c71-ad06-387392ea3ede";

const firebaseConfig = {
  apiKey: "AIzaSyDdpF5AlUz9tW8ftbySJwkKwQ17GLxaeZI",
  authDomain: "gen-lang-client-0299978172.firebaseapp.com",
  projectId: "gen-lang-client-0299978172",
  storageBucket: "gen-lang-client-0299978172.firebasestorage.app",
  appId: "1:602590413575:android:c8aa1f254f01b4269e0184",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, FIRESTORE_DATABASE_ID);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

const elLoginGate = document.getElementById("login-gate");
const elDashboard = document.getElementById("dashboard");
const elGateError = document.getElementById("gate-error");
const elAdminPill = document.getElementById("admin-email-pill");
const btnSignIn = document.getElementById("btn-signin");
const btnSignInHero = document.getElementById("btn-signin-hero");
const btnSignOut = document.getElementById("btn-signout");
const btnRefreshUsers = document.getElementById("btn-refresh-users");
const inputSearch = document.getElementById("user-search");
const elUsersList = document.getElementById("users-list");
const elDetailEmpty = document.getElementById("detail-empty");
const elDetailContent = document.getElementById("detail-content");
const elDetailName = document.getElementById("detail-user-name");
const elDetailMeta = document.getElementById("detail-user-meta");
const elDateSelect = document.getElementById("date-select");
const btnExportCsv = document.getElementById("btn-export-csv");
const elAppsTbody = document.getElementById("apps-tbody");

let allUsers = [];
let selectedUser = null;
let selectedUserDays = [];

function showError(msg) {
  if (!msg) {
    elGateError.classList.add("hidden");
    elGateError.textContent = "";
    return;
  }
  elGateError.textContent = msg;
  elGateError.classList.remove("hidden");
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return "0 B";
  const kb = 1024;
  const mb = kb * 1024;
  const gb = mb * 1024;
  if (n >= gb) return `${(n / gb).toFixed(2)} GB`;
  if (n >= mb) return `${(n / mb).toFixed(2)} MB`;
  if (n >= kb) return `${(n / kb).toFixed(1)} KB`;
  return `${n} B`;
}

function formatDuration(ms) {
  const totalSec = Math.floor((Number(ms) || 0) / 1000);
  if (totalSec <= 0) return "0m";
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

function timestampToMs(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  return 0;
}

async function handleSignIn() {
  showError("");
  try {
    const cred = await signInWithPopup(auth, provider);
    if (cred.user.email !== ADMIN_EMAIL) {
      await signOut(auth);
      showError(`অনুমতি নেই: শুধু ${ADMIN_EMAIL} দিয়ে লগইন করা যাবে।`);
    }
  } catch (err) {
    showError(err?.message || "Google Sign-In সম্পন্ন হয়নি");
  }
}

btnSignIn.addEventListener("click", handleSignIn);
btnSignInHero.addEventListener("click", handleSignIn);
btnSignOut.addEventListener("click", () => signOut(auth));
btnRefreshUsers.addEventListener("click", () => loadConsentedUsers());
inputSearch.addEventListener("input", () => renderUsersList());
elDateSelect.addEventListener("change", () => renderSelectedDay());
btnExportCsv.addEventListener("click", () => exportSelectedDayCsv());

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    elLoginGate.classList.remove("hidden");
    elDashboard.classList.add("hidden");
    elAdminPill.classList.add("hidden");
    btnSignOut.classList.add("hidden");
    btnSignIn.classList.remove("hidden");
    return;
  }

  if (user.email !== ADMIN_EMAIL || !user.emailVerified) {
    await signOut(auth);
    showError(`অনুমতি নেই: ${user.email || "অজানা অ্যাকাউন্ট"} অ্যাডমিন হিসেবে নিবন্ধিত নয়।`);
    return;
  }

  showError("");
  elAdminPill.textContent = user.email;
  elAdminPill.classList.remove("hidden");
  btnSignIn.classList.add("hidden");
  btnSignOut.classList.remove("hidden");
  elLoginGate.classList.add("hidden");
  elDashboard.classList.remove("hidden");

  await loadConsentedUsers();
});

async function loadConsentedUsers() {
  elUsersList.textContent = "লোড হচ্ছে...";
  try {
    const q = query(
      collection(db, "users"),
      where("allowDeveloperView", "==", true)
    );
    const snap = await getDocs(q);
    allUsers = snap.docs
      .map((doc) => ({ id: doc.id, ...doc.data() }))
      .sort((a, b) => timestampToMs(b.lastSyncAt) - timestampToMs(a.lastSyncAt));

    document.getElementById("kpi-users").textContent = String(allUsers.length);
    renderUsersList();
  } catch (err) {
    elUsersList.textContent = `ডেটা লোড ব্যর্থ: ${err?.message || "Permission error"}`;
  }
}

function renderUsersList() {
  const term = inputSearch.value.trim().toLowerCase();
  const filtered = allUsers.filter((u) => {
    if (!term) return true;
    return (
      (u.displayName || "").toLowerCase().includes(term) ||
      (u.email || "").toLowerCase().includes(term) ||
      (u.phoneModel || "").toLowerCase().includes(term)
    );
  });

  elUsersList.replaceChildren();
  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "সম্মতিপ্রাপ্ত কোনো ব্যবহারকারী পাওয়া যায়নি।";
    elUsersList.appendChild(empty);
    return;
  }

  for (const user of filtered) {
    const btn = document.createElement("button");
    btn.className = "user-item" + (selectedUser?.id === user.id ? " active" : "");

    const nameEl = document.createElement("div");
    nameEl.className = "user-name";
    nameEl.textContent = user.displayName || "Unnamed User";

    const emailEl = document.createElement("div");
    emailEl.className = "user-sub";
    emailEl.textContent = `${user.email || ""} • ${user.phoneModel || "Unknown Phone"}`;

    const syncMs = timestampToMs(user.lastSyncAt);
    const syncEl = document.createElement("div");
    syncEl.className = "user-sub";
    syncEl.textContent = syncMs
      ? `সিঙ্ক: ${new Date(syncMs).toLocaleString()}`
      : "সিঙ্ক সময় নেই";

    btn.append(nameEl, emailEl, syncEl);
    btn.addEventListener("click", () => selectUser(user));
    elUsersList.appendChild(btn);
  }
}

async function selectUser(user) {
  selectedUser = user;
  renderUsersList();

  elDetailEmpty.classList.add("hidden");
  elDetailContent.classList.remove("hidden");
  elDetailName.textContent = user.displayName || "Unnamed User";
  elDetailMeta.textContent = `${user.email || ""} • ${user.phoneModel || "Unknown"} • ${user.androidVersion || ""}`;
  document.getElementById("kpi-phone").textContent = user.phoneModel || "—";

  elAppsTbody.replaceChildren();
  elDateSelect.replaceChildren();

  try {
    const q = query(
      collection(db, "users", user.id, "dailyAppUsage"),
      where("allowDeveloperView", "==", true)
    );
    const snap = await getDocs(q);
    selectedUserDays = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.dateKey || "").localeCompare(String(a.dateKey || "")));

    if (selectedUserDays.length === 0) {
      const opt = document.createElement("option");
      opt.textContent = "কোনো দিনের ডেটা নেই";
      elDateSelect.appendChild(opt);
      document.getElementById("kpi-screentime").textContent = "0m";
      document.getElementById("kpi-totaldata").textContent = "0 B";
      document.getElementById("day-dl").textContent = "0 B";
      document.getElementById("day-ul").textContent = "0 B";
      document.getElementById("day-bat").textContent = "0.0%";
      return;
    }

    selectedUserDays.forEach((day, index) => {
      const opt = document.createElement("option");
      opt.value = String(index);
      opt.textContent = day.dateKey || day.id;
      elDateSelect.appendChild(opt);
    });
    elDateSelect.value = "0";
    renderSelectedDay();
  } catch (err) {
    elDetailMeta.textContent = `ডেইলি ডেটা লোড ত্রুটি: ${err?.message || "error"}`;
  }
}

function renderSelectedDay() {
  const idx = Number(elDateSelect.value);
  const day = selectedUserDays[idx];
  elAppsTbody.replaceChildren();
  if (!day) return;

  const totalDl = Number(day.totalDownloadBytes) || 0;
  const totalUl = Number(day.totalUploadBytes) || 0;
  const totalScreen = Number(day.totalScreenTimeMs) || 0;
  const totalBat = Number(day.totalBatteryDropPercent) || 0;

  document.getElementById("kpi-screentime").textContent = formatDuration(totalScreen);
  document.getElementById("kpi-totaldata").textContent = formatBytes(totalDl + totalUl);
  document.getElementById("day-dl").textContent = formatBytes(totalDl);
  document.getElementById("day-ul").textContent = formatBytes(totalUl);
  document.getElementById("day-bat").textContent = `${totalBat.toFixed(1)}%`;

  const apps = Array.isArray(day.apps) ? [...day.apps] : [];
  apps.sort((a, b) => {
    const aBytes = (a.wifiRxBytes || 0) + (a.wifiTxBytes || 0) + (a.mobileRxBytes || 0) + (a.mobileTxBytes || 0);
    const bBytes = (b.wifiRxBytes || 0) + (b.wifiTxBytes || 0) + (b.mobileRxBytes || 0) + (b.mobileTxBytes || 0);
    return bBytes - aBytes || (b.foregroundTimeMs || 0) - (a.foregroundTimeMs || 0);
  });

  if (apps.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "muted";
    td.textContent = "এই তারিখে কোনো অ্যাপ রেকর্ড নেই।";
    tr.appendChild(td);
    elAppsTbody.appendChild(tr);
    return;
  }

  for (const appRow of apps) {
    const dl = (Number(appRow.wifiRxBytes) || 0) + (Number(appRow.mobileRxBytes) || 0);
    const ul = (Number(appRow.wifiTxBytes) || 0) + (Number(appRow.mobileTxBytes) || 0);
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    const nameStrong = document.createElement("div");
    nameStrong.textContent = appRow.appName || appRow.packageName || "App";
    const pkgSmall = document.createElement("div");
    pkgSmall.className = "muted";
    pkgSmall.textContent = appRow.packageName || "";
    tdName.append(nameStrong, pkgSmall);

    const tdTime = document.createElement("td");
    tdTime.className = "mono";
    tdTime.textContent = formatDuration(appRow.foregroundTimeMs);

    const tdDl = document.createElement("td");
    tdDl.className = "mono";
    tdDl.textContent = formatBytes(dl);

    const tdUl = document.createElement("td");
    tdUl.className = "mono";
    tdUl.textContent = formatBytes(ul);

    const tdTotal = document.createElement("td");
    tdTotal.className = "mono";
    tdTotal.textContent = formatBytes(dl + ul);

    const tdBat = document.createElement("td");
    tdBat.className = "mono";
    tdBat.textContent = `${(Number(appRow.estimatedBatteryPercent) || 0).toFixed(1)}%`;

    tr.append(tdName, tdTime, tdDl, tdUl, tdTotal, tdBat);
    elAppsTbody.appendChild(tr);
  }
}

function exportSelectedDayCsv() {
  const idx = Number(elDateSelect.value);
  const day = selectedUserDays[idx];
  if (!selectedUser || !day) return;

  const lines = ["userName,email,phoneModel,dateKey,appName,packageName,screenTimeMs,downloadBytes,uploadBytes,totalBytes,estimatedBatteryPercent"];
  const apps = Array.isArray(day.apps) ? day.apps : [];
  for (const a of apps) {
    const dl = (Number(a.wifiRxBytes) || 0) + (Number(a.mobileRxBytes) || 0);
    const ul = (Number(a.wifiTxBytes) || 0) + (Number(a.mobileTxBytes) || 0);
    const row = [
      selectedUser.displayName || "",
      selectedUser.email || "",
      selectedUser.phoneModel || "",
      day.dateKey || "",
      a.appName || "",
      a.packageName || "",
      Number(a.foregroundTimeMs) || 0,
      dl,
      ul,
      dl + ul,
      Number(a.estimatedBatteryPercent) || 0,
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
    lines.push(row.join(","));
  }

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `data-expert-${selectedUser.id}-${day.dateKey || "report"}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
