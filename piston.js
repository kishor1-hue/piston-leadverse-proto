// ---- PISTON screen spec: viewer ----
// Walkthrough (journey rail | Leadverse screen | spec or anatomy), Blueprint (every step's depth as a table),
// Fields (every field on every screen) and What changed (the review notes applied).
// Market (UAE or Australia) and check-in way (by staff, or from the seat QR) apply to every view.
// Deep links: #booked-I1, #walkin-T2, #vtd-O5, #blueprint, #fields, #changes. Prefix au- for Australia
// (#au-booked-I1) and add -staff or -qr when the check-in way differs from the market default (#booked-I1-qr).

document.body.classList.add("pv");

const VS = { track: "booked", step: "P1", view: "walk", tab: "spec", market: "ae", mode: "staff" };
const $ = (sel) => document.querySelector(sel);
const icon = (n) => `<i data-lucide="${n}" class="icon"></i>`;
function drawIcons() { if (window.lucide) lucide.createIcons(); }

const DEVICE_META = {
  desktop: { icon: "monitor", label: "Leadverse web" },
  tablet: { icon: "tablet", label: "Leadverse on the SA's tablet" },
  customer: { icon: "hand", label: "SA's tablet, turned to the customer" },
  video: { icon: "video", label: "Leadverse web with a video panel" },
  pair: { icon: "smartphone", label: "Customer's phone + web" },
  tvpair: { icon: "tv", label: "Ground TV + phone" },
  none: { icon: "user-round", label: "No screen, a human moment" },
};
const BUILD_LABEL = { reuse: "Reuse", extend: "Extend", new: "New", none: "No build" };
const TRACK_COLOR = { booked: ["var(--trk-booked)", "var(--trk-booked-bg)"], walkin: ["var(--trk-walkin)", "var(--trk-walkin-bg)"], vtd: ["var(--trk-vtd)", "var(--trk-vtd-bg)"] };
const VIEWS = [["walk", "Walkthrough", "presentation"], ["blueprint", "Blueprint", "table-2"], ["fields", "Fields", "list-tree"], ["changes", "What changed", "git-pull-request-arrow"]];

const MODE_STEPS = ["I1", "T1", "T2"];
const modeMatters = (stepId, t) => t !== "vtd" && MODE_STEPS.includes(stepId);
function modeSeg(compact) {
  return `<div class="pv-mode" role="group" aria-label="Check-in way"><span>Check-in</span>${Object.values(CHECKIN_WAYS).map(w =>
    `<button class="${VS.mode === w.key ? "on" : ""}" data-mode-set="${w.key}" aria-pressed="${VS.mode === w.key}"${MARKETS[VS.market].checkin === w.key ? ` title="Default in ${MARKETS[VS.market].label}"` : ""}>${icon(w.icon)}${w.label}${!compact && MARKETS[VS.market].checkin === w.key ? `<em class="def" aria-label="default"></em>` : ""}</button>`).join("")}</div>`;
}

function stateTone(s) {
  if (!s) return "";
  if (/TOKEN PAID|CONVERTED/.test(s)) return "good";
  if (/DROPPED/.test(s)) return "bad";
  if (/FOLLOW-UP|NEW TD|No-show/.test(s)) return "warn";
  return "";
}

