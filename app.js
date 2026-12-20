// ===== Quli / Mazdoor Card app - AC Office Taftan =====
const $ = id => document.getElementById(id);
const URDU_DEFAULTS = {
  u_t1: "حکومتِ پاکستان",
  u_t2: "دفتر اسسٹنٹ کمشنر تفتان",
  u_t3: "قلی / مزدور کارڈ - بڈوکی گیٹ",
  u_sno: "سیریل نمبر", u_name: "نام", u_father: "ولدیت", u_cnic: "شناختی کارڈ نمبر",
  u_sign: "دستخط اسسٹنٹ کمشنر / مرزبان G-2",
  u_back: "اسلامی جمہوریہ پاکستان",
  u_rules: "۱۔ یہ کارڈ صرف بڈوکی گیٹ تفتان پر قلی / مزدوری کے لیے کارآمد ہے۔\n۲۔ یہ کارڈ ناقابلِ منتقلی ہے۔\n۳۔ گمشدگی کی صورت میں فوراً دفتر اسسٹنٹ کمشنر تفتان کو اطلاع دیں۔",
  u_thumb: "نشانِ انگوٹھا",
  u_office: "دفتر اسسٹنٹ کمشنر تفتان، ضلع چاغی، بلوچستان",
};
const TEXT_FIELDS = ["apiUrl", "apiKey", "phone", ...Object.keys(URDU_DEFAULTS)];
const CHECKS = ["showThumb", "withBack"];
const store = {
  get(k, def) { try { const v = localStorage.getItem("qc_" + k); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem("qc_" + k, JSON.stringify(v)); return true; } catch { return false; } },
};

// ---------- settings ----------
let S = {};
function loadSettings() {
  const saved = store.get("settings", {});
  // update older saved wording: gate name spelling, and rule 3 removed
  for (const k in saved) if (typeof saved[k] === "string") saved[k] = saved[k].replace(/بادوکی/g, "بڈوکی");
  if (typeof saved.u_rules === "string" && saved.u_rules.includes("ڈیوٹی کے دوران"))
    saved.u_rules = saved.u_rules.split("\n").filter(l => !l.includes("ڈیوٹی کے دوران")).join("\n").replace("۴۔", "۳۔");
  TEXT_FIELDS.forEach(k => $(k).value = saved[k] ?? URDU_DEFAULTS[k] ?? "");
  CHECKS.forEach(k => $(k).checked = saved[k] ?? true);
  $("sno").value = store.get("nextSno", "0001");
  readSettings();
}
function readSettings() {
  S = {};
  TEXT_FIELDS.forEach(k => S[k] = $(k).value.trim());
  S.u_rules = $("u_rules").value;
  CHECKS.forEach(k => S[k] = $(k).checked);
  store.set("settings", S);
  $("setupMsg").style.display = online() ? "none" : "block";
}
const online = () => /^https:\/\/script\.google(usercontent)?\.com\/.+\/exec$/.test(S.apiUrl || "");
TEXT_FIELDS.concat(CHECKS).forEach(k => $(k).addEventListener("change", readSettings));
$("resetText").onclick = () => { Object.entries(URDU_DEFAULTS).forEach(([k, v]) => $(k).value = v); readSettings(); };

const loadImg = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const fileToDataURL = f => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
async function shrink(dataUrl, max, type = "image/png") {
  const img = await loadImg(dataUrl); if (!img) return "";
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = img.width * s; c.height = img.height * s;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL(type, 0.9);
}
const imgs = { logo: null, sign: null };
async function loadOfficeImages() { imgs.logo = await loadImg(store.get("logo", "")); imgs.sign = await loadImg(store.get("sign", "")); }
["logo", "sign"].forEach(k => $(k + "In").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  store.set(k, await shrink(await fileToDataURL(f), 600)); await loadOfficeImages();
  alert((k === "logo" ? "Logo" : "Signature") + " saved.");
}));
$("clearImgs").onclick = async () => { store.set("logo", ""); store.set("sign", ""); await loadOfficeImages(); alert("Removed."); };

// ---------- screens ----------
function show(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("on", s.id === id));
  $("bar").style.display = id === "sForm" ? "flex" : "none";
  $("backBtn").style.display = id === "sForm" ? "none" : "block";
  $("setBtn").style.display = id === "sSet" ? "none" : "block";
  $("title").textContent = { sForm: "Quli / Mazdoor Card", sResult: "Card ready", sSet: "Settings" }[id];
  window.scrollTo(0, 0);
}
$("setBtn").onclick = () => show("sSet");
$("backBtn").onclick = () => { readSettings(); show("sForm"); };