// ================================================================== hash
function readHash() {
  let h = "";
  try { h = (location.hash || "").replace(/^#/, ""); } catch (e) { h = ""; }
  const mk = h.match(/^(ae|au)-(.+)$/);
  VS.market = mk ? mk[1] : "ae";
  if (mk) h = mk[2];
  const way = h.match(/^(.+)-(staff|qr)$/);
  VS.mode = way ? way[2] : MARKETS[VS.market].checkin;
  if (way) h = way[1];
  if (["blueprint", "fields", "changes"].includes(h)) { VS.view = h; return; }
  const m = h.match(/^(booked|walkin|vtd)-([A-Z]\d[a-z]?)$/);
  if (m && stepById(m[2]) && stepById(m[2]).tracks.includes(m[1])) { VS.view = "walk"; VS.track = m[1]; VS.step = m[2]; }
}
function writeHash() {
  const pre = VS.market === "ae" ? "" : VS.market + "-";
  const suf = VS.mode === MARKETS[VS.market].checkin ? "" : "-" + VS.mode;
  const h = pre + (VS.view === "walk" ? `${VS.track}-${VS.step}` : VS.view) + suf;
  try { history.replaceState(null, "", "#" + h); } catch (e) { /* sandboxed viewers may refuse; state stays in the page */ }
}

// ================================================================== navigation
function go(stepId) {
  const s = stepById(stepId);
  if (!s) return;
  if (!s.tracks.includes(VS.track)) VS.track = ["booked", "walkin", "vtd"].find(k => s.tracks.includes(k));
  VS.step = stepId;
  VS.view = "walk";
  render();
  const item = document.querySelector(`.pv-item[data-step="${stepId}"]`);
  if (item) item.scrollIntoView({ block: "nearest" });
}
function setMarket(m) {
  if (!MARKETS[m] || VS.market === m) return;
  VS.market = m;
  VS.mode = MARKETS[m].checkin;
  render();
}
function setMode(mode) {
  if (!CHECKIN_WAYS[mode]) return;
  VS.mode = mode;
  render();
}
function setTrack(t) {
  VS.track = t;
  const cur = stepById(VS.step);
  if (!cur.tracks.includes(t)) {
    const same = stepsForTrack(t).find(s => s.phase === cur.phase);
    const after = STEPS.slice(STEPS.indexOf(cur)).find(s => s.tracks.includes(t));
    VS.step = (same || after || stepsForTrack(t)[0]).id;
  }
  render();
}

// ================================================================== top bar
function renderTop() {
  const cur = stepById(VS.step).phase;
  $("#pv-letters").innerHTML = ["P", "I", "S", "T", "O", "N"].map(l => {
    const ph = phaseById(l);
    return `<button class="${VS.view === "walk" && cur === l ? "on" : ""}" data-phase="${l}" title="${ph.name}" aria-label="Jump to ${ph.name}">${l}</button>`;
  }).join("");
  $("#pv-markets").innerHTML = Object.values(MARKETS).map(mk =>
    `<button class="${VS.market === mk.key ? "on" : ""}" data-market="${mk.key}" role="tab" aria-selected="${VS.market === mk.key}" title="${mk.label}: check-in ${CHECKIN_WAYS[mk.checkin].phrase} by default">${mk.label}</button>`).join("");
  $("#pv-tracks").innerHTML = Object.values(TRACKS).map(tk =>
    `<button class="${VS.track === tk.key ? "on" : ""}" data-track="${tk.key}" role="tab" aria-selected="${VS.track === tk.key}" title="${tk.label}"><span class="tdot" style="background:${TRACK_COLOR[tk.key][0]}"></span>${tk.key === "vtd" ? "Video TD" : tk.short}</button>`).join("");
  $("#pv-views").innerHTML = VIEWS.map(([k, l, ic]) =>
    `<button class="${VS.view === k ? "on" : ""}" data-view="${k}" role="tab" aria-selected="${VS.view === k}">${icon(ic)}${l}</button>`).join("");
}

// ================================================================== walkthrough: rail
function renderRail() {
  const t = VS.track;
  const steps = stepsForTrack(t);
  const groups = PHASES.filter(ph => steps.some(s => s.phase === ph.id));
  $("#pv-rail").innerHTML = groups.map(ph => `
    <div class="pv-group">
      <div class="pv-ghead"><span class="pv-gl">${ph.id}</span><div class="pv-gt"><b>${ph.name}</b><span>${pick(ph.owner, t)}</span></div></div>
      ${steps.filter(s => s.phase === ph.id).map(s => {
        const dev = DEVICE_META[pick(s.device, t)];
        return `<button class="pv-item ${s.id === VS.step ? "on" : ""} ${s.branch ? "branch" : ""}" data-step="${s.id}" title="${s.branch ? "Branch: taken only on some exits" : ""}">
          <span class="sid">${s.id}</span><span class="snm">${pick(s.name, t)}</span>${pick(s.changed, t) ? `<span class="chg" title="Changed after review"></span>` : ""}<i data-lucide="${dev.icon}" class="icon dev"></i></button>`;
      }).join("")}
    </div>`).join("") + `
    <div class="pv-legend">
      <div><span class="chg"></span>Changed after review</div>
      <div><span class="pinl"></span>Anatomy pin: a numbered part</div>
      <div><i style="font-style:italic;">Italic</i>&nbsp;is a branch, taken on some exits</div>
      <div>${icon("monitor")}Web &nbsp;${icon("tablet")}Tablet &nbsp;${icon("hand")}Customer</div>
      <div>${icon("video")}Video panel &nbsp;${icon("user-round")}No screen</div>
      <div>${icon("smartphone")}Phone next to the panel &nbsp;${icon("tv")}Ground TV</div>
    </div>`;
  $("#pv-rail").innerHTML = localize($("#pv-rail").innerHTML);
}

// ================================================================== walkthrough: stage
function noneCard(s, t) {
  const moments = pick(s.moments, t) || [];
  const target = pick(s.target, t);
  return `<div class="none-card">
    <span class="eyebrow">${s.id} &middot; no screen, by design</span>
    <h3>${pick(s.purpose, t)}</h3>
    ${moments.length ? `<ul>${moments.map(m => `<li>${m}</li>`).join("")}</ul>` : ""}
    <p>${pick(s.screen.pattern, t)}</p>
    ${target ? `<span class="target">${icon("timer")}Target: ${target}</span>` : ""}
  </div>`;
}

// staff actions that move the ground TV and the customer's token page on I2; each fires one state event on both
const SIM = {
  I2: {
    booked: [["yard", "Yardie picks up the car"], ["hub", "Car parked at the hub"], ["met", "SA meets the customer: the task opens"]],
    walkin: [["met", "SA meets the customer"], ["chosen", "Cars picked, Yardie preps them"], ["hub", "Car parked at the hub"], ["drive", "Key handover: the TD starts"]],
  },
};
function simBar(list) {
  return `<div class="pv-sim" data-sim-bar><span class="lbl">${icon("hand")}Play the staff actions</span>${list.map(([ev, l], i) => `<button data-sim="${ev}" ${i ? "disabled" : ""}><i>${i + 1}</i>${l}</button>`).join("")}<button class="reset" data-sim-reset>${icon("rotate-ccw")}Reset</button></div>`;
}

function renderStage() {
  const s = stepById(VS.step), t = VS.track;
  const dev = pick(s.device, t);
  const meta = DEVICE_META[dev];
  const focus = $("#view-walk").classList.contains("focus");
  const nParts = anatomyFor(s.id, t).parts.length;
  $("#pv-stagehead").innerHTML = localize(`<span class="pv-devchip">${icon(meta.icon)}${meta.label}</span><span class="pv-scrname" title="${s.id} &middot; ${pick(s.screen.name, t)}">${s.id} &middot; ${pick(s.screen.name, t)}</span>
    ${modeMatters(s.id, t) ? modeSeg() : ""}
    <button class="pv-navbtn pv-focus ${VS.tab === "anatomy" ? "on" : ""}" data-pins ${nParts ? "" : "disabled"}>${icon("map-pin")}${VS.tab === "anatomy" ? "Hide pins" : `Show ${nParts} pins`}</button>
    <button class="pv-navbtn" data-focus>${icon(focus ? "minimize-2" : "maximize-2")}${focus ? "Show steps and spec" : "Screen only"}</button>`);

  let html;
  if (dev === "none" || !SCREENS[s.id]) {
    html = `<div class="dev dev-none" data-kind="none">${noneCard(s, t)}</div>`;
  } else if ((dev === "pair" || dev === "tvpair") && PHONES[s.id]) {
    // two devices side by side: the panel or the ground TV, and a phone (the customer's or the Yardie's)
    const route = pick(s.screen.route, t) || "";
    const left = dev === "tvpair"
      ? `<div class="pair-col"><span class="pair-lbl">${icon("tv")}Ground TV &middot; everyone in the hub sees it</span>
          <div class="dev dev-tv"><div class="viewport"><div class="scr scr-tv">${SCREENS[s.id](t)}</div></div><span class="stand"></span></div></div>`
      : `<div class="pair-col"><span class="pair-lbl">${icon("monitor")}Receptionist &middot; Leadverse</span>
          <div class="dev dev-desktop"><div class="urlbar">${icon("lock")}<span class="u">c24-lead-verse-ui.cars24.team${route}</span></div><div class="viewport"><div class="scr">${SCREENS[s.id](t)}</div></div></div></div>`;
    const sim = SIM[s.id] && pick(SIM[s.id], t);
    html = `<div class="pair-wrap">${sim ? simBar(sim) : ""}<div class="dev dev-pair" data-kind="${dev}">${left}
      <div class="pair-col"><span class="pair-lbl">${icon("smartphone")}${PHONE_LABEL[s.id] || "Phone"}</span>
        <div class="dev dev-phone"><div class="viewport"><div class="scr scr-ph">${PHONES[s.id](t)}</div></div></div></div>
    </div></div>`;
  } else if (dev === "tablet" || dev === "customer") {
    html = `<div class="dev dev-tablet" data-kind="tablet"><span class="cam"></span><div class="viewport"><div class="scr">${SCREENS[s.id](t)}</div></div></div>`;
  } else {
    const route = pick(s.screen.route, t) || "";
    html = `<div class="dev dev-desktop" data-kind="desktop"><div class="urlbar">${icon("lock")}<span class="u">c24-lead-verse-ui.cars24.team${route}</span></div><div class="viewport"><div class="scr">${SCREENS[s.id](t)}</div></div></div>`;
  }
  $("#pv-stage").innerHTML = localize(html);
  document.querySelectorAll("#pv-stage .scr").forEach(mountScreen);
  mountSync($("#pv-stage"));
  fitStage();
  drawPins();

  const list = stepsForTrack(t);
  const i = list.findIndex(x => x.id === s.id);
  $("#pv-stagefoot").innerHTML = `
    <button class="pv-navbtn" data-nav="-1" ${i <= 0 ? "disabled" : ""}>${icon("chevron-left")}${i > 0 ? list[i - 1].id : "Prev"}</button>
    <span class="pos">Step ${i + 1} of ${list.length} &middot; ${TRACKS[t].short}</span>
    <button class="pv-navbtn" data-nav="1" ${i >= list.length - 1 ? "disabled" : ""}>${i < list.length - 1 ? list[i + 1].id : "Next"}${icon("chevron-right")}</button>`;
}

function fitStage() {
  const stage = $("#pv-stage");
  const dev = stage && stage.querySelector(".dev");
  if (!dev) return;
  const kind = dev.dataset.kind;
  const narrow = window.matchMedia("(max-width: 760px)").matches;
  const cw = kind === "tablet" ? 28 : kind === "desktop" ? 2 : 4;
  const ch = kind === "tablet" ? 28 : kind === "desktop" ? 32 : 4;
  const availW = stage.clientWidth - 36;
  const availH = stage.clientHeight - 12;
  let s = (availW - cw) / 1180;
  if (!narrow) s = Math.min(s, (availH - ch) / 760);
  s = Math.max(0.18, Math.min(1, s));
  if (kind === "pair" || kind === "tvpair") {
    const tv = kind === "tvpair";
    const LH = tv ? 664 : 760, LCW = tv ? 24 : 2, LCH = tv ? 24 + 18 : 32;
    const sim = stage.querySelector(".pv-sim"), simH = sim ? sim.offsetHeight + 10 : 0;
    const W = availW, H = availH - 26 - simH;
    const leftFor = (sp) => Math.min(1, (W - 24 - (360 * sp + 20) - LCW) / 1180, (H - LCH) / LH);
    let sp, sd;
    if (narrow) { sd = Math.max(0.18, Math.min(1, (W - LCW) / 1180)); sp = Math.max(0.4, Math.min(1, (W - 20) / 360)); }
    else {
      sp = Math.min(1, (H - 20) / 740);
      sd = leftFor(sp);
      if (sd < 0.42) { sp = Math.max(0.45, Math.min(sp, (W - 44 - LCW - 0.42 * 1180) / 360)); sd = leftFor(sp); }
      sd = Math.max(0.18, sd);
    }
    const size = (box, w, h, k) => { const vp = box.querySelector(".viewport"); vp.style.width = Math.round(w * k) + "px"; vp.style.height = Math.round(h * k) + "px"; box.querySelector(".scr").style.transform = `scale(${k})`; };
    size(dev.querySelector(".dev-desktop, .dev-tv"), 1180, LH, sd);
    size(dev.querySelector(".dev-phone"), 360, 740, sp);
    return;
  }
  if (kind === "none") {
    dev.style.width = narrow ? "100%" : Math.round(1180 * s) + "px";
    dev.style.height = narrow ? "auto" : Math.round(760 * s) + "px";
    return;
  }
  const vp = dev.querySelector(".viewport"), scr = dev.querySelector(".scr");
  vp.style.width = Math.round(1180 * s) + "px";
  vp.style.height = Math.round(760 * s) + "px";
  scr.style.transform = `scale(${s})`;
}

// ---- anatomy pins: drawn inside the screen, so they scale with it
function visiblePart(scr, key) {
  return [...scr.querySelectorAll(`[data-part="${key}"]`)].find(el => el.getClientRects().length && !el.closest("[hidden]"));
}
function drawPins() {
  const scrs = [...document.querySelectorAll("#pv-stage .scr")];
  if (!scrs.length) return;
  scrs.forEach(scr => { const old = scr.querySelector(".pv-pins"); if (old) old.remove(); });
  document.querySelectorAll(".an-part .an-num").forEach(n => n.classList.remove("off"));
  if (VS.tab !== "anatomy") return;
  const a = anatomyFor(VS.step, VS.track);
  const layers = new Map();
  a.parts.forEach((p, i) => {
    const n = i + 1;
    let el = null, scr = null;
    for (const sc of scrs) { el = visiblePart(sc, p.key); if (el) { scr = sc; break; } }
    const num = document.querySelector(`.an-part[data-n="${n}"] .an-num`);
    if (!el) { if (num) num.classList.add("off"); return; }
    const sr = scr.getBoundingClientRect();
    const k = sr.width / scr.offsetWidth || 1;
    const r = el.getBoundingClientRect();
    const x = (r.left - sr.left) / k, y = (r.top - sr.top) / k, w = r.width / k, h = r.height / k;
    if (!layers.has(scr)) { const l = document.createElement("div"); l.className = "pv-pins"; layers.set(scr, l); }
    layers.get(scr).insertAdjacentHTML("beforeend", `<div class="pv-box" data-n="${n}" style="left:${x}px; top:${y}px; width:${w}px; height:${h}px;"></div><div class="pv-pin" data-n="${n}" style="left:${x + 15}px; top:${y + 15}px;" title="${p.label}">${n}</div>`);
  });
  layers.forEach((layer, scr) => {
    scr.appendChild(layer);
    layer.querySelectorAll(".pv-pin").forEach(pin => {
      pin.addEventListener("mouseenter", () => highlightPart(pin.dataset.n, true));
      pin.addEventListener("mouseleave", () => highlightPart(pin.dataset.n, false));
      pin.addEventListener("click", (e) => { e.stopPropagation(); const row = document.querySelector(`.an-part[data-n="${pin.dataset.n}"]`); if (row) row.scrollIntoView({ block: "center", behavior: "smooth" }); });
    });
  });
}
function highlightPart(n, on) {
  document.querySelectorAll(`.pv-box[data-n="${n}"], .pv-pin[data-n="${n}"], .an-part[data-n="${n}"]`).forEach(el => el.classList.toggle("on", on));
}

// in-screen behaviour: exits (data-go), chips, switches, OTP, tabs, flows, overlays, zones, signature
function mountScreen(root) {
  // Add disposition: the CTA on any visit screen opens the CMS form (disposition.js)
  if (typeof mountDispo === "function") mountDispo(root);
  root.querySelectorAll("[data-go]").forEach(el => el.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    if (el.disabled) return;
    // an exit can set the check-in way: from the picked choice (data-mode-from) or fixed (data-mode)
    const picked = el.dataset.modeFrom && root.querySelector(`[data-pick="${el.dataset.modeFrom}"].on`);
    if (picked && picked.dataset.modeVal) VS.mode = picked.dataset.modeVal;
    else if (el.dataset.mode) VS.mode = el.dataset.mode;
    if (el.dataset.car) PICKED.car = el.dataset.car;
    if (el.dataset.order) PICKED.order = el.dataset.order;
    if (el.dataset.from) PICKED.from = el.dataset.from;
    if (el.hasAttribute("data-cmp-go")) PICKED.cmp = [...root.querySelectorAll("[data-cmp].on")].map(x => x.dataset.cmp);
    go(el.dataset.go);
  }));
  root.querySelectorAll("[data-mode-set]").forEach(el => el.addEventListener("click", (e) => { e.stopPropagation(); setMode(el.dataset.modeSet); }));
  // data-reveal="selector" shows those elements; with data-reveal-hide the button hides itself (Send OTP, then Verify)
  root.querySelectorAll("[data-reveal]").forEach(b => b.addEventListener("click", (e) => {
    e.stopPropagation();
    root.querySelectorAll(b.dataset.reveal).forEach(x => { x.hidden = false; });
    if (b.hasAttribute("data-reveal-hide")) b.hidden = true;
  }));
  root.querySelectorAll("[data-enables]").forEach(el => el.addEventListener("click", () => { const target = root.querySelector("#" + el.dataset.enables); if (target) target.disabled = false; }));
  root.querySelectorAll("[data-pick]").forEach(el => el.addEventListener("click", (e) => {
    e.stopPropagation();
    const g = el.dataset.pick;
    if (g === "multi") el.classList.toggle("on");
    else el.parentElement.querySelectorAll(`[data-pick="${g}"]`).forEach(x => x.classList.toggle("on", x === el));
  }));
  root.querySelectorAll("[data-toggle-sel]").forEach(el => el.addEventListener("click", (e) => { if (e.target.closest("a, [data-pick]")) return; el.classList.toggle("sel"); }));
  root.querySelectorAll("[data-sw]").forEach(el => el.addEventListener("click", () => el.classList.toggle("on")));
  root.querySelectorAll("[data-zone]").forEach(el => el.addEventListener("click", () => {
    el.classList.toggle("done");
    if (el.classList.contains("v2-check2")) { const i = el.querySelector("svg, i"); if (i) { i.outerHTML = icon(el.classList.contains("done") ? "square-check" : "square"); drawIcons(); } }
  }));
  root.querySelectorAll("[data-otp-verify]").forEach(btn => btn.addEventListener("click", () => {
    const w = btn.closest(".v2-otp-wrap");
    w.querySelector(".v2-otp").classList.add("ok");
    btn.hidden = true;
    w.querySelector(".v2-ok").hidden = false;
  }));
  root.querySelectorAll("[data-tabs] [data-tab]").forEach(btn => btn.addEventListener("click", () => {
    btn.parentElement.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b === btn));
    root.querySelectorAll("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
  }));
  // modal flows: data-flow="group" panels, data-step-to="group:panel" moves between them
  const showFlow = (group, step) => {
    root.querySelectorAll(`[data-flow="${group}"]`).forEach(p => { p.hidden = p.dataset.flowStep !== step; });
    root.querySelectorAll("[data-flow-dim]").forEach(d => { d.hidden = !step; });
    // stepper pills follow the panel: earlier ones done, the current one on
    const pills = [...root.querySelectorAll(`[data-flow-pill^="${group}:"]`)];
    const at = pills.findIndex(p => p.dataset.flowPill === `${group}:${step}`);
    pills.forEach((p, i) => { p.classList.toggle("on", i === at); p.classList.toggle("done", at >= 0 && i < at); });
  };
  root.querySelectorAll("[data-step-to]").forEach(b => b.addEventListener("click", () => { const [g, s] = b.dataset.stepTo.split(":"); showFlow(g, s); }));
  root.querySelectorAll("[data-close-flow]").forEach(b => b.addEventListener("click", () => { const p = b.closest("[data-flow]"); if (p) showFlow(p.dataset.flow, null); }));
  root.querySelectorAll("[data-open-flow]").forEach(b => b.addEventListener("click", () => showFlow(b.dataset.openFlow, "details")));
  // single overlays (drawer, compare): data-open="id" and data-close="id"
  const dims = () => root.querySelectorAll("[data-drawer-dim]");
  root.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => { const o = root.querySelector("#" + b.dataset.open); if (o) { o.hidden = false; dims().forEach(d => { d.hidden = false; }); } }));
  root.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => { const o = root.querySelector("#" + b.dataset.close); if (o) o.hidden = true; dims().forEach(d => { d.hidden = true; }); }));
  // the arrow next to Next opens the other exits; any other click closes it
  // a menu item with data-needs is offered only when that selector matches, e.g. Pay a deposit once a car is picked
  root.querySelectorAll("[data-menu]").forEach(b => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const m = b.nextElementSibling;
    m.querySelectorAll("[data-needs]").forEach(x => { x.disabled = !root.querySelector(x.dataset.needs); });
    m.hidden = !m.hidden;
  }));
  root.addEventListener("click", (e) => { if (!e.target.closest("[data-menu]")) root.querySelectorAll(".v2-menu").forEach(m => { m.hidden = true; }); });
  // data-needs outside a menu follows its selector as it changes, e.g. Run the pre-approval on the payment mode
  const syncNeeds = () => root.querySelectorAll("[data-needs]").forEach(x => { if (!x.closest(".v2-menu")) x.disabled = !root.querySelector(x.dataset.needs); });
  // the payment mode (the lead pane, and TD type): In-house finance or BYOF offers the pre-approval; every copy follows
  root.querySelectorAll("[data-paymode]").forEach(sel => sel.addEventListener("change", () => {
    setPayMode(VS.track, sel.value);
    root.querySelectorAll("[data-paymode]").forEach(x => { x.value = sel.value; x.classList.toggle("fin", sel.value !== "cash"); });
    root.querySelectorAll("[data-paylabel]").forEach(x => { x.textContent = sel.selectedOptions[0].textContent; });
    syncNeeds();
  }));
  syncNeeds();
  root.querySelectorAll("[data-tradein]").forEach(sel => sel.addEventListener("change", () => setTradeIn(VS.track, sel.value)));
  // filter tabs over a table or a list: rows carry data-cat, one or more categories
  root.querySelectorAll("[data-filter]").forEach(b => b.addEventListener("click", () => {
    b.parentElement.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("on", x === b));
    root.querySelectorAll("[data-cat]").forEach(r => { r.hidden = b.dataset.filter !== "all" && !r.dataset.cat.split(" ").includes(b.dataset.filter); });
  }));
  // search a list as you type: make, model or appointment ID
  root.querySelectorAll("[data-search]").forEach(inp => inp.addEventListener("input", () => {
    const q = inp.value.trim().toLowerCase();
    let n = 0;
    root.querySelectorAll(`[data-search-item="${inp.dataset.search}"]`).forEach(it => { const hit = !q || it.dataset.searchText.includes(q); it.classList.toggle("sx", !hit); if (hit && !it.hidden) n++; });
    root.querySelectorAll(`[data-search-count="${inp.dataset.search}"]`).forEach(c => { c.textContent = n; });
  }));
  // compare ticks: 2 or 3 cars; the compare button shows the count and stays off below 2
  const cmpSync = () => {
    const on = root.querySelectorAll("[data-cmp].on").length;
    root.querySelectorAll("[data-cmp-n]").forEach(x => { x.textContent = on; });
    root.querySelectorAll("[data-cmp-go]").forEach(b => { b.disabled = on < 2; });
    root.querySelectorAll("[data-cmp]").forEach(x => { x.closest("[data-cmp-card]")?.classList.toggle("cmp-on", x.classList.contains("on")); });
  };
  root.querySelectorAll("[data-cmp]").forEach(el => el.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    if (!el.classList.contains("on") && root.querySelectorAll("[data-cmp].on").length >= 3) { root.querySelectorAll("[data-cmp-max]").forEach(m => { m.hidden = false; }); return; }
    el.classList.toggle("on");
    root.querySelectorAll("[data-cmp-max]").forEach(m => { m.hidden = true; });
    cmpSync();
  }));
  if (root.querySelector("[data-cmp]")) cmpSync();
  // compare: only the rows where the cars differ
  root.querySelectorAll("[data-cmp-diff]").forEach(sw => sw.addEventListener("click", () => { const g = root.querySelector(".cmp"); if (g) g.classList.toggle("diff-only"); }));
  root.querySelectorAll("[data-heart]").forEach(el => el.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); el.classList.toggle("on"); }));
  // pins follow the visible parts after any in-screen change
  root.addEventListener("click", () => setTimeout(drawPins, 0));
  mountSignature(root);
  mountDeposit(root);
  mountPreapproval(root);
  mountSaTask(root);
  mountTdr(root);
  drawIcons();
}

// the pre-approval: fetch the score, pick Partial or Full, run it. The full set needs the consent. A run is kept for
// the lead (preRun), fills the tiles and the lead pane, and Next turns from Skip to Done
function mountPreapproval(root) {
  const run = root.querySelector("[data-pa-run]");
  if (!run) return;
  const t = VS.track, all = (sel) => root.querySelectorAll(sel);
  const set = (k, v) => all(`[data-pa="${k}"]`).forEach(x => { x.textContent = v; });
  const busy = (b, label, done) => { const sp = b.querySelector("span"), was = sp.textContent; b.disabled = true; sp.textContent = label; setTimeout(() => { b.disabled = false; sp.textContent = was; done(); }, 500); };
  let mode = "partial";
  const gate = () => {
    const consent = root.querySelector("[data-pa-show='full'] [data-pa-consent]");
    const blocked = mode === "full" && consent && !consent.checked;
    run.disabled = blocked;
    root.querySelector("[data-pa-gate]").textContent = blocked ? "Tick the consent to run the full set" : mode === "full" ? "Returns the amount and the rate range" : "Returns a cohort and a rate range";
  };
  all("[data-pa-mode]").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.paMode;
    all("[data-pa-mode]").forEach(x => x.classList.toggle("on", x === b));
    all("[data-pa-show]").forEach(x => { x.hidden = x.dataset.paShow !== mode; });
    gate();
  }));
  all("[data-pa-consent]").forEach(c => c.addEventListener("change", gate));
  all("[data-pa-range]").forEach(r => r.addEventListener("input", () => { r.closest(".pa-slider").querySelector("[data-pa-val]").textContent = r.value + "%"; }));
  all("[data-pa-reveal]").forEach(c => c.addEventListener("change", () => { c.closest("label").nextElementSibling.hidden = !c.checked; }));
  all("[data-pa-off]").forEach(c => c.addEventListener("change", () => { const inp = root.querySelector(`[data-pa-id="${c.dataset.paOff}"]`); if (inp) { inp.disabled = c.checked; if (c.checked) inp.value = ""; } }));
  const fetchBtn = root.querySelector("[data-pa-fetch]");
  const fetched = () => {
    const sc = preScore(t);
    set("score", sc.score); set("cohort", sc.cohort); set("fetched", "Just now");
    fetchBtn.querySelector("span").textContent = "Fetch it again"; fetchBtn.classList.remove("primary");
  };
  fetchBtn.addEventListener("click", () => busy(fetchBtn, "Fetching\u2026", fetched));
  run.addEventListener("click", () => busy(run, "Running\u2026", () => {
    const res = preRun(t, mode === "full");
    fetched();
    set("status", res.status); set("expires", res.expires);
    all("[data-pa-out]").forEach(x => { x.querySelector("span").innerHTML = res.out; x.hidden = false; });
    all("[data-pa-status]").forEach(x => { x.textContent = res.status; x.className = "v2-pill green"; });
    all("[data-pa-next]").forEach(x => { x.textContent = "Done"; });
    all("[data-pa-hint]").forEach(x => { x.textContent = `${res.status}: saved to the lead`; });
    all('[data-lead-fin="pre"]').forEach(x => { x.textContent = res.pre; });
    all('[data-lead-fin="score"]').forEach(x => { x.textContent = res.lead; });
    run.querySelector("span").textContent = "Run it again";
  }));
  gate();
}

// the SA's task (T1 to N2, booked and walk-in): tabs, the licence, the visit's cars, each order's stepper and the
// checkout. A change goes into the task's state (saState, piston-screens.js) and the stage is drawn again from it,
// keeping the scroll. Exits (data-go) and chips (data-pick) are the screen's usual handlers
const SA_PAGES = ["T1", "T2", "T3", "O1", "N2"];
// a screen kept in state draws itself again, keeping the action area's scroll
function redrawStage() {
  const sc = $("#pv-stage .v2-content"), top = sc ? sc.scrollTop : 0;
  renderStage();
  const sc2 = $("#pv-stage .v2-content");
  if (sc2) sc2.scrollTop = top;
}
function mountSaTask(root) {
  if (!SA_PAGES.includes(VS.step) || !isHub(VS.track) || !root.querySelector(".v2-content.dls")) return;
  const t = VS.track, st = saState(t);
  const order = (id) => st.orders.find(o => o.id === id);
  const co = () => (st.coOrder ? coState(t, order(st.coOrder)) : null);
  const redraw = redrawStage;
  const toggle = (list, v) => { const i = list.indexOf(v); if (i < 0) list.push(v); else list.splice(i, 1); };
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-tab], [data-choice], [data-sa-dl], [data-sa-dlcheck], [data-sa-keep], [data-sa-add], [data-sa-check], [data-sa-next], [data-co-act], [data-co-vas], [data-co-goto], [data-co-modal], [data-co-draft], [data-co-cat]");
    if (!el || el.disabled) return;
    e.preventDefault();
    const d = el.dataset, c = co(), was = c && c.step;
    if (d.tab) {
      const g = el.parentElement.dataset.tuTabs;
      if (g === "t1") st.tab = d.tab; else if (g === "t3") st.cars = d.tab;
    } else if (d.choice) {
      if (d.choice.startsWith("disp:")) order(d.choice.slice(5)).disp = d.value;
      else if (c) {
        const k = { "co-delivery": "delivery", "co-mode": "mode", "co-method": "method" }[d.choice];
        if (k) { c[k] = d.value; c.err = ""; }
        // the deposit starts at the minimum, 10% of the order total
        if (k === "method" && c.dep === "") c.dep = String(coTotals(t, order(st.coOrder), c).min);
      }
    } else if (d.saDl) st.dl[+d.saDl] = true;
    else if (d.saDlcheck) st.checks[+d.saDlcheck] = !st.checks[+d.saDlcheck];
    else if (d.saKeep) { const o = order(d.saKeep); o.off = !o.off; }
    else if (d.saAdd) {
      const o = st.orders.find(x => x.car === d.saAdd);
      if (o) o.off = !o.off;
      else st.orders.push({ id: `BK-${(t === "walkin" ? 89004 : 88213) + st.orders.length}`, car: d.saAdd, slot: "Now", step: 0, disp: null, booked: false, new: true });
    } else if (d.saCheck) { const o = order(d.order); o[d.saCheck] = !o[d.saCheck]; }
    else if (d.saNext) { const o = order(d.saNext); o.step = Math.min(3, o.step + 1); }
    else if (c) coClick(c, d);
    redraw();
    // a new step starts at the top, as a new page would
    if (c && c.step !== was) { const sc = $("#pv-stage .v2-content"); if (sc) sc.scrollTop = 0; }
  });
  // the checkout (N2): a step reached opens again; a modal opens with a copy of what it edits; Continue checks the step
  // first and says what is missing in a toast. Booking the car happens on the step before Booking complete
  function coClick(c, d) {
    const au = CTX.market === "au", say = (msg) => { c.toast = msg; };
    if (d.coGoto) { c.step = d.coGoto; c.err = ""; return; }
    if (d.coModal) {
      c.modal = d.coModal; c.err = "";
      if (d.coModal === "vas") c.draft = [...c.vas];
      if (d.coModal === "price") { c.discDraft = c.disc ? String(c.disc) : ""; c.reasonDraft = c.reason; }
      if (d.coModal === "pre") { c.pd = c.pdSaved ? { ...c.pdSaved } : coPreDraft(t, c, coTotals(t, order(st.coOrder), c), !!c.pre); c.pdErr = []; }
      if (d.coModal === "trade") { c.td = { ...c.ti, value: c.tradeValue, opted: c.trade ? "Yes" : coOffer(t) ? "Yes" : "" }; c.tdErr = []; if (!c.trade && coOffer(t)) Object.assign(c.td, CO_TRADE.sample, { ...c.ti }); }
      return;
    }
    if (d.coDraft) return toggle(c.draft, +d.coDraft);
    if (d.coVas) return toggle(c.vas, +d.coVas);
    if (d.coCat) { c.cat = d.coCat; return; }
    switch (d.coAct) {
      case "next": {
        if (c.step === "addr" && (au ? !/^\d{4}$/.test(c.postcode) : !String(c.postcode).trim())) { c.err = "postcode"; return say(au ? "Enter a valid 4-digit postcode." : "Enter the area."); }
        if (c.step === "addr" && c.delivery === "home" && !c.street.trim()) { c.err = "street"; return say("Enter the delivery address."); }
        if (c.step === "vas" && !c.vasOk) return say("Confirm VAS with the customer to continue.");
        if (c.step === "pay") {
          const tot = coTotals(t, order(st.coOrder), c);
          if (!c.mode) return say("Choose a payment mode to continue.");
          if (c.mode === "own" && au && (!c.byofHow || !c.byofLender || (c.byofHow === "Broker" && !String(c.byofName || "").trim()))) return say("Complete the BYOF details: how the loan is organised, the lender and, for a broker, the broker's name.");
          if (!c.method) return say("Choose the payment method for the deposit.");
          if (tot.dep < tot.min) { c.err = "dep"; return say(`The deposit must be at least ${money(tot.min)}, 10% of the order total.`); }
          if (!c.receipt) return say("Upload the payment receipt to reserve the car.");
          c.modal = "reserve"; return;
        }
        if (c.step === "details") { c.reviewed = true; return say("Booking details saved. The customer summary is up to date."); }
        const list = coSteps(c), next = list[list.findIndex(([k]) => k === c.step) + 1][0];
        if (next === "done") order(st.coOrder).booked = true;
        c.err = ""; c.step = next;
        if (coAt(next) > coAt(c.max)) c.max = next;
        return;
      }
      case "back": { const list = coSteps(c), i = list.findIndex(([k]) => k === c.step); if (i > 0) c.step = list[i - 1][0]; c.err = ""; return; }
      case "vas-ok": c.vasOk = !c.vasOk; return;
      case "receipt": c.receipt = true; return say("Receipt saved. FinOps will verify the payment.");
      // Reserve car, from its alert: the car is booked and reserved, and Booking complete opens
      case "reserve": {
        const o = order(st.coOrder);
        o.booked = true; c.modal = ""; c.err = ""; c.step = "done";
        if (coAt("done") > coAt(c.max)) c.max = "done";
        return say(`Car reserved. Booking ${o.id} is complete.`);
      }
      case "receipt-x": c.receipt = false; return;
      // Australia's opted toggle: off opts out (no credit); on uses the saved details, or opens the form to fill them
      case "trade-opt": {
        if (c.trade) { c.trade = false; return say("Trade-in opted out. No credit on this booking."); }
        if (c.ti && c.ti.rego) { c.trade = true; return say("Trade-in opted in. The credit is applied to the remaining balance."); }
        c.modal = "trade"; c.td = { ...c.ti, value: c.tradeValue, opted: "Yes" }; c.tdErr = [];
        if (coOffer(t)) Object.assign(c.td, CO_TRADE.sample);
        return;
      }
      case "td-sample": Object.assign(c.td, CO_TRADE.sample); c.tdErr = []; return;
      case "td-ppsr": c.td.ppsr = true; return say("PPSR document attached. It saves with the trade-in details.");
      case "td-ppsr-x": c.td.ppsr = false; return;
      case "trade-save": {
        const td = c.td, need = td.opted === "Yes" ? ["rego", "state", "make", "year", "model", "km", "fin", "wo"] : ["opted"];
        c.tdErr = (td.opted ? need : ["opted"]).filter(k => !String(td[k] || "").trim());
        if (c.tdErr.length) return say(c.tdErr.includes("opted") ? "Choose whether the customer opted for a trade-in." : "Complete the required trade-in details.");
        c.modal = "";
        if (td.opted === "No") { c.trade = false; c.tradeValue = ""; return say("No trade-in on this booking."); }
        const { opted, value, ...ti } = td;
        c.trade = true; c.ti = ti; c.tradeValue = value || "";
        return say(+String(value || "").replace(/\D/g, "") ? "Trade-in saved. The credit is applied to the remaining balance." : "Trade-in saved. Add its value to apply the credit.");
      }
      case "pre-send": c.preSent = true; return say(`Pre-approval link sent to ${first(t)} by SMS and Email.`);
      case "pd-sample": Object.assign(c.pd, coPreDraft(t, c, coTotals(t, order(st.coOrder), c), true)); c.pdErr = []; return;
      case "pre-run": {
        const fields = coPreFields(), amtKey = fields.find(f => /^Amount to finance/.test(f.label)).key;
        c.pdErr = fields.filter(f => f.req && !String(c.pd[f.key] || "").trim()).map(f => f.key);
        const amt = +String(c.pd[amtKey] || "").replace(/\D/g, "") || 0;
        if (!amt && !c.pdErr.includes(amtKey)) c.pdErr.push(amtKey);
        if (c.pdErr.length) return say("Complete the required details to run the pre-approval.");
        c.pre = coPreResult(t, amt); c.pdSaved = { ...c.pd }; c.modal = "";
        return say(`Pre-approved up to ${money(c.pre.amt)}. The result is on the lead.`);
      }
      case "modal-x": c.modal = ""; c.err = ""; c.tdErr = []; c.pdErr = []; return;
      case "rego-apply": { const s = root.querySelector("#co-rego"); if (s) c.rego = +s.value; c.modal = ""; return say("Registration period updated across the booking."); }
      case "vas-apply": c.vas = [...c.draft].sort((a, b) => a - b); c.modal = ""; return;
      case "disc-x": c.disc = 0; c.reason = ""; c.modal = ""; c.err = ""; return say("Pricing adjustment removed.");
      case "disc-apply": {
        const n = +String(c.discDraft || "0").replace(/\D/g, "") || 0, why = String(c.reasonDraft || "").trim();
        if (n > coTotals(t, order(st.coOrder), { ...c, disc: 0 }).total) { c.err = "disc"; return say("Enter a discount within the order total."); }
        if (n > 0 && !why) { c.err = "why"; return say("Enter a reason for the adjustment."); }
        c.disc = n; c.reason = why; c.modal = ""; c.err = "";
        return say(n > SA_RULES.discountLimit ? "Pricing updated. Above the limit, the hub manager approves it." : "Pricing updated across the booking.");
      }
    }
  }
  const c0 = co();
  if (!c0 || VS.step !== "N2") return;
  // typing only updates the state, so a click right after still lands. A select redraws, but a form modal's own
  // selects (other than the trade-in's Opted) only keep their value, so the modal keeps its scroll. Typing clears the
  // field's error. td.* and pd.* keys write into the trade-in or the pre-approval form's copy
  root.querySelectorAll("[data-co-in]").forEach(inp => {
    const k = inp.dataset.coIn, form = /^(td|pd)\./.test(k) ? k.slice(0, 2) : "", td = !!form, key = td ? k.slice(3) : k;
    const set = (v) => { if (td) { c0[form][key] = v; c0[form + "Err"] = (c0[form + "Err"] || []).filter(x => x !== key); } else c0[key] = v; };
    const clearErr = (box) => { if (box && box.classList.contains("err")) { box.classList.remove("err"); const hl = box.querySelector(".hl"); if (hl) { if (hl.dataset.tiHint) hl.textContent = hl.dataset.tiHint; else hl.remove(); } if (!td) c0.err = ""; } };
    if (inp.tagName === "SELECT") return inp.addEventListener("change", () => { set(inp.value); if (td && key !== "opted") { inp.classList.remove("ph"); clearErr(inp.closest(".tu-dd")); } else redraw(); });
    if (key === "dep") return inp.addEventListener("input", () => {
      // the deposit: the minimum's error follows the typing, and so does the amount on the account details
      set(inp.value);
      const tot = coTotals(t, order(st.coOrder), c0), err = coDepErr(c0, tot), box = inp.closest(".tu-ti"), hl = box.querySelector(".hl");
      box.classList.toggle("err", !!err);
      hl.innerHTML = err || hl.dataset.tiHint;
      const v = root.querySelector("[data-co-depv]");
      if (v) v.textContent = money(Math.max(tot.dep, tot.min));
    });
    inp.addEventListener("input", () => { set(inp.value); clearErr(inp.closest(".tu-ti")); });
  });
  // the stepper's reached steps open from the keyboard too
  root.querySelectorAll("[data-co-goto]").forEach(x => x.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); x.click(); } }));
  // a toast stays a few seconds
  if (c0.toast) { const msg = c0.toast; setTimeout(() => { if (c0.toast !== msg) return; c0.toast = ""; const el = document.querySelector("[data-co-toast]"); if (el) el.remove(); }, 3500); }
}