// ---------- photo with zoom / drag ----------
const pcv = $("photoCv"), pctx = pcv.getContext("2d");
let src = null, zoom = 1, ox = 0, oy = 0;
function drawPhoto() {
  pctx.fillStyle = "#fff"; pctx.fillRect(0, 0, pcv.width, pcv.height);
  if (!src) return;
  const base = Math.max(pcv.width / src.width, pcv.height / src.height), s = base * zoom;
  const w = src.width * s, h = src.height * s;
  const maxX = (w - pcv.width) / 2, maxY = (h - pcv.height) / 2;
  ox = Math.max(-maxX, Math.min(maxX, ox)); oy = Math.max(-maxY, Math.min(maxY, oy));
  pctx.drawImage(src, (pcv.width - w) / 2 + ox, (pcv.height - h) / 2 + oy, w, h);
}
async function setPhoto(file) {
  if (!file) return;
  src = await loadImg(await shrink(await fileToDataURL(file), 1400, "image/jpeg"));
  zoom = 1; ox = oy = 0; $("zoom").value = 1;
  $("ph").style.display = src ? "none" : "flex";
  $("zoomBox").classList.toggle("on", !!src);
  drawPhoto();
}
$("camBtn").onclick = () => $("camInput").click();
$("galBtn").onclick = () => $("galInput").click();
$("camInput").onchange = e => { setPhoto(e.target.files[0]); e.target.value = ""; };
$("galInput").onchange = e => { setPhoto(e.target.files[0]); e.target.value = ""; };
$("zoom").oninput = e => { zoom = +e.target.value; drawPhoto(); };
let drag = null;
$("frame").addEventListener("pointerdown", e => { if (!src) return; drag = { x: e.clientX, y: e.clientY }; $("frame").setPointerCapture(e.pointerId); });
$("frame").addEventListener("pointermove", e => {
  if (!drag) return;
  const k = pcv.width / $("frame").clientWidth;
  ox += (e.clientX - drag.x) * k; oy += (e.clientY - drag.y) * k; drag = { x: e.clientX, y: e.clientY }; drawPhoto();
});
["pointerup", "pointercancel"].forEach(ev => $("frame").addEventListener(ev, () => drag = null));

// ---------- form helpers ----------
$("cnic").addEventListener("input", e => {
  const d = e.target.value.replace(/\D/g, "").slice(0, 13);
  e.target.value = d.slice(0, 5) + (d.length > 5 ? "-" + d.slice(5, 12) : "") + (d.length > 12 ? "-" + d.slice(12) : "");
});
function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), b => abc[b % abc.length]).join("");
}
function nextSno(s) {
  const m = String(s).match(/^(.*?)(\d+)$/);
  return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, "0") : s;
}
const busy = (on, txt) => { $("busy").classList.toggle("on", on); if (txt) $("busyTxt").textContent = txt; };

// ---------- server & offline queue ----------
async function callServer(body, timeoutMs = 25000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(S.apiUrl, { method: "POST", signal: ctl.signal, headers: { "Content-Type": "text/plain;charset=utf-8" },
                                      body: JSON.stringify({ key: S.apiKey, ...body }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || "Server error");
    return j;
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "No response (weak signal?)" : e.message === "Failed to fetch" ? "No internet connection" : e.message);
  } finally { clearTimeout(t); }
}
const queue = () => store.get("queue", []);
function updatePending() {
  const n = queue().length;
  $("pending").classList.toggle("on", n > 0);
  $("pendingTxt").textContent = `${n} card(s) not uploaded yet. Their QR codes will work after upload.`;
}
let syncing = false;
async function syncQueue(manual) {
  if (syncing || !online()) return;
  let q = queue(); if (!q.length) return;
  syncing = true; if (manual) busy(true, "Uploading…");
  let failed = "";
  for (const rec of q.slice()) {
    try { await callServer({ action: "save", ...rec }); q = queue().filter(r => r.id !== rec.id); store.set("queue", q); }
    catch (e) { failed = e.message; break; }
  }
  syncing = false; busy(false); updatePending();
  if (manual) alert(failed ? "Upload failed: " + failed : "All cards uploaded.");
}
$("syncBtn").onclick = () => syncQueue(true);
window.addEventListener("online", () => syncQueue(false));

$("testBtn").onclick = async () => {
  readSettings();
  const m = $("testMsg"); m.style.display = "block";
  if (!online()) { m.className = "msg bad"; m.textContent = "The URL must start with https://script.google.com/ and end with /exec"; return; }
  m.className = "msg"; m.textContent = "Testing…";
  try { const j = await callServer({ action: "test" }); m.className = "msg ok"; m.textContent = `Connected ✓  ${j.count} card(s) saved so far.`; }
  catch (e) { m.className = "msg bad"; m.textContent = "Failed: " + e.message; }
};