// the TD reminder call (P8r): what the customer said (Coming, Reschedule, Cancel) and that outcome's inputs go into its
// state (tdrState, piston-screens.js); the screen is drawn again, so its panel and the footer's main button follow
function mountTdr(root) {
  if (VS.step !== "P8r" || !root.querySelector(".v2-content.dls")) return;
  const st = tdrState(VS.track);
  root.addEventListener("click", (e) => {
    const el = e.target.closest('[data-choice="tdr-out"], [data-choice="tdr-why"], [data-tdr]');
    if (!el || el.disabled) return;
    e.preventDefault();
    const d = el.dataset, was = st.out;
    if (d.choice === "tdr-out") st.out = d.value;
    else if (d.choice === "tdr-why") st.cReason = d.value;
    else if (d.tdr === "tds" || d.tdr === "sent") { const list = st[d.tdr], i = list.indexOf(d.v); if (i < 0) list.push(d.v); else list.splice(i, 1); }
    else if (d.tdr === "trade" || d.tdr === "alerts") st[d.tdr] = !st[d.tdr];
    else if (d.tdr === "pay") st.pay = PAY_MODES.find(([, l]) => l === d.v)[0];
    else if (d.tdr === "day") { st.day = d.v; st.time = null; }
    else st[d.tdr] = d.v;
    redrawStage();
    // a newly picked outcome opens its panel under the tiles: bring it into view
    if (st.out !== was) { const panel = $('#pv-stage [data-part="answer"]'); if (panel) panel.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  });
  const note = root.querySelector("[data-tdr-note]");
  if (note) note.addEventListener("change", () => { st.note = note.value; });
}

// the deposit page (P7d): three sub-steps on a numbered stepper, kept in its state (depState, piston-screens.js). A pick,
// a send, a refresh, an upload or a step change goes into the state and the page is drawn again. Typing (the address,
// the receipt amount) only updates the state, plus the amount's error and Continue, so a click right after still lands
function mountDeposit(root) {
  if (VS.step !== "P7d" || !root.querySelector("[data-dep-steps]")) return;
  const t = VS.track, cid = PICKED.car || PEOPLE[t].car, st = depState(t, cid), d = depDue(cid);
  const go = (i) => { st.step = i; st.max = Math.max(st.max, i); };
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-dep], [data-dep-goto]");
    if (!el || el.disabled) return;
    e.preventDefault();
    const a = el.dataset.dep;
    if (el.dataset.depGoto) st.step = +el.dataset.depGoto;
    else if (a === "next" && depCanNext(st, d)) go(st.step + 1);
    else if (a === "back") st.step = Math.max(0, st.step - 1);
    else if (a === "send") { const i = st.sent.indexOf(el.dataset.v); if (i < 0) st.sent.push(el.dataset.v); else st.sent.splice(i, 1); }
    // the link's payment shows on a refresh once a link went out: the customer pays the minimum by the link
    else if (a === "refresh") { st.checked = true; if (st.sent.length && !st.receipt) st.via = "link"; }
    else if (a === "receipt") { st.receipt = true; st.via = ""; }
    redrawStage();
  });
  // the stepper's completed steps open from the keyboard too
  root.querySelectorAll("[data-dep-goto]").forEach(x => x.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); x.click(); } }));
  // the account details copy one value each, for pasting into a message; the icon shows a tick for a moment
  root.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    try { navigator.clipboard.writeText(b.parentElement.textContent.trim()).catch(() => {}); } catch (_) { /* no clipboard in this frame */ }
    const i = b.querySelector(".tui");
    b.classList.add("ok");
    i.className = "tui tui-check-outline icon-sm";
    setTimeout(() => { b.classList.remove("ok"); i.className = "tui tui-copy icon-sm"; }, 1200);
  }));
  // a real file from the upload button counts as the receipt
  const up = root.querySelector("[data-dep-upload] input");
  if (up) up.addEventListener("change", () => { if (up.files[0]) { st.receipt = true; st.via = ""; redrawStage(); } });
  root.querySelectorAll("[data-dep-f]").forEach(f => {
    const k = f.dataset.depF;
    if (f.tagName === "SELECT") f.addEventListener("change", () => {
      st[k] = f.value;
      if (k === "pay") setPayMode(t, f.value);
      redrawStage();
    });
    else f.addEventListener("input", () => {
      st[k] = f.value;
      if (k !== "amount") return;
      const err = depErr(st, d), box = f.closest(".tu-ti"), hl = box.querySelector(".hl"), paid = depPaid(st, d);
      box.classList.toggle("err", !!err);
      hl.textContent = err || hl.dataset.tiHint;
      const next = root.querySelector('[data-dep="next"]');
      if (next) next.disabled = !depCanNext(st, d);
      const b = root.querySelector("[data-dep-badge]");
      if (b) { b.textContent = paid ? "Receipt recorded" : "Awaiting payment"; b.className = `tu-badge ${paid ? "success" : "warning"}`; }
    });
  });
}

// Two devices on one stage talk through state events. A phone tap (data-sync="key" sends an answer, data-sync-event
// fires an event) or a staff action from the sim bar updates every screen: data-synced, data-on-EVENT (text),
// data-def-EVENT (a default if still unanswered), data-cls-EVENT ("a>b" swaps a class) and data-enable-EVENT.
function applySync(root, ev) {
  const flash = (row) => { row.classList.add("got"); row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash"); };
  root.querySelectorAll(`[data-on-${ev}]`).forEach(el => { el.innerHTML = el.getAttribute(`data-on-${ev}`); const row = el.closest("[data-sync-row]"); if (row) { row.classList.remove("skip"); flash(row); } });
  root.querySelectorAll(`[data-def-${ev}]`).forEach(el => { const row = el.closest("[data-sync-row]"); if (row && !row.classList.contains("got")) { el.innerHTML = el.getAttribute(`data-def-${ev}`); row.classList.add("skip"); flash(row); } });
  root.querySelectorAll(`[data-cls-${ev}]`).forEach(el => el.getAttribute(`data-cls-${ev}`).split(/\s+/).forEach(c => {
    const [from, to] = c.includes(">") ? c.split(">") : [null, c];
    if (from) el.classList.remove(from);
    el.classList.add(to);
  }));
  root.querySelectorAll(`[data-enable-${ev}]`).forEach(el => { el.disabled = false; });
}
function mountSync(stage) {
  const screens = [...stage.querySelectorAll(".scr")];
  const fire = (ev) => { screens.forEach(root => applySync(root, ev)); setTimeout(drawPins, 0); };
  const phone = stage.querySelector(".scr-ph");
  // capture phase: the phone's own choice handlers stop propagation, and the other screen must still hear every tap
  if (phone) phone.addEventListener("click", (e) => {
    const a = e.target.closest("[data-sync]");
    // an answer can switch what shows elsewhere: data-when="key=value" is shown only for the chosen value
    if (a && a.dataset.syncKey) { const k = a.dataset.syncKey.split("=")[0]; screens.forEach(root => root.querySelectorAll(`[data-when^="${k}="]`).forEach(el => { el.hidden = el.dataset.when !== a.dataset.syncKey; })); }
    if (a) screens.forEach(root => root.querySelectorAll(`[data-synced="${a.dataset.sync}"]`).forEach(el => {
      el.innerHTML = a.dataset.syncVal || a.textContent.trim();
      const row = el.closest("[data-sync-row]");
      if (row) { row.classList.remove("skip"); row.classList.add("got"); row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash"); }
    }));
    // one tap can fire several events, e.g. Yes to an existing order is both the answer and the check-in
    const ev = e.target.closest("[data-sync-event]");
    if (ev && !ev.disabled) ev.dataset.syncEvent.split(" ").forEach(fire);
    else setTimeout(drawPins, 0);
  }, true);
  // a select on the phone sends its chosen option, e.g. where they heard about us
  if (phone) phone.addEventListener("change", (e) => {
    const sel = e.target.closest("select[data-sync-select]");
    if (!sel) return;
    screens.forEach(root => root.querySelectorAll(`[data-synced="${sel.dataset.syncSelect}"]`).forEach(el => {
      el.textContent = sel.selectedOptions[0].textContent;
      const row = el.closest("[data-sync-row]");
      if (row) { row.classList.remove("skip"); row.classList.add("got"); }
    }));
  });
  // the sim bar plays the staff actions in order
  const bar = stage.querySelector("[data-sim-bar]");
  if (bar) bar.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.target.closest("[data-sim-reset]")) { renderStage(); drawIcons(); return; }
    const b = e.target.closest("[data-sim]");
    if (!b || b.disabled) return;
    fire(b.dataset.sim);
    b.classList.add("done");
    b.disabled = true;
    const next = b.nextElementSibling;
    if (next && next.matches("[data-sim]")) next.disabled = false;
  });
}

function mountSignature(root) {
  const canvas = root.querySelector("#sig");
  if (!canvas) return;
  const agree = root.querySelector("#agree");
  const goBtn = root.querySelector("#sig-go");
  const hint = root.querySelector("#sig-hint");
  let drew = false, drawing = false, ctx;
  const size = () => {
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    if (!w || !h) return;
    canvas.width = w * 2; canvas.height = h * 2;
    ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--v-ink").trim() || "#101828";
  };
  size();
  // the screen is CSS-scaled; map pointer positions back into canvas space
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.offsetWidth / r.width, (e.clientY - r.top) * canvas.offsetHeight / r.height];
  };
  const update = () => {
    const ok = drew && agree.checked;
    goBtn.disabled = !ok;
    hint.textContent = ok ? "Signed. The drive is unlocked." : "Sign and tick the box to continue";
  };
  canvas.addEventListener("pointerdown", (e) => { if (!ctx) size(); drawing = true; canvas.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); });
  canvas.addEventListener("pointermove", (e) => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); drew = true; });
  const end = () => { if (drawing) { drawing = false; update(); } };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  agree.addEventListener("change", update);
  root.querySelector("[data-sig-clear]").addEventListener("click", () => { if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height); drew = false; update(); });
}

// ================================================================== walkthrough: spec panel (Spec | Anatomy)
function exitRow(x, t) {
  const to = x.to ? stepById(x.to) : null;
  const target = to
    ? `<button class="goto" data-step="${to.id}"${x.mode ? ` data-mode="${x.mode}"` : ""}>${icon("arrow-right")}<span class="gid">${to.id}</span>${pick(to.name, t)}${x.mode ? `<span class="way">${CHECKIN_WAYS[x.mode].label.toLowerCase()}</span>` : ""}</button>`
    : `<span class="goto end">${icon("square")}Journey ends</span>`;
  return `<div class="ex"><div class="w">${pick(x.when, t)}</div><div class="r">${target}${x.state ? `<span class="hex ${stateTone(x.state)}">${x.state}</span>` : ""}</div></div>`;
}

function specHead(s, t) {
  const ph = phaseById(s.phase);
  const [fg, bg] = TRACK_COLOR[t];
  const way = modeMatters(s.id, t) ? `<span class="trk way">${icon(CHECKIN_WAYS[VS.mode].icon)}${CHECKIN_WAYS[VS.mode].label}</span>` : "";
  return `<div class="sp-eyebrow">${ph.id} &middot; ${ph.name}<span class="trk" style="color:${fg}; background:${bg};">${TRACKS[t].label}</span><span class="trk mk">${MARKETS[VS.market].label}</span>${way}</div>
    <div class="sp-title"><span class="sid">${s.id}</span><h2>${pick(s.name, t)}</h2></div>`;
}