// ---------- make card ----------
let lastPdf = null, lastName = "";
$("makeBtn").onclick = async () => {
  readSettings();
  const rec = { sno: $("sno").value.trim(), name: $("name").value.trim().toUpperCase(),
                father: $("father").value.trim().toUpperCase(), cnic: $("cnic").value };
  const err = !src ? "Please take the photo first." : !rec.sno ? "Enter S. No." : !rec.name ? "Enter Name." :
              !rec.father ? "Enter Father Name." : !/^\d{5}-\d{7}-\d$/.test(rec.cnic) ? "CNIC must have 13 digits." : "";
  $("err").textContent = err;
  if (err) { if (!src) $("camBtn").scrollIntoView({ block: "center" }); return; }

  rec.id = newId();
  rec.photo = pcv.toDataURL("image/jpeg", 0.82);
  $("makeBtn").disabled = true;

  // 1. upload
  let msg, cls;
  if (online()) {
    busy(true, "Uploading…");
    try { await callServer({ action: "save", ...rec }); msg = "✓ Saved online. QR code is active."; cls = "ok"; }
    catch (e) {
      const q = queue(); q.push(rec);
      const stored = store.set("queue", q);
      msg = stored ? `⚠ Not uploaded (${e.message}). Saved on phone; it will upload automatically when internet is back.`
                   : `⚠ Not uploaded (${e.message}) and phone storage is full. Upload pending cards, then make this card again.`;
      cls = "warn";
    }
  } else { msg = "Online saving is not set up, so the QR code shows text only."; cls = "warn"; }

  // 2. draw card + PDF
  busy(true, "Making card…");
  try {
    await Promise.all([document.fonts.load('20px "Nastaliq"', "پاکستان"), document.fonts.load('bold 20px "Nastaliq"', "پاکستان")]);
    const qr = online() ? `${S.apiUrl}?id=${rec.id}`
                        : `AC Office Taftan - Quli/Mazdoor Card\nS.No: ${rec.sno}\nName: ${rec.name}\nFather: ${rec.father}\nCNIC: ${rec.cnic}`;
    const set = { ...S, logoImg: imgs.logo, signImg: imgs.sign };
    const front = newCanvas(), back = newCanvas();
    drawFront(front, { ...rec, photo: await loadImg(rec.photo), qr }, set);
    drawBack(back, set);
    const pdf = new jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: [CARD_W, CARD_H], compress: true });
    pdf.addImage(front.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, CARD_W, CARD_H);
    if (S.withBack) { pdf.addPage([CARD_W, CARD_H], "landscape"); pdf.addImage(back.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, CARD_W, CARD_H); }
    pdf.setProperties({ title: `Quli Card ${rec.sno} - ${rec.name}` });
    lastPdf = pdf.output("blob");
    lastName = `Card_${rec.sno}_${rec.name.replace(/[^A-Z0-9]+/g, "_")}.pdf`;
    $("imgFront").src = front.toDataURL("image/jpeg", 0.85);
    $("imgBack").src = back.toDataURL("image/jpeg", 0.85);
    $("imgBack").style.display = S.withBack ? "block" : "none";
  } catch (e) {
    busy(false); $("makeBtn").disabled = false;
    alert("Could not make the card: " + e.message); return;
  }

  // 3. next serial number
  store.set("nextSno", nextSno(rec.sno));
  busy(false); $("makeBtn").disabled = false;
  $("resMsg").className = "msg " + cls; $("resMsg").textContent = msg;
  updatePending();
  show("sResult");
  savePdf();
};

function savePdf() {
  if (!lastPdf) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(lastPdf); a.download = lastName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("saveBtn").onclick = savePdf;
$("shareBtn").onclick = async () => {
  const file = new File([lastPdf], lastName, { type: "application/pdf" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: lastName }); } catch {}
  } else alert("Sharing is not supported on this phone. Use Save PDF.");
};
$("newBtn").onclick = () => {
  ["name", "father", "cnic"].forEach(k => $(k).value = "");
  $("sno").value = store.get("nextSno", "0001");
  src = null; drawPhoto(); $("ph").style.display = "flex"; $("zoomBox").classList.remove("on");
  $("err").textContent = "";
  show("sForm");
};

// ---------- start ----------
loadSettings();
loadOfficeImages();
drawPhoto();
updatePending();
syncQueue(false);
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