function renderSpec() {
  const s = stepById(VS.step), t = VS.track;
  const a = anatomyFor(s.id, t);
  const tabs = `<div class="sp-tabs" role="tablist"><button class="${VS.tab === "spec" ? "on" : ""}" data-sptab="spec" role="tab">${icon("file-text")}Spec</button><button class="${VS.tab === "anatomy" ? "on" : ""}" data-sptab="anatomy" role="tab">${icon("map-pin")}Anatomy<span class="cnt">${a.parts.length}</span></button></div>`;
  if (VS.tab === "anatomy") { $("#pv-spec").innerHTML = localize(tabs + specHead(s, t) + anatomyHtml(a)); bindAnatomyRows(); return; }

  const dev = DEVICE_META[pick(s.device, t)];
  const changed = pick(s.changed, t);
  const exits = pick(s.exits, t) || [];
  const state = pick(s.state, t);
  const build = pick(s.screen.build, t);
  const route = pick(s.screen.route, t);
  const phoneRoute = pick(s.screen.phone, t);
  // "today" is DAP in the UAE; for Australia only steps with an Australia note show one
  const dap = VS.market === "ae" ? pick(s.dap, t) : (s.dap && typeof s.dap === "object" && VS.market in s.dap ? pick(s.dap[VS.market], t) : null);
  $("#pv-spec").innerHTML = localize(tabs + specHead(s, t) + `
    <p class="sp-purpose">${pick(s.purpose, t)}</p>
    <div class="sp-meta"><span>${icon("user-round")}${pick(s.owner, t)}</span><span>${icon(dev.icon)}${dev.label}</span>${s.branch ? `<span>${icon("git-branch")}Branch</span>` : ""}</div>
    ${changed ? `<div class="sp-changed">${icon("pencil")}<div>${changed}</div></div>` : ""}
    <div class="sp-sec"><h4>${icon("radio-tower")}Source</h4>
      <div class="lbl">Triggered by</div><p>${pick(s.source.trigger, t)}</p>
      <div class="lbl">Data from</div><ul class="sp-list data">${(pick(s.source.data, t) || []).map(d => `<li>${icon("database")}<span>${d}</span></li>`).join("")}</ul></div>
    <div class="sp-sec"><h4>${icon("app-window")}Screen</h4>
      <p><b>${pick(s.screen.name, t)}</b> <span class="build ${build}">${BUILD_LABEL[build]}</span></p>
      <p style="color:var(--muted); margin-top:4px;">${pick(s.screen.pattern, t)}</p>
      ${route ? `<code class="sp-route">${route}</code>` : ""}${phoneRoute ? `<div class="lbl">Customer's page, on their phone</div><code class="sp-route">${phoneRoute}</code>` : ""}</div>
    <div class="sp-sec"><h4>${icon("log-in")}Entry conditions</h4>
      <ul class="sp-list">${(pick(s.entry, t) || []).map(e => `<li>${icon("check")}<span>${pick(e, t)}</span></li>`).join("")}</ul></div>
    <div class="sp-sec"><h4>${icon("log-out")}Exit conditions</h4><div class="sp-exit">${exits.map(x => exitRow(x, t)).join("")}</div></div>
    <div class="sp-sec"><h4>${icon("hexagon")}State it records</h4>${state ? `<span class="hex ${stateTone(state)}">${state}</span>` : `<p style="color:var(--muted);">No new funnel state. Progress shows in the exits.</p>`}</div>
    ${dap ? `<div class="sp-sec"><h4>${icon("history")}${VS.market === "ae" ? "DAP today" : `${MARKETS[VS.market].label} today`}</h4><div class="sp-dap">${dap}</div></div>` : ""}`);
}

function anatomyHtml(a) {
  if (!a.parts.length && !a.fields.length) {
    return `<p class="an-intro">No screen on this step, so there is nothing to take apart.</p>${a.states.length ? `<div class="sp-sec"><h4>${icon("layers")}States</h4><ul class="an-list">${a.states.map(([s, w]) => `<li><b>${s}</b><span>${w}</span></li>`).join("")}</ul></div>` : ""}`;
  }
  const toLink = (txt) => txt.replace(/\b([PISTONM]\d[a-z]?)\b/g, (m) => stepById(m) ? `<button class="linklike" data-step="${m}">${m}</button>` : m);
  return `<p class="an-intro">One level below the screen. Numbers match the orange pins on the screen; a grey number is a part that shows only after an action, like the OTP step.</p>
    <div class="sp-sec"><h4>${icon("map-pin")}Parts</h4><div class="an-parts">${a.parts.map((p, i) => `<div class="an-part" data-n="${i + 1}"><span class="an-num">${i + 1}</span><div><b>${p.label}</b>${p.widget ? `<code>${p.widget}</code>` : ""}${p.note ? `<p>${p.note}</p>` : ""}</div></div>`).join("")}</div></div>
    ${a.fields.length ? `<div class="sp-sec"><h4>${icon("text-cursor-input")}Fields</h4><table class="an-tbl"><thead><tr><th>Field</th><th>Type</th><th>Source and rule</th></tr></thead><tbody>
      ${a.fields.map(([f, ty, req, src, rule]) => `<tr><td><b>${f}</b>${req === "Yes" || /^Yes/.test(req) ? ` <span class="req">REQ</span>` : ""}</td><td class="m">${ty}${req === "Read only" ? "<br>read only" : ""}</td><td class="m">${src}${rule ? `<br>${rule}` : ""}</td></tr>`).join("")}</tbody></table></div>` : ""}
    ${a.actions.length ? `<div class="sp-sec"><h4>${icon("mouse-pointer-click")}Actions</h4><ul class="an-list">${a.actions.map(([c, eff, nx]) => `<li><b>${c}</b><span>${eff}</span>${nx ? `<br><span class="to">&rarr; ${toLink(nx)}</span>` : ""}</li>`).join("")}</ul></div>` : ""}
    ${a.states.length ? `<div class="sp-sec"><h4>${icon("layers")}States</h4><ul class="an-list">${a.states.map(([s, w]) => `<li><b>${s}</b><span>${w}</span></li>`).join("")}</ul></div>` : ""}`;
}
function bindAnatomyRows() {
  document.querySelectorAll(".an-part").forEach(row => {
    row.addEventListener("mouseenter", () => highlightPart(row.dataset.n, true));
    row.addEventListener("mouseleave", () => highlightPart(row.dataset.n, false));
  });
}

// ================================================================== docs: which market and check-in way the page shows
function docCtx() {
  const mk = MARKETS[VS.market];
  return `<div class="doc-ctx"><span class="mk">${mk.key.toUpperCase()}</span><span>Showing <b>${mk.label}</b>, where customers check in <b>${CHECKIN_WAYS[mk.checkin].phrase}</b> by default.</span>${VS.track === "vtd" ? `<span class="muted">Video TD always checks in on the call.</span>` : modeSeg()}</div>`;
}

// ================================================================== blueprint view
function mainPath(t) { return stepsForTrack(t).filter(s => !s.branch && s.phase !== "M").map(s => s.id).join(" &rarr; "); }

function renderBlueprint() {
  const t = VS.track;
  const flowCard = (k) => {
    const f = FLOWS[k], [fg] = TRACK_COLOR[k];
    return `<div class="flow-card">
      <div class="fh"><span class="tdot" style="background:${fg}"></span>${TRACKS[k].label}</div>
      <div><div class="k">Source</div><ul>${f.source.map(x => `<li>${x}</li>`).join("")}</ul></div>
      <div><div class="k">Flow entry conditions</div><ul>${f.entry.map(x => `<li>${x}</li>`).join("")}</ul></div>
      <div><div class="k">Flow exit conditions</div><div class="exits">${f.exit.map(([tone, st, txt]) => `<div><span class="hex ${tone}">${st}</span>${txt}</div>`).join("")}</div></div>
      <div><div class="k">Main path</div><div class="path">${mainPath(k)}</div></div>
    </div>`;
  };
  const steps = stepsForTrack(t);
  const phaseBlock = (ph) => {
    const rows = steps.filter(s => s.phase === ph.id);
    if (!rows.length) return "";
    return `<div class="bp-phase">
      <div class="bp-phead"><span class="pv-gl">${ph.id}</span><b>${ph.name}</b><span class="po">${pick(ph.when, t)} &middot; ${pick(ph.owner, t)}</span>
        <span class="pio"><span><b>Entry</b>${pick(ph.entry, t)}</span><span><b>Exit</b>${pick(ph.exit, t)}</span></span></div>
      <div class="bp-scroll"><table class="bp">
        <thead><tr><th style="width:150px;">Step</th><th style="width:200px;">Screen</th><th>Source</th><th>Entry conditions</th><th>Exit conditions</th><th style="width:150px;">State</th></tr></thead>
        <tbody>${rows.map(s => {
          const b = pick(s.screen.build, t), st = pick(s.state, t);
          return `<tr data-step="${s.id}">
            <td><span class="sid">${s.id}</span> <span class="nm">${pick(s.name, t)}</span>${s.branch ? `<span class="branchtag">branch</span>` : ""}<div class="own">${pick(s.owner, t)}</div></td>
            <td><div class="scrn">${pick(s.screen.name, t)}</div><span class="build ${b}">${BUILD_LABEL[b]}</span></td>
            <td>${pick(s.source.trigger, t)}<ul>${(pick(s.source.data, t) || []).map(d => `<li>${d}</li>`).join("")}</ul></td>
            <td><ul>${(pick(s.entry, t) || []).map(e => `<li>${pick(e, t)}</li>`).join("")}</ul></td>
            <td><div class="exi">${(pick(s.exits, t) || []).map(x => `<div><span>${pick(x.when, t)}</span> &rarr; <b>${x.to || "end"}</b>${x.mode ? ` <span class="way">${CHECKIN_WAYS[x.mode].label.toLowerCase()}</span>` : ""}</div>`).join("")}</div></td>
            <td>${st ? `<span class="hex ${stateTone(st)}">${st}</span>` : `<span style="color:var(--faint);">&mdash;</span>`}</td>
          </tr>`;
        }).join("")}</tbody></table></div></div>`;
  };
  $("#pv-blueprint").innerHTML = localize(`<div class="wrap">
    <h1 class="doc-h">One level deeper, for every step</h1>
    <p class="doc-sub">Source, screen, entry conditions and exit conditions at three levels: the flow, the phase and the step. Click any row to open its screen. Switch the market and the track at the top; switch the check-in way here. The Fields view goes one level further, to every field on every screen.</p>
    ${docCtx()}
    <h3 class="doc-h3">The three flows</h3>
    <div class="flow-cards">${["booked", "walkin", "vtd"].map(flowCard).join("")}</div>
    <h3 class="doc-h3">Phase and step level &middot; ${TRACKS[t].label} &middot; ${MARKETS[VS.market].label}</h3>
    ${PHASES.map(phaseBlock).join("")}
  </div>`);
}

// ================================================================== fields view (data dictionary)
function renderFields() {
  const t = VS.track;
  let total = 0, screens = 0;
  const blocks = PHASES.map(ph => {
    const rows = [];
    stepsForTrack(t).filter(s => s.phase === ph.id).forEach(s => {
      const a = anatomyFor(s.id, t);
      if (a.fields.length) screens++;
      a.fields.forEach(f => rows.push([s, f]));
    });
    total += rows.length;
    if (!rows.length) return "";
    return `<div class="bp-phase"><div class="bp-phead"><span class="pv-gl">${ph.id}</span><b>${ph.name}</b><span class="po">${rows.length} fields</span></div>
      <div class="bp-scroll"><table class="bp"><thead><tr><th style="width:170px;">Step</th><th style="width:170px;">Field</th><th style="width:120px;">Type</th><th style="width:90px;">Required</th><th>Source</th><th>Rule</th></tr></thead>
      <tbody>${rows.map(([s, [f, ty, req, src, rule]]) => `<tr data-step="${s.id}" data-anatomy="1"><td><span class="sid">${s.id}</span> <span class="nm">${pick(s.name, t)}</span></td><td><b>${f}</b></td><td>${ty}</td><td>${req === "Yes" || /^Yes/.test(req) ? `<span class="req">REQUIRED</span>` : req === "Read only" ? "Read only" : "No"}</td><td>${src || "&mdash;"}</td><td>${rule || "&mdash;"}</td></tr>`).join("")}</tbody></table></div></div>`;
  }).join("");
  $("#pv-fields").innerHTML = localize(`<div class="wrap">
    <h1 class="doc-h">Every field on every screen</h1>
    <p class="doc-sub">The data dictionary behind the screens, taken from each step's anatomy: ${total} fields across ${screens} screens on the ${TRACKS[t].label} track, ${MARKETS[VS.market].label}, check-in ${t === "vtd" ? "on the call" : CHECKIN_WAYS[VS.mode].phrase}. Click a row to open that screen with its pins.</p>
    ${docCtx()}
    ${blocks}
  </div>`);
}

// ================================================================== what changed view
// a link to a step, optionally in a market, a check-in way or a track
function stepLink(id, label, o = {}) {
  return `<button class="linklike" data-step="${id}"${o.market ? ` data-market="${o.market}"` : ""}${o.mode ? ` data-mode="${o.mode}"` : ""}${o.track ? ` data-in-track="${o.track}"` : ""}>${id}${label ? " " + label : ""}</button>`;
}

function renderChanges() {
  const links = (...l) => `<div style="display:flex; gap:12px; flex-wrap:wrap;">${l.join("")}</div>`;
  $("#pv-changes").innerHTML = `<div class="wrap">
    <h1 class="doc-h">What changed after review</h1>
    <p class="doc-sub">Notes on the PISTON board, how the calling team works, the Leadverse TD Journey design file, Australia, and the latest walk through the ground journey. Here is what each one does to the journey and to the screens.</p>
    <div class="chg-cards">
      <div class="chg-card wide"><div class="q">&ldquo;The same checkout I want in my PISTON&rdquo;, after the Leadverse checkout feedback prototype</div><h4>The checkout, rebuilt like the feedback prototype: numbered steps, the total in the footer, Booking complete then Booking details</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Delivery &rarr; VAS &rarr; Payment &rarr; Pre-approval &rarr; Booked &rarr; Order review, with a payment summary column and a breakup accordion</span><span class="k">After</span><span class="seq"><em>Address</em> &rarr; <em>VAS</em> &rarr; <em>Payment</em> (and the trade-in) &rarr; <em>Booking complete</em> &rarr; <em>Booking details</em>, with the total and View price breakdown in the footer</span></div>
        <p><b>One column, the total in the footer.</b> A numbered stepper (a step reached opens again), then the step's card with <em>Step n of 5</em>. The footer is a BottomActionBar on every step: the order total (the remaining balance from Payment on), <em>View price breakdown</em> (a Modal: every charge, the order total, the trade-in credit and the remaining balance), Previous and the step's button. What is missing shows in a Toast. Try ${stepLink("N2", "", { market: "au", track: "booked" })}.</p>
        <p><b>Address, then VAS.</b> The state and postcode (the emirate and area in the UAE), then Pickup or Home delivery as two RichRadioButtons with the location, the dates and the charge. Registration Details, whose period (3, 6 or 12 months) changes the government charges in Australia. VAS: the manufacturer warranty, the add-ons from the CARS24 add-ons store (a Modal) in a table, and <em>VAS confirmed with customer</em>, which turns Continue on.</p>
        <p><b>Payment and the trade-in.</b> The payment mode is three cards, as the customer sees them on the CARS24 checkout: <em>I need a loan</em> (Pre-approval in 2 minutes, with the 80% users&rsquo; choice ribbon and 12X faster loan approval), <em>I&rsquo;ll pay cash</em> and <em>I already have a loan</em>. Once one is picked, <em>Payment method</em> appears (Debit card, Credit card, Online Bank Transfer with the account details), then <em>Deposit</em>: prefilled at 10% of the order total; the SA can raise it, but less than 10% is refused. Then <em>Upload receipt</em>, and last the trade-in card, whose <em>Edit</em> opens <em>Edit trade-in details</em> in a Modal. The footer&rsquo;s <em>Reserve car</em> asks first in an alert (the car, the deposit, the method, the balance after it); confirmed, the car is reserved and Booking complete opens. With a loan, Booking complete gets a <em>Pre-approval</em> section: the one on file checked against the remaining balance, or Send the link; its <em>Edit</em> opens <em>Edit pre-approval</em> in a Modal, and Run puts the result there.</p>
        <p><b>Booking complete, then Booking details.</b> The customer sees Thank you, the booking reference, the car, the payment and its status, and What happens next. Booking details is for the SA: the pricing adjustment already agreed (the hub manager approves above $500 in Australia and AED 2,000 in the UAE) and the sales promise refurbishment checklist. Hand off to delivery turns on once they are saved.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;In the check-in journey there is always an Add disposition CTA, which opens this form. Build it from the JSON as a conditional form: when the first input has a value, the next inputs come, shown or hidden by value&rdquo;</div><h4>Add disposition on every visit screen, from the CMS form JSON</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">The disposition only at the end: N1 for a video TD, or Customer left in the footer menu</span><span class="k">After</span><span class="seq"><em>Add disposition</em> on every screen from check-in to the close &rarr; the <em>Test Drive Disposition</em> form: Checked-In and no TD done (&rarr; the reason), No Show or Attempting Rebook &rarr; <em>Save disposition</em></span></div>
        <p><b>Where.</b> Beside Details &amp; contacts in the lead pane (S1 to N7), in the content header of a video TD, and on the receptionist's Today row at check-in (a no-show or a rebook). Try it at ${stepLink("T2", "", { market: "au", track: "booked" })} or ${stepLink("N2", "", { market: "au", track: "booked" })}.</p>
        <p><b>The form is the CMS export, its conditions live.</b> Each field's visible and required conditions run as the JSON sets them. A field that hides is cleared, so the fields under it go too. Show the rules writes each condition under its field.</p>
        <p><b>The statuses, after review.</b> Three are left: Checked-In and no TD done, No Show and Attempting Rebook. TD Booked, TD Confirmed, Test Drive Done and Show not completed are gone. Checked-In and no TD done asks why, from a required dropdown: car not available, car not ready to drive, price, budget or trade-in, finance (declined or approval pending), didn't like the car, or not ready to decide today. It saves to the HubSpot property the free-text reason used, and the status keeps HubSpot's Checked-In value, so HubSpot needs no change.</p>
        <p><b>Save</b> checks the required fields that are showing, then shows the answers and the request it sends to <code>SUBMIT_TD_DISPOSITION</code>, hidden fields empty. A new export pasted into <code>td-disposition-form.js</code> renders with no other change.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;A new route for Registration, from HubSpot: first read-only pre-checks, and whether the customer opted for rego (editable when they didn't, since CX may ask later); then fill the registration data, upload the documents and update the status to registered. Some orders come without rego. The left panel lists every registration property, as in HubSpot&rdquo;</div><h4>A new page: the Registration persona</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">HubSpot 06_Registration: the ticket opens at To be Registered; one save sets the rego number, the expiry and Registration Complete; an EGC sale is moved to No Rego - EGC Sale by hand</span><span class="k">After</span><span class="seq"><em>G1 Pre-checks</em> (read-only; the rego option editable when not opted) &rarr; <em>G2 Register the car</em> (details, documents, status), at <a class="linklike" href="registration.html">/registration</a></span></div>
        <p><b>Pre-checks.</b> The customer's licence and address against the delivery state, the car (VIN, engine, body, build and compliance dates), the order (finance GFD, RWC, delivery date) and the rego option. Opted: read-only. Not opted (9% of deposits since 1 Sep): keep it as an EGC sale, which closes the ticket, or add rego, which updates the deal and gives the RM a task to collect the difference.</p>
        <p><b>Register the car.</b> The number, the expiry, the fees and the payment mode; for VIC also the created date, the check digit and the TAC charge, which HubSpot leaves empty on every completed ticket today. The certificate and the receipt (and the CTP green slip in NSW), the plates fitted, and the state's status steps (VIC certificate, QLD submitted) up to Registration Complete.</p>
        <p><b>The left panel</b> lists the ticket, the rego on the order, the registration, the vehicle, the customer and the order, each property under its HubSpot label; the spec shows which ones each step's tap updates.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;For the next month the RM does the delivery handover. Keep the Delivery persona route as it is. In a new RM route, after the delivery is booked, stitch VAS, discount, rego, the contract and the balance payment into one page; the last page is the handover&rdquo;</div><h4>A new page: the RM's delivery handover, in two steps</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Delivery persona: D1 car prep &rarr; D2 VAS &rarr; D3 rego &rarr; D4 discount &rarr; D5 invoice &rarr; D6 confirmation &rarr; D7 balance and handover</span><span class="k">After</span><span class="seq">RM, at <a class="linklike" href="rm.html">/rm</a>: <em>R1 Changes and balance</em> (VAS, rego, discount, invoice and contract, balance on one page) &rarr; <em>R2 Handover</em>. <a class="linklike" href="delivery.html">/delivery</a> is unchanged</span></div>
        <p><b>One page for everything that changes the money.</b> A Turbo UI SectionCard per part, with chips on top that turn green as each part is settled and jump to it. The order summary (DAP at booking, DAP now, paid, balance) and the four delivery gates sit above them.</p>
        <p><b>Next stays off until it's settled.</b> The tax invoice current, the contract signed, the updated confirmation sent, any discount approved and the balance collected. Then the handover: pick-up at the hub with the actual date, or home delivery (the fee, or the free exception behind a warning) with a logistics day and slot.</p>
        <p><b>Same logic as the Delivery persona.</b> The page reuses its state, prices and actions, so the two routes can't drift apart.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;A form, a journey view where the Yardie collects the car to prepare it, then drops it with the key handover: two stages, mobile and desktop friendly, with the properties each one updates&rdquo;</div><h4>A new page: the Yardie persona</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">S2 Car to the hub: two taps on the Yardie's phone, Picked up and At the hub</span><span class="k">After</span><span class="seq"><em>1 Collect and prep</em>: Y1 Pick up, Y2 Prep, Y3 Park ready &rarr; <em>2 Drop and key handover</em>: Y4 Drive over, Y5 Park at the hub, Y6 Key handover, at <a class="linklike" href="yardie.html">/yardie</a></span></div>
        <p><b>Collect and prep, the day before.</b> Scan the key tag (or type the plate), the odometer, the fuel and a photo of each side; tick the six-item prep checklist with the fuel at least half, or report an issue, which puts the car on hold with a Refurb ticket; park in the ready row and put the key back in its slot. The booking's car readiness turns green.</p>
        <p><b>Drop and key handover, at check-in.</b> The Bring task arrives with the token and the SA. Scan the key, drive over, park at a bay (the target one preselected), check the odometer and any new marks, then hand the key to the SA, confirmed by the 4-digit code on the SA's tablet. The order goes to CAR AT HUB, the ground TV to Car ready.</p>
        <p><b>The properties.</b> The spec beside each screen lists what its tap updates, live from the form: the yard tasks, the car, the key, the TD order, the ground TV and the SA's task. The Properties view lists all of them. The page switches between the Yardie's phone and Leadverse web, in the UAE or Australia.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;In the checkout, when the payment mode is BYOF, ask these questions: the deposit they can pay, how they are organising the loan (broker, direct lender, novated lease), the lender, and for a broker the rate and weekly repayment; then the same journey&rdquo;</div><h4>BYOF at the checkout asks about the loan, then goes on to the deposit</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Payment mode BYOF &rarr; <em>Deposit</em> of the market's fixed amount</span><span class="k">After</span><span class="seq">Payment mode BYOF &rarr; <em>the deposit they can pay</em>, <em>the loan</em>, <em>the lender</em> &rarr; <em>Deposit</em> of that amount &rarr; <em>Confirmed</em></span></div>
        <p><b>The deposit is theirs to pick.</b> From $500 up to the order total, typed or on the slider, and 100% refundable. The Deposit step, the bank details and the summary use that amount.</p>
        <p><b>The loan.</b> Broker, Direct lender or Novated lease, then the lender (CBA, Westpac, Now Finance, ANZ, Money3, Plenti, Latitude, Branded Financial, NAB, OMM, Other). A broker loan asks the broker's name, the interest rate and the weekly repayment. A direct lender or a novated lease gets the early-repayment nudge, with Request a callback for CARS24 Finance. Continue stays off until the required answers are in.</p>
        <p><b>The fee.</b> The $500 handling fee for an outside lender is a line on the order summary. Australia only: in the UAE, BYOF still goes straight to the deposit.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;One more persona, Delivery: the final payment is settled and the delivery is booked. Before the car is marked delivered the customer may add or remove VAS, add or remove a discount, change the rego to 3, 6 or 12 months. Screens: car prep status (read-only, other teams), VAS, rego, discount, invoice update, booking confirmation, then the balance and the delivery mode, with a warning popup for a free delivery exception; pick-up is marked delivered with the actual date, home delivery creates a logistics task. A new page route&rdquo;</div><h4>A new page: the Delivery persona</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">The journey stopped at N3, the hand-off to delivery</span><span class="k">After</span><span class="seq"><em>D1 Car prep (read-only)</em> &rarr; <em>D2 VAS</em> &rarr; <em>D3 Rego</em> &rarr; <em>D4 Discount</em> &rarr; <em>D5 Invoice</em> &rarr; <em>D6 Confirmation</em> &rarr; <em>D7 Balance and handover</em>, at <a class="linklike" href="delivery.html">/delivery</a></span></div>
        <p><b>Happy path first.</b> The car is ready, nothing changes: check the four gates, then hand it over. D2 to D4 only matter when the customer asks; each shows what was booked, and the DAP and the balance move as soon as something changes.</p>
        <p><b>One invoice, one confirmation.</b> Every change lands on one new tax invoice, booked against now line by line. A new DAP re-sends the contract on DocuSign, and the car can't go until it is signed. The updated booking confirmation must go out when anything changed.</p>
        <p><b>The car isn't ready.</b> The hub handover is blocked. Home delivery costs the fee unless the delivery associate gives the free delivery exception, behind a warning popup. Home delivery creates a logistics task; their handover marks the delivery done and records the actual date.</p></div>
      <div class="chg-card wide"><div class="q">&ldquo;Break the deposit page into 3 sub-steps inside the same page, a number stepper: delivery details; then send the deposit link (payment mode) and the manual payment confirmation (receipt amount, receipt upload); then the car status, the payment transactions and the payment breakup. Turbo UI&rdquo;</div><h4>The deposit page walks through three numbered sub-steps</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">One long page: send the bank details, upload the confirmation, car status, payments, price breakup</span><span class="k">After</span><span class="seq"><em>1 Delivery details</em> &rarr; <em>2 Deposit</em> (link, or receipt) &rarr; <em>3 Reserve</em> (car status, payments, breakup), on one page</span></div>
        <p><b>A numbered stepper, one sub-step at a time.</b> The DLS Stepper sits at the top of the action area, each marker showing its step's number. Continue moves on once a sub-step is done; a done step turns green with a short summary and opens again on a click. The call's stages above it don't change.</p>
        <p><b>The deposit, two ways.</b> Send the deposit link: pick the payment mode, then WhatsApp, email or SMS. Refresh payment status records a link payment. Or by bank transfer, under Manual payment confirmation: the account details are always there (name, account number and BSB in Australia, the IBAN in the UAE, the order ID as the reference, the amount), each with a copy button; then the receipt amount (at least 10% of the amount due in Australia, the token in the UAE) and the receipt.</p>
        <p><b>Reserve with the money in view.</b> Car status (Available or Reserved), the payment transactions and the payment breakup, the paid and outstanding rows taking the deposit. Complete stays off until the deposit is paid and the car is Reserved.</p>
        ${links(stepLink("P7d", "Deposit, Australia", { track: "booked", market: "au" }), stepLink("P7d", "Deposit, UAE", { track: "booked", market: "ae" }), stepLink("P7d", "Deposit, interstate (ACT)", { track: "vtd", market: "au" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;One lead can have two or three TDs. Check the customer in by the UUID, then the SA runs every TD in one task: Interest with Check-in as the first tab, the DL, today's orders or more cars, a section per order with a stepper, then a checkout per car. DLS components, little text. Call the role SA, sales associate&rdquo;</div><h4>The SA's task: one visit, every TD, one car's checkout at a time</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Handshake &rarr; Consent &rarr; DL &rarr; Walkaround &rarr; Drive &rarr; End &rarr; Debrief &rarr; Token, one car after another</span><span class="k">After</span><span class="seq"><em>T1 Interest</em> &rarr; <em>T2 DL</em> &rarr; <em>T3 Cars</em> &rarr; <em>O1 Test drives, a section per order</em> &rarr; <em>N2 Checkout, one car</em></span></div>
        <p><b>Found by the check-in UUID.</b> Check-in gives the visit a UUID; the SA's task opens on the lead it belongs to, with every order the lead has today. A booking can carry two or three TDs; they all run in this one task.</p>
        <p><b>Five pages.</b> Interest: tabs, Check-in first, then Today's TD, Finance, Wishlist, Trade-in, Coupons and Notes. DL: both sides, what was read off it and three checks, once for the visit. Cars: today's orders, or Discover more cars, where a car picked joins the visit as an order. Test drives: a section per order with a stepper (walkthrough, key handover, TD done, disposition, checkout); the key handover starts the TD, with the TD consent and the recording consent. Checkout: one car, a stepper inside (delivery, VAS, payment, pre-approval for In-house finance, booked, order review) and the payment summary beside it, its breakup closed until asked. Another TD'd car is checked out the same way, from the test drives page.</p>
        <p><b>Walk-in, the same.</b> No test drive booked today, so Today's TD is empty and Cars opens on Discover; each car picked is an order for now, and the Yardie preps it.</p>
        <p><b>On the DLS, little text.</b> Each page's action area is Turbo UI: NotchTabs, FetchedInfoCard, Coupon, FileUploadCard, Checkbox, SegmentTabs, CarContextCard, SectionCard, Stepper, ChoiceTile, AddressCard, PaymentTile and PaymentDetailsCard. The Leadverse shell (stage bar, lead pane, footer, CarGPT) stays.</p>
        ${links(stepLink("T1", "Interest", { track: "booked" }), stepLink("T2", "DL", { track: "booked" }), stepLink("T3", "Cars, walk-in", { track: "walkin" }), stepLink("O1", "Test drives", { track: "booked" }), stepLink("N2", "Checkout", { track: "booked" }), stepLink("N2", "Checkout, walk-in", { track: "walkin" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Check-in: first the mobile number, then the purpose of visit, then send and verify the OTP. Next: do you have an existing order? Yes: today's order shows and check-in is marked. No: the basic details form&rdquo;</div><h4>Check-in asks for the mobile first, then whether there is an order</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Mobile and OTP &rarr; (walk-in: name, email, purpose) &rarr; About today (accompanied by, finance, area) &rarr; Consent &rarr; Token</span><span class="k">After</span><span class="seq"><em>Mobile, purpose, OTP</em> &rarr; <em>Existing order?</em> &rarr; Yes: <em>today's order, checked in</em> &rarr; Token with the SA. No: <em>basic details</em>, licence optional &rarr; Token with the SA</span></div>
        <p><b>Step 1, one screen.</b> The mobile number with the market's dial code (+61, +971), then What brings you in today. Send code shows the code under the form and turns into Verify. Only buy or test drive goes on to an SA.</p>
        <p><b>Step 2, existing order?</b> Yes finds today's order by the mobile and checks the customer in on the spot: the order shows with Checked in and the token, and the receptionist's row turns green. If nothing is booked on that mobile, the page says so and offers the details form. No opens the basic details form, as on the website: phone (already verified), email, first and last name, post code (or emirate and area), Do you need financing after the test drive, and Where did you hear about us. That creates the lead.</p>
        <p><b>No consent screen, and the SA on the token.</b> Check-in no longer asks to record: the SA asks at Start TD (T1, O2), when the recording would start. The optional licence photos sit at the end of the details form. The SA is auto-assigned the moment the customer checks in, so the last screen, on the phone and in the staff form, shows the token with the SA's name. Accompanied by is no longer asked. The staff form follows the same two steps, so either way of checking in gives the same answers.</p>
        ${links(stepLink("I1", "Seat QR, booked: Yes", { track: "booked", market: "au", mode: "qr" }), stepLink("I1", "Seat QR, walk-in: No", { track: "walkin", market: "au", mode: "qr" }), stepLink("I1", "By staff", { track: "booked", market: "ae", mode: "staff" }), stepLink("I1", "By staff, walk-in", { track: "walkin", market: "ae", mode: "staff" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;A pre-approval form whenever the payment mode is Finance by CARS24 or Own loan: skippable, opened at any point from the Next dropdown. Two forms with different inputs, partial and full, one goal: the pre-approval&rdquo;</div><h4>A finance pre-approval inside the call, from any step</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Pre-approval only as a link: the customer does it on the website, or from the QR on the token page at the hub</span><span class="k">After</span><span class="seq">Payment mode in the lead pane &rarr; any call step &rarr; Next menu: <em>Run a finance pre-approval</em> &rarr; <em>P7f</em> &rarr; back to the same step</span></div>
        <p><b>The payment mode decides.</b> Cash, In-house finance or BYOF (bring your own finance), in the lead pane on every call step, defaulting to what the customer said in the app or to the chatbot. With either finance mode, the arrow next to Next offers the pre-approval on every step of the call; with Cash it stays off. For BYOF the pitch is to beat their lender's rate.</p>
        <p><b>A side trip, not a stage.</b> The stage bar stays on the stage it was opened from, marked Pre-approval open. Next reads Skip until it runs, then Done; both go back to that step, so the agent picks up where they were.</p>
        <p><b>Score, then questions, two forms.</b> Result tiles on top (status, cohort, credit score, expiry). The credit score is a soft check on identity (name, date of birth, and the Emirates ID number or the address). Then the questions as the customer is asked them: Partial, on the fly, the same as the car listing page, gives a cohort and an interest rate range; Full adds loan, employment and personal details and the consent, and gives the amount they can borrow. Run stays off for Full until the consent is ticked.</p>
        <p><b>Per market, from config.</b> Australia asks the cars24.com.au questions (business use and ABN, balloon, net or gross income and how often, rent or mortgage, living situation, relationship, residency, 3 years of address). The UAE asks for the Emirates ID, the monthly salary, a salary transfer, monthly loan and card payments, residency and the down payment, with the AECB check. A run updates the lead pane, the Finance tile on the lead view, and whether each car fits on the car page and in the compare.</p>
        ${links(stepLink("P7f", "Pre-approval, not run yet", { track: "vtd", market: "au" }), stepLink("P7f", "Already pre-approved", { track: "booked" }), stepLink("P2", "Finance tab: Run the pre-approval", { track: "vtd" }), stepLink("P7f", "UAE questions", { track: "vtd", market: "ae" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;If the pitch convinces the customer, take a deposit instead of booking a TD: Pay deposit in the Next dropdown once a car is picked, a Deposit stage, send bank details through the CRM, upload the confirmation screenshot, set the car to Reserved, complete&rdquo;</div><h4>A call can end in a deposit</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Every call ends in a TD booking: TD type &rarr; Slots &rarr; Book</span><span class="k">After</span><span class="seq">A car picked (P2, P3a or P3b) &rarr; Next menu: <em>Customer wants to pay a deposit</em> &rarr; <em>P7d Deposit and reserve</em> &rarr; delivery (N3)</span></div>
        <p><b>The pitch decides, not a fixed path.</b> A lead does not always need a TD. Each Next sends the step's input (the cars picked, TD or deposit) to the journey's next-step API, which answers with the next step and the stages to show: TD type, Slots, Book for a test drive; Deposit, Reserved for a deposit. The screens follow the answer, so a new outcome is a new answer from the API, not a new build.</p>
        <p><b>Offered once a car is picked.</b> The arrow next to Next holds Customer wants to pay a deposit on the lead view, the car page and the compare. It stays off until a car is picked. The call's stages switch to Interest, Discovery, Deposit, Reserved.</p>
        <p><b>Three sub-steps, one gate.</b> The delivery details, then the deposit (a payment link, or the receipt confirmed by hand), then the car to Reserved. Complete stays off until the deposit is paid and the car is Reserved; then the order goes to the delivery journey.</p>
        ${links(stepLink("P7d", "Deposit and reserve", { track: "booked" }), stepLink("P3a", "Deposit from the car page"), stepLink("P2", "Deposit from the lead view", { track: "vtd" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Orders and cars of interest should show finance (pre-approved or not), the wishlist, past and future orders: context and detail. Break discovery down: the car listing with filters and appointment ID search, compare 2 or 3 in a grid on the same page, and a car page like cars24.com.au&rdquo;</div><h4>The call sees the whole customer, and discovery works like the website</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">P2 Orders and cars of interest &rarr; P3 Discovery (stepper pills)</span><span class="k">After</span><span class="seq"><em>P2 Orders, finance and cars</em> (context tiles, detail tabs) &rarr; <em>P3 Car listing</em> &rarr; <em>P3a Car details</em> or <em>P3b Compare</em> on the same page</span></div>
        <p><b>Context, then detail.</b> Four tiles on top: orders, finance (pre-approved and up to how much), wishlist (with price drops) and what was viewed this week. Below them, tabs: current and past orders with their cars, the wishlist and viewed cars (or the cars of interest when there is no order), and finance: pre-approval, amount, validity, repayment, deposit, credit score and trade-in. CarGPT turns it into a line: pre-approved, say it early; a wishlist car dropped, mention it.</p>
        <p><b>The listing, as on the website.</b> A search that takes an appointment ID, the market's own filter pills (the UAE: make and model, budget, monthly EMI; Australia: seller type, make and model, video tour, price, finance), and the website's car cards with the repayment per month or week. The filters start from what the customer said. Tabs for the agent: best for the customer, their wishlist, price drops. Each card carries the customer's context and a Compare tick in the photo's corner.</p>
        <p><b>One car: its full page.</b> The sections of the cars24.com.au car page: gallery with exterior, interior and imperfections, why this car, overview and every spec, condition, service history, finance, the CARS24 edge and the certified checks, similar cars. A sticky price card with the warranty option, and above it what only the agent sees: wishlist, views, price drop, and whether the car fits the pre-approval.</p>
        <p><b>2 or 3 cars: compare on the same page.</b> The results swap for a grid with a column per car and the car page's sections row by row. The best value in each row is marked, Only differences hides the rest, and Pick for TD sends the cars on to the TD type and the slot. CarGPT folds to a strip on these screens to give the cars room.</p>
        ${links(stepLink("P2", "Orders, finance and cars", { track: "booked" }), stepLink("P2", "No order yet", { track: "vtd" }), stepLink("P3", "Car listing"), stepLink("P3a", "Car details"), stepLink("P3b", "Compare"), stepLink("P3", "Listing in Australia", { market: "au" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Booked: the TD agent's handshake is the TD start, then the consent in the middle grid, the DL and the walkaround. Walk-in: Needs as pills like Discovery, the quality promise in the 3-column layout, then book the current slot, create the order and request prep&rdquo;</div><h4>A booking starts at the handshake; a walk-in books the slot it is in</h4>
        <div class="ba"><span class="k">Booked, before</span><span class="seq">T1 Handshake &rarr; T2 Needs &rarr; T3 Cars &rarr; T4 Promise &rarr; T5 Confirm &rarr; O2 Start TD &rarr; O3 Consent</span><span class="k">Booked, after</span><span class="seq"><em>T1 Handshake and Start TD</em> &rarr; O3 Consent &rarr; O4 DL &rarr; O5 Walkaround</span></div>
        <div class="ba"><span class="k">Walk-in, before</span><span class="seq">T2 Needs (a form) &rarr; T3 Recommend and compare &rarr; T4 Promise (customer screen) &rarr; T5 Create order</span><span class="k">Walk-in, after</span><span class="seq"><em>T2 Needs and cars (stepper pills)</em> &rarr; <em>T4 Quality promise (middle column)</em> &rarr; <em>T5 Book now: slot, order, prep</em></span></div>
        <p><b>Booked: the handshake is the start.</b> The car was chosen on the call and the Yardie has it at the hub, so there is no car finding. The SA meets the customer at their seat and one tap creates the TD record and turns the recording on. The consent, the licence and the walkaround follow. On the TV and the token page the customer goes from Car ready to On test drive.</p>
        <p><b>Walk-in: needs as pills.</b> The same stepper as Discovery on the call: who it's for, budget, body type, fuel and gearbox, must-haves, then the matching cars with a link to each car's page and a compare. Recommend and compare are now part of this step.</p>
        <p><b>The promise and the consent sit in the middle.</b> Both are on the visit page now, not a separate customer screen: lead pane on the left, CarGPT on the right. The promise shows the car, then three columns: inspected, warranty and return, finance. The consent shows the TD details, then the terms and the signature pad side by side; the SA hands the tablet over to sign.</p>
        <p><b>Walk-in: book the current slot.</b> One tap books the slot the customer is in, creates the order for the TD and sends the Yardie the prep request. The customer waits on their token until the car is at the hub.</p>
        <p><b>Since then:</b> the SA's task (first card) runs every TD of the visit in one page; the key handover starts the TD, and a walk-in picks cars in Discover.</p>
        ${links(stepLink("O1", "Key handover and consent", { track: "booked" }), stepLink("T3", "Discover more cars", { track: "walkin" }), stepLink("T4", "Quality promise (video TD)", { track: "vtd" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Pitch in CarGPT, no Welcome step, contact edits on the left. Start the lead view from the customer's orders and cars. Discovery as stepper pills, hub and video slots by TD type, a standard footer, and finance after check-in&rdquo;</div><h4>The call starts from what the customer already wants</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">P2 Welcome &rarr; P3 Contact (order) &rarr; P4 Pitch &rarr; P5 Discovery &rarr; P6 Finalize &rarr; P7 Book slot</span><span class="k">After</span><span class="seq"><em>P2 Orders and cars of interest</em> &rarr; (<em>P3 Discovery</em>, only if unsure) &rarr; <em>P4 TD type per car</em> &rarr; <em>P5 Hub slot</em> and/or <em>P6 Video slot</em> &rarr; P7 Book</span></div>
        <p><b>Two kinds of enquiry.</b> With a mobile and an email, an order already exists: a clear intent, so the agent confirms it and moves on. Without both, the cars the customer liked sit on the contact by appointment ID; the agent asks which ones to drive, adds the missing email on the left, and that creates one order per car. Discovery is only for a customer who is still unsure.</p>
        <p><b>The script lives in CarGPT.</b> The opening line and the CARS24 pitch are the same on every call, so they sit on the right, not as steps. Name, mobile and email are edited in the left pane.</p>
        <p><b>Slots follow the TD type.</b> Each car gets hub or video. All the same: one slot step. Mixed (say 2 hub, 2 video): the hub slot, then the video slot, then one read-back that books both.</p>
        <p><b>One footer everywhere.</b> Previous and Next; every other exit, including a customer dropping off (to the disposition), is under the arrow next to Next.</p>
        <p><b>Finance after check-in.</b> The form asks: Do you need financing after the test drive? The token page then shows the next step with a QR: the 2-minute pre-approval, a check against their own lender, or take a seat and browse the cars if they don't need finance or are already pre-approved.</p>
        ${links(stepLink("P1", "Queue tabs"), stepLink("P2", "Order exists", { track: "booked" }), stepLink("P2", "Cars of interest, no order", { track: "vtd" }), stepLink("P3", "Discovery"), stepLink("P4", "TD type, mixed", { track: "vtd" }), stepLink("P6", "Video slot", { track: "vtd" }), stepLink("I1", "Finance question on the seat QR", { market: "au", mode: "qr", track: "walkin" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Start TD is when the SA meets the customer and starts the recording. Then the consent, then the DL. A walk-in waits on their token until the Yardie brings the car, and the SA meets them again&rdquo;</div><h4>The test drive starts when the SA and the customer meet at the car</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">O2 Walk to the car &rarr; O3 Walkaround &rarr; O4 DL verify &rarr; O5 Start TD &rarr; O6 Consent &rarr; O7 Drive &rarr; O8 End</span><span class="k">After</span><span class="seq"><em>Start TD, recording on</em> (O2; T1 for a booking) &rarr; <em>O3 Consent</em> &rarr; <em>O4 DL verify</em> &rarr; O5 Walkaround &rarr; O6 Drive &rarr; O7 End</span></div>
        <p><b>Start TD is the meeting at the car.</b> Starting the TD creates the TD record and turns the recording on. The SA asks for the recording consent right there, not at check-in. The customer signs the TD consent next, then the SA checks the licence, the last check before the car moves. Live notes and transcription now cover the drive, not the wait.</p>
        <p><b>A walk-in's journey.</b> Check-in, an SA assigned, car finding. Then the customer waits on their token while the Yardie preps the car; the TV and their phone show the car's ETA. When it reaches the hub, the SA is told, goes back to the customer, and starts the TD together.</p>
        ${links(stepLink("O1", "Key handover: start TD and consent", { track: "walkin" }), stepLink("T2", "DL verify, once per visit"), stepLink("I2", "Waiting on the token (walk-in)", { track: "walkin" }))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Check-in and welcome in the same gesture. A token on the ground TV, moved by the Yardie and the SA. SA assigned automatically, handshake after it. DL check just before the drive&rdquo;</div><h4>One gesture at the door, a token for everyone, and a Yardie for the cars</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">I1 Mark arrived &rarr; I2 Welcome &rarr; S1 Check-in &rarr; S2 DL verify &rarr; S3 Assign SA &rarr; T1 Handshake &rarr; &hellip; &rarr; O3 Start TD</span><span class="k">After</span><span class="seq"><em>I1 Welcome and check-in</em> &rarr; <em>I2 Token on the TV</em> &rarr; <em>S1 SA auto-assigned</em> &rarr; <em>S2 Yardie brings the car</em> &rarr; T1 Handshake &rarr; &hellip; &rarr; <em>O1 Yardie preps</em> &rarr; O2 Start TD &rarr; O3 Consent &rarr; <em>O4 DL verify</em></span></div>
        <p><b>One gesture.</b> Checking in is the arrival, so there is no Mark arrived. The customer sits down and scans the QR on their seat, or a receptionist or SA fills the same form with them. Booked and walk-in customers use the same form; a walk-in's also creates the lead.</p>
        <p><b>Hospital logic.</b> Every check-in gets a token: B for bookings, W for walk-ins, in order. The ground TV and the customer's own phone show each token's status, SA and car. Nobody types a status: each change comes from a staff action. The system assigns an SA, the Yardie moves the car, the SA meets the customer and starts the drive.</p>
        <p><b>SA, then the handshake.</b> The SA is assigned automatically, by who is free now and has room in today's slots. A person assigns one only when every SA is busy. The handshake happens after that, at the customer's seat, never at check-in.</p>
        <p><b>The Yardie.</b> Cars wait in the yard, about 500 m away. A booked car is prepped before the day and called to the hub the moment the customer checks in. A walk-in's car is prepped (a quick clean, fuel, tyres) once the SA and the customer choose it, then brought over. Each tap updates the TV's car column and tells the SA.</p>
        <p><b>DL verify, before the car moves.</b> The SA checks the licence at the car, after Start TD and the consent. Car finding doesn't need one; driving does.</p>
        ${links(stepLink("I1", "Seat QR check-in (Australia)", { market: "au", mode: "qr" }), stepLink("I1", "Check-in by staff (UAE)", { market: "ae", mode: "staff" }), stepLink("I2", "Token on the TV"), stepLink("S1", "SA auto-assigned"), stepLink("S2", "Yardie brings the car", { track: "booked" }), stepLink("O1", "Yardie preps a walk-in's car", { track: "walkin" }), stepLink("O4", "DL verify"))}</div>
      <div class="chg-card wide"><div class="q">&ldquo;Build it for Australia too: check in for the customer, or let them fill the check-in form themselves&rdquo;</div><h4>Two ways to check in, one form, any market</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Only the receptionist checks the customer in</span><span class="k">After</span><span class="seq"><em>By staff</em>, or by the customer from the <em>seat QR</em>, with the same form. The market sets the default</span></div>
        <p><b>Seat QR.</b> The customer scans the QR on their seat and gets a form-only page on their own phone: no Leadverse, no login. The code is the same on every seat, so a mobile number and OTP say who is checking in, and today's booking is found from it. Each answer lands on the receptionist's Today list as it is given. If the customer gets stuck, staff finish it for them and keep what was filled. This first shipped as a link sent at Mark arrived; with arrival and check-in now one gesture, the seat QR replaces that link.</p>
        <p><b>By staff.</b> A receptionist or SA fills the same form with the customer. Both ways write the same check-in and issue the same token.</p>
        <p><b>The market sets the default, not the product.</b> Australia defaults to the seat QR, because customers there already check themselves in with a form. The UAE and India default to staff. Either way works for any visit, in any market.</p>
        ${links(stepLink("I1", "Booked, seat QR", { market: "au", mode: "qr", track: "booked" }), stepLink("I1", "Walk-in, seat QR", { market: "au", mode: "qr", track: "walkin" }), stepLink("I1", "Walk-in, by staff", { market: "ae", mode: "staff", track: "walkin" }))}</div>
      <div class="chg-card"><div class="q">&ldquo;Use the Leadverse TD Journey file for design and knowledge&rdquo;</div><h4>Screens follow the Leadverse TD Journey design</h4>
        <p>White by default. Every screen uses that file's layout: an icon rail, a lead pane with an AI summary, contact actions, finance and documents, a stage bar, and CarGPT with live transcription.</p>
        <p>From its flows: check-in as a form with an OTP step and a purpose-of-visit question, DL verify as its own step (now right before the drive), a LIVE badge and live transcription during the drive, the disposition form, and the Add cars drawer.</p>
        ${links(stepLink("I1", "Check-in"), stepLink("T2", "DL verify"), stepLink("O1", "Test drives"), stepLink("N2", "Checkout"))}</div>
      <div class="chg-card"><div class="q">&ldquo;One more depth&rdquo;</div><h4>Every screen, taken apart</h4>
        <p>Below each screen sits its anatomy: numbered parts shown as orange pins on the screen, the fields it captures with type, source and rule, the actions it fires and what they call, and the states it can be in.</p>
        <p>The Fields view collects every field into one data dictionary for engineering.</p>
        ${links(`<button class="linklike" data-view="fields">Open the fields</button>`, stepLink("I1", "Check-in anatomy"))}</div>
      <div class="chg-card"><div class="q">&ldquo;Capture intent should be its own persona task&rdquo;</div><h4>The booking call becomes a Tasks persona</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">P1 Capture intent on the lead page &rarr; P2 Pick a slot</span><span class="k">After</span><span class="seq"><em>P1 Lead in queue &rarr; P2 Orders and interest &rarr; P4 TD type &rarr; P5/P6 Slots &rarr; P7 Book</em></span></div>
        <p>No lead, no call: every enquiry with a mobile number lands as a TD booking call task. The call starts from the customer's orders and cars of interest, and booking closes the task. (Reworked again in the card above.)</p>
        ${links(stepLink("P1", "Queue"), stepLink("P2", "Orders and interest"), stepLink("P7", "Book"))}</div>
      <div class="chg-card"><div class="q">&ldquo;TD consent sign-off after TD start&rdquo;</div><h4>The TD consent moves to the car</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Check-in: OTP, DL, <em>TD declaration</em>, <em>recording consent</em></span><span class="k">After</span><span class="seq">O2 Start TD &rarr; <em>O3 Consent</em> &rarr; O4 DL verify &rarr; O6 Drive</span></div>
        <p>Consent is about one drive in one car, so it needs the car, plate and start odometer that exist only once the TD starts. It is signed once per car; a VTD needs none. DAP already unlocks the declaration only after Start Test Drive but checks it at Mark Test Drive Complete, so today a customer can drive before signing. ${stepLink("O3")} makes it a gate before the car moves.</p>
        ${links(stepLink("I1", "Check-in"), stepLink("O1", "Consent at the key handover"))}</div>
      <div class="chg-card"><div class="q">&ldquo;Handshake ke baad car finding journey&rdquo;</div><h4>One owner, from the handshake</h4>
        <div class="ba"><span class="k">Before</span><span class="seq">Front desk finds the car, the SA meets the customer at the yard. Booked customers only reconfirm.</span><span class="k">After</span><span class="seq">S1 Assign SA &rarr; <em>T1 Handshake</em> &rarr; <em>T2 Needs and cars &rarr; T4 Promise &rarr; T5 Book now</em> (walk-in)</span></div>
        <p>The SA meets the customer at their seat. For a walk-in, car finding starts there. A booked customer chose the car on the call, so for them the handshake starts the drive (reworked in the first card). The handshake is a real state: DAP hub work orders already have MET_CUSTOMER.</p>
        ${links(stepLink("S1", "Assign SA"), stepLink("T1", "Handshake", { track: "walkin" }), stepLink("T2", "Needs and cars", { track: "walkin" }))}</div>
      <div class="chg-card"><div class="q">&ldquo;Ek level depth: source, screen, entry, exit&rdquo;</div><h4>Every step, one level deeper</h4>
        <p>${STEPS.length} steps, each with its source, screen, entry conditions and exit conditions, per track. The same four are given for each flow and each phase.</p>
        <div><button class="linklike" data-view="blueprint">Open the blueprint</button></div></div>
    </div>

    <h3 class="doc-h3">Configured per market, built once</h3>
    <p class="doc-sub" style="margin-bottom:12px;">One journey, one check-in form, one set of states. A market changes defaults, documents and copy, not the build. India is listed to settle its row; the screens show the UAE and Australia. Switch the market at the top to see each one.</p>
    <div class="bp-scroll"><table class="cmp-tbl mkt">
      <thead><tr><th style="width:190px;">Setting</th><th>UAE</th><th>India</th><th>Australia</th></tr></thead>
      <tbody>${MARKET_CONFIG.map(([k, ae, ind, au]) => `<tr><td><b>${k}</b></td><td>${ae}</td><td class="${/confirm|Not shown/.test(ind) ? "muted" : ""}">${ind}</td><td>${au}</td></tr>`).join("")}</tbody></table></div>
    <div class="decide" style="margin-top:12px;">
      <div><b>Shared by every market</b>The check-in form schema, rendered twice: as the staff form and as the seat QR page. CHECKED IN, with how it happened (staff or QR). The token, the ground TV, the Yardie's tasks, the stage bar, the visit page and the funnel.</div>
      <div><b>Set per market</b>The default check-in way, documents, credit check, currency, address format, privacy wording, road rules, and the hub with its seat QR. In the build these are tenant settings (cars24-ae, cars24-au), not code.</div>
    </div>

    <h3 class="doc-h3">Taken from the Leadverse TD Journey file</h3>
    <div class="fig-strip">
      <div><b>Stage bar</b>The file has Check-in, DL verify, TD booked, TD live, Disposition. Kept, and reordered to the journey: Check-in, Car finding, Ready to drive (with DL verify), TD live, Disposition.</div>
      <div><b>Check-in form</b>Details and Send OTP, OTP, a checked-in confirmation, and the purpose of the visit for walk-ins. The same form is now also the seat QR page.</div>
      <div><b>Lead pane</b>AI summary, contact actions, finance (credit score, pre-approval) and documents, on every step of the visit, now with the token.</div>
      <div><b>TD live and disposition</b>LIVE and TD done badges, live note and transcription with a timer, then outcome, primary objection and agent notes.</div>
    </div>

    <h3 class="doc-h3">What this does to the Test Drive Console</h3>
    <div class="bp-scroll"><table class="cmp-tbl">
      <thead><tr><th style="width:150px;">Who</th><th>Console today</th><th>PISTON screens</th><th>Effect</th></tr></thead>
      <tbody>
        <tr><td><b>Calling agent</b></td><td class="seq">Not in the Console</td><td class="seq">P1 Queue (tabs) &rarr; P2 Orders and interest &rarr; P3 Discovery if unsure &rarr; P4 TD type per car &rarr; P5 Hub slot / P6 Video slot &rarr; P7 Book</td><td>A new persona in Tasks (b2c-lead-td-booking-by-cc). An order exists, or the call creates one per car; one call can book a hub TD and a video TD.</td></tr>
        <tr><td><b>Receptionist</b>, walk-in</td><td class="seq">Customer details &rarr; Select car &rarr; Order created &rarr; Check-in &rarr; Assign SA</td><td class="seq">I1 Check-in (the form creates the lead) &rarr; S1 SA assigned automatically</td><td>Car choice and the order move to the SA, after the handshake. The receptionist assigns an SA only when every SA is busy.</td></tr>
        <tr><td><b>Receptionist</b>, booked</td><td class="seq">Check-in &rarr; Assign SA</td><td class="seq">I1 Check-in, or the customer does it from the seat QR &rarr; S1 automatic</td><td>No Mark arrived: check-in is the arrival. No licence check at the desk.</td></tr>
        <tr><td><b>Customer</b></td><td class="seq">Not in the Console</td><td class="seq">Seat QR &rarr; Mobile, purpose and OTP &rarr; Existing order? &rarr; Yes: checked in, or No: your details &rarr; Token page, with the SA</td><td>A public page outside Leadverse, then a live token page with the same status as the TV.</td></tr>
        <tr><td><b>Yardie</b></td><td class="seq">Not in the Console</td><td class="seq">S2 Bring the booked car &rarr; O1 Prep and bring a walk-in's car</td><td>A new persona with a mobile task list. Each tap updates the TV and tells the SA.</td></tr>
        <tr><td><b>Everyone in the hub</b></td><td class="seq">Not in the Console</td><td class="seq">I2 Ground TV</td><td>Tokens with status, SA and car, moved only by staff actions.</td></tr>
        <tr><td><b>SA</b></td><td class="seq">Conduct TD &rarr; Select VAS &rarr; Confirm VAS &rarr; Payment &rarr; Token paid</td><td class="seq">One task per visit: T1 Interest (Check-in tab first) &rarr; T2 DL &rarr; T3 Today's orders or Discover &rarr; O1 Test drives, a section per order &rarr; N2 Checkout, one car at a time &rarr; N3</td><td>The lead is found by the check-in UUID, with every TD of the day in the same task. The SA checks out each car: delivery, VAS and payment (the mode, the deposit, the receipt), the pre-approval for In-house finance, a thank-you for the customer, then the discount and the sales promise in Order review. A walk-in is the same, with no TD booked today.</td></tr>
        <tr><td><b>Manager</b></td><td class="seq">Oversight table</td><td class="seq">M1 Live funnel</td><td>Each state becomes a funnel row, with time between states: checked in, SA assigned, met, car at the hub, DL verified, and on.</td></tr>
      </tbody></table></div>

    <h3 class="doc-h3">New in the data model</h3>
    <div class="decide">
      <div><b>A visit before an order</b>A walk-in checks in with no car, so the journey keys on a visit (VS-2041) until T5 creates the order (BK-89004).</div>
      <div><b>One visit, several drives</b>Each car gets its own TD record, consent and recording, from Start TD to End TD. The licence is checked once per visit. A second car is a second order, booked the same way.</div>
      <div><b>A pre-approval on the lead</b>The payment mode (Cash, In-house finance, BYOF), trade-in opted, and the latest pre-approval (partial: cohort and rate range; full: the amount, repayment and expiry) live on the lead, so the call, the hub and delivery read the same one. The question sets are market config from the finance service.</div>
      <div><b>A journey driven by the next-step API</b>Each Next posts the step's answers; the response names the next step (a journey page by slug, as Leadverse's journey engine already renders) and the stage list. The booking call branches to a TD or a deposit this way.</div>
      <div><b>A queue token</b>One per check-in: hub, day, B or W, and a number. Its status on the TV and the phone is derived from state events, never typed. Not to be confused with the payment token (TOKEN PAID).</div>
      <div><b>A yard task</b>Bring, or prep and bring: the car, from a yard spot, to a bay, with picked-up and at-hub times. It moves the TV's car column and pushes the SA.</div>
      <div><b>New states</b>CHECKED IN (now also the arrival), SA ASSIGNED, CAR AT HUB, DL VERIFIED and TD CONSENT SIGNED. MET CUSTOMER already exists for DAP hub work orders.</div>
      <div><b>How a check-in happened</b>Staff or seat QR. The QR page autosaves each part, so staff can take over without retyping.</div>
      <div><b>Payment from the gateway</b>TOKEN PAID comes from the payment webhook. The Console's Mark as paid button is a prototype shortcut only.</div>
    </div>

    <h3 class="doc-h3">Decisions needed</h3>
    <div class="decide">
      <div><b>Checking a deposit by hand</b>The agent checks the customer's screenshot and reserves the car; the at-hub token (N2) waits for the payment gateway instead. Keep the screenshot as the proof, or have finance confirm the bank credit (or a payment link) before the car is reserved? And who releases the car if the money never arrives?</div>
      <div><b>Where the listing comes from</b>The call's listing, car page and compare should show exactly what the website shows. Call the consumer listing and car page services from Leadverse, or build the screens from the shared DLS components with their own BFF?</div>
      <div><b>One discovery at the hub too</b>Discover more cars (T3) lists live stock with filter chips. Use the same listing, car page and compare as the call on the SA's tablet?</div>
      <div><b>A booked customer who wants another car</b>Discover more cars in the SA's task adds the car to the same visit as one more order, for now. Confirm the slot planner allows a same-day order on top of the booking, and whether the hub's cap counts it.</div>
      <div><b>A walk-in into the current slot</b>The walk-in is booked into the slot they are in. When it is full, book the next one today, or let the hub go over its cap?</div>
      <div><b>Orders without an email</b>An order needs a mobile and an email, so a mobile-only enquiry stays a contact with appointment IDs until the call adds the email. Confirm OMS keeps that rule, and whether a missing email should block the TD booking.</div>
      <div><b>One call, two bookings</b>A mixed call books a hub TD and a video TD at once, with one order per car. Confirm the slot planner holds both from one task, and who owns the video one.</div>
      <div><b>Who answers the pre-approval questions</b>On the call the agent reads the questions and types the answers. Confirm the consent read out on a recorded call is enough for the credit check, or send the consent as a link to tick. The UAE question set is a first draft to confirm with the finance team.</div>
      <div><b>Finance links after check-in</b>The pre-approval and listing pages, and the pre-approval status, come from consumer web. Confirm the URLs, and whether "own loan" customers should also see pre-approval when they are already pre-approved.</div>
      <div><b>Token order</b>B for bookings, served at their slot time, and W for walk-ins, in arrival order, on one board. Or one queue for everyone?</div>
      <div><b>Names on the TV</b>The board shows the token with a first name and initial. The TV is in a public room: is the token alone enough?</div>
      <div><b>The auto-assignment rule</b>Free now, under today's cap, a free slot for the next hour, then the booking's SA or the best language. When every SA is busy, does the receptionist or the manager pick?</div>
      <div><b>The Yardie's device</b>A Leadverse mobile view, or a separate app. The yard is about 500 m away, so it must work on mobile data.</div>
      <div><b>No licence, found late</b>With the licence checked after Start TD and the consent, a customer without one finds out at the car, and the started TD is cancelled. Ask one question at check-in (Do you have your licence with you?) and still verify at O4?</div>
      <div><b>The S phase name</b>Check-in moved into Introduce, so S now covers the SA and the car. These screens call it Set up. Keep that, or rename?</div>
      <div><b>An I'm here link</b>Booked customers could also check in from a link in the day-of reminder, skipping the OTP. Add it next to the seat QR?</div>
      <div><b>Where the customer pages live</b>Consumer web (cars24.ae, cars24.com.au) or public pages from Leadverse's form renderer. Either way the seat QR page must render the staff form's schema, so the two never drift apart.</div>
      <div><b>Token updates in Australia</b>The token and its tracker link go out on WhatsApp. If WhatsApp reaches too few customers in Australia, send them by SMS there.</div>
      <div><b>Licence on the phone</b>Optional on the seat QR page, because the SA can scan it at the car. Australia may want it required for walk-ins.</div>
      <div><b>Video TD check-in</b>Still an OTP on the call, now in the same step as the welcome. Its join link is already personal, so these questions could move to the page before the call.</div>
      <div><b>VAS before the token?</b>The Console sells VAS before payment, following the earlier rule. PISTON leaves VAS to the delivery journey so nothing sits between ready to buy and the token. Pick one.</div>
      <div><b>The SA's device</b>These screens assume a tablet for the SA on the floor. Leadverse is desktop-first today.</div>
      <div><b>Recording consent</b>Asked by the SA at Start TD (T1 for a booking, O2 for a walk-in), not at check-in; the recording runs from Start TD to End TD. The screens assume a customer can say no and still get the full visit, with AI notes off. Confirm a spoken yes, set on the SA's tablet, is enough, or whether the customer should tick it on the TD consent (O3).</div>
      <div><b>An order before the car is final</b>P3 creates the order with the lead's car of interest, and P6 can change the car. Confirm OMS allows that, or create the order at P6 when the lead has no car yet.</div>
      <div><b>Gender and pincode at check-in</b>The TD Journey file asks for both. The screens use emirate and area instead of a pincode and leave gender out. Add gender back only if something uses it.</div>
      <div><b>Credit score</b>The file shows a CIBIL score, which is Indian. The screens show an AECB score for the UAE. Confirm Leadverse can read it.</div>
    </div>
  </div>`;
}

// ================================================================== render + events
function render() {
  CTX.mode = VS.mode;
  if (CTX.market !== VS.market) applyMarket(VS.market);
  document.querySelectorAll(".pv-view").forEach(v => v.classList.toggle("on", v.id === "view-" + VS.view));
  renderTop();
  if (VS.view === "walk") { renderRail(); renderSpec(); renderStage(); }
  if (VS.view === "blueprint") renderBlueprint();
  if (VS.view === "fields") renderFields();
  if (VS.view === "changes") renderChanges();
  writeHash();
  // the Yardie persona opens in the same market
  const yl = document.getElementById("pv-yardie");
  if (yl) yl.href = `yardie.html#${VS.market}-phone-Y1`;
  drawIcons();
  if (VS.view === "walk") { fitStage(); drawPins(); }
}

function setTab(tab) {
  VS.tab = tab;
  renderSpec();
  renderStage();
  drawIcons();
  fitStage();
  drawPins();
}

document.addEventListener("click", (e) => {
  if (e.target.closest(".scr")) return;
  if (e.target.closest("[data-focus]")) { $("#view-walk").classList.toggle("focus"); renderStage(); drawIcons(); fitStage(); drawPins(); return; }
  const pins = e.target.closest("[data-pins]");
  if (pins && !pins.disabled) { setTab(VS.tab === "anatomy" ? "spec" : "anatomy"); return; }
  const sp = e.target.closest("[data-sptab]");
  if (sp) { setTab(sp.dataset.sptab); return; }
  const mk = e.target.closest("[data-market]");
  if (mk && !mk.dataset.step) { setMarket(mk.dataset.market); return; }
  const way = e.target.closest("[data-mode-set]");
  if (way) { setMode(way.dataset.modeSet); return; }
  const tr = e.target.closest("[data-track]");
  if (tr) { setTrack(tr.dataset.track); return; }
  const vw = e.target.closest("[data-view]");
  if (vw) { VS.view = vw.dataset.view; render(); const d = document.querySelector(".pv-view.on .pv-doc"); if (d) d.scrollTop = 0; return; }
  const ph = e.target.closest("[data-phase]");
  if (ph) { const first = stepsForTrack(VS.track).find(s => s.phase === ph.dataset.phase); if (first) go(first.id); return; }
  const nav = e.target.closest("[data-nav]");
  if (nav && !nav.disabled) {
    const list = stepsForTrack(VS.track);
    const i = list.findIndex(x => x.id === VS.step) + Number(nav.dataset.nav);
    if (list[i]) go(list[i].id);
    return;
  }
  const st = e.target.closest("[data-step]");
  if (st) {
    if (st.dataset.anatomy) VS.tab = "anatomy";
    if (st.dataset.market && st.dataset.market !== VS.market) { VS.market = st.dataset.market; VS.mode = MARKETS[VS.market].checkin; }
    if (st.dataset.mode) VS.mode = st.dataset.mode;
    if (st.dataset.inTrack) VS.track = st.dataset.inTrack;
    go(st.dataset.step);
  }
});

document.addEventListener("keydown", (e) => {
  if (VS.view !== "walk") return;
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const list = stepsForTrack(VS.track);
  const i = list.findIndex(x => x.id === VS.step) + (e.key === "ArrowRight" ? 1 : -1);
  if (list[i]) { e.preventDefault(); go(list[i].id); }
});

if (window.ResizeObserver) new ResizeObserver(() => { fitStage(); drawPins(); }).observe($("#pv-stage"));
window.addEventListener("resize", () => { fitStage(); drawPins(); });
window.addEventListener("hashchange", () => { readHash(); render(); });

readHash();
render();
