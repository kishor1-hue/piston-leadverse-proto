// ---- PISTON: one Leadverse screen per step, in the Leadverse TD Journey design ----
// Layout from the TD Journey Figma file: white icon rail, header with breadcrumb and search, then a lead pane
// (status, AI summary, contact actions, finance, documents), a center column (stage bar, content on a grey canvas,
// footer actions) and the CarGPT panel with live transcription. White theme only.
// SCREENS[stepId](track) returns one 1180 x 760 screen.
// data-go="ID" on a control is that step's exit: clicking it moves the walkthrough to step ID.
// data-part="key" marks a part of the screen for the anatomy pins (see piston-anatomy.js).

const ic = (n) => `<i data-lucide="${n}" class="icon"></i>`;
const isHub = (t) => t !== "vtd";
const first = (t) => PEOPLE[t].name.split(" ")[0];

// ================================================================== mock context for the lead pane
const VISIT = marketTable({
  booked: { id: "BK-88213", src: "Consumer app", owner: "Reem Khalifa", aecb: "742 &middot; Good", pre: "Eligible", area: "Al Barsha, Dubai", dl: "Verified", eid: "On file" },
  walkin: { id: "VS-2041", order: "BK-89004", src: "Drive-by", owner: "Omar Hassan", aecb: "Not checked yet", pre: "Not checked yet", area: "Deira, Dubai", dl: "Verified", eid: "Scanned" },
  vtd: { id: "BK-88190", src: "Chatbot", owner: "Reem Khalifa", aecb: "768 &middot; Very good", pre: "Eligible", area: "Khalifa City, Abu Dhabi", dl: "Not needed for video", eid: "On file" },
}, { au: {
  booked: { id: "BK-88213", src: "Consumer app", owner: "Chloe Davis", aecb: "742 &middot; Very good", pre: "Eligible", area: "Richmond, VIC 3121", dl: "Verified", eid: "VIC" },
  walkin: { id: "VS-2041", order: "BK-89004", src: "Drive-by", owner: "Josh Miller", aecb: "Not checked yet", pre: "Not checked yet", area: "Footscray, VIC 3011", dl: "Verified", eid: "VIC" },
  vtd: { id: "BK-88190", src: "Chatbot", owner: "Chloe Davis", aecb: "768 &middot; Very good", pre: "Eligible", area: "Canberra, ACT 2600", dl: "Not needed for video", eid: "ACT" },
} });
// tokens, hospital style: one queue per hub and day, B for bookings and W for walk-ins
const TOKEN = { booked: { no: "B-07", seat: "Seat 4", at: "2:27 PM" }, walkin: { no: "W-12", seat: "Seat 9", at: "2:44 PM" } };
// other customers on the ground TV: [token, name, status tone, status, SA index in PDAS, car, car state]
const BOARD = marketTable({ rows: [
  ["B-05", "Aisha A.", "live", "On test drive", 1, "c1", "on the road"],
  ["B-06", "Maryam R.", "ready", "Car ready at Bay 4", 1, "c3", "at the hub, Bay 4"],
  ["W-10", "Hamdan S.", "with", "With {da} &middot; car finding", 2, null, "Choosing with the SA"],
  ["B-08", "Noora A.", "wait", "Waiting for an SA", null, "c4", "in the yard, prepped"],
] }, { au: { rows: [
  ["B-05", "Ruby H.", "live", "On test drive", 1, "c1", "on the road"],
  ["B-06", "Ava R.", "ready", "Car ready at Bay 4", 1, "c3", "at the hub, Bay 4"],
  ["W-10", "Noah W.", "with", "With {da} &middot; car finding", 2, null, "Choosing with the SA"],
  ["B-08", "Isla T.", "wait", "Waiting for an SA", null, "c4", "in the yard, prepped"],
] } });
const STAFF_AV = marketTable({ receptionist: "K", da: "OH", operator: "SI", manager: "AP", cc: "RK", rm: "RH" },
  { au: { receptionist: "K", da: "JM", operator: "PS", manager: "AP", cc: "CD", rm: "GL" } });

const PILL = {
  P1: ["grey", "New lead"], P2: ["violet", "Booking initiated"], P3: ["violet", "Booking initiated"], P3a: ["violet", "Booking initiated"], P3b: ["violet", "Booking initiated"], P4: ["violet", "Booking initiated"], P5: ["violet", "Booking initiated"],
  P6: ["violet", "Booking initiated"], P7: ["violet", "Booking initiated"], P7d: ["amber", "Deposit pending"], P7f: ["violet", "Booking initiated"], P8: ["violet", "TD booked"], P8r: ["violet", "TD today"], P9: ["amber", "Callback due"],
  I1: ["red", "Not checked-in"], I2: ["green", "Checked in"], S1: ["green", "Checked in"], S2: ["violet", "SA assigned"],
  T1: ["violet", "With SA"], T2: ["violet", "With SA"], T3: ["violet", "With SA"], O1: ["red", "TD live"],
  N2: ["amber", "Checkout"], N3: ["green", "Booking confirmed"], N4: ["amber", "Follow-up set"], N5: ["amber", "Follow-up due"],
  N6: ["violet", "New TD booked"], N7: ["red", "Dropped"],
};
const PILL_VTD = { P2: ["grey", "Contact, no order"], P3: ["grey", "Contact, no order"], P3a: ["grey", "Contact, no order"], P3b: ["grey", "Contact, no order"], I1: ["red", "Not checked-in"], T2: ["violet", "On video"], T3: ["violet", "On video"], T4: ["violet", "On video"], T5: ["violet", "On video"], O5: ["red", "Video live"], O7: ["green", "Video TD done"], N1: ["green", "Video TD done"], N2: ["amber", "Token pending"], N3: ["green", "Token paid"] };

const AI_AU = {
  booked: {
    P: ["Viewed the Mazda3 3 times in the app", "Asked about finance options", "Evening calls work best"],
    I: ["High intent: booked the Mazda3 for 2:30 PM", "Licence uploaded before the visit", "Lives nearby, in Richmond"],
    S: ["High intent: booked the Mazda3 for 2:30 PM", "Licence uploaded before the visit", "Lives nearby, in Richmond", "Asked about finance before the visit"],
    T: ["High intent: chose the Mazda3 on the call", "Mazda3 at the hub, Bay 2", "Likely finance: asked about repayments"],
    O: ["Engaged on the drive", "Price question against the Camry", "Wants CarPlay: shown at the walkaround"],
    N: ["High urgency: would reserve today", "Wants finance options and the service history", "Main objection: price against the Camry"],
  },
  walkin: {
    I: ["New customer, came in as a drive-by", "No app history yet"],
    S: ["New customer, came in as a drive-by", "No app history yet", "Lives in Footscray"],
    T: ["Family of four, long drives on weekends", "Budget $27k to $33k", "Paying cash"],
    O: ["Liked the space and the rear camera", "Compares the price with the Tucson"],
    N: ["Cash buyer, wants to reserve today", "Asked for the service history"],
  },
  vtd: {
    P: ["Asked the chatbot for a video viewing", "Lives in Canberra, interstate from the hub", "Viewed the Camry 4 times"],
    I: ["Booked a video TD of the Camry", "Lives in Canberra, interstate"],
    S: ["Booked a video TD of the Camry", "Lives in Canberra, interstate"],
    T: ["Commutes to the city daily", "Wants adaptive cruise"],
    O: ["Clean interior noted", "Wants to feel it on the road"],
    N: ["Likely to book a hub drive this week", "Finance customer"],
  },
};
const AI = marketTable({
  booked: {
    P: ["Viewed the Altima 3 times in the app", "Asked about finance options", "Evening calls work best"],
    I: ["High intent: booked the Altima for 2:30 PM", "DL uploaded before the visit", "Prefers Arabic"],
    S: ["High intent: booked the Altima for 2:30 PM", "DL uploaded before the visit", "Prefers Arabic", "Asked about finance before the visit"],
    T: ["High intent: chose the Altima on the call", "Altima at the hub, Bay 2", "Likely finance: asked about EMI"],
    O: ["Engaged on the drive", "Price question against the Camry", "Wants CarPlay: shown at the walkaround"],
    N: ["High urgency: would reserve today", "Wants EMI options and the service history", "Main objection: price against the Camry"],
  },
  walkin: {
    I: ["New customer, came in as a drive-by", "No app history yet"],
    S: ["New customer, came in as a drive-by", "No app history yet", "Speaks Arabic and English"],
    T: ["Family of four, long drives to Abu Dhabi", "Budget AED 55k to 65k", "Paying cash"],
    O: ["Liked the space and the rear camera", "Compares the price with the Tucson"],
    N: ["Cash buyer, wants to reserve today", "Asked for the service history"],
  },
  vtd: {
    P: ["Asked the chatbot for a video viewing", "Lives in Abu Dhabi, 90 min from the hub", "Viewed the Camry 4 times"],
    I: ["Booked a video TD of the Camry", "Lives in Abu Dhabi"],
    S: ["Booked a video TD of the Camry", "Lives in Abu Dhabi"],
    T: ["Commutes to Dubai daily", "Wants adaptive cruise"],
    O: ["Clean interior noted", "Wants to feel it on the road"],
    N: ["Likely to book a hub drive this week", "Finance customer"],
  },
}, { au: AI_AU });

// ================================================================== shell: icon rail + header
function rail(active, manager, who) {
  const items = [["tasks", "layout-grid"], ["leads", "contact"], ["testdrives", "car-front"], ["calls", "phone"]];
  if (manager) items.push(["oversight", "gauge"]);
  return `<aside class="v2-rail">
    <span class="v2-logo">${ic("layers")}</span>
    ${items.map(([k, icon]) => `<a class="${k === active ? "on" : ""}">${ic(icon)}</a>`).join("")}
    <span class="v2-av staff me">${STAFF_AV[who] || STAFF_AV.da}</span>
  </aside>`;
}
function shell({ active, who, crumb, body, manager }) {
  return `<div class="v2">${rail(active, manager, who)}<div class="v2-main">
    <header class="v2-head">
      <span class="v2-ib">${ic("panel-left")}</span><span class="v2-vsep"></span>
      <nav class="v2-crumb">${crumb}</nav>
      <div class="v2-search">${ic("search")}<span>Search order ID, customer name&hellip;</span><kbd>&#8984;F</kbd></div>
      <div class="v2-head-r"><span class="v2-ib box">${ic("bell")}</span><span class="v2-av staff" title="${PSTAFF[who].name}">${STAFF_AV[who]}</span></div>
    </header>
    ${body}
  </div></div>`;
}
const crumbOf = (...parts) => parts.map((p, i) => i === parts.length - 1 ? `<b>${p}</b>` : `<span>${p}</span>${ic("chevron-right")}`).join("");

// ================================================================== lead pane
// the licence is checked at O4, after Start TD and the consent; until then it shows as to verify
const PRE_DL = ["I1", "I2", "S1", "S2", "T1", "T2"];
// the queue token shows while the customer is on the floor; it is not the payment token of N2
const ON_FLOOR = ["I2", "S1", "S2", "T1", "T2", "T3", "O1", "N2"];
// Add disposition (disposition.js): on every screen of the visit, from check-in to the close, the CTA opens the CMS
// Test Drive Disposition form. Pages without the script (the persona routes) don't show it
const DISPO_AT = (stepId) => typeof dispoBtn === "function" && "ISTON".includes(stepId[0]);
function leadPane(t, stepId, opts = {}) {
  const p = PEOPLE[t], v = VISIT[t];
  const [tone, label, pillAttrs] = opts.pill || (t === "vtd" && PILL_VTD[stepId]) || PILL[stepId] || ["grey", "Open"];
  const ai = (AI[t] && (AI[t][stepId[0]] || AI[t].S)) || [];
  const isLead = stepId[0] === "P" && stepId !== "P8";
  const idLabel = isLead ? "Lead ID" : t === "walkin" && !opts.ordered ? "Visit ID" : "Order ID";
  const idVal = isLead ? (t === "vtd" ? "LD-55127" : "LD-55120") : t === "walkin" && opts.ordered ? v.order : v.id;
  return `<aside class="v2-lead" data-part="lead">
    <div class="v2-lh"><span class="v2-av lg">${inits(p.name)}</span><div><b>${p.name}</b><span class="v2-pill ${tone}"${pillAttrs ? " " + pillAttrs : ""}>${label}</span>${TOKEN[t] && ON_FLOOR.includes(stepId) ? ` <span class="v2-pill grey" title="Queue token, ${TOKEN[t].seat.toLowerCase()}">${ic("ticket")}${TOKEN[t].no}</span>` : ""}</div>
      <div class="v2-lh-ic">${ic("square-pen")}${ic("menu")}</div></div>
    <div class="v2-ltabs"><span class="on">${ic("user")}Contact</span><span>${ic("wallet")}Finance</span><span>${ic("file-text")}Documents</span><span>${ic("history")}Activity</span></div>
    <div class="v2-lscroll">
      ${ai.length ? `<div class="v2-ai"><div class="k">${ic("sparkles")}AI Summary</div><ul>${ai.map(x => `<li>${x}</li>`).join("")}</ul></div>` : ""}
      ${DISPO_AT(stepId) ? `<div class="v2-sec df-sec">Details &amp; contacts${dispoBtn(t, stepId)}</div>${dispoLast(t)}` : `<div class="v2-sec">Details &amp; contacts</div>`}
      <div class="v2-group">
        <div class="v2-f"><div><small>${idLabel}</small><b>${idVal}</b></div><span class="v2-copy">${ic("copy")}</span></div>
        <div class="v2-f"><div><small>Phone</small><b>${p.phone}</b></div><div class="v2-acts">${isLead ? `<span class="edit" title="Edit">${ic("pencil")}</span>` : ""}<span class="call">${ic("phone")}</span><span class="wa">${ic("message-circle")}</span>${isLead ? "" : `<span>${ic("message-square")}</span>`}</div></div>
        ${opts.emailEdit ? `<div class="v2-f edit-row" data-part="edit-email"><div><small>Email <span class="v2-tag warn">Was missing: added on this call</span></small><input class="v2-input sm" value="${p.email}" aria-label="Email"></div></div>`
          : `<div class="v2-f"><div><small>Email</small><b>${p.email}</b></div><div class="v2-acts">${isLead ? `<span class="edit" title="Edit">${ic("pencil")}</span>` : ""}<span>${ic("mail")}</span></div></div>`}
        <div class="v2-f"><div><small>Lead source</small><b>${v.src}</b></div></div>
        <div class="v2-f"><div><small>${isLead ? "Lead owner" : "SA"}</small><b>${isLead ? v.owner : t === "vtd" ? PSTAFF.operator.name : stepId === "I1" ? "Not assigned yet" : stepId === "S1" ? `${PSTAFF.da.name} (auto)` : PSTAFF.da.name}</b></div></div>
      </div>
      <div class="v2-sec">Finance</div>
      ${isLead ? leadFin(t) : `<div class="v2-group"><div class="v2-f"><div><small>${MK.credit}</small><b>${v.aecb}</b></div></div><div class="v2-f"><div><small>Pre-approval</small><b>${v.pre}</b></div></div></div>`}
      <div class="v2-sec">Documents</div>
      <div class="v2-group"><div class="v2-f"><div><small>Driving licence</small><b${opts.dlAttrs ? " " + opts.dlAttrs : ""}>${opts.dl || (PRE_DL.includes(stepId) && t !== "vtd" ? "To verify" : v.dl)}</b></div></div><div class="v2-f"><div><small>${MK.idDoc}</small><b>${v.eid}</b></div></div></div>
    </div>
  </aside>`;
}

// on the call: how the customer pays (In-house finance or BYOF offers the pre-approval), the score and the pre-approval
function leadFin(t) {
  const f = finOf(t), m = payMode(t), r = PREQ.run[t], ran = f.amount || f.rate;
  return `<div class="v2-group" data-part="paymode">
    <div class="v2-f"><div><small>Payment mode</small><select class="v2-input sm${m === "cash" ? "" : " fin"}" data-paymode aria-label="Payment mode">${PAY_MODES.map(([k, l]) => `<option value="${k}"${k === m ? " selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <div class="v2-f"><div><small>${MK.credit}</small><b data-lead-fin="score">${ran ? `${r.score} &middot; ${r.band}` : "Not fetched"}</b></div></div>
    <div class="v2-f"><div><small>Pre-approval</small><b data-lead-fin="pre">${f.amount ? `Up to ${f.amount}` : f.status}</b></div></div></div>`;
}

// ================================================================== stage bar
// a booking has no car finding (the car was chosen on the call), so its stages are the SA and the car, then the TD
const VISIT_STAGES = { booked: ["Check-in", "SA", "Interest", "DL", "Cars", "Test drives", "Checkout"], walkin: ["Check-in", "SA", "Interest", "DL", "Cars", "Test drives", "Checkout"], vtd: ["Check-in", "Car finding", "Video TD", "Disposition"] };
const STAGE_AT = {
  booked: { I1: 0, I2: 0, S1: 1, S2: 1, T1: 2, T2: 3, T3: 4, O1: 5, N2: 6, N3: 7, N4: 6, N6: 6, N7: 6 },
  walkin: { I1: 0, I2: 0, S1: 1, T1: 2, T2: 3, T3: 4, O1: 5, N2: 6, N3: 7, N4: 6, N6: 6, N7: 6 },
  vtd: { I1: 0, T2: 1, T3: 1, T4: 1, T5: 1, O5: 2, O7: 2, N1: 3, N2: 3, N3: 4, N4: 3, N6: 3, N7: 3 },
};
function stageSub(t, name, state, stepId) {
  if (state === "todo") return "Pending";
  const done = state === "done";
  const walk = t === "walkin";
  const self = isHub(t) && CTX.mode === "qr";
  switch (name) {
    case "Check-in": return done ? (t === "vtd" ? "3:01 PM" : `${self ? "QR &middot; " : ""}${TOKEN[t].no} &middot; ${walk ? "2:44 PM" : "2:27 PM"}`) : "In progress";
    case "Car finding": return done ? (walk ? "1 car, booked now" : "Camry") : stepId === "S1" ? "Assigning SA" : t === "vtd" ? "On screen share" : stepId === "T5" ? "Booking the slot" : `With ${PSTAFF.da.name.split(" ")[0]}`;
    case "SA and car": return done ? `${PSTAFF.da.name.split(" ")[0]} &middot; car at ${PCARS[PEOPLE[t].car].bay}` : stepId === "S1" ? "Assigning SA" : "Car with the Yardie";
    case "Car to hub": return done ? "At the hub" : "With the Yardie";
    case "TD live": return done ? "1/1 done" : "Live";
    case "SA": return done ? `${PSTAFF.da.name.split(" ")[0]} &middot; auto` : "Assigning";
    case "Interest": return done ? "Met" : "Check-in tab";
    case "DL": return done ? "Verified" : "To verify";
    case "Cars": return done ? (walk ? "2 picked" : "2 orders") : walk ? "Discover" : "Today's orders";
    case "Test drives": return done ? "Done" : stepId === "O1" ? (walk ? "1 of 2 live" : "1 of 2 done") : "Pending";
    case "Checkout": return done ? "Confirmed" : "One car at a time";
    case "Video TD": return done ? "Done" : "Live";
    case "Disposition": return done ? "Token paid" : "Open";
  }
  return "";
}
// opts.sync: the self check-in panel, where Check-in turns done and DL verify current when the customer submits
function stageBar(t, stepId, opts = {}) {
  const names = VISIT_STAGES[t];
  const cur = STAGE_AT[t][stepId] ?? 0;
  const hooks = opts.sync ? [
    [`data-cls-submitted="cur>done"`, `data-on-opened="Filling" data-on-submitted="Self &middot; ${opts.sync}"`],
    [`data-cls-submitted="todo>cur"`, `data-on-submitted="Up next"`],
  ] : [];
  return `<div class="v2-stages" data-part="stages">${names.map((n, i) => {
    const state = i < cur ? "done" : i === cur ? "cur" : "todo";
    const [a, b] = hooks[i] || [];
    return `<div class="v2-stg ${state}"${a ? " " + a : ""}><span class="c">${ic("square-check")}</span><b>${n}</b><span${b ? " " + b : ""}>${stageSub(t, n, state, stepId)}</span></div>`;
  }).join("")}</div>`;
}

// ================================================================== CarGPT panel
function gpt(who, { cards = [], transcribing = null } = {}) {
  const name = (PSTAFF[who] || PSTAFF.da).name.split(" ")[0];
  return `<aside class="v2-gpt" data-part="gpt">
    <div class="v2-gh">${ic("panel-right")}CarGPT<span class="r">${ic("folder")}</span></div>
    <div class="v2-gbody">
      ${cards.length ? cards.map(([k, icon, html]) => `<div class="v2-gcard"><div class="k">${ic(icon)}${k}</div>${html}</div>`).join("") : `<div class="v2-hi">Hi ${name},<br>how can I help you?</div>`}
    </div>
    <div class="v2-compose"><span>Type &lsquo;/&rsquo; to mention a record&hellip;</span><div class="row">${ic("plus")}<span class="v2-send">${ic("arrow-up")}</span></div></div>
    ${transcribing
      ? `<div class="v2-trans on"><i class="rec"></i>Live transcription on &middot; ${transcribing}</div>`
      : `<div class="v2-trans">${ic("audio-lines")}Start live transcription</div>`}
  </aside>`;
}
// CarGPT folded to a strip: its tips open from it, the call keeps transcribing
function gptMini(cards) {
  return `<aside class="v2-gpt mini" data-part="gpt"><button class="gm-tab" data-menu title="Open CarGPT">${ic("panel-right")}<span class="gm-lbl">CarGPT</span>${cards.length ? `<span class="gm-n">${cards.length}</span>` : ""}</button>
    <div class="v2-menu gm-pop" hidden><div class="v2-gh">${ic("sparkles")}CarGPT</div>${cards.map(([k, icon, html]) => `<div class="v2-gcard"><div class="k">${ic(icon)}${k}</div>${html}</div>`).join("")}</div>
    <span class="gm-rec" title="Live transcription on"><i class="rec"></i></span></aside>`;
}
// the recording starts when the SA starts the TD (T1 for a booking, O2 for a walk-in); a video TD is recorded from the start of the call
const START = { booked: "2:52 PM", walkin: "3:08 PM" };
const TRANSCRIBING = { booked: "since 2:52 PM", walkin: "since 3:08 PM", vtd: "since 3:01 PM" };
const RECORDING = ["O5", "O7", "N1", "N2", "N3", "N4", "N6", "N7"];

// ================================================================== center column parts
function prevOf(t, id) {
  const list = stepsForTrack(t).filter(s => s.phase !== "M");
  const i = list.findIndex(s => s.id === id);
  return i > 0 ? list[i - 1].id : null;
}
// The standard footer: Previous, the step's main exit as Next, and every other exit in a menu under the arrow next
// to it, so no screen carries a row of buttons. A customer drop-off (to the disposition) is always in that menu.
// buttons: [label, go, kind, icon, iconAfter, attrs]; the primary one (or the last) is Next.
function foot(t, id, hint, buttons, prevId) {
  const prev = prevId || prevOf(t, id);
  let mi = buttons.map(b => b[2]).lastIndexOf("primary");
  if (mi < 0) mi = buttons.length - 1;
  const main = buttons[mi];
  const phase = id[0];
  const drop = phase === "P" ? ["Customer dropped off: call disposition", "N7", "", "phone-off"] : phase === "N" ? null : isHub(t) ? ["Customer left: close the visit", "N7", "", "log-out"] : ["Customer left: fill the disposition", "N1", "", "log-out"];
  const items = [...buttons.filter((_, i) => i !== mi), ...(drop ? [drop] : [])];
  const btn = ([label, go, kind, icon, after, attrs]) => `<button class="v2-btn ${kind || ""}" ${go ? `data-go="${go}"` : ""}${attrs ? " " + attrs : ""}>${icon && !after ? ic(icon) : ""}${label}${icon && after ? ic(icon) : ""}</button>`;
  return `<div class="v2-foot" data-part="foot">
    <button class="v2-btn" ${prev ? `data-go="${prev}"` : "disabled"}>${ic("arrow-left")}Previous</button>
    <span class="v2-hint">${hint}</span>
    <div class="v2-split">${main ? btn(main) : ""}${items.length ? `<button class="v2-btn ${main && main[2] === "primary" ? "primary" : ""} caret" data-menu aria-label="More actions" title="More actions">${ic("chevron-down")}</button>
      <div class="v2-menu" hidden>${items.map(([label, go, , icon, , attrs]) => `<button ${go ? `data-go="${go}"` : ""}${attrs ? " " + attrs : ""}>${icon ? ic(icon) : ""}${label}</button>`).join("")}</div>` : ""}</div>
  </div>`;
}
function head2(title, desc, right) {
  return `<div class="v2-ch"><div><h3>${title}</h3>${desc ? `<p>${desc}</p>` : ""}</div>${right || ""}</div>`;
}
function subSteps(list, idx) {
  return `<div class="v2-substeps">${list.map((x, i) => `<span class="${i < idx ? "done" : i === idx ? "on" : ""}">${i < idx ? ic("check") : ""}${x}</span>`).join("")}</div>`;
}
// the visit page: lead pane | stage bar + content + footer | CarGPT
// dls: the action area is built on Turbo UI (dls.js); wide: CarGPT folds to a strip that opens its tips on a click
function visit({ t, id, ordered, title, desc, right, body, footer, gptOpts, overlay, who = "da", crumb, leadOpts, stageOpts, dls, wide }) {
  const p = PEOPLE[t];
  const content = `<div class="v2-body">
    ${leadPane(t, id, { ordered, ...(leadOpts || {}) })}
    <section class="v2-center">${stageBar(t, id, stageOpts)}<div class="v2-content${wide ? " scrolls" : ""}${dls ? " dls" : ""}">${head2(title, desc, right)}${body}</div>${footer}</section>
    ${gptOpts === false ? "" : wide ? gptMini((gptOpts || {}).cards || []) : gpt(who, gptOpts || {})}
    ${overlay || ""}
  </div>`;
  return shell({ active: "testdrives", who, crumb: crumb || crumbOf("Test Drives", `${p.name} - ${t === "walkin" && !ordered ? VISIT[t].id : t === "walkin" ? VISIT[t].order : p.id}`), body: content });
}
// the video console for VTD: video | stage bar + content + footer
function videoPanel({ main, pip, share }) {
  return `<div class="video" data-part="video">
    <div class="top"><span>${PEOPLE.vtd.name} &middot; BK-88190</span><span class="rec"><i></i>Recording &middot; transcribing</span></div>
    ${share ? `<div class="share">${ic("screen-share")}${share}</div>` : ""}
    <div class="main">${main}</div>
    ${pip ? `<div class="pip">${pip}</div>` : ""}
    <div class="ctrls"><span>${ic("mic")}</span><span>${ic("video")}</span><span>${ic("screen-share")}</span><span class="end">${ic("phone-off")}</span></div>
  </div>`;
}
const vtdTile = () => `<div class="who"><span class="big">${inits(PEOPLE.vtd.name)}</span>${first("vtd")} &middot; camera on</div>`;
const carTile = (cid) => `<div class="who">${ic("car")}Yard camera &middot; ${PCARS[cid].title}</div>`;
function vtdVisit({ id, title, desc, right, body, footer, video, overlay }) {
  const t = "vtd";
  const content = `<div class="v2-body">
    <div class="v2-vcol">${video || videoPanel({ main: vtdTile(), pip: "You &middot; Sara" })}</div>
    <section class="v2-center">${stageBar(t, id)}<div class="v2-content">${head2(title, desc, DISPO_AT(id) ? `<div class="df-hright">${right || ""}${dispoBtn(t, id)}</div>` : right)}${body}</div>${footer}</section>
    ${overlay || ""}
  </div>`;
  return shell({ active: "testdrives", who: "operator", crumb: crumbOf("Test Drives", `${PEOPLE.vtd.name} - BK-88190`, "Video TD"), body: content });
}
// SA steps run on the SA's tablet for hub tracks, and on the operator's video console for VTD
function daStep(t, o) {
  if (!isHub(t)) return vtdVisit(o);
  return visit({ ...o, t, who: "da", gptOpts: o.gptOpts || { cards: o.cards || [], transcribing: RECORDING.includes(o.id) ? TRANSCRIBING[t] : null } });
}

// ================================================================== small components
const sel = (label, value, ph) => `<div class="v2-field"><label>${label}</label><div class="v2-select ${ph ? "ph" : ""}"><span>${value}</span>${ic("chevron-down")}</div></div>`;
const inp = (label, value, id) => `<div class="v2-field"><label for="${id}">${label}</label><input class="v2-input" id="${id}" value="${value}"></div>`;
function chips(group, opts, on) {
  return `<div class="v2-chips">${opts.map(o => `<button class="v2-chip ${on.includes(o) ? "on" : ""}" data-pick="${group}">${o}</button>`).join("")}</div>`;
}
const row = (label, html, part) => `<div class="v2-row" ${part ? `data-part="${part}"` : ""}><label>${label}</label><div>${html}</div></div>`;
function toggle(on, title, text, part) {
  return `<div class="v2-toggle" ${part ? `data-part="${part}"` : ""}><button class="v2-sw ${on ? "on" : ""}" data-sw aria-label="${title}"></button><div><b>${title}</b><span>${text}</span></div></div>`;
}
function radios(group, opts, on) {
  return opts.map(o => `<button class="v2-radio ${o === on ? "on" : ""}" data-pick="${group}"><i class="dot"></i>${o}</button>`).join("");
}
function carRow(cid, { check, selected, oid, badge, sub, right, part, likes } = {}) {
  const c = PCARS[cid];
  return `<div class="v2-car ${selected ? "sel" : ""}" ${part ? `data-part="${part}"` : ""} ${check ? "data-toggle-sel" : ""}>
    ${check ? `<span class="ck">${ic("check")}</span>` : ""}
    <span class="ph" style="background:${c.color}">${ic("car")}</span>
    <div class="mid">${oid ? `<span class="oid">Order ID: ${oid} ${ic("copy")}</span>` : ""}<div class="tt">${c.title}${ic("chevron-right")}</div><div class="sub">${sub || `${money(c.price)} &middot; ${c.km} &middot; ${c.body}`}</div></div>
    <div class="rt">${badge || ""}${likes ? `<span class="v2-likes"><button class="v2-chip ${likes === "like" ? "on" : ""}" data-pick="lk-${cid}">${ic("thumbs-up")}Like</button><button class="v2-chip ${likes === "pass" ? "on" : ""}" data-pick="lk-${cid}">${ic("thumbs-down")}Dislike</button></span>` : ""}${right || `<span class="v2-ib">${ic("more-vertical")}</span>`}</div>
  </div>`;
}
function qrSvg(n = 21, s = 5) {
  let cells = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fin = (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
    let on;
    if (fin) { const fx = x < 7 ? x : x - (n - 7), fy = y < 7 ? y : y - (n - 7); on = fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5); }
    else on = ((x * 7 + y * 13 + x * y) % 5) < 2;
    if (on) cells += `<rect x="${x * s}" y="${y * s}" width="${s}" height="${s}"/>`;
  }
  return `<svg width="${n * s + 12}" height="${n * s + 12}" viewBox="-6 -6 ${n * s + 12} ${n * s + 12}" style="background:#fff; border-radius:8px;"><g fill="#101828">${cells}</g></svg>`;
}
function slotGrid(onSlot) {
  const slots = [["10:00 AM", "3 left"], ["11:30 AM", "1 left", "low"], ["1:00 PM", "Full", "full"], ["2:30 PM", "2 left"], ["3:00 PM", "2 left"], ["4:00 PM", "3 left"], ["5:30 PM", "1 left", "low"], ["7:00 PM", "2 left"]];
  return `<div class="v2-slots" data-part="slots">${slots.map(([s, left, cls]) => `<button class="v2-slot ${cls || ""} ${s === onSlot ? "on" : ""}" ${cls === "full" ? "disabled" : `data-pick="slot"`}>${s}<span>${left}</span></button>`).join("")}</div>`;
}
const kv = (k, v) => `<div class="v2-kv"><small>${k}</small><b>${v}</b></div>`;

// ================================================================== discovery: the website's listing, car page and compare
// the car opened and the cars ticked on the listing, so the car page and the compare show them (set by piston.js)
const PICKED = { car: null, cmp: null, from: null, order: null };
// how the customer pays (set in the lead pane) and a pre-approval run on this call (P7f), per market and track
const PAY = {}, FIN_RUN = {};
const ctxKey = (t) => `${CTX.market}-${t}`;
const payMode = (t) => PAY[ctxKey(t)] || P360[t].pay;
const payLabel = (m) => PAY_MODES.find(([k]) => k === m)[1];
function setPayMode(t, m) { PAY[ctxKey(t)] = m; }
// trade-in opted (yes or no), asked at TD type (P4); starts from what the customer told the app or the chatbot
const TRADE = {};
const tradeOpt = (t) => TRADE[ctxKey(t)] || P360[t].tradeIn;
function setTradeIn(t, v) { TRADE[ctxKey(t)] = v; }
// the pre-approval the screens show: from the finance service, updated by a run on this call. A partial run gives a
// rate range; a full run gives the amount
function finOf(t) {
  const f = { ...P360[t].fin }, run = FIN_RUN[ctxKey(t)], r = PREQ.run[t];
  if (run && run.full) Object.assign(f, { status: "Pre-approved", amount: r.amount, until: PREQ.expires, lender: "CARS24 Finance", repay: r.repay, deposit: f.deposit || money(0), term: f.term || "5 years", when: "just now, on this call" });
  else if (run && !f.amount) Object.assign(f, { status: "Rate range", rate: PREQ.rate, until: PREQ.expires, when: "just now, on this call" });
  f.amt = f.amount ? +f.amount.replace(/\D/g, "") : 0;
  return f;
}
const preOut = (f) => f.amount ? `Up to <b>${f.amount}</b> &middot; ${PREQ.rateFull} &middot; about ${f.repay} over ${f.term}` : `Rate range <b>${f.rate}</b> &middot; no amount yet: the full set gives it`;
// a run from P7f: kept for the lead so every call screen shows it; returns what the form and the lead pane show
function preRun(t, full) {
  FIN_RUN[ctxKey(t)] = { full };
  const f = finOf(t), r = PREQ.run[t];
  return { status: f.amount ? "Pre-approved" : "Rate range", cohort: PREQ.cohort, score: r.score, expires: f.until, out: preOut(f), pre: f.amount ? `Up to ${f.amount}` : "Rate range", lead: `${r.score} \u00b7 ${r.band}` };
}
const preScore = (t) => ({ score: PREQ.run[t].score, cohort: PREQ.cohort });
const kmShort = (km) => km.replace(/^(\d+),\d{3} km$/, "$1k km");
// the repayment the website shows: per week in Australia, per month (EMI) in the UAE
const per = (price) => money(Math.round(price / MK.perDiv));
// search (takes an appointment ID) and filter pills, prefilled from what the customer said
function lsHead(t, compact) {
  const n = PEOPLE[t].needs;
  const applied = [...n.body, n.budget, n.trans];
  return `<div class="ls-search${compact ? " compact" : ""}" data-part="search">${ic("search")}<input data-search="ls" placeholder="Search by make, model or appointment ID" aria-label="Search cars"><span class="ls-hint">e.g. ${PCARS.c3.appt}</span></div>
    <div class="ls-filters" data-part="filters"><button class="ls-f main">${ic("sliders-horizontal")}Filters<span class="n">${applied.length}</span></button><button class="ls-f">${ic("arrow-down-up")}Best match${ic("chevron-down")}</button>${MK.filters.map(f => `<button class="ls-f">${f}${ic("chevron-down")}</button>`).join("")}</div>
    ${compact ? "" : `<div class="ls-applied" data-part="applied"><small>${ic("sparkles")}From the needs</small>${applied.map(a => `<span class="v2-chip on">${a}${ic("x")}</span>`).join("")}</div>`}`;
}
// a car card as on the website: photo and badge, title, variant, chips, repayment and price, where it is; with the
// customer's context (wishlist, views, a price drop) and a Compare tick in the photo's corner. The card opens the car page
function lsCard(t, cid, { cmp, cats = "", first: isFirst } = {}) {
  const c = PCARS[cid], x = CARX[cid], me = P360[t], wish = me.wish.includes(cid);
  const ctx = [wish ? `<span class="ls-ctx">${ic("heart")}In wishlist</span>` : "", me.top[0] === cid ? `<span class="ls-ctx">${ic("eye")}Viewed ${me.top[1]} times</span>` : "", x.drop ? `<span class="ls-ctx drop">${ic("trending-down")}${money(x.drop)} off</span>` : ""].join("");
  return `<div class="ls-card" data-cmp-card data-go="P3a" data-car="${cid}" data-cat="${cats}" data-search-item="ls" data-search-text="${`${c.title} ${c.body} ${c.appt}`.toLowerCase()}"${isFirst ? ` data-part="card"` : ""}>
    <div class="ls-img" style="background:${c.color}">${ic("car")}${x.badge ? `<span class="ls-badge">${x.badge}</span>` : ""}
      <button class="ls-cmp ${cmp ? "on" : ""}" data-cmp="${cid}"${isFirst ? ` data-part="compare-tick"` : ""}><span class="box">${ic("check")}</span>Compare</button></div>
    <div class="ls-body">
      <div class="ls-top"><b>${c.title}</b><button class="ls-heart ${wish ? "on" : ""}" data-heart aria-label="Wishlist">${ic("heart")}</button></div>
      <small class="ls-var">${x.variant}</small>
      <div class="ls-chips">${[kmShort(c.km), c.fuel, c.trans, ...MK.cardTags].map(z => `<span>${z}</span>`).join("")}</div>
      <div class="ls-price"><span class="per"><b>${per(c.price)}</b>${MK.per}${MK.perNote ? ` <small>${MK.perNote}</small>` : ""}</span><b class="pr">${money(c.price)}</b></div>
      <div class="ls-meta">${ic("map-pin")}${x.loc}<span>&middot; Appointment ${c.appt}</span></div>
      ${ctx ? `<div class="ls-ctxs">${ctx}</div>` : ""}
    </div>
  </div>`;
}

// stepper pills: one filter per pill with its own Next, ending in the matches. steps: [key, label, html]
function pillSteps(steps) {
  return `<div class="dc-pills" data-part="pills">${steps.map(([k, l], i) => `<button class="dc-pill ${i === 0 ? "on" : ""}" data-step-to="dc:${k}" data-flow-pill="dc:${k}"><i>${i + 1}</i>${l}</button>`).join("")}</div>
    ${steps.map(([k, , html], i) => `<div class="v2-card dc-panel" data-flow="dc" data-flow-step="${k}"${i ? " hidden" : ""} data-part="${i === 0 ? "filter" : `filter-${k}`}">${html}
      ${i < steps.length - 1 ? `<div class="dc-next"><button class="v2-btn primary sm" data-step-to="dc:${steps[i + 1][0]}">Next: ${steps[i + 1][1].toLowerCase()}${ic("arrow-right")}</button></div>` : ""}</div>`).join("")}`;
}
// the filters, from who it's for to must-haves, then the matching cars with a link to each car's page
function needSteps(t, { who, pay, pickN = 2, compare } = {}) {
  const p = PEOPLE[t], n = p.needs;
  return [
    ["who", "Who it's for", `<b class="v2-q">Who is the car for?</b>${chips("who", ["Just me", "Couple", "Family with kids", "Business", "First car"], [who])}
      <b class="v2-q" style="margin-top:14px;">Mostly for</b>${chips("multi", MK.usage, n.usage)}`],
    ["budget", "Budget", `<b class="v2-q">What's the budget?</b>${chips("budget", MK.budgets, [n.budget])}
      <b class="v2-q" style="margin-top:14px;">Paying by</b>${chips("pay", [...PAY_MODES.map(([, l]) => l), "Not sure yet"], [pay])}`],
    ["body", "Body type", `<b class="v2-q">Which body type?</b>${chips("multi", ["Sedan", "SUV", "Hatchback", "Ute", "7 seats"], n.body)}`],
    ["fuel", "Fuel and gearbox", `<b class="v2-q">Fuel</b>${chips("fuel", ["Petrol", "Hybrid", "Diesel", "Electric"], [n.fuel])}
      <b class="v2-q" style="margin-top:14px;">Gearbox</b>${chips("trans", ["Automatic", "Manual"], [n.trans])}`],
    ["must", "Must-haves", `<b class="v2-q">Anything they can't do without?</b>${chips("multi", ["Apple CarPlay", "Rear camera", "Adaptive cruise", "7 airbags", "Sunroof", "Heated seats"], n.must)}`],
    ["cars", "Matches", `<div class="dc-mh"><b class="v2-q">${p.picks.length} cars match. Pick one or two.</b>${compare || ""}</div>
      ${p.picks.map(([cid, match, why], i) => carRow(cid, { check: true, selected: i < pickN, sub: `${money(PCARS[cid].price)} &middot; ${why}`, badge: `<span class="v2-badge match">${match}% match</span>`, part: i === 0 ? "matches" : null,
        right: `<a class="v2-link" href="${PCARS[cid].url}" target="_blank" rel="noopener">${ic("external-link")}Car page</a>` })).join("")}`],
  ];
}

function cmpModal(ids) {
  return `<div class="v2-modal" id="cmpx" hidden style="z-index:7;"><div class="v2-mh"><div><h4>Compare cars</h4><p>Side by side, from live stock.</p></div><span class="v2-ib box x" data-close="cmpx">${ic("x")}</span></div>
    <div class="v2-mb"><table class="v2-cmp"><thead><tr><th></th>${ids.map(id => `<th>${PCARS[id].title}</th>`).join("")}</tr></thead><tbody>${[["Price", c => money(c.price)], ["Odometer", c => c.km], ["Body", c => c.body], ["Drive", c => c.drive], ["Seats", c => c.seats], ["Bay", c => c.bay]].map(([k, fn]) => `<tr><td>${k}</td>${ids.map(id => `<td>${fn(PCARS[id])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="v2-mf"><span></span><button class="v2-btn" data-close="cmpx">Close</button></div></div>`;
}

// ================================================================== list pages
function page({ who, active, crumb, title, sub, actions, tools, tabs, filterTabs, table, extra, manager, overlay, cls }) {
  const body = `<div class="v2-body"><div class="v2-page${cls ? " " + cls : ""}">
    <div class="v2-ph"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div><div class="v2-ph-r">${actions || ""}</div></div>
    ${extra && extra.top ? extra.top : ""}
    ${tools ? `<div class="v2-tools">${tools}</div>` : ""}
    ${tabs ? `<div class="v2-tabs2">${tabs.map(([l, on]) => `<span class="${on ? "on" : ""}">${l}</span>`).join("")}</div>` : ""}
    ${filterTabs ? `<div class="v2-tabs2" data-filter-tabs data-part="tabs">${filterTabs.map(([l, key, on]) => `<button class="${on ? "on" : ""}" data-filter="${key}">${l}</button>`).join("")}</div>` : ""}
    ${table || ""}
    ${extra && extra.bottom ? extra.bottom : ""}
  </div>${overlay || ""}</div>`;
  return shell({ active, who, crumb, body, manager });
}
const toolsRow = (ph, buttons) => `<div class="v2-search inline">${ic("search")}<span>${ph}</span></div>${buttons.map(([l, icon]) => `<span class="v2-btn">${icon ? ic(icon) : ""}${l}</span>`).join("")}`;
function table(cols, rows, part) {
  return `<div class="v2-tbl" ${part ? `data-part="${part}"` : ""}><table class="v2-table"><thead><tr><th class="cb"><span class="v2-cb"></span></th>${cols.map(c => `<th>${c}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r => `<tr class="${r.hl ? "hl" : ""}"${r.cat ? ` data-cat="${r.cat}"${r.hide ? " hidden" : ""}` : ""}><td class="cb"><span class="v2-cb"></span></td>${r.cells.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <div class="v2-tfoot">0 of ${rows.length + 9} row(s) selected.</div></div>`;
}
const cust = (nm, sub2) => `<div class="v2-cust"><span class="v2-av">${inits(localize(nm))}</span><div><b>${nm}</b>${sub2 ? `<small>${sub2}</small>` : ""}</div></div>`;
const pill = (tone, text) => `<span class="v2-pill ${tone}">${text}</span>`;

// ================================================================== the TD booking call (calling team persona task)
const CALL_TASK = { booked: "TK-6120", vtd: "TK-6127" };
const CALL_STEPS = ["Interest", "Discovery", "TD type", "Slots", "Book"];
// a customer convinced on the call pays a deposit instead: the stages switch
const DEPOSIT_STEPS = ["Interest", "Discovery", "Deposit", "Reserved"];
// the deposit page's own sub-steps, on a numbered stepper
const DEP_STEPS = ["Delivery details", "Deposit", "Reserve"];
const DEP_MODES = [["pickup", "Pick-up"], ["home", "Home delivery"]];
const DEP_STATES = { au: ["Victoria", "New South Wales", "Queensland", "South Australia", "Western Australia", "Tasmania", "Australian Capital Territory", "Northern Territory"],
  ae: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"] };
// the customer's address on the lead, per market and track: [street, suburb or area, state or emirate]
const DEP_ADDR = { au: { booked: ["12 Swan Street", "Richmond", "Victoria"], vtd: ["18 Lonsdale Street", "Braddon", "Australian Capital Territory"] },
  ae: { booked: ["Villa 14, Street 21", "Al Barsha 2", "Dubai"], vtd: ["Villa 7, Street 12", "Khalifa City", "Abu Dhabi"] } };
const DEP_TXN = "TXN-48213906";
// one state per market, track and car, so leaving the page and coming back keeps what the agent did
const DEP = {};
function depState(t, cid) {
  const k = `${ctxKey(t)}-${cid}`;
  if (!DEP[k]) {
    const [street, area, state] = DEP_ADDR[CTX.market][t] || DEP_ADDR[CTX.market].booked;
    DEP[k] = { step: 0, max: 0, mode: "pickup", street, area, state, pay: "", sent: [], checked: false, via: "", amount: "", receipt: false, status: "Available" };
  }
  return DEP[k];
}
// the amount due is the order total; the least deposit is 10% of it in Australia, in whole hundreds, and the token in the UAE
function depDue(cid) {
  const total = orderPrice(cid).total;
  return { total, min: CTX.market === "au" ? Math.floor(total * 0.1 / 100) * 100 : MK.token };
}
const depNum = (v) => +String(v || "").replace(/[^0-9]/g, "");
const depHint = (d) => CTX.market === "au" ? `Minimum ${money(d.min)}, 10% of the amount due. Enter the amount on the receipt, in whole dollars.` : `Minimum ${money(d.min)}, the token amount. Enter the amount on the receipt.`;
const depErr = (st, d) => st.amount !== "" && depNum(st.amount) < d.min ? `Below the minimum ${money(d.min)}` : "";
// what is paid: the link's payment (the minimum), or a receipt for at least the minimum; 0 until then
function depPaid(st, d) {
  if (st.via === "link") return d.min;
  const n = depNum(st.amount);
  return st.receipt && n >= d.min ? n : 0;
}
const depCanNext = (st, d) => st.step === 0 ? !!(st.mode && st.state) : st.step === 1 ? depPaid(st, d) > 0 : false;
function callStages(t, idx, cur, list = CALL_STEPS) {
  const done = t === "vtd"
    ? { Interest: "4 cars, 4 orders", Discovery: "Not needed", "TD type": "2 hub, 2 video", Slots: "Hub + video", Book: "Booked", Deposit: "Paid", Reserved: "Car reserved" }
    : { Interest: `Order ${PEOPLE[t].id}`, Discovery: "Not needed", "TD type": "1 hub", Slots: "Today 2:30 PM", Book: "Booked", Deposit: "Paid", Reserved: "Car reserved" };
  return `<div class="v2-stages" data-part="stages">${list.map((n, i) => {
    const state = i < idx ? "done" : i === idx ? "cur" : "todo";
    return `<div class="v2-stg ${state}"><span class="c">${ic("square-check")}</span><b>${n}</b><span>${state === "done" ? done[n] : state === "cur" ? (cur || "In progress") : "Pending"}</span></div>`;
  }).join("")}</div>`;
}
// at TD type: how they pay (the same value as the lead pane) and whether a trade-in is opted, saved on each order
function payTrade(t) {
  const m = payMode(t), tr = tradeOpt(t), me = P360[t];
  return `<div class="v2-card td-pt">
    <label for="p4-pay">Payment mode</label><select class="v2-input sm${m === "cash" ? "" : " fin"}" id="p4-pay" data-paymode data-part="pay-mode">${PAY_MODES.map(([k, l]) => `<option value="${k}"${k === m ? " selected" : ""}>${l}</option>`).join("")}</select>
    <label for="p4-trade">Trade-in opted</label><select class="v2-input sm" id="p4-trade" data-tradein data-part="trade-in">${[["yes", "Yes"], ["no", "No"]].map(([k, l]) => `<option value="${k}"${k === tr ? " selected" : ""}>${l}</option>`).join("")}</select>
    <small>BYOF: bring your own finance; either finance offers the pre-approval.${me.tradeIn === "yes" ? ` Their car: ${me.trade.split(",")[0]}.` : ""}</small>
  </div>`;
}
// the order's price breakup, as on the RM's order screen (rm-flow). Australia: EGC plus the government charges (duty at
// 4.223% of the price, 3 months' registration, CTP, transfer, handling) is the drive-away price (DAP); the UAE has the
// car price. Nothing is paid until the deposit lands: paid is what the deposit step recorded
function priceBreakup(cid, paid = 0) {
  const price = PCARS[cid].price, au = CTX.market === "au";
  const g = { duty: Math.round(price * 0.04223), rego: 173, ctp: 147, transfer: 46, handling: 599 };
  const govt = au ? g.duty + g.rego + g.ctp + g.transfer + g.handling : 0, total = price + govt;
  const row = (item, amount, $cls, $attrs) => ({ item, amount, $cls, $attrs });
  const rows = au ? [row("DAP", money(total), "sum"), row("EGC", money(price)), row("Govt charges", money(govt), "grp"),
      row("Motor vehicle duty", money(g.duty), "sub"), row("3 months registration", money(g.rego), "sub"), row("CTP insurance", money(g.ctp), "sub"),
      row("Transfer fee", money(g.transfer), "sub"), row("Handling fee", money(g.handling), "sub"), row("Interstate charges", money(0)), row("Home delivery charges", money(0))]
    : [row("Car price", money(price))];
  rows.push(row("Discount value", "&mdash;"), row("VAS", money(0)), row("Total amount to be paid", money(total), "sum"),
    row("Total amount paid", money(paid), "", "data-bk-paid"), row("Outstanding balance", money(total - paid), total - paid ? "due" : "due paid", "data-bk-due"));
  return TU.dataTable({ columns: [{ key: "item", label: "Item" }, { key: "amount", label: "Amount", align: "right" }], rows });
}
// the pre-approval, under the arrow on every call step; off unless the payment mode is finance or an own loan
const PRE_ITEM = (id) => ["Run a finance pre-approval", "P7f", "", "landmark", false, `data-from="${id}" data-needs="[data-paymode].fin" title="For In-house finance or BYOF"`];
// wide: the cars need the room (discovery), so CarGPT folds to a strip that opens its tips on a click.
// dls: the action area (the content between the stages and the footer) is built on Turbo UI, the CARS24 DLS (dls.js)
function callTask(t, idx, id, { title, desc, right, body, hint, buttons, secs, cards, leadOpts, cur, wide, prev, steps, dls, crumb }) {
  const p = PEOPLE[t];
  const callbar = `<div class="v2-call" data-part="call"><span class="cb">${ic("phone-call")}</span><div><b>On call with ${first(t)}</b><small>${p.phone} &middot; ${secs}</small></div><span class="v2-recpill"><i></i>Recording</span>
    <div class="v2-call-r"><span>${ic("mic-off")}</span><span>${ic("pause")}</span><span class="end">${ic("phone-off")}</span></div></div>`;
  const content = `<div class="v2-body">
    ${leadPane(t, id, leadOpts || {})}
    <section class="v2-center">${callbar}${callStages(t, idx, cur, steps)}<div class="v2-content${wide ? " scrolls" : ""}${dls ? " dls" : ""}">${head2(title, desc, right)}${body}</div>${foot(t, id, hint, id === "P7f" ? buttons : [PRE_ITEM(id), ...buttons], prev)}</section>
    ${wide ? gptMini(cards || []) : gpt("cc", { cards: cards || [], transcribing: `call &middot; ${secs}` })}
  </div>`;
  return shell({ active: "tasks", who: "cc", crumb: crumb || crumbOf("Tasks", "TD booking call", `${p.name} - ${CALL_TASK[t]}`), body: content });
}

// the pre-approval (P7f) opens from any of these and goes back: the stage it keeps, how to name it, its stage list
const PRE_STAGE = { P2: [0, "the lead view"], P3: [1, "the listing"], P3a: [1, "the car page"], P3b: [1, "the compare"], P4: [2, "the TD type"],
  P5: [3, "the hub slot"], P6: [3, "the video slot"], P7: [4, "the read-back"], P7d: [2, "the deposit", DEPOSIT_STEPS] };
// one item of the market's question set (PREQ): a question (q) shows its hint above the control, a label below it
let paN = 0;
function paItem(it, tok) {
  const id = `pa${++paN}`;
  const lab = it.q ? `<label class="pa-q" for="${id}">${it.q}</label>` : it.label ? `<label for="${id}">${it.label}</label>` : "";
  const hint = it.hint ? `<small class="pa-hint">${it.hint}</small>` : "";
  const [top, bot] = it.q ? [lab + hint, ""] : [lab, hint];
  const opts = (list, on) => list.map(o => `<option${o === on ? " selected" : ""}>${o}</option>`).join("");
  switch (it.k) {
    case "sec": return `<h5 class="pa-h">${it.label}</h5>`;
    case "hint": return `<small class="pa-hint up">${it.text}</small>`;
    case "pair": return `<div class="pa-pair">${it.items.map(x => paItem(x, tok)).join("")}</div>`;
    case "in": return `<div class="v2-field${it.half ? " pa-half" : ""}">${top}<input class="v2-input" id="${id}"${it.num ? ` inputmode="numeric"` : ""} value="${tok(it.val)}" placeholder="${it.ph || ""}">${bot}</div>`;
    case "date": case "month": return `<div class="v2-field">${top}<input class="v2-input" type="${it.k}" id="${id}">${bot}</div>`;
    case "sel": return `<div class="v2-field">${top}<select class="v2-input" id="${id}">${opts(it.opts, it.on)}</select>${bot}</div>`;
    case "freq": return `<div class="v2-field">${top}<div class="pa-freq"><input class="v2-input" id="${id}" inputmode="numeric" placeholder="${it.ph || ""}"${it.id ? ` data-pa-id="${it.id}"` : ""}><select class="v2-input" aria-label="How often">${opts(it.opts, it.on)}</select></div>${bot}</div>`;
    case "pills": return `<div class="v2-field"><span class="pa-q">${it.q}</span>${hint}<div class="v2-chips">${it.opts.map((o, i) => `<button class="v2-chip${i === it.on ? " on" : ""}" data-pick="${id}">${o}</button>`).join("")}</div></div>`;
    case "slider": return `<div class="v2-field pa-slider"><label for="${id}">${it.label}<b data-pa-val>${it.val}%</b></label><input type="range" id="${id}" min="${it.min}" max="${it.max}" value="${it.val}" data-pa-range>${hint}</div>`;
    case "check": return `<label class="pa-check"><input type="checkbox"${it.off ? ` data-pa-off="${it.off}"` : ""}>${it.text}</label>`;
    case "reveal": return `<label class="pa-check"><input type="checkbox" data-pa-reveal>${it.text}</label><div data-pa-revealed hidden>${paItem(it.field, tok)}</div>`;
    case "consent": return `<label class="pa-check pa-consent"><input type="checkbox" data-pa-consent>${it.text}</label>`;
  }
  return "";
}

// ================================================================== the SA's task (booked and walk-in)
// One Leadverse task for the whole visit, the lead found by the check-in UUID. Five pages share the frame: the lead
// pane, the stage bar, the action area on Turbo UI (the DLS) and CarGPT folded to a strip. Every TD of the day runs in
// this task, each order in its own section; the checkout takes one car at a time. State lives here, per market and
// track, so moving between the pages keeps what the SA did; mountSaTask (piston.js) changes it and redraws
const SA = {};
const SA_TD = [["Walkthrough", "eye-open-show-see-reveal-look-visible-outline"], ["Key handover", "key-outline"], ["TD done", "flag-2-priority-outlined"], ["Disposition", "checklist-list-outline"], ["Checkout", "wallet-3-outline"]];
// the checkout's steps: [key, stepper label, the step card's title]. In-house finance's pre-approval is a section of
// Booking complete. The pricing adjustment and the sales promise come after the booking, in Booking details
const CO_STEPS = [["addr", "Address", "Address and delivery"], ["vas", "VAS", "Value Added Services"], ["pay", "Payment", "Payment"],
  ["done", "Booking complete", "Booking complete"], ["details", "Booking details", "Booking details"]];
const coAt = (k) => CO_STEPS.findIndex(x => x[0] === k);
const coSteps = () => CO_STEPS;
// the payment modes, as the customer sees them on the CARS24 checkout: [value, the card's title, the line under it,
// the icon, the short name on the booking]. A loan is In-house finance: its pre-approval is a section of Booking complete
const CO_MODES = [["fin", "I need a loan", "Pre-approval in 2 minutes", "coin-dollar-currency-money-outline", "CARS24 loan"],
  ["cash", "I&rsquo;ll pay cash", "Pay in full or split the payment over multiple cards", "credit-card-2-card-payment-outline", "Cash"],
  ["own", "I already have a loan", "You already have a loan with another lender", "bank-outline", "Own loan"]];
// how the deposit is paid: [value, name, the line under it, icon]
const CO_METHODS = [["debit", "Debit card", "On the hub&rsquo;s card machine", "credit-card-2-card-payment-outline"],
  ["credit", "Credit card", "On the hub&rsquo;s card machine", "credit-card-2-card-payment-outline"],
  ["bank", "Online Bank Transfer", "To the CARS24 account, the order ID as the reference", "bank-outline"]];
// BYOF (I already have a loan, Australia): how the loan is organised, and the lenders to pick from
const CO_BYOF = ["Broker", "Direct lender", "Novated Lease"];
const CO_LENDERS = ["CBA", "Westpac", "Now Finance", "ANZ", "Money3", "Plenti", "Latitude", "Branded Financial", "NAB", "OMM", "Other"];
function coByof(co) {
  const broker = co.byofHow === "Broker", lender = TU.dropdown({ id: "co-byof-lender", label: "Who is your lender", options: CO_LENDERS, value: co.byofLender || "", placeholder: "Select...", required: true, attrs: `data-co-in="byofLender"` });
  return TU.sectionCard({ title: "BYOF details", subtitle: "The customer&rsquo;s own loan.", attrs: `data-part="pay-byof"`, items: [
    TU.textInput({ label: "How much deposit can you pay", id: "co-byof-dep", value: co.byofDep || "", placeholder: "0", attrs: `data-co-in="byofDep" inputmode="numeric"` }),
    TU.dropdown({ id: "co-byof-how", label: "How are you organising your loan?", options: CO_BYOF, value: co.byofHow || "", placeholder: "Select...", required: true, attrs: `data-co-in="byofHow"` }),
    ...(broker ? [TU.textInput({ label: "Broker name", id: "co-byof-name", value: co.byofName || "", required: true, attrs: `data-co-in="byofName"` }), lender,
      `<div class="tu-row2">${TU.textInput({ label: "What&rsquo;s your interest rate?", id: "co-byof-rate", value: co.byofRate || "", placeholder: "9%", attrs: `data-co-in="byofRate"` })}${TU.textInput({ label: "What&rsquo;s your weekly repayment?", id: "co-byof-repay", value: co.byofRepay || "", placeholder: "0", attrs: `data-co-in="byofRepay" inputmode="numeric"` })}</div>`]
      : co.byofHow ? [lender] : [])] });
}
const coNum = (v) => +String(v || "").replace(/[^0-9]/g, "") || 0;
// Australia's registration period and what it costs: [registration, CTP]. The UAE registers for a year
const CO_REGO = { 3: [173, 147], 6: [262, 281], 12: [423, 540] };
const SA_DISP = [["deposit", "Pay deposit", "Check out this car", "wallet-3-outline", "N2"], ["time", "Needs time", "Agree a follow-up", "clock-timer-outline", "N4"], ["another", "Another car", "Discover more", "car-outline", "T3"], ["no", "Not interested", "Close with a reason", "close-line", "N7"]];
const SA_TIMES = { booked: ["2:41 PM", "2:48 PM", "3:09 PM"], walkin: ["3:02 PM", "3:06 PM", "3:24 PM"] };
function saState(t) {
  const k = ctxKey(t);
  if (!SA[k]) {
    const d = SA_DAY[t], walk = t === "walkin";
    const list = walk ? d.picks : d.orders;
    SA[k] = { tab: "checkin", cars: walk ? "discover" : "orders", dl: walk && CTX.mode !== "qr" ? [false, false] : [true, true], checks: [!walk, !walk, false],
      orders: list.map((o, i) => ({ ...o, slot: o.slot || "Now", step: i === 0 ? (walk ? 1 : 3) : 0, disp: null, booked: false })), co: {} };
  }
  return SA[k];
}
// the order's price: Australia adds the government charges to the EGC (the drive-away price), the UAE has the car price
function orderPrice(cid) {
  const price = PCARS[cid].price;
  if (CTX.market !== "au") return { price, govt: 0, total: price, label: "Car price" };
  const govt = Math.round(price * 0.04223) + 173 + 147 + 46 + 599;
  return { price, govt, total: price + govt, label: "Drive-away price" };
}
// one car's checkout, kept per order: the step reached (max), the address and delivery, the registration period, VAS,
// the payment mode and what was sent, the receipt, the trade-in, the pre-approval, then the pricing adjustment and the
// refurbishment promise. modal and toast are what sits over the screen
// the trade-in offer saved on the lead before the visit (the car), if any. A walk-in has no record before the visit
const coOffer = (t) => P360[t] && P360[t].tradeIn === "yes" ? P360[t].trade.split(",")[0] : "";
function coState(t, o) {
  const st = saState(t);
  if (!st.co[o.id]) {
    const addr = SA_DAY[t].address[1], au = CTX.market === "au";
    const m = au ? addr.match(/\b([A-Z]{2,3})\s+(\d{4})$/) : null, parts = addr.split(",").map(x => x.trim());
    st.co[o.id] = { step: "addr", max: "addr", state: au ? (m ? m[1] : "VIC") : parts[parts.length - 1], postcode: au ? (m ? m[2] : "") : parts[parts.length - 2] || "",
      delivery: "hub", street: addr, rego: au ? 3 : 12, vas: [0, 1], vasOk: false, mode: "", method: "", dep: "", receipt: false,
      trade: false, tradeValue: "", ti: {}, pre: coPreOnFile(t), preSent: false,
      disc: 0, reason: "", refurb: "No", cat: "Comments", promise: "", reviewed: false, err: "", modal: "", toast: "" };
  }
  return st.co[o.id];
}
// the order's money at the checkout. Australia: the car price, then the government charges (the registration and CTP
// follow the period picked); the UAE has the car price. Then delivery, VAS and the agreed discount make the order total.
// A trade-in's credit lowers the remaining balance; a payment counts only once FinOps verifies it. The deposit is at
// least 10% of the order total, in whole units
function coTotals(t, o, co) {
  const price = PCARS[o.car].price, au = CTX.market === "au", [rego, ctp] = CO_REGO[co.rego] || CO_REGO[12];
  const govtRows = au ? [["Motor vehicle duty", Math.round(price * 0.04223)], [`Registration (${co.rego} months)`, rego], ["CTP insurance", ctp], ["Transfer fee", 46], ["Handling fee", 599]] : [];
  const govt = govtRows.reduce((a, [, v]) => a + v, 0);
  const vas = co.vas.reduce((a, i) => a + SA_VAS[i][1], 0), del = co.delivery === "home" ? SA_RULES.delivery : 0;
  const disc = +co.disc || 0, total = price + govt + del + vas - disc, credit = co.trade ? +String(co.tradeValue).replace(/\D/g, "") || 0 : 0;
  return { price, govtRows, govt, vas, del, disc, total, credit, balance: Math.max(0, total - credit), min: Math.ceil(total * 0.1), dep: coNum(co.dep) };
}
const saStatus = (o) => o.booked ? ["Booking confirmed", "success"] : o.step === 4 ? ["In checkout", "information"] : o.step === 3 ? ["TD done", "success"] : o.step === 2 ? ["On test drive", "warning"] : o.step === 1 ? ["Key handover", "information"] : ["Car ready", "neutral"];

// one order's section on the test drives page: its stepper, then the current step's controls
function saOrder(t, o, first) {
  const c = PCARS[o.car], times = SA_TIMES[t];
  const steps = SA_TD.map(([label, icon], i) => ({ label, icon, status: i < o.step || (i === 4 && o.booked) ? "completed" : i === o.step ? "active" : "default",
    description: i < o.step ? (i === 3 ? (SA_DISP.find(x => x[0] === o.disp) || [])[1] || "Done" : times[i] || "Done") : i === 4 && o.booked ? "Confirmed" : "" }));
  const nextBtn = (text, icon, attrs = "") => TU.button(text, { variant: "primary", size: "medium", icon, attrs: `data-sa-next="${o.id}"${attrs ? " " + attrs : ""}` });
  const btnRow = (html) => `<div class="tu-btns"><span class="sp"></span>${html}</div>`;
  let panel = "";
  if (o.step === 0) panel = `<div class="tu-chips">${["Exterior", "Interior", "Engine bay", "Boot"].map(z => TU.chip(z, { green: true, trailing: tui("check-outline", "xs"), attrs: `data-pick="multi"` })).join("")}</div>${btnRow(nextBtn("Walkthrough done", "check-outline"))}`;
  else if (o.step === 1) {
    const ok = !!o.consent;
    panel = `<div class="tu-list">${TU.checkbox("TD consent signed", { checked: o.consent, attrs: `data-sa-check="consent" data-order="${o.id}"` })}${TU.checkbox("Recording consent", { checked: o.rec, sub: "Optional: no means AI notes off", attrs: `data-sa-check="rec" data-order="${o.id}"` })}</div>
      <div class="tu-row2">${TU.textInput({ label: "Odometer (km)", value: c.km.replace(/[^\d,]/g, ""), id: `odo-${o.id}` })}${TU.textInput({ label: "Fuel", value: "3/4", id: `fuel-${o.id}` })}</div>
      ${btnRow(nextBtn("Hand over the key: start TD", "key-outline", ok ? "" : "disabled"))}`;
  } else if (o.step === 2) panel = `<div class="tu-btns">${TU.badge(`On the road since ${times[1]}`, { variant: "warning", icon: "clock-timer-outline" })}<span class="sp"></span>${nextBtn("TD done", "flag-2-priority-outlined")}</div>`;
  else if (o.step === 3) {
    const d = SA_DISP.find(x => x[0] === o.disp);
    panel = `${TU.choiceTiles(`disp:${o.id}`, SA_DISP.map(([value, label, sub, icon]) => ({ value, label, sub, icon })), o.disp, 4)}
      <div class="tu-btns"><span class="sp"></span>${d ? TU.button(d[0] === "deposit" ? "Start checkout" : d[2], { variant: "primary", size: "medium", iconAfter: "arrow-right-outline", attrs: `data-go="${d[4]}" data-order="${o.id}"` }) : TU.button("Pick a disposition", { variant: "primary", size: "medium", attrs: "disabled" })}</div>`;
  } else panel = o.booked ? `<div class="tu-btns">${TU.badge("Deposit paid", { variant: "success", icon: "check-outline" })}<span class="sp"></span>${TU.button("View checkout", { variant: "secondary", size: "small", attrs: `data-go="N2" data-order="${o.id}"` })}</div>`
    : `<div class="tu-btns">${TU.badge("Checkout open", { variant: "information" })}<span class="sp"></span>${TU.button("Continue checkout", { variant: "primary", size: "medium", iconAfter: "arrow-right-outline", attrs: `data-go="N2" data-order="${o.id}"` })}</div>`;
  const [label, variant] = saStatus(o);
  return TU.sectionCard({ title: `${o.id} &middot; ${carShort(o.car)}`, subtitle: `${c.title} &middot; ${o.slot} &middot; ${c.bay}`, badge: { label, variant }, attrs: `data-sa-order="${o.id}"`, items: [TU.stepper(steps, first ? `data-part="td-steps"` : ""), panel] });
}

// the checkout of one order: the numbered stepper (a step reached opens again), then the step's cards. The footer
// (coFoot) carries the total and the price breakdown on every step; the breakdown and the edits open in a Modal
function saCheckout(t, o) {
  const co = coState(t, o), tot = coTotals(t, o, co), max = coAt(co.max);
  const steps = coSteps(co).map(([k, label], i) => {
    const on = k === co.step, done = !on && (coAt(k) < max || (k === "details" && co.reviewed));
    return { label, number: i + 1, status: on ? "active" : done ? "completed" : "default", attrs: !on && coAt(k) <= max ? `data-co-goto="${k}" role="button" tabindex="0"` : "" };
  });
  const body = { addr: coAddress, vas: coVas, pay: coPayment, done: coThanks, details: coDetails }[co.step](t, o, co, tot);
  return `<div class="tu-stack co"><div class="tu-sec framed sa-steps" data-part="checkout">${TU.stepper(steps, "data-co-steps")}</div>${body}</div>`;
}
// the step's card: its title and "Step n of N" (5, or 6 with In-house finance's pre-approval)
function coCard(co, items, part = "co-step") {
  const list = coSteps(co), i = list.findIndex(([k]) => k === co.step);
  return TU.sectionCard({ title: list[i][2], badge: { label: `Step ${i + 1} of ${list.length}`, variant: "information" }, attrs: `data-part="${part}" data-co-step="${co.step}"`, items });
}
// a section heading inside a card (an action on its right), the muted line under a heading, a question, a group
const coSh = (title, right = "") => `<div class="co-sh"><b>${title}</b>${right}</div>`;
const coIntro = (text) => `<p class="co-intro">${text}</p>`;
const coQ = (text, req) => `<div class="co-q">${text}${req ? `<span class="rq">*</span>` : ""}</div>`;
const coGrp = (...html) => `<div class="co-grp">${html.join("")}</div>`;

// 1 · Address and delivery: where the car goes, pickup or home delivery with their dates and charges, and the
// registration (Australia edits the period, which changes the government charges)
function coAddress(t, o, co) {
  const au = CTX.market === "au", home = co.delivery === "home";
  const opt = (v, title, rows) => TU.richRadio({ name: "co-delivery", value: v, title, rows, checked: co.delivery === v });
  return coCard(co, [
    coGrp(coSh("Location and availability"), coIntro(`Enter the ${au ? "state and postcode" : "emirate and area"} to compare pickup and home delivery, including dates and charges.`)),
    TU.dropdown({ id: "co-state", label: au ? "State" : "Emirate", options: CO_STATES, value: co.state, required: true, attrs: `data-co-in="state"` }),
    TU.textInput({ label: au ? "Postcode" : "Area", id: "co-postcode", value: co.postcode, required: true, placeholder: au ? "e.g. 2000" : "e.g. Al Barsha", hint: "Used to check available pickup hubs, delivery dates and charges.",
      error: co.err === "postcode" ? (au ? "Enter a valid 4-digit postcode." : "Enter the area.") : "", attrs: `data-co-in="postcode"${au ? ` maxlength="4" inputmode="numeric"` : ""}` }),
    coGrp(coQ("How would you like to receive the car?", true), `<div class="tu-row2" data-part="receive">${opt("hub", `Pickup from the ${MK.hub}`, [["Location", MK.hubFull], ["Available", CO_AVAIL.hub], ["Delivery charge", "Free"]])}${opt("home", "Home delivery", [["Location", "Your delivery address"], ["Available", CO_AVAIL.home], ["Delivery charge", money(SA_RULES.delivery)]])}</div>`),
    home ? TU.textInput({ label: "Delivery address", id: "co-street", value: co.street, required: true, placeholder: au ? "Street address, suburb" : "Building, street, area", error: co.err === "street" ? "Enter the delivery address." : "", attrs: `data-co-in="street"` }) : "",
    TU.divider(),
    coGrp(coSh("Registration Details", au ? TU.link("Edit", { icon: "edit-outline", attrs: `data-co-modal="rego"` }) : ""),
      TU.fetchedInfo({ items: [["Registration Opted", "Yes"], ["Opted Registration Months", `${co.rego} Months`], ["Number Plates Type", "Standard"], [au ? "Delivery state" : "Delivery emirate", co.state]], attrs: `data-part="rego"` }))]);
}

// 2 · VAS: the manufacturer warranty, the add-ons picked (from the add-ons store, in a Modal), and the SA confirms them
// with the customer before going on
function coVas(t, o, co) {
  const rows = co.vas.map(i => ({ n: SA_VAS[i][0], v: money(SA_VAS[i][1]), st: { label: "Selected", variant: "success" }, x: TU.link("Remove", { attrs: `data-co-vas="${i}"` }) }));
  return coCard(co, [
    coGrp(coSh("OEM manufacturer warranty"), TU.fetchedInfo({ items: [["Manufacturer warranty", "Expired"], ["Manufacturer warranty end date", "End date unavailable"]] }),
      `<small class="co-note">Estimation based on compliance date and manufacturer guidelines. Please contact the manufacturer to confirm warranty details.</small>`),
    TU.divider(),
    coGrp(coSh("Value Added Services", TU.link("Add VAS", { icon: "plus-large-outline", attrs: `data-co-modal="vas"` })),
      rows.length ? TU.dataTable({ columns: [{ key: "n", label: "VAS item" }, { key: "v", label: "Total amount" }, { key: "st", label: "Status", isBadge: true }, { key: "x", label: "", align: "right" }], rows, attrs: `data-part="vas"` })
        : TU.noData({ title: "No services selected", sub: "Add VAS from the CARS24 add-ons store" })),
    TU.divider(),
    TU.checkbox(`VAS confirmed with customer<span class="rq">*</span>`, { checked: co.vasOk, attrs: `data-co-act="vas-ok" data-part="vas-ok"` })]);
}

// 3 · Payment, one screen: the payment mode (three cards, as the customer sees them), then once one is picked the
// payment method, the deposit (at least 10% of the order total, prefilled; more is fine, less is not), the receipt
// for FinOps to verify, and last the trade-in, whose credit lowers the remaining balance. Reserve car (the footer)
// asks first in an alert, then books the car
const coDepErr = (co, tot) => (co.dep !== "" || co.err === "dep") && coNum(co.dep) < tot.min ? `Below the minimum ${money(tot.min)}. The deposit can&rsquo;t be less than 10% of the order total.` : "";
function coPayment(t, o, co, tot) {
  const au = CTX.market === "au", picked = !!co.mode, bank = co.method === "bank";
  const zap = `<span class="z">${ic("zap")}</span><b>12X faster</b> loan approval`;
  const pay = coCard(co, [
    coGrp(coQ("Payment mode", true), `<div class="tu-modes" role="radiogroup" data-part="pay-mode">${CO_MODES.map(([v, title, sub, icon]) => TU.modeCard({ group: "co-mode", value: v, title, sub,
      icon: v === "fin" && !au ? "wallet-3-outline" : icon, selected: co.mode === v, ribbon: v === "fin" ? "80% users&rsquo; choice" : "", foot: v === "fin" ? zap : "" })).join("")}</div>`)]);
  if (!picked) return pay + coTrade(t, co, tot);
  const byof = co.mode === "own" && au ? coByof(co) : "";
  const method = TU.sectionCard({ title: "Payment method", subtitle: "How the customer pays the deposit.", attrs: `data-part="pay-method"`, items: [
    `<div class="tu-ptiles" role="radiogroup">${CO_METHODS.map(([v, name, sub, icon]) => TU.paymentTile({ name, sub, icon, value: v, group: "co-method", selected: co.method === v })).join("")}</div>`] });
  if (!co.method) return pay + byof + method + coTrade(t, co, tot);
  const err = coDepErr(co, tot);
  const deposit = TU.sectionCard({ title: "Deposit", subtitle: "Holds the car for the customer while the paperwork is done.", attrs: `data-part="pay-deposit"`,
    badge: { label: `Minimum ${money(tot.min)}`, variant: "information" }, items: [
      TU.paymentDetails([{ label: "Order total", value: money(tot.total) }, { label: "Minimum deposit (10%)", value: money(tot.min), highlight: true }], { showShadow: false }),
      TU.textInput({ label: `Deposit amount (${au ? "AUD" : "AED"})`, id: "co-dep", value: co.dep, required: true, hint: `At least ${money(tot.min)}. The customer can pay more.`, error: err, attrs: `data-co-in="dep" inputmode="numeric" data-part="pay-amount"` }),
      bank ? TU.paymentDetails([...MK.bank, ["Reference", o.id], ["Amount", `<span data-co-depv>${money(Math.max(tot.dep, tot.min))}</span>`]].map(([label, value]) => ({ label, value })), { heading: "Account details", showShadow: false, attrs: `data-part="pay-bank"` }) : ""] });
  const receipt = TU.sectionCard({ title: "Upload receipt", subtitle: bank ? "The transfer confirmation from the customer&rsquo;s bank." : "The card machine&rsquo;s receipt.", attrs: `data-part="pay-receipt"`, items: [
    TU.fileUploadCard({ title: "Payment receipt", description: co.receipt ? `payment-receipt.${bank ? "pdf" : "jpg"} &middot; 240 KB &middot; uploaded just now` : "PDF, JPEG or PNG &middot; Maximum 10 MB", uploaded: co.receipt, previewLabel: bank ? "PDF" : "JPG", buttonAttrs: `data-co-act="receipt"`,
      badge: co.receipt ? TU.badge("Pending FinOps verification", { variant: "warning", size: "s" }) : "", cta: co.receipt ? TU.link("Remove", { attrs: `data-co-act="receipt-x"` }) : TU.link("Use a sample", { attrs: `data-co-act="receipt"` }) })] });
  return pay + byof + method + deposit + receipt + coTrade(t, co, tot);
}
// the trade-in, the last section of Payment: Edit opens Edit trade-in details in a Modal; saved, the car and the credit
function coTrade(t, co, tot) {
  const saved = coOffer(t), ti = co.ti, au = CTX.market === "au";
  // Australia: a toggle for Consumer opted Trade-In (on is Yes, off is opted out); Edit shows while it is on
  const edit = TU.link("Edit", { icon: "edit-outline", attrs: `data-co-modal="trade" data-part="trade-edit"` });
  const right = au ? `<span class="co-tradehd">${TU.toggle({ label: "Opted", on: co.trade, attrs: `data-co-act="trade-opt" data-part="trade-opt"` })}${co.trade ? edit : ""}</span>` : edit;
  const trade = TU.sectionCard({ title: "Trade-in", right, attrs: `data-part="trade"`, items: co.trade ? [
    TU.fetchedInfo({ items: [["Consumer opted Trade-In", "Yes"], ["Car", [ti.year, ti.make, ti.model, ti.variant].filter(Boolean).join(" ")], ["Registration", `${ti.rego} &middot; ${ti.state}`], ["Odometer", `${(+String(ti.km).replace(/\D/g, "") || 0).toLocaleString("en-AU")} km`],
      ["Pending finance", ti.fin], ["Written off", ti.wo], ...(ti.vin ? [["VIN", ti.vin]] : []), ...(au ? [["PPSR document", ti.ppsr ? "Uploaded &middot; Pending" : "Not uploaded"]] : [])], attrs: `data-part="trade-in"` }),
    TU.paymentDetails([{ label: "Trade-in credit", value: `<span data-co-credit>${money(tot.credit)}</span>`, highlight: true }], { showShadow: false }),
    `<small class="co-note">Subject to inspection and offer acceptance. Applied credit reduces the remaining balance.</small>`]
    : [saved ? TU.info(`Saved trade-in offer available &middot; ${saved}. Edit to review it and apply it to this booking.`, { state: "brand" }) : "", coIntro("No trade-in credit applied to this booking.")] });
  return trade;
}

// Pre-approval, for In-house finance: a section of Booking complete. A booked customer's is on file (the finance
// service, prefilled); a walk-in has none until Edit runs it with the customer, or the link goes out by SMS and Email.
// It is checked against the remaining balance
const coPreOnFile = (t) => { if (t === "walkin") return null; const f = finOf(t); return f.amt ? { status: f.status, amt: f.amt, repay: f.repay, term: f.term, until: f.until, lender: f.lender, when: f.when, score: VISIT[t].aecb } : null; };
// what a run returns, from the amount to finance: approved up to the next 5,000, about 5 years
function coPreResult(t, amt) {
  const au = CTX.market === "au", cap = Math.ceil(amt / 5000) * 5000;
  return { status: "Pre-approved", amt: cap, repay: au ? `${money(Math.round(cap * 0.004))}/week` : `${money(Math.round(cap * 0.01514))}/mo`, term: "5 years", until: PREQ.expires,
    lender: "CARS24 Finance", when: "just now, at the hub", score: t === "walkin" ? (au ? "731 &middot; Very good" : "731 &middot; Good") : VISIT[t].aecb };
}
function coPreSection(t, o, co, tot) {
  const p = co.pre, bal = tot.balance;
  const items = p ? [
    TU.fetchedInfo({ title: "On file", description: `${p.lender} &middot; ${p.when}`, right: TU.badge(p.status, { variant: "success" }), cols: 3,
      items: [["Up to", money(p.amt)], ["Repayment", p.repay], ["Term", p.term], ["Valid until", p.until], [MK.credit, p.score]] }),
    p.amt >= bal ? TU.info(`Covers the remaining balance of ${money(bal)}. The lender confirms it before delivery.`, { state: "positive", icon: "check-outline" })
      : TU.info(`Short of the remaining balance by ${money(bal - p.amt)}: the customer pays the difference, or edit it and run it again for more.`, { state: "warning", icon: "caution-outline" })]
    : [TU.info(`No pre-approval on file. Edit to fill it in now with ${first(t)}, or send the link: the result lands on the lead.`, { state: "brand" }),
      `<div class="tu-btns">${co.preSent ? TU.badge("Link sent by SMS and Email: the customer fills it", { variant: "success", icon: "check-outline" }) : TU.button("Send the link", { variant: "secondary", size: "medium", icon: "send-line", attrs: `data-co-act="pre-send"` })}</div>`];
  return TU.sectionCard({ title: "Pre-approval", subtitle: "In-house finance &middot; a soft check, the credit score isn't affected", right: TU.link("Edit", { icon: "edit-outline", attrs: `data-co-modal="pre" data-part="pre-edit"` }), attrs: `data-part="pre"`, items });
}
// the pre-approval form's fields, from the market's questions (PREQ, as on P7f): the identity, then the quick set
// (enough for the result), each once. Required: name, date of birth, the amount to finance and the income
const coSlug = (x) => x.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function coPreFields() {
  const seen = new Set(), out = [];
  const add = (it, group) => {
    if (it.k === "pair") return it.items.forEach(x => add(x, group));
    const label = it.label || it.q, key = coSlug(label);
    if (seen.has(key)) return;
    seen.add(key); out.push({ ...it, label, key, group, req: /^(Full name|Date of birth|Amount to finance|Net income|Monthly salary)/.test(label) });
  };
  PREQ.idFields.forEach(it => add(it, "id")); PREQ.partial.forEach(it => add(it, "loan"));
  return out;
}
// the form's starting values: the lead's name and address, the remaining balance to finance, the defaults; sample
// fills the rest (a booked customer's form opens filled, from the pre-approval on file)
function coPreDraft(t, co, tot, sample) {
  const p = PEOPLE[t], [fn, ...ln] = p.name.split(" "), d = {};
  const tok = (v) => String(v).replace("{name}", p.name).replace("{first}", fn).replace("{last}", ln.join(" ")).replace("{email}", p.email).replace("{amount}", tot.balance);
  coPreFields().forEach(f => {
    if (f.k === "sel") d[f.key] = f.on || f.opts[0];
    else if (f.k === "freq") { d[f.key] = sample ? f.ph || "" : ""; d[f.key + "_f"] = f.on; }
    else if (/^Amount to finance/.test(f.label)) d[f.key] = String(tot.balance);
    else if (/^Address/.test(f.label)) d[f.key] = SA_DAY[t].address[1];
    else if (f.k === "date") d[f.key] = sample ? "1990-04-12" : "";
    else if (f.val != null) d[f.key] = tok(f.val);
    else d[f.key] = !sample || !f.ph ? "" : /X/.test(f.ph) ? "784-1990-4821357-2" : f.ph;
  });
  return d;
}
// Edit pre-approval, a Modal: the customer's details and the loan and income questions, then Run. It edits a copy
// (co.pd); Run checks the required fields and puts the result on the section
function coPreForm(t, co, x, cancel) {
  const d = co.pd || {}, bad = co.pdErr || [], f = coPreFields();
  const fld = (it) => {
    const id = `co-pd-${it.key}`, v = d[it.key] ?? "", error = bad.includes(it.key) ? `Enter the ${it.label.replace(/ \(.*\)$/, "").toLowerCase()}.` : "";
    if (it.k === "sel") return TU.dropdown({ id, label: it.label, options: it.opts, value: v, attrs: `data-co-in="pd.${it.key}"` });
    const input = TU.textInput({ label: it.label, id, value: v, type: it.k === "date" ? "date" : "text", placeholder: it.ph || "", required: it.req, error, attrs: `data-co-in="pd.${it.key}"${it.num || it.k === "freq" ? ` inputmode="numeric"` : ""}` });
    if (it.k === "freq") return input + TU.dropdown({ id: `${id}-f`, label: "How often", options: it.opts, value: d[it.key + "_f"] || it.on, attrs: `data-co-in="pd.${it.key}_f"` });
    return !it.num && it.k === "in" && it.group === "id" && !/name/i.test(it.label) ? `<div class="co-span">${input}</div>` : input;
  };
  const group = (g) => `<div class="tu-row2">${f.filter(it => it.group === g).map(fld).join("")}</div>`;
  return TU.modal({ title: "Edit pre-approval", sub: `In-house finance with ${first(t)}. A soft check: the credit score isn&rsquo;t affected.`, size: "lg", closeAttrs: x, attrs: `data-part="pre-form"`,
    body: `<div class="tu-mcard">${coSh("Customer details")}${group("id")}<small class="co-note">${PREQ.fetchNote}</small></div><div class="tu-mcard">${coSh("Loan and income")}${group("loan")}</div>`,
    foot: `${TU.link("Use sample details", { attrs: `data-co-act="pd-sample"` })}<span class="sp"></span>${cancel}${TU.button(co.pre ? "Run it again" : "Run pre-approval", { variant: "primary", size: "medium", attrs: `data-co-act="pre-run"` })}` });
}

// 4 · Booking complete: the thank-you the SA turns the tablet to show. The car, the payment (the price breakdown on
// request), and what happens next
function coThanks(t, o, co, tot) {
  const c = PCARS[o.car], home = co.delivery === "home", mode = CO_MODES.find(x => x[0] === co.mode), method = CO_METHODS.find(x => x[0] === co.method);
  const status = co.mode === "fin" ? (co.pre ? "Car reserved &middot; pre-approved, awaiting lender confirmation" : "Car reserved &middot; awaiting pre-approval")
    : co.receipt ? "Car reserved &middot; deposit receipt awaiting FinOps verification" : "Car reserved";
  const fin = co.mode === "fin" || co.mode === "own";
  const next = [
    { label: fin ? "Complete your finance requirements" : "Complete the balance payment", sub: co.receipt ? "FinOps will verify your deposit receipt and confirm the balance." : "Your relationship manager will guide you through the remaining payment steps." },
    { label: "We prepare your car", sub: "Final checks, registration and paperwork are completed before handover." },
    { label: `Confirm your ${home ? "delivery" : "pickup"}`, sub: "We&rsquo;ll contact you to arrange the final date and time." }];
  return coCard(co, [
    `<div class="co-ty">${TU.successHeader({ title: "Thank you. Your booking is complete.", sub: "Your car is booked. Here&rsquo;s a summary of your car, payment details and what happens next." })}${TU.badge(`Booking reference &middot; ${o.id}`, { variant: "success", size: "s" })}</div>`,
    TU.divider(),
    coGrp(coSh("Car details"), TU.fetchedInfo({ items: [["Car", c.title], ["Transmission &middot; Odometer", `${c.trans} &middot; ${c.km}`], ["Delivery option", home ? "Home delivery" : `Pickup from the ${MK.hub}`], ["Estimated availability", home ? CO_AVAIL.home : CO_AVAIL.hub]], attrs: `data-part="thanks-car"` })),
    TU.divider(),
    coGrp(coSh("Payment details"), TU.fetchedInfo({ items: [["Payment mode", mode ? mode[4] : "Not selected"], ["Deposit", tot.dep ? `${money(tot.dep)} &middot; ${method ? method[1] : ""}` : "Not recorded"], ["Payment status", status], ["Order total", money(tot.total)], ["Remaining balance", money(tot.balance)], ...(co.trade ? [["Trade-in credit", money(tot.credit)]] : [])], attrs: `data-part="thanks-pay"` }),
      `<div class="tu-btns">${TU.link("View price breakdown", { icon: "receipt-check-outline", attrs: `data-co-modal="bk"` })}</div>`)], "thanks")
    + (co.mode === "fin" ? coPreSection(t, o, co, tot) : "")
    + TU.sectionCard({ title: "What happens next?", attrs: `data-part="next-steps"`, items: [TU.vstepper(next, 0)] });
}

// 5 · Booking details: after the booking, for the SA. The pricing adjustment already agreed (a Modal; the hub manager
// approves above the limit) and the sales promise refurbishment checklist go on the order for the RM
function coDetails(t, o, co, tot) {
  const lim = SA_RULES.discountLimit;
  return coCard(co, [
    coIntro("Review the agreed details and record any updates to this booking."),
    co.reviewed ? TU.info("Booking details saved. The RM and the delivery team see them on the order.", { state: "positive", icon: "check-outline", attrs: `data-part="details-saved"`,
      cta: `<div class="tu-btns">${TU.button("Hand off to delivery", { variant: "primary", size: "small", iconAfter: "arrow-right-outline", attrs: `data-go="N3"` })}</div>` }) : "",
    coGrp(coSh("Pricing", TU.link("Edit pricing", { icon: "edit-outline", attrs: `data-co-modal="price"` })),
      TU.paymentDetails([{ label: "Current order total", value: money(tot.total), highlight: true }, ...(tot.disc ? [{ label: `Agreed adjustment &middot; ${co.reason}`, value: `&minus; ${money(tot.disc)}`, cls: "credit" }] : [])], { showShadow: false, attrs: `data-part="pricing"` }),
      !tot.disc ? `<small class="co-note">No pricing adjustment recorded.</small>` : tot.disc > lim ? TU.info(`Above ${money(lim)}: the hub manager approves it before it reaches the order.`, { state: "warning", icon: "lock-private-outline" }) : ""),
    TU.divider(),
    coGrp(coSh("Sales Promise Refurbishment Checklist"),
      TU.dropdown({ id: "co-refurb", label: "Does this order need refurbishment?", options: ["No", "Yes", "NA"], value: co.refurb, required: true, attrs: `data-co-in="refurb"` })),
    co.refurb === "Yes" ? coGrp(coQ("Checklist category"), `<div class="tu-chips" data-part="refurb">${CO_REFURB.map(x => TU.chip(x, { active: co.cat === x, attrs: `data-co-cat="${x}"` })).join("")}</div>`,
      TU.textArea({ label: co.cat === "Comments" ? "Other Refurbish Comments" : `${co.cat} details`, id: "co-promise", value: co.promise, placeholder: "Record the agreed work", attrs: `data-co-in="promise"` })) : "",
    TU.info("Changes saved here are reflected in the booking summary and price breakdown.")], "details");
}

// the price breakdown, the same on every step: every charge line by line, the order total, the trade-in credit and
// the remaining balance. A payment counts once FinOps verifies it
function coBreakup(t, o, co, tot) {
  const au = CTX.market === "au", rows = [{ label: au ? "Car price (excl. government charges)" : "Car price", value: money(tot.price) }];
  if (au) rows.push({ label: "Government charges", value: money(tot.govt) }, ...tot.govtRows.map(([label, v]) => ({ label, value: money(v), cls: "sub" })));
  rows.push({ label: co.delivery === "home" ? "Home delivery" : "Pickup", value: tot.del ? money(tot.del) : "Free" });
  rows.push({ label: "Value added services", value: money(tot.vas) }, ...co.vas.map(i => ({ label: SA_VAS[i][0], value: money(SA_VAS[i][1]), cls: "sub" })));
  if (tot.disc) rows.push({ label: "Agreed discount", value: `&minus; ${money(tot.disc)}`, cls: "credit" });
  rows.push("sep", { label: "Order total", value: money(tot.total), highlight: true });
  if (tot.credit) rows.push({ label: "Trade-in credit", value: `&minus; ${money(tot.credit)}`, cls: "credit" });
  rows.push("sep", { label: "Remaining balance", value: money(tot.balance), highlight: true });
  return `<small class="co-note">Current booking &middot; Includes your latest selections</small>${TU.paymentDetails(rows, { showShadow: false, attrs: "data-co-breakup" })}${co.receipt && tot.dep ? TU.info(`Deposit of ${money(tot.dep)} received. Pending payments are deducted only after FinOps verification.`) : ""}`;
}

// what opens over the checkout: the price breakdown, the registration period, the add-ons store, the pricing adjustment
function coModal(t, o, co, tot) {
  const x = `data-co-act="modal-x"`, btns = (left, right) => `<div class="tu-btns">${left}<span class="sp"></span>${right}</div>`;
  const cancel = TU.button("Cancel", { variant: "tertiary", size: "medium", attrs: x }), apply = (act, label = "Apply") => TU.button(label, { variant: "primary", size: "medium", attrs: `data-co-act="${act}"` });
  if (co.modal === "bk") return TU.modal({ title: "Price breakdown", closeAttrs: x, attrs: `data-part="breakup-modal"`, body: coBreakup(t, o, co, tot) });
  if (co.modal === "rego") return TU.modal({ title: "Edit Registration Details", closeAttrs: x, body: `<small class="co-note">Delivery state: ${co.state}</small>
    ${TU.dropdown({ id: "co-rego-need", label: "REGO needed?", options: ["Yes"], value: "Yes", attrs: "disabled" })}
    ${TU.dropdown({ id: "co-rego", label: "REGO period (months)", options: [3, 6, 12].map(n => [String(n), `${n} Months`]), value: String(co.rego) })}
    ${TU.dropdown({ id: "co-plate", label: "Number plate", options: ["Standard"], value: "Standard", attrs: "disabled" })}${btns(cancel, apply("rego-apply"))}` });
  if (co.modal === "vas") return TU.modal({ title: "CARS24 add-ons store", closeAttrs: x, body: `<p>Selected services are included in the order total.</p>
    <div class="tu-list">${SA_VAS.map(([n, v], i) => TU.checkbox(n, { checked: (co.draft || []).includes(i), value: money(v), attrs: `data-co-draft="${i}"` })).join("")}</div>${btns(cancel, apply("vas-apply"))}` });
  if (co.modal === "trade") return coTradeForm(t, co, x, cancel);
  if (co.modal === "reserve") {
    const c = PCARS[o.car], method = CO_METHODS.find(m => m[0] === co.method);
    return TU.modal({ title: "Reserve car", closeAttrs: x, attrs: `data-part="reserve"`,
      body: `<div class="co-alert"><span class="bd">${tui("lock-private-outline", "2xl")}</span><b>Reserve the ${c.title} for ${first(t)}?</b>
        <p>It comes off the website and is held for ${first(t)}. The deposit is recorded on order ${o.id}; FinOps verifies the receipt.</p></div>
        ${TU.paymentDetails([{ label: "Deposit", value: money(tot.dep) }, { label: "Payment method", value: method ? method[1] : "" }, { label: "Balance after the deposit", value: money(Math.max(0, tot.balance - tot.dep)), highlight: true }], { showShadow: false })}`,
      foot: `<span class="sp"></span>${cancel}${TU.button("Reserve car", { variant: "primary", size: "medium", icon: "lock-private-outline", attrs: `data-co-act="reserve"` })}` });
  }
  if (co.modal === "pre") return coPreForm(t, co, x, cancel);
  if (co.modal === "price") return TU.modal({ title: "Pricing adjustment", closeAttrs: x, body: `<p>Record a discount already agreed for this booking.</p>
    ${TU.textInput({ label: `Discount amount (${CO_TRADE.unit})`, id: "co-disc", value: co.discDraft || "", placeholder: "0", hint: `Up to ${money(SA_RULES.discountLimit)} without the hub manager&rsquo;s approval.`, error: co.err === "disc" ? "Enter a discount within the order total." : "", attrs: `data-co-in="discDraft" inputmode="numeric"` })}
    ${TU.textInput({ label: "Reason", id: "co-why", value: co.reasonDraft || "", placeholder: "Enter the agreed reason", error: co.err === "why" ? "Enter a reason for the adjustment." : "", attrs: `data-co-in="reasonDraft"` })}
    ${btns(TU.link("Remove adjustment", { attrs: `data-co-act="disc-x"` }), apply("disc-apply", "Apply adjustment"))}` });
  return "";
}

// Edit trade-in details, a Modal: opted Yes or No, then (Yes) the PPSR document in Australia, the car and its value.
// It edits a copy (co.td); Save checks the required fields and applies the credit. Use sample details fills a car
function coTradeForm(t, co, x, cancel) {
  const d = co.td || {}, au = CTX.market === "au", bad = co.tdErr || [], yes = d.opted === "Yes";
  const txt = (k, label, req, extra = {}) => TU.textInput({ label, id: `co-td-${k}`, value: d[k] || "", required: req, error: bad.includes(k) ? `Enter the ${label.replace(/ \(.*\)$/, "").toLowerCase()}.` : "", attrs: `data-co-in="td.${k}"${extra.num ? ` inputmode="numeric"` : ""}`, ...(extra.ph ? { placeholder: extra.ph } : {}) });
  const yn = (k, label) => TU.dropdown({ id: `co-td-${k}`, label, options: ["Yes", "No"], value: d[k] || "", placeholder: "Select", required: true, error: bad.includes(k) ? "Choose Yes or No." : "", attrs: `data-co-in="td.${k}"` });
  const fields = yes ? [
    au ? TU.fileUploadCard({ title: "PPSR document (optional)", badge: TU.badge("Pending", { variant: "neutral" }), uploaded: d.ppsr, previewLabel: "PDF", accept: ".pdf", buttonAttrs: `data-co-act="td-ppsr"`,
      description: d.ppsr ? "ppsr-certificate.pdf &middot; 180 KB" : "Select a PDF to save with the trade-in details. Leave empty to keep the existing document.", cta: d.ppsr ? TU.link("Remove", { attrs: `data-co-act="td-ppsr-x"` }) : "" }) : "",
    txt("vin", "VIN", false), txt("value", `Trade-in value (${CO_TRADE.unit})`, false, { num: 1 }), txt("rego", "Registration number", true),
    TU.dropdown({ id: "co-td-state", label: au ? "Registration state" : "Registration emirate", options: CO_STATES, value: d.state || "", placeholder: "Select", required: true, error: bad.includes("state") ? "Choose the registration " + (au ? "state." : "emirate.") : "", attrs: `data-co-in="td.state"` }),
    txt("make", "Make", true), txt("year", "Build year", true, { num: 1 }), txt("model", "Model", true), txt("variant", "Variant", false), txt("km", "Odometer (km)", true, { num: 1 }),
    yn("fin", "Pending finance"), yn("wo", "Written off")] : [];
  return TU.modal({ title: "Edit trade-in details", sub: "Complete the form to continue.", size: "lg", closeAttrs: x, attrs: `data-part="trade-form"`,
    body: `<div class="tu-mcard">${yn("opted", "Consumer opted Trade-In?")}${fields.join("")}</div>`,
    foot: `${yes ? TU.link("Use sample details", { attrs: `data-co-act="td-sample"` }) : ""}<span class="sp"></span>${cancel}${TU.button("Save", { variant: "primary", size: "medium", attrs: `data-co-act="trade-save"` })}` });
}

// the checkout's footer, a BottomActionBar on every step: the order total (the remaining balance from Payment on) with
// View price breakdown, Previous and the step's main button; the visit's other exits under the menu
function coFoot(t, o, co, tot) {
  const list = coSteps(co), i = list.findIndex(([k]) => k === co.step), after = coAt(co.step) >= coAt("pay");
  const cta = { addr: "Continue", vas: "Continue", pay: "Reserve car", done: "Continue to booking details", details: "Save booking details" }[co.step];
  const exits = [["Pays later: keep the link live", "N4", "clock"], ["Back to the test drives", "O1", "arrow-left"], ...(co.reviewed ? [["Hand off to delivery", "N3", "arrow-right"]] : [])];
  const more = `<span class="v2-split"><button type="button" class="tu-btn tertiary medium co-more" data-menu aria-label="More actions" title="More actions">${ic("more-vertical")}</button><div class="v2-menu" hidden>${exits.map(([l, go, ico]) => `<button data-go="${go}">${ic(ico)}${l}</button>`).join("")}</div></span>`;
  return `<div class="v2-foot co-foot dls" data-part="foot">${TU.bottomActionBar({ label: after ? "Remaining balance" : "Order total", price: money(after ? tot.balance : tot.total),
    link: TU.link("View price breakdown", { attrs: `data-co-modal="bk" data-part="breakup"` }),
    actions: [i > 0 ? TU.button("Previous", { variant: "secondary", size: "medium", attrs: `data-co-act="back"` }) : "", TU.button(cta, { variant: "primary", size: "medium", attrs: `data-co-act="next"${co.step === "vas" && !co.vasOk ? " disabled" : ""}` })], more })}</div>`;
}

// the five pages. Each is the visit frame with the action area on the DLS and CarGPT folded
const saCrumb = (t) => crumbOf("Tasks", "SA task", `${PEOPLE[t].name} - ${t === "walkin" ? VISIT[t].id : PEOPLE[t].id}`);
const saPage = (t, o) => visit({ t, dls: true, wide: true, crumb: saCrumb(t), ordered: o.id !== "T1", ...o });

// T1: interest. Check-in is the first tab; the rest is what CARS24 knows about the customer
function saInterest(t) {
  const p = PEOPLE[t], d = SA_DAY[t], st = saState(t), walk = t === "walkin", tok = TOKEN[t];
  const tabs = [["checkin", "Check-in"], ["today", "Today's TD"], ["finance", "Finance"], ["wish", "Wishlist"], ["trade", "Trade-in"], ["coupons", "Coupons"], ["notes", "Notes"]];
  const fin = walk ? null : finOf(t);
  const panels = {
    checkin: TU.fetchedInfo({ title: "Checked in", description: "The lead found by the check-in UUID", right: TU.badge(`${tok.no} &middot; ${tok.seat}`, { variant: "information" }), attrs: `data-part="checkin"`,
      items: [["Check-in UUID", d.uuid], ["Lead ID", d.lead], ["Checked in", `${tok.at} &middot; ${CTX.mode === "qr" ? "seat QR" : "by staff"}`], ["Purpose", "Test drive"],
        ["Mobile", `${p.phone} &middot; OTP verified`], ["SA", `${PSTAFF.da.name} &middot; auto-assigned`], ["Today's TDs", walk ? "None booked" : `${d.orders.length} orders`], ["Visit", walk ? "Walk-in" : "Booked"]] }),
    today: walk ? TU.noData({ title: "No test drive booked today", sub: "A walk-in picks cars on the Cars page" })
      : TU.dataTable({ columns: [{ key: "id", label: "Order", subTextKey: "appt" }, { key: "car", label: "Car", subTextKey: "slot" }, { key: "status", label: "Status", isBadge: true }],
        rows: d.orders.map((o, i) => ({ id: o.id, appt: `Appt ${PCARS[o.car].appt}`, car: carShort(o.car), slot: `Today, ${o.slot}`, status: i === 0 ? { label: `At the hub &middot; ${PCARS[o.car].bay}`, variant: "success" } : { label: "Yardie bringing it", variant: "warning" } })) }),
    finance: walk ? TU.fetchedInfo({ title: "Finance", description: "From the check-in form", right: TU.badge("Not run", { variant: "neutral" }), items: [["Answer at check-in", "Might need finance"], ["Pre-approval", "Not run yet"], [MK.credit, "Not checked yet"]], cols: 3 })
      : TU.fetchedInfo({ title: "Finance", description: `Updated ${fin.when}`, right: TU.badge(fin.status, { variant: "success" }), items: [["Payment mode", payLabel(P360[t].pay)], ["Up to", fin.amount], ["Repayment", fin.repay], ["Valid until", fin.until], ["Lender", fin.lender], [MK.credit, VISIT[t].aecb]], cols: 3 }),
    wish: walk ? TU.noData({ title: "No wishlist", sub: "First visit, no app account" })
      : `<div class="tu-stack">${P360[t].wish.map(cid => TU.carContext({ title: PCARS[cid].title, subtitle: `${money(PCARS[cid].price)} &middot; ${PCARS[cid].km}`, color: PCARS[cid].color,
        right: `${d.orders.some(o => o.car === cid) ? TU.badge("TD today", { variant: "information" }) : ""}${CARX[cid].drop ? TU.badge(`${money(CARX[cid].drop)} price drop`, { variant: "success" }) : ""}` })).join("")}</div>`,
    trade: `${TU.fetchedInfo({ title: "Trade-in", items: [["Opted", walk ? "Not asked yet" : "No"], ["Car", walk ? "None recorded" : P360[t].trade]] })}<div class="tu-btns">${TU.link("Add a trade-in", { icon: "plus-large-outline" })}</div>`,
    coupons: `<div class="tu-coupons">${d.coupons.map(x => TU.coupon({ ...x, action: TU.badge("Valid", { variant: "success" }) })).join("")}</div>`,
    notes: `<div class="tu-list">${d.notes.map(n => `<div class="sa-note">${tui("notepad-notes-outline")}<span>${n}</span></div>`).join("")}</div>
      ${TU.textInput({ label: "Add a note", placeholder: "Seen or heard today", id: "sa-note" })}<div class="tu-btns">${TU.button("Save note", { variant: "secondary" })}</div>`,
  };
  return saPage(t, { id: "T1", title: `${first(t)}'s visit`, desc: walk ? `Walk-in &middot; checked in ${tok.at}` : `${d.orders.length} test drives today &middot; checked in ${tok.at}`,
    right: TU.badge("Checked in", { variant: "success", icon: "check-outline" }),
    body: `${TU.notchTabs("t1", tabs, st.tab, `data-part="tabs"`)}${tabs.map(([k]) => TU.tabPanel("t1", k, st.tab, panels[k])).join("")}`,
    footer: foot(t, "T1", "Exit: met the customer", [["Next: the licence", "T2", "primary", "arrow-right", true]]),
    gptOpts: { cards: [["Open with", "message-square", `<p>${walk ? "Ask what brought them in today, then who the car is for." : `Welcome ${first(t)} by name; both cars are lined up.`}</p>`]] } });
}

// T2: the licence, once for the visit: both sides, what was read off it, three checks
function saDl(t) {
  const p = PEOPLE[t], st = saState(t), walk = t === "walkin", qr = CTX.mode === "qr";
  const from = walk ? (qr ? "From the seat QR" : "Taken now") : "From the booking";
  const both = st.dl.every(Boolean), ok = both && st.checks.every(Boolean);
  const side = (k, i) => TU.fileUploadCard({ title: `Licence ${k}`, description: st.dl[i] ? "Uploaded &middot; JPG" : "Take a photo or upload", uploaded: st.dl[i], previewLabel: "JPG",
    badge: st.dl[i] ? TU.badge(from, { variant: "neutral", size: "s" }) : "", cta: st.dl[i] ? "" : TU.link("Use a sample", { attrs: `data-sa-dl="${i}"` }), attrs: i ? "" : `data-part="dl-photos"` });
  const read = TU.fetchedInfo({ title: "Read from the licence", description: both ? "Check it against the customer" : "Appears once both sides are in", attrs: `data-part="dl-read"`,
    items: [["Name", both ? p.name : "&mdash;"], ["Licence no.", both ? p.dl : "&mdash;"], ["Expiry", both ? (walk ? "14 Mar 2027" : "02 Jun 2028") : "&mdash;"], ["Issued by", both ? "Dubai RTA (example)" : "&mdash;"]] });
  const checks = `<div class="tu-list" data-part="dl-checks">${[walk ? "Name matches the ID" : "Name matches the booking", "Not expired", "Photo matches the customer"].map((n, i) => TU.checkbox(n, { checked: st.checks[i], attrs: `data-sa-dlcheck="${i}"` })).join("")}</div>`;
  return saPage(t, { id: "T2", title: "Driving licence", desc: "Once for the visit, before any drive", right: TU.badge(ok ? "Verified" : "To verify", { variant: ok ? "success" : "warning" }),
    body: `<div class="tu-stack"><div class="tu-row2">${side("front", 0)}${side("back", 1)}</div>${read}${checks}</div>`,
    footer: foot(t, "T2", "Exit: licence verified", [["No valid licence: book for later", "N6", "", "calendar"], ["Verified: the cars", "T3", "primary", "arrow-right", true, ok ? "" : "disabled"]]),
    gptOpts: { cards: [["Check", "list-checks", `<p>${walk ? "Home-country licence? Check it is accepted here." : "The licence was uploaded with the booking; look at the photo."}</p>`]] } });
}

// T3: today's orders, or more cars. A car picked in Discover becomes one more order of the visit
function saCars(t) {
  const p = PEOPLE[t], st = saState(t), walk = t === "walkin";
  const inVisit = (cid) => st.orders.find(o => o.car === cid && !o.off);
  const orders = st.orders.length ? `<div class="tu-stack" data-part="orders">${st.orders.map(o => TU.carContext({ title: PCARS[o.car].title, subtitle: `${o.id} &middot; ${o.new || walk ? "booked now" : `today, ${o.slot}`}`, color: PCARS[o.car].color,
      right: `${TU.badge(o.new || walk ? "Added today" : "Booked", { variant: o.new || walk ? "information" : "neutral" })}${TU.checkbox("", { checked: !o.off, attrs: `data-sa-keep="${o.id}"` })}` })).join("")}</div>`
    : TU.noData({ title: "No test drive booked today", sub: "Pick cars in Discover more cars" });
  const cars = [...p.picks.map(([cid, match, why]) => [cid, match, why]), ...["c2", "c5", "c6"].filter(c => !p.picks.some(x => x[0] === c)).slice(0, 1).map(c => [c, 72, "In stock at this hub"])];
  const discover = `<div class="tu-chips">${[...p.needs.body, p.needs.budget, p.needs.trans].map(x => TU.chip(x, { active: true })).join("")}</div>
    <div class="tu-stack" data-part="discover">${cars.map(([cid, match, why]) => TU.carContext({ title: PCARS[cid].title, subtitle: `${money(PCARS[cid].price)} &middot; ${why}`, color: PCARS[cid].color,
      right: `${TU.badge(`${match}% match`, { variant: "information" })}${TU.checkbox("", { checked: !!inVisit(cid), attrs: `data-sa-add="${cid}"` })}` })).join("")}</div>`;
  const n = st.orders.filter(o => !o.off).length;
  return saPage(t, { id: "T3", title: "Cars for today", desc: walk ? "Each car picked becomes an order for now; the Yardie preps it" : "Most bookings go ahead with today's orders",
    right: TU.badge(`${n} in the visit`, { variant: "information" }),
    body: `${TU.segmentTabs("t3", [["orders", `Today's orders &middot; ${walk ? 0 : SA_DAY[t].orders.length}`], ["discover", "Discover more cars"]], st.cars, `data-part="seg"`)}
      ${TU.tabPanel("t3", "orders", st.cars, orders)}${TU.tabPanel("t3", "discover", st.cars, discover)}`,
    footer: foot(t, "T3", "Exit: the visit's cars confirmed", [["Nothing fits: share shortlist", "N4", "", "share-2"], ["Next: the test drives", "O1", "primary", "arrow-right", true, n ? "" : "disabled"]]),
    gptOpts: { cards: [["Tip", "lightbulb", `<p>${walk ? "Two cars at most: each needs the Yardie to prep it." : "Keep both booked cars; add one only if the customer asks."}</p>`]] } });
}

// O1: every TD of the visit, a section each
function saDrives(t) {
  const st = saState(t), list = st.orders.filter(o => !o.off);
  const ready = list.find(o => o.disp === "deposit" && !o.booked), done = list.filter(o => o.step >= 3).length;
  return saPage(t, { id: "O1", title: "Today's test drives", desc: `${list.length} cars &middot; a section each, in this one task`,
    right: TU.badge(`${done} of ${list.length} done`, { variant: done === list.length ? "success" : "information" }),
    body: `<div class="tu-stack" data-part="drives">${list.map((o, i) => saOrder(t, o, i === 0)).join("")}</div>`,
    footer: foot(t, "O1", "Exit: a disposition on every car", [["Needs time: follow-up", "N4", "", "clock"], ["Another day: book a TD", "N6", "", "calendar"], ["More cars", "T3", "", "car"],
      [ready ? `Checkout: ${ready.id}` : "Checkout", "N2", "primary", "arrow-right", true, ready ? `data-order="${ready.id}"` : "disabled"]]),
    gptOpts: { cards: [["Key handover", "key", `<p>Ask for the recording consent as you hand over the key. No means AI notes off.</p>`]] } });
}

// N2: the checkout of one car
const CO_TIPS = { addr: ["Say this", "message-square", "Pickup at the hub is free; home delivery is a flat fee."], vas: ["Say this", "message-square", "Offer the warranty first: most customers who take one VAS take that."],
  pay: ["Say this", "message-square", "&ldquo;A 10% deposit holds the car for you while we finish the paperwork. You can pay more if you like.&rdquo;"],
  done: ["Turn the tablet", "smile", "Let them read it: the car, the payment and what happens next. The breakdown opens if they ask. In-house finance: the pre-approval is here, checked against the balance."],
  details: ["Keep it factual", "lightbulb", "Record only what was agreed. Above the limit, the manager approves before it reaches the order."] };
function saCheckoutPage(t) {
  const st = saState(t), list = st.orders.filter(o => !o.off);
  const o = list.find(x => x.id === PICKED.order) || list.find(x => x.disp === "deposit" && !x.booked) || list[0];
  if (o.step === 3) { o.disp = "deposit"; o.step = 4; }
  st.coOrder = o.id;
  const co = coState(t, o), tot = coTotals(t, o, co), tip = CO_TIPS[co.step];
  return saPage(t, { id: "N2", title: `Checkout: ${carShort(o.car)}`, desc: `${o.id} &middot; one car at a time`,
    right: TU.badge(co.reviewed ? "Booking details saved" : o.booked ? "Booking complete" : "Checkout open", { variant: o.booked ? "success" : "information", icon: o.booked ? "check-outline" : "wallet-3-outline" }),
    body: saCheckout(t, o), footer: coFoot(t, o, co, tot),
    overlay: `${coModal(t, o, co, tot)}${co.toast ? TU.toast(co.toast, { attrs: "data-co-toast" }) : ""}`,
    gptOpts: { cards: [[tip[0], tip[1], `<p>${tip[2]}</p>`]] } });
}

// ================================================================== the TD reminder call (P8r)
// The same-day reminder, the calling journey's last stage. One page: today's TDs, then what the customer said as three
// tiles (Coming, Reschedule, Cancel); the one picked opens only its few inputs, and the footer's main button follows it.
// State per market and track; mountTdr (piston.js) changes it and draws the screen again
const TDR = {};
const TDR_STEPS = [...CALL_STEPS, "Reminder"];
const TDR_DAYS = [["today", "Today", "20 Nov"], ["sat", "Sat", "21 Nov"], ["sun", "Sun", "22 Nov"], ["mon", "Mon", "23 Nov"], ["tue", "Tue", "24 Nov"], ["wed", "Wed", "25 Nov"]];
const TDR_OUT = { confirm: ["Coming", "success", "Confirm the TD", "I1", "check"], resched: ["Rescheduling", "warning", "Reschedule", "P8", "calendar"], cancel: ["Cancelling", "error", "Cancel the TD", "N7", "circle-x"] };
const tdrToday = (t) => t === "vtd" ? [{ id: PEOPLE.vtd.id, car: PEOPLE.vtd.car, slot: "3:00 PM" }] : SA_DAY[t].orders;
function tdrState(t) {
  const k = ctxKey(t);
  if (!TDR[k]) TDR[k] = { out: null, interest: null, arrive: "On time", pay: P360[t].pay, trade: P360[t].tradeIn === "yes", sent: ["WhatsApp"], tds: tdrToday(t).map(o => o.id), day: null, time: null, rReason: null, cReason: null, note: "", alerts: true };
  return TDR[k];
}
// the open slots: the call is late morning, so today's earlier slots are past; the booked one and full ones are off
function tdrTimes(day) {
  const off = { today: { "10:00 AM": "Past", "11:30 AM": "Past", "2:30 PM": "Booked", "5:30 PM": "Full" }, sat: { "11:30 AM": "Full", "4:00 PM": "Full" }, sun: { "10:00 AM": "Full" } }[day] || {};
  return ["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM"].map(x => ({ value: x, label: x, sub: off[x] || "", disabled: !!off[x] }));
}
const tdrOk = (st) => st.out === "confirm" ? !!st.interest : st.out === "resched" ? !!(st.tds.length && st.day && st.time) : st.out === "cancel" ? !!(st.tds.length && st.cReason) : false;

// ================================================================== screens
const SCREENS = {
  // ------------------------------------------------------------ P · Plan: the TD booking call
  P1: (t) => {
    const B = PEOPLE.booked, V = PEOPLE.vtd;
    const call = (trk) => `<button class="v2-btn ${trk === t ? "primary" : ""} sm" ${trk === t ? `data-go="P2" data-part="call-now"` : ""}>${ic("phone")}Call now</button>`;
    // [track, tab, name, sub, source, intent, cars, waiting, attempts, action]
    const rows = [
      ["booked", "queue", B.name, B.email, "Consumer app", pill("violet", `${ic("file-check")}Order ${B.id}`), carShort(B.car), "4 min", "0 of 3", call("booked")],
      ["vtd", "queue", V.name, V.phone, "Chatbot", pill("grey", "No order: email missing"), "4 cars", "9 min", "0 of 3", call("vtd")],
      ["", "callbacks", "Hamad Al Ketbi", "hamad.k@example.com", "Website", pill("violet", `${ic("file-check")}Order BK-88199`), carShort("c4"), "26 min", "1 of 3", pill("amber", "Callback 4:00 PM")],
      ["", "callbacks", "Sana Malik", "Mobile only", "Missed call", pill("grey", "No order: mobile only"), "&mdash;", "1 h", "2 of 3", pill("amber", "Callback tomorrow")],
      ["", "missed", "Maryam Rashidi", "BK-88177", "Consumer app", pill("red", "Missed TD at 11:00 AM"), carShort("c3"), "2 h", "0 of 3", `<button class="v2-btn sm">${ic("phone")}Call to rebook</button>`],
      ["", "closed", "Rashid Al Falasi", "BK-88140", "Website", pill("green", "TD booked"), carShort("c2"), "&mdash;", "1 of 3", `<span class="v2-muted">Closed 1:20 PM</span>`],
    ];
    return page({ who: "cc", active: "tasks", crumb: crumbOf("Tasks", "TD booking call"), title: "TD booking call", sub: `Lead &middot; ${PSTAFF.cc.name}'s queue`,
      extra: { top: `<div class="v2-note">${ic("sparkles")}<span><b>Every enquiry with a mobile number lands here.</b> With a mobile and an email, an order already exists. Without both, the cars of interest wait on the contact by appointment ID, and the call creates the orders.</span></div>` },
      tools: toolsRow("Search by name, mobile or appointment ID", [["Saved filters", "save"], ["Filters", "list-filter"], ["Sort by", "arrow-up-down"]]),
      filterTabs: [["All &middot; 44", "all", true], ["Queue &middot; 12", "queue"], ["Callbacks &middot; 3", "callbacks"], ["Closed today &middot; 27", "closed"], ["Today missed TD &middot; 2", "missed"]],
      table: table(["Lead", "Source", "Intent", "Cars", "Waiting", "Attempts", ""], rows.map(([trk, cat, nm, sub, src, intent, cars, wait, att, act]) => ({ hl: trk === t, cat,
        cells: [cust(nm, sub), pill("grey", src), intent, cars, wait, att, act] })), "queue") });
  },

  // the lead view: the customer's orders and cars first; the opening line and the pitch are in CarGPT
  // the customer's whole picture before the pitch: context tiles on top, detail in tabs (orders, cars, finance)
  P2: (t) => {
    const p = PEOPLE[t], vtd = t === "vtd", fn = first(t), cc = PSTAFF.cc.name.split(" ")[0], me = P360[t], f = finOf(t);
    const link = (cid) => `<a class="v2-link" href="${PCARS[cid].url}" target="_blank" rel="noopener" title="Opens the car's page on the consumer website">${ic("external-link")}Car page</a>`;
    const script = vtd
      ? `&ldquo;Hi, this is ${cc} from CARS24. Am I speaking with ${fn}? You asked our chatbot about 4 cars, including the ${PCARS[p.car].title}. Is now a good time for a few minutes?&rdquo;`
      : `&ldquo;Hi, this is ${cc} from CARS24. Am I speaking with ${fn}? You were looking at the ${PCARS[p.car].title} in our app. Is now a good time for a few minutes?&rdquo;`;
    const drops = me.wish.filter(cid => CARX[cid].drop);
    const cards = [["Say this", "quote", `<p>${script}</p>`],
      ["Use the context", "lightbulb", `<p>${f.amount ? `${f.status} up to ${f.amount}: say it early, it widens the choice.` : `No pre-approval yet, and ${fn} wants finance: offer the 2-minute check, under the arrow next to Next.`}${drops.length ? ` The ${carShort(drops[0])} in the wishlist just dropped ${money(CARX[drops[0]].drop)}.` : ""}</p>`],
      ["Why CARS24, once", "shield-check", `<p>Every car inspected, warranty, a return window, finance and trade-in. Cover it early, then let the customer talk.</p>`]];
    const tile = (tab, icon, k, v, sub) => `<button class="cx-tile" data-step-to="cx:${tab}"><span class="k">${ic(icon)}${k}</span><b>${v}</b><small>${sub}</small></button>`;
    const tiles = `<div class="cx-tiles" data-part="context">
      ${tile("orders", "receipt-text", "Orders", vtd ? "None yet" : `1 open &middot; ${me.past ? 1 : 0} past`, vtd ? "4 cars on the contact" : `${p.id}, booking initiated`)}
      ${tile("finance", "landmark", "Finance", f.status, f.amount ? `Up to ${f.amount}` : f.rate || "Run it on this call")}
      ${tile("cars", "heart", "Wishlist", `${me.wish.length} cars`, drops.length ? `${drops.length} price drop` : "No price drops")}
      ${tile("cars", "eye", "Viewed", `${me.viewed} this week`, `${carShort(me.top[0])}, ${me.top[1]} times`)}
    </div>`;
    const open = vtd ? "cars" : "orders";
    const tabs = `<div class="cx-tabs" data-part="tabs">${[["orders", "Orders"], ["cars", vtd ? "Cars of interest" : "Wishlist and viewed"], ["finance", "Finance"]].map(([k, l]) => `<button class="${k === open ? "on" : ""}" data-step-to="cx:${k}" data-flow-pill="cx:${k}">${l}</button>`).join("")}</div>`;
    const panel = (k, html, part) => `<div class="cx-panel" data-flow="cx" data-flow-step="${k}"${k === open ? "" : " hidden"} data-part="${part}">${html}</div>`;
    const past = me.past ? `<div class="hx-past" data-part="past"><span class="v2-av">${ic("history")}</span><div><b>${me.past[0]} &middot; ${me.past[1]}</b><small>Appointment ${me.past[2]} &middot; ${me.past[3]}</small></div>${pill("grey", me.past[4])}</div>` : `<p class="v2-small" style="margin:0;">No past orders.</p>`;
    const wishBadge = (cid) => me.wish.includes(cid) ? `<span class="v2-badge wish">${ic("heart")}Wishlist</span>` : "";
    const dropBadge = (cid) => CARX[cid].drop ? `<span class="v2-badge drop">${ic("trending-down")}${money(CARX[cid].drop)} off</span>` : "";
    const orders = vtd
      ? `<div class="cx-empty">${ic("receipt-text")}<div><b>No orders yet</b><span>Only a mobile came from the chatbot. The cars sit on contact LD-55127; picking them under Cars of interest creates one order each, once the email is added on the left.</span></div></div>
        <div class="cx-h"><b>Past</b></div>${past}`
      : `<div class="cx-h"><b>Current</b><small>Newest first</small></div>
        ${carRow(p.car, { check: true, selected: true, oid: p.id, sub: `Appointment ${PCARS[p.car].appt} &middot; from the app, 2 days ago &middot; no TD booked yet`, badge: pill("violet", "Booking initiated"), part: "car-rows", right: link(p.car) })}
        <div class="cx-h"><b>Past</b></div>${past}`;
    const cars = vtd
      ? `<div class="cx-h"><b>Cars of interest &middot; 4</b><span class="v2-ok sm" data-part="order-rule">${ic("circle-check")}Mobile and email in: one order per ticked car</span></div>
        ${["c2", "c1", "c3", "c4"].map((cid, i) => carRow(cid, { check: true, selected: true, sub: `Appointment ${PCARS[cid].appt} &middot; ${money(PCARS[cid].price)}`, badge: wishBadge(cid) + dropBadge(cid), part: i === 0 ? "car-rows" : null, right: link(cid) })).join("")}`
      : `<div class="cx-h"><b>Wishlist &middot; ${me.wish.length}</b><small>Hearted in the app</small></div>
        ${me.wish.map(cid => carRow(cid, { oid: cid === p.car ? p.id : null, sub: `Appointment ${PCARS[cid].appt} &middot; ${money(PCARS[cid].price)}`, badge: cid === p.car ? pill("violet", "On order") : dropBadge(cid),
          right: cid === p.car ? link(cid) : `<button class="v2-chip" data-pick="multi">${ic("plus")}Add to the call</button>` })).join("")}
        <p class="v2-small" style="margin:2px 0 0;">${ic("eye")} Viewed ${me.viewed} cars this week; the ${carShort(me.top[0])} ${me.top[1]} times. Adding a car creates an order for it.</p>`;
    const paying = kv("Paying by", `<span data-paylabel>${payLabel(payMode(t))}</span><small>Set in the lead pane</small>`);
    const finance = f.amount
      ? `<div class="cx-fin-h"><span class="v2-pill green">${ic("badge-check")}${f.status}</span><b>Up to ${f.amount}</b><small>Valid until ${f.until} &middot; ${f.lender}</small></div>
      <div class="v2-kvs" style="margin-bottom:8px;">${kv("Est. repayment", f.repay)}${kv("Deposit", f.deposit)}${kv("Term", f.term)}${kv(MK.credit, `${PREQ.run[t].score} &middot; ${PREQ.run[t].band}`)}</div>
      <div class="v2-kvs two" style="margin-bottom:8px;">${paying}${kv("Trade-in", `${tradeOpt(t) === "yes" ? "Opted" : "Not opted"}<small>${me.trade}</small>`)}</div>
      <div class="cx-fin-a"><span class="v2-small" style="margin:0;">${ic("history")} Pre-approved ${f.when}.</span><button class="v2-btn sm">${ic("message-circle")}Send the pre-approval summary</button></div>`
      : `<div class="cx-fin-h"><span class="v2-pill ${f.rate ? "violet" : "grey"}">${ic(f.rate ? "percent" : "circle-dashed")}${f.status}</span><b>${f.rate ? f.rate : "No pre-approval yet"}</b><small>${f.rate ? "No amount yet: the full set gives it" : `${fn} wants finance; nothing from the finance service`}</small></div>
      <div class="v2-kvs two" style="margin-bottom:8px;">${paying}${kv("Trade-in", `${tradeOpt(t) === "yes" ? "Opted" : "Not opted"}<small>${me.trade}</small>`)}</div>
      <div class="cx-fin-a" data-part="run-pre"><span class="v2-small" style="margin:0;">${ic("info")} A soft check and a few questions, on this call. Skippable.</span><button class="v2-btn sm primary" data-go="P7f" data-from="P2" data-needs="[data-paymode].fin" title="For In-house finance or BYOF">${ic("landmark")}Run the pre-approval</button></div>`;
    const body = `${tiles}${tabs}${panel("orders", orders, "orders")}${panel("cars", cars, vtd ? "interest" : "wishlist")}${panel("finance", finance, "finance")}`;
    return callTask(t, 0, "P2", { secs: "00:40", title: vtd ? `${fn}: which cars to drive?` : `${fn}: orders, finance and cars`,
      desc: vtd ? "No order yet. Add the email on the left, then pick the cars: one order each." : "Clear intent: an order exists, from the app with a mobile and an email. Confirm it, then the TD type. Contact details are edited on the left.",
      body, cards, leadOpts: vtd ? { emailEdit: true } : {},
      hint: vtd ? "Exit: cars picked, orders created" : "Exit: order confirmed",
      buttons: [["Not sure: discover cars together", "P3", "", "compass"], ["Customer wants to pay a deposit", "P7d", "", "wallet", false, `data-car="${p.car}" data-needs=".v2-car.sel" title="Pick a car first"`], ["Call back later", "P9", "", "phone-forwarded"], ["Wrong number or not interested", "N7", "", "circle-x"],
        [vtd ? "Create 4 orders: TD type" : "Next: TD type", "P4", "primary", "arrow-right", true]] });
  },

  // discovery 1: the website's listing inside the call. Open a car, or tick 2 or 3 to compare on the same page
  P3: (t) => {
    const vtd = t === "vtd", fn = first(t), me = P360[t];
    const list = vtd ? ["c2", "c1", "c4", "c3", "c5", "c6"] : ["c1", "c3", "c5", "c4", "c2", "c6"];
    const ticked = vtd ? ["c2", "c1"] : ["c1", "c3"];
    const cats = (cid) => ["best", me.wish.includes(cid) ? "wish" : "", CARX[cid].drop ? "drop" : ""].filter(Boolean).join(" ");
    const drops = list.filter(cid => CARX[cid].drop).length;
    const body = `${lsHead(t)}
      <div class="ls-tabs" data-filter-tabs data-part="tabs">
        <button class="on" data-filter="best">${ic("sparkles")}<span><b>Best for ${fn}</b><small>From the needs and the wishlist</small></span></button>
        <button data-filter="wish">${ic("heart")}<span><b>Wishlist</b><small>${me.wish.length} cars</small></span></button>
        <button data-filter="drop">${ic("trending-down")}<span><b>Price drops</b><small>${drops} cars</small></span></button>
      </div>
      <div class="ls-count"><span><b><span data-search-count="ls">${list.length}</span> cars</b> from ${MK.stock} &middot; best match first</span><span class="ls-max" data-cmp-max hidden>${ic("info")}Up to 3 cars in a compare</span></div>
      <div class="ls-list">${list.map((cid, i) => lsCard(t, cid, { cmp: ticked.includes(cid), cats: cats(cid), first: i === 0 })).join("")}</div>`;
    return callTask(t, 1, "P3", { secs: "03:10", cur: "Listing", wide: true, title: `Find a car with ${fn}`, desc: "Live stock, as on the website. Search by car or appointment ID. Open a car for its full page, or tick 2 or 3 to compare.",
      right: `<span class="v2-tag" data-part="stock">${ic("store")}Live stock</span>`,
      body, hint: "Exit: a car opened, or 2 to 3 compared",
      buttons: [["Nothing fits: alert on new arrivals, call back", "P9", "", "bell"], [`Compare <span data-cmp-n>${ticked.length}</span> cars`, "P3b", "primary", "git-compare", false, "data-cmp-go"]],
      cards: [["Ask", "message-square", `<p>&ldquo;Who usually rides with you, and what do you drive most: city or highway?&rdquo;</p>`], ["Tip", "lightbulb", `<p>Open the wishlist tab first: ${fn} already hearted ${me.wish.length} cars.</p>`]] });
  },

  // discovery 2: one car in full, as on the website's car page, with the customer's context for it
  P3a: (t) => {
    const vtd = t === "vtd", fn = first(t), me = P360[t], f = finOf(t);
    const cid = PICKED.car || (vtd ? "c2" : "c1"), c = PCARS[cid], x = CARX[cid];
    const fits = !!f.amount && c.price <= f.amt;
    const views = me.top[0] === cid ? me.top[1] : me.wish.includes(cid) ? 2 : 1;
    const make = c.title.split(" ")[1];
    const kmN = +c.km.replace(/\D/g, "");
    const sec = (part, h, html) => `<section class="cd-sec" data-part="${part}"><h4>${h}</h4>${html}</section>`;
    const left = `<div class="cd-gal" data-part="gallery" style="background:${c.color}">${ic("car")}<span class="n">1 / 50</span><button class="cd-sim">${ic("layers")}Similar cars</button></div>
      <div class="cd-views">${[["image", "Exterior"], ["armchair", "Interior"], ["circle-alert", `Imperfections (${x.imp})`]].map(([i, l], k) => `<button class="${k === 0 ? "on" : ""}" data-pick="gal"><span>${ic(i)}</span>${l}</button>`).join("")}</div>
      ${sec("why", "Why choose this car?", `<div class="cd-why">${[["history", "Full service history", `${x.svc} services on record`], ["circle-gauge", "High tyre life", "Less to spend soon"], ["shield-check", "Safety assured", MK.safety], ["sparkles", "Premium features", "Reversing camera, CarPlay"]].map(([i, k, v]) => `<div>${ic(i)}<b>${k}</b><small>${v}</small></div>`).join("")}</div>`)}
      ${sec("overview", "Overview of the car", `<div class="cd-ov">${[["Odometer", c.km], ["Transmission", c.trans], ["Engine", x.engine], ["Fuel use", x.cons], ["Colour", x.colour], ["Drive type", c.drive], ["Body", c.body], ["Seats", c.seats]].map(([k, v]) => kv(k, v)).join("")}</div>
        <div class="cd-acc">${["Summary", "Performance and economy", "Safety and security", "Comfort and convenience"].map(l => `<button>${l}${ic("chevron-down")}</button>`).join("")}</div>`)}
      ${sec("condition", "Car condition", `<div class="cd-cond"><span>${ic("badge-check")}Top-notch condition</span><small>Cleared our ${MK.inspect}</small></div>
        <ul class="qp-list">${[["Small scratch, rear bumper", "Cosmetic"], ["Stone chip, bonnet", "Cosmetic"]].slice(0, Math.min(2, x.imp)).map(([k, v]) => `<li class="note">${ic("info")}<span>${k}<small>${v}</small></span></li>`).join("")}</ul>
        <a class="v2-link" style="margin-top:8px;">${ic("file-text")}${x.imp > 2 ? `All ${x.imp} imperfections and the full report` : "View the full inspection report"}</a>`)}
      ${sec("service", "Service history", `<div class="cd-svc">${[["28 Nov 2025", kmN], ["22 Nov 2024", Math.round(kmN * .78)], ["10 Nov 2023", Math.round(kmN * .55)]].map(([d, k]) => `<div><b>${d}</b><span>${make}</span><span>${k.toLocaleString("en-US")} km</span></div>`).join("")}</div>${x.svc > 3 ? `<a class="v2-link">See ${x.svc - 3} more</a>` : ""}`)}
      ${sec("finance", "Finance", `<div class="cd-ov">${kv("Price", money(c.price))}${kv("Term", "5 years")}${kv("Deposit", f.deposit || money(0))}${kv("Repayment", `${per(c.price)}${MK.per}`)}</div>
        <div class="v2-note ${fits ? "" : "amber"}" style="margin:8px 0 0;">${ic(fits ? "circle-check" : "info")}<span>${f.amount ? `${fn} is ${f.status.toLowerCase()} up to ${f.amount}: ${fits ? "this car fits." : "this car is over it."}` : `${fn} has ${f.rate ? `a rate range (${f.rate}), no amount yet` : "no pre-approval yet"}: run it from the arrow next to Next.`}</span></div>`)}
      ${sec("edge", "The CARS24 edge", `<ul class="cd-ticks">${MK.edge.map(e => `<li>${ic("circle-check")}${e}</li>`).join("")}</ul><div class="cd-assure">${MK.assure.map(e => `<span>${ic("shield-check")}${e}</span>`).join("")}</div>`)}
      ${sec("similar", "Similar cars", `<div class="cd-similar">${["c3", "c5", "c4", "c1", "c2"].filter(z => z !== cid).slice(0, 3).map(z => `<button class="cd-mini" data-go="P3a" data-car="${z}"><span class="ph" style="background:${PCARS[z].color}">${ic("car")}</span><b>${PCARS[z].title}</b><small>${money(PCARS[z].price)} &middot; ${per(PCARS[z].price)}${MK.per}</small></button>`).join("")}</div>`)}`;
    const ctx = [me.wish.includes(cid) ? "In the wishlist" : "Not in the wishlist", `viewed ${views} time${views > 1 ? "s" : ""}`, x.drop ? `${money(x.drop)} price drop` : "", f.amount ? `${f.status.toLowerCase()}: ${fits ? "fits" : "over it"}` : "no pre-approval yet"].filter(Boolean).join(" &middot; ");
    const warranty = Math.round(c.price * 1.14 / 10) * 10;
    const side = `<aside class="cd-side">
      <div class="cd-ctx" data-part="customer">${ic("user-round")}<div><b>For ${fn}</b><span>${ctx}</span></div></div>
      <div class="cd-price" data-part="price">
        <b class="tt">${c.title}</b><small class="vr">${x.variant}</small>
        <div class="ls-chips">${[kmShort(c.km), c.body, c.trans, ...MK.cardTags].map(z => `<span>${z}</span>`).join("")}</div>
        <div class="cd-sold">${ic("shield-check")}${x.badge === "Cars24 Select" ? "Cars24 Select &middot; " : ""}Sold by CARS24</div>
        <button class="cd-opt on" data-pick="opt"><i class="dot"></i><span><b>${money(c.price)}</b><small>${MK.priceNote}</small></span><em>${per(c.price)}${MK.per}</em></button>
        <button class="cd-opt" data-pick="opt"><i class="dot"></i><span><b>${money(warranty)}</b><small>With extended warranty</small></span><em>${per(warranty)}${MK.per}</em></button>
        <a class="v2-link">${MK.dap}</a>
        <div class="cd-loc">${ic("map-pin")}<span>CARS24, ${x.loc}${vtd ? `<small>${fn} is in ${VISIT[t].area.split(",")[0]}: offer a video TD</small>` : ""}</span></div>
        <div class="cd-appt">Appointment ${c.appt}<span class="v2-copy">${ic("copy")}</span></div>
      </div>
      <div class="cd-acts"><button class="v2-btn sm" data-go="P3b" data-part="add-compare">${ic("git-compare")}Compare</button><button class="v2-btn sm" data-part="share">${ic("message-circle")}Send on WhatsApp</button></div>
    </aside>`;
    return callTask(t, 1, "P3a", { secs: "04:05", cur: "Car details", wide: true, prev: "P3", title: "Car details", desc: `The car's page from the website, with ${fn}'s context for this car on the right.`,
      right: `<button class="v2-btn sm" data-go="P3" data-part="back">${ic("arrow-left")}Back to results</button>`,
      body: `<div class="cd-grid"><div class="cd-main">${left}</div>${side}</div>`, hint: "Exit: drive it, compare it, or back",
      buttons: [["Compare with others", "P3b", "", "git-compare"], ["Customer wants to pay a deposit", "P7d", "", "wallet", false, `data-car="${cid}"`], ["Nothing fits: alert on new arrivals, call back", "P9", "", "bell"], ["Book a TD for this car", "P4", "primary", "calendar-plus"]],
      cards: [["Say this", "message-square", `<p>&ldquo;This one has ${x.svc} services on record and cleared our ${MK.inspect}.&rdquo;</p>`]] });
  },

  // discovery 3: the ticked cars side by side, on the same page as the listing, 2 or 3 columns
  P3b: (t) => {
    const vtd = t === "vtd", fn = first(t), me = P360[t];
    const ids = (PICKED.cmp && PICKED.cmp.length >= 2 ? PICKED.cmp : vtd ? ["c2", "c1", "c3"] : ["c1", "c3", "c5"]).slice(0, 3);
    const f = finOf(t), amt = f.amt;
    const num = (v) => +String(v).replace(/[^\d.]/g, "");
    // rows: [label, value of the car, best rule: min or max of a number]
    const sections = [
      ["Price and finance", [["Price", (c) => money(c.price), "min", (c) => c.price], ["Repayment", (c) => `${per(c.price)}${MK.per}`, "min", (c) => c.price],
        ["Pre-approval", (c) => !f.amount ? "Not run yet" : c.price <= amt ? `${ic("circle-check")}Fits` : `${ic("info")}Over it`], ["Price drop", (c, x) => x.drop ? money(x.drop) : "&mdash;"]]],
      ["Overview", [["Odometer", (c) => c.km, "min", (c) => num(c.km)], ["Body and seats", (c) => `${c.body}, ${c.seats} seats`, "max", (c) => c.seats], ["Fuel use", (c, x) => x.cons, "min", (c, x) => num(x.cons)],
        ["Engine", (c, x) => x.engine], ["Transmission", (c) => c.trans], ["Drive", (c) => c.drive], ["Colour", (c, x) => x.colour]]],
      ["Condition", [["Inspection", () => `Cleared, ${MK.inspect}`], ["Imperfections", (c, x) => x.imp, "min", (c, x) => x.imp], ["Services on record", (c, x) => x.svc, "max", (c, x) => x.svc]]],
      [`For ${fn}`, [["Wishlist", (c) => me.wish.includes(c.id) ? `${ic("heart")}Yes` : "No"], ["Where", (c, x) => x.loc]]],
    ];
    const cell = (cid, fn2) => fn2(PCARS[cid], CARX[cid]);
    const rows = sections.map(([h, list], si) => `<div class="cmp-sec"${si === 0 ? ` data-part="rows"` : ""}>${h}</div>` + list.map(([l, val, rule, metric]) => {
      let best = null;
      if (rule) { const vals = ids.map(cid => cell(cid, metric)); const b = rule === "min" ? Math.min(...vals) : Math.max(...vals); if (vals.filter(v => v === b).length < ids.length) best = b; }
      const same = new Set(ids.map(cid => cell(cid, val))).size === 1;
      return `<div class="cmp-row${same ? " same" : ""}"><div class="cmp-lbl">${l}</div>${ids.map(cid => `<div class="cmp-v">${cell(cid, val)}${best != null && cell(cid, metric) === best ? `<span class="cmp-best">Best</span>` : ""}</div>`).join("")}</div>`;
    }).join("")).join("");
    const head = `<div class="cmp-row head" data-part="cars"><div class="cmp-lbl"><b>${ids.length} cars</b><small>Side by side</small></div>${ids.map((cid, i) => { const c = PCARS[cid]; return `<div class="cmp-car">
        <span class="ph" style="background:${c.color}">${ic("car")}</span><b>${c.title}</b><small>${CARX[cid].variant}</small>
        <div class="pr"><b>${money(c.price)}</b><span>${per(c.price)}${MK.per}</span></div>
        <div class="acts"><button class="v2-link" data-go="P3a" data-car="${cid}">Car details</button><button class="v2-chip ${i < 2 ? "on" : ""}" data-pick="multi"${i === 0 ? ` data-part="pick"` : ""}>${ic("check")}Pick for TD</button></div></div>`; }).join("")}</div>`;
    const body = `${lsHead(t, true)}
      <div class="cmp-bar" data-part="compare-bar"><span>${ic("git-compare")}<b>Comparing ${ids.length} cars</b> on the same page</span><button class="v2-sw" data-sw data-cmp-diff aria-label="Only differences"></button><small>Only differences</small><button class="v2-btn sm" data-go="P3">${ic("arrow-left")}Back to results</button></div>
      <div class="cmp" style="--n:${ids.length}" data-part="grid">${head}${rows}</div>`;
    return callTask(t, 1, "P3b", { secs: "05:30", cur: "Comparing", wide: true, prev: "P3", title: `Compare with ${fn}`, desc: "The ticked cars in columns, the same sections as the car page. The best value in each row is marked; the grid scrolls as one.",
      body, hint: "Exit: cars picked to drive",
      buttons: [["Back to the results", "P3", "", "arrow-left"], ["Customer wants to pay a deposit", "P7d", "", "wallet", false, `data-car="${ids[0]}" data-needs=".cmp-car .v2-chip.on" title="Pick a car first"`], ["Nothing fits: alert on new arrivals, call back", "P9", "", "bell"], ["Book TD for the picked cars", "P4", "primary", "arrow-right", true]],
      cards: [["Say this", "message-square", `<p>&ldquo;The ${carShort(ids[0])} costs less a ${MK.per === "/week" ? "week" : "month"}; the ${carShort(ids[1])} has more room. Which matters more to you?&rdquo;</p>`]] });
  },

  // TD type per car: the mix decides the slot steps
  P4: (t) => {
    const vtd = t === "vtd", p = PEOPLE[t];
    const cars = vtd ? [["c1", "hub", "BK-88191"], ["c3", "hub", "BK-88192"], ["c2", "video", "BK-88190"], ["c4", "video", "BK-88193"]] : [[p.car, "hub", p.id]];
    const rowsHtml = cars.map(([cid, type, oid], i) => {
      const c = PCARS[cid], only = vtd && cid === "c2";
      return `<div class="td-row" ${i === 0 ? `data-part="td-rows"` : ""}><span class="ph" style="background:${c.color}">${ic("car")}</span>
        <div class="mid"><b>${c.title}</b><small>Order ${oid}${vtd ? " (new)" : ""} &middot; appointment ${c.appt}${only ? ` &middot; <span class="v2-warn-txt">${MK.videoOnly}</span>` : ""}</small></div>
        <div class="v2-seg2"><button class="${type === "hub" ? "on" : ""}" data-pick="tdt-${cid}" ${only ? "disabled" : ""}>${ic("store")}Hub TD</button><button class="${type === "video" ? "on" : ""}" data-pick="tdt-${cid}">${ic("video")}Video TD</button></div></div>`;
    }).join("");
    return callTask(t, 2, "P4", { secs: "06:20", title: "Hub or video, for each car", desc: vtd ? "4 orders were created from the cars of interest. Pick the TD type car by car." : `One car, on order ${p.id}.`,
      body: `<div class="v2-card">${rowsHtml}</div>${payTrade(t)}
        <div class="v2-note" data-part="next-steps">${ic("route")}<span>${vtd ? "<b>2 for a hub TD, 2 for a video TD.</b> Next comes the hub slot, then the video slot." : "<b>All cars for a hub TD.</b> One slot step next."} If every car had the same type, there would be a single slot step.</span></div>`,
      hint: "Exit: a TD type for every car",
      buttons: [["Call back later", "P9", "", "phone-forwarded"], ["Next: hub slot", "P5", "primary", "arrow-right", true]],
      cards: [["Tip", "lightbulb", `<p>${vtd ? "Cars at another hub or interstate can only be shown on video." : "A car at this hub can also be shown on video if the customer prefers."}</p>`]] });
  },

  P5: (t) => {
    const vtd = t === "vtd", p = PEOPLE[t];
    const cars = vtd ? ["c1", "c3"] : [p.car];
    return callTask(t, 3, "P5", { secs: "08:05", title: `Hub test drive: ${cars.length === 1 ? "1 car" : `${cars.length} cars, one visit`}`, desc: `Slots at the ${MK.hubFull} for ${cars.map(cid => carShort(cid)).join(" and ")}. Shown because ${cars.length === 1 ? "this car is" : "these cars are"} for a hub TD.`,
      body: `<div class="v2-card">
          ${row("Cars", `<div class="v2-chips">${cars.map(cid => `<span class="v2-tag">${ic("car")}${PCARS[cid].title}</span>`).join("")}</div>`, "hub-cars")}
          ${row("Where", `<b class="v2-b">${MK.hubFull}</b>`)}
          ${row("Day", chips("dday", ["Today", "Thu 8 Oct", "Fri 9 Oct", "Sat 10 Oct"], [vtd ? "Sat 10 Oct" : "Today"]), "day")}
          <div style="margin-top:8px;">${slotGrid(vtd ? "10:00 AM" : "2:30 PM")}</div>
          <p class="v2-small">A slot shows as free only when an SA and every car are free together. Today this comes from the slot planner; the target is the central Appointment Service.</p>
        </div>`,
      hint: vtd ? "Exit: hub slot picked, video slot next" : "Exit: hub slot picked",
      buttons: [["No slot works: call back", "P9", "", "phone-forwarded"], [vtd ? "Next: video slot" : "Next: confirm", vtd ? "P6" : "P7", "primary", "arrow-right", true]] });
  },

  P6: (t) => {
    const cars = ["c2", "c4"];
    return callTask(t, 3, "P6", { secs: "09:30", title: "Video test drive: 2 cars, one call", desc: `Slots for ${cars.map(cid => carShort(cid)).join(" and ")} on video. Shown because these cars are for a video TD.`,
      body: `<div class="v2-card">
          ${row("Cars", `<div class="v2-chips">${cars.map(cid => `<span class="v2-tag">${ic("video")}${PCARS[cid].title}</span>`).join("")}</div>`, "video-cars")}
          ${row("Where", `<b class="v2-b">Video call, link by WhatsApp</b>`)}
          ${row("Day", chips("dday", ["Today", "Thu 8 Oct", "Fri 9 Oct", "Sat 10 Oct"], ["Today"]), "day")}
          <div style="margin-top:8px;">${slotGrid("3:00 PM")}</div>
          <p class="v2-small">A slot shows as free only when a video operator is free and both cars can be on camera.</p>
        </div>`,
      hint: "Exit: video slot picked",
      buttons: [["No slot works: call back", "P9", "", "phone-forwarded"], ["Next: confirm", "P7", "primary", "arrow-right", true]] });
  },

  P7: (t) => {
    const vtd = t === "vtd", p = PEOPLE[t];
    const card = (icon, type, when, where, cars) => `<div class="bk-card"><span class="ic">${ic(icon)}</span><div class="mid"><b>${type} &middot; ${when}</b><small>${where}</small>
      <div class="v2-chips" style="margin-top:6px;">${cars.map(([cid, oid]) => `<span class="v2-tag">${PCARS[cid].title} &middot; ${oid}</span>`).join("")}</div></div></div>`;
    const cards = vtd
      ? card("store", "Hub TD", "Sat 10 Oct, 10:00 AM", MK.hubFull, [["c1", "BK-88191"], ["c3", "BK-88192"]]) + card("video", "Video TD", "Today, 3:00 PM", "Video call, link by WhatsApp", [["c2", "BK-88190"], ["c4", "BK-88193"]])
      : card("store", "Hub TD", "Today, 2:30 PM", MK.hubFull, [[p.car, p.id]]);
    return callTask(t, 4, "P7", { secs: "10:15", title: vtd ? "Read back both bookings" : "Read back the booking", desc: "Booking confirms on WhatsApp and SMS, sends any video link, and closes this task.",
      body: `<div data-part="bookings">${cards}</div>`,
      hint: "Exit: booked, task closed",
      buttons: [["Change a slot", vtd ? "P6" : "P5", "", "calendar"], [vtd ? "Book both and close the task" : "Book and close the task", "P8", "primary", "calendar-check"]] });
  },

  // deposit instead of a TD: one page, three sub-steps on a numbered DLS Stepper (depState, above). 1 the delivery
  // details; 2 the deposit, by a payment link or confirmed by hand from the receipt; 3 reserve the car, with the
  // order's payments and its price breakup. mountDeposit (piston.js) changes the state and draws the page again
  P7d: (t) => {
    const p = PEOPLE[t], fn = first(t), cid = PICKED.car || p.car, c = PCARS[cid];
    const order = cid === p.car ? p.id : "BK-88219", st = depState(t, cid), d = depDue(cid), paid = depPaid(st, d);
    const au = CTX.market === "au", ccy = au ? "AUD" : "AED";
    const stepper = TU.stepper(DEP_STEPS.map((label, i) => {
      const done = i < st.step || (i === 2 && paid && st.status === "Reserved");
      return { label, number: i + 1, status: done ? "completed" : i === st.step ? "active" : "default",
        description: done ? [DEP_MODES.find(([k]) => k === st.mode)[1], `${money(paid)} paid`, "Reserved"][i] : "",
        attrs: i !== st.step && i <= st.max ? `data-dep-goto="${i}" role="button" tabindex="0"` : "" };
    }), `data-dep-steps`);
    // 1 · the delivery details, saved on the order
    const delivery = TU.sectionCard({ title: "Delivery details", subtitle: "Saved on the order.", attrs: `data-part="delivery"`, items: [
      TU.dropdown({ id: "dp-mode", label: "Delivery mode", options: DEP_MODES, value: st.mode, required: true, attrs: `data-dep-f="mode" data-part="mode"` }),
      TU.textInput({ label: "Street address", value: st.street, id: "dp-street", hint: au ? "The customer's address. It decides the state-wise price, also for pick-up." : "The customer's address, for the documents and any home delivery.", attrs: `data-dep-f="street"` }),
      `<div class="tu-row2">${TU.textInput({ label: MK.area, value: st.area, id: "dp-area", attrs: `data-dep-f="area"` })}${TU.dropdown({ id: "dp-state", label: au ? "State" : "Emirate", options: DEP_STATES[CTX.market], value: st.state, required: true, attrs: `data-dep-f="state"` })}</div>`] });
    // 2 · the deposit: a payment link, or a payment confirmed by hand from its receipt
    const sent = st.sent.length > 0;
    const link = TU.sectionCard({ title: "Send the deposit link", subtitle: "A secure payment link for the deposit.", attrs: `data-part="send"`,
      badge: sent ? { label: "Sent", variant: "success" } : { label: "Not sent", variant: "neutral" }, items: [
        TU.dropdown({ id: "dp-pay", label: "Payment mode", options: PAY_MODES, value: st.pay, placeholder: "Select payment mode", required: true, attrs: `data-dep-f="pay" data-part="pay-mode"` }),
        `<div class="tu-chips" data-part="channels">${[["whatsapp", "whatsapp", "WhatsApp"], ["email", "email-envelope-outline", "Email"], ["sms", "bubble-text-message-chat-outline", "SMS"]]
          .map(([k, i, l]) => TU.chip(l, { leadingIcon: i, active: st.sent.includes(k), green: true, trailing: `${tui("check-outline", "xs")}Sent`, attrs: `data-dep="send" data-v="${k}"${st.pay ? "" : " disabled"}` })).join("")}</div>`] });
    // the bank account, always on show for a transfer: the order ID is the reference, the least deposit the amount
    const copy = (what) => ({ icon: "copy", ariaLabel: `Copy the ${what}`, attrs: "data-copy" });
    const bank = TU.paymentDetails([...MK.bank, ["Reference", order], ["Amount", money(d.min)]].map(([label, value]) => ({ label, value, valueAction: copy(label.toLowerCase()) })),
      { heading: "Account details", showShadow: false, attrs: `data-part="bank"` });
    const manual = st.via === "link"
      ? [bank, TU.badge(`Paid by link: ${money(paid)}, ${DEP_TXN}`, { variant: "success", size: "s", icon: "check-outline" })]
      : [bank, TU.textInput({ label: `Receipt amount (${ccy})`, value: st.amount, id: "dp-amount", hint: depHint(d), error: depErr(st, d), attrs: `data-dep-f="amount" inputmode="numeric" data-part="receipt-amount"` }),
        TU.fileUploadCard({ title: "Payment receipt", description: st.receipt ? `payment-receipt.png &middot; 240 KB &middot; uploaded just now` : "JPG, PNG or PDF, up to 5 MB", uploaded: st.receipt, previewLabel: "PNG",
          badge: st.receipt ? TU.badge("Saved to Documents", { variant: "success", size: "s", icon: "check-outline" }) : "",
          cta: st.receipt ? TU.link("Replace", { attrs: `data-dep="receipt"` }) : TU.link("Use a sample", { attrs: `data-dep="receipt"` }), attrs: `data-part="receipt"`, buttonAttrs: `data-dep-upload` })];
    const confirm = TU.sectionCard({ title: "Manual payment confirmation", subtitle: `Amount due: ${money(d.total)}. For a bank transfer, share the account details, then enter the amount paid and attach the receipt.`, attrs: `data-part="confirm"`,
      badge: { label: paid ? (st.via === "link" ? "Paid by link" : "Receipt recorded") : "Awaiting payment", variant: paid ? "success" : "warning", attrs: `data-dep-badge` }, items: [
        `<div class="tu-btns">${TU.button("Refresh payment status", { variant: "secondary", size: "small", icon: "arrow-refresh-renew-outline", attrs: `data-dep="refresh" data-part="refresh"` })}${st.checked && !paid ? `<small class="dep-note">${sent ? "Nothing paid by link yet" : "No link sent yet"}</small>` : ""}</div>`, ...manual] });
    // 3 · reserve: the car's status, the order's payments and its price breakup
    const status = TU.sectionCard({ title: "Car status", subtitle: "Reserved takes the car off the website and holds it for the customer.", attrs: `data-part="status"`, items: [
      TU.carContext({ title: c.title, subtitle: `Order ID: ${order}`, color: c.color, right: TU.badge(st.status, { variant: st.status === "Reserved" ? "information" : "success", attrs: `data-part="car"` }) }),
      TU.dropdown({ id: "dp-status", label: "Status", options: ["Available", "Reserved"], value: st.status, required: true, attrs: "data-dep-f=\"status\"" })] });
    const payRow = st.via === "link"
      ? { type: "DEPOSIT", source: "Payment link", ref: order, txn: `Transaction ID ${DEP_TXN}`, amount: money(paid), paid: "Just now", by: "Customer", status: { label: "Paid", variant: "success" } }
      : { type: "DEPOSIT", source: "Bank transfer", ref: order, txn: "Receipt on the order", amount: money(paid), paid: "Just now", by: "Agent", status: { label: "Paid", variant: "success" } };
    const payments = TU.sectionCard({ title: "Payment transactions", framed: false, attrs: `data-part="payments"`, items: [paid
      ? TU.dataTable({ columns: [{ key: "type", label: "Payment type", subTextKey: "source" }, { key: "ref", label: "Reference", subTextKey: "txn" }, { key: "amount", label: "Amount", align: "right" },
          { key: "paid", label: "Paid", subTextKey: "by" }, { key: "status", label: "Status", isBadge: true }], rows: [payRow] })
      : TU.noData({ title: "No payment data available" })] });
    const breakup = TU.sectionCard({ title: "Payment breakup", framed: false, attrs: `data-part="breakup"`, items: [priceBreakup(cid, paid)] });
    const panes = [delivery, link + confirm, status + payments + breakup];
    const nav = `<div class="tu-btns">${st.step ? TU.button("Back", { variant: "tertiary", size: "medium", icon: "arrow-left-outline", attrs: `data-dep="back"` }) : ""}<span class="sp"></span>${st.step < 2
      ? TU.button(st.step ? "Continue to reserve" : "Continue to the deposit", { variant: "primary", size: "medium", iconAfter: "arrow-right-outline", attrs: `data-dep="next"${depCanNext(st, d) ? "" : " disabled"}` }) : ""}</div>`;
    const ready = paid && st.status === "Reserved";
    return callTask(t, 2, "P7d", { dls: true, secs: "07:45", steps: DEPOSIT_STEPS, cur: ["Delivery details", paid ? "Deposit paid" : "Awaiting payment", ready ? "Ready to complete" : "Reserve the car"][st.step], prev: "P2",
      title: `Take a deposit for the ${carShort(cid)}`, desc: `${fn} wants the ${c.title} now, no test drive (order ${order}).`,
      right: TU.badge(paid ? `${money(paid)} paid` : `Min. ${money(d.min)} deposit`, { variant: paid ? "success" : "warning", icon: "wallet-3-outline", attrs: `data-part="amount"` }),
      body: `<div class="tu-stack"><div class="tu-sec framed sa-steps" data-part="dep-steps">${stepper}</div>${panes[st.step]}${nav}</div>`,
      hint: [st.mode && st.state ? "Check the address, then continue" : "Pick the delivery mode and the state", paid ? "Deposit paid: continue to reserve" : "Send the link, or record the receipt", ready ? "Deposit recorded, car reserved" : "Set the car to Reserved"][st.step],
      buttons: [["Book a TD instead", "P4", "", "calendar"], ["Not paid yet: call back", "P9", "", "phone-forwarded"], ["Complete: car reserved", "N3", "primary", "check", false, `data-dep-done${st.step === 2 && ready ? "" : " disabled"}`]],
      cards: [["Say this", "message-square", `<p>&ldquo;I've sent you a secure link for the deposit. Once it's paid, I'll reserve the ${carShort(cid)} for you straight away.&rdquo;</p>`],
        ["Check", "list-checks", `<p>Paying by bank transfer? The reference must be ${order}, and the amount and reference on the receipt must match before you record it.</p>`]] });
  },

  // finance pre-approval: from any call step while the payment mode is finance or an own loan. Skippable; Skip or Done
  // goes back to the step it came from, which keeps its stage. Result, the credit score, then the questions
  P7f: (t) => {
    const p = PEOPLE[t], fn = first(t), f = finOf(t), r = PREQ.run[t], mode = payMode(t);
    const from = PRE_STAGE[PICKED.from] ? PICKED.from : "P2", [idx, back, steps] = PRE_STAGE[from];
    const ran = !!(f.amount || f.rate);
    const [fName, ...rest] = p.name.split(" ");
    const amount = t === "vtd" && from === "P2" ? 0 : PCARS[PICKED.car || p.car].price;
    const tok = (v) => String(v ?? "").replace("{name}", p.name).replace("{first}", fName).replace("{last}", rest.join(" ")).replace("{email}", p.email).replace("{amount}", amount);
    const tile = (k, label, v, part) => `<div class="pa-tile"${part ? ` data-part="${part}"` : ""}><small>${label}</small><b data-pa="${k}">${v}</b></div>`;
    const sec = (part, title, sub, html) => `<details class="pa-sec" open data-part="${part}"><summary>${ic("chevron-down")}<span><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span></summary>${html}</details>`;
    const result = sec("result", "Result", "", `<div class="pa-tiles">${tile("status", "Status", ran ? f.status : "Not completed")}${tile("cohort", "Cohort", ran ? PREQ.cohort : "&mdash;")}${tile("score", MK.credit, ran ? r.score : "&mdash;")}${tile("expires", "Expires", ran ? f.until : "&mdash;")}</div>
      <div class="pa-out" data-pa-out${ran ? "" : " hidden"}>${ic("badge-check")}<span>${ran ? preOut(f) : ""}</span></div>`);
    const credit = sec("credit", "Credit score", "The bureau matches on identity, not on the application. Fetch it again when a detail was taken down wrong, or the score has aged.",
      `<div class="pa-tiles">${tile("score", MK.credit, ran ? r.score : "&mdash;")}${tile("cohort", "Cohort", ran ? PREQ.cohort : "&mdash;")}${tile("fetched", "Last fetched", ran ? f.when.split(",")[0].replace(/^j/, "J") : "Never")}${tile("bureau", "Bureau", PREQ.bureau)}</div>
      <div class="pa-form">${PREQ.idFields.map(it => paItem(it, tok)).join("")}</div>
      <div class="pa-act" data-part="fetch"><button class="v2-btn${ran ? "" : " primary"}" data-pa-fetch>${ic("gauge")}<span>${ran ? "Fetch it again" : "Fetch the credit score"}</span></button><small>${PREQ.fetchNote}</small></div>`);
    const questions = sec("questions", "Pre-approval questions", "The questions as the customer is asked them.",
      `<div class="pa-modes" data-part="mode"><div class="v2-seg2"><button class="on" data-pa-mode="partial">${ic("zap")}Partial &middot; on the fly</button><button data-pa-mode="full">${ic("list-checks")}Full</button></div></div>
      <p class="pa-mnote" data-pa-show="partial">A partial returns an <b>interest rate range</b> and no amount, the same as the car listing page. A few more answers give the amount they can borrow.</p>
      <p class="pa-mnote" data-pa-show="full" hidden>The full set returns the <b>amount they can borrow</b> as well as the rate range.</p>
      <div class="pa-form" data-pa-show="partial" data-part="partial">${PREQ.partial.map(it => paItem(it, tok)).join("")}<small class="pa-hint">The answers an agent can take on a call, the same ones the car listing page asks. Enough for a cohort and a rate range; the amount needs the full set.</small></div>
      <div class="pa-form" data-pa-show="full" hidden data-part="full">${PREQ.full.map(it => paItem(it, tok)).join("")}</div>
      <div class="pa-act" data-part="run"><button class="v2-btn primary" data-pa-run>${ic("play")}<span>${ran ? "Run it again" : "Run pre-approval"}</span></button><small data-pa-gate></small></div>`);
    const own = mode === "own";
    return callTask(t, idx, "P7f", { secs: "06:10", steps, cur: "Pre-approval open", wide: true, prev: from, title: "Finance pre-approval",
      desc: `${own ? `${fn} has their own loan lined up: the same answers let CARS24 offer a rate to beat it.` : ran ? `${fn} was pre-approved ${f.when}. Run it again only if something changed.` : `Payment mode: ${payLabel(mode)}. Fetch the credit score, then the questions.`} Skippable: it goes back to ${back} after.`,
      right: `<span class="v2-pill ${ran ? "green" : "grey"}" data-pa-status data-part="status">${ran ? f.status : "Not run yet"}</span>`,
      body: result + credit + questions,
      hint: `<span data-pa-hint>${ran ? `${f.status} ${f.when}` : "Skippable: Skip goes back without one"}</span>`,
      buttons: [["Send the pre-approval link instead", from, "", "send"], [`<span><span data-pa-next>${ran ? "Done" : "Skip"}</span>: back to ${back}</span>`, from, "primary", "arrow-right", true]],
      cards: [["Say this", "message-square", `<p>${own ? `&ldquo;Let's see if we can beat your lender. It's a soft check, so your credit score isn't affected.&rdquo;` : `&ldquo;It takes two minutes and it's a soft check, so your credit score isn't affected. Can I ask a few questions?&rdquo;`}</p>`],
        ["Tip", "lightbulb", `<p>Partial first: a rate range on the fly. Go Full when ${fn} wants to know how much they can borrow.</p>`]] });
  },

  P8: (t) => {
    const rows = [
      ["booked", "Fatima Al Suwaidi", "BK-88213", "Today, 2:30 PM", "Nissan Altima SV", "Hub", [1, 0, 1, 1], ["Raise prep", "wrench"]],
      ["vtd", "Khalid Al Jaberi", "BK-88190", "Today, 3:00 PM", "Toyota Camry GLE", "Virtual", [2, 1, 1, 1], ["Open video room", "video"]],
      ["", "Maryam Rashidi", "BK-88177", "Today, 4:15 PM", "Hyundai Tucson", "Hub", [0, 1, 1, 1], ["Resend DL link", "send"]],
      ["", "Noora Al Shamsi", "BK-88102", "Tomorrow, 2:00 PM", "Hyundai Tucson", "Hub", [0, 0, 0, 0], ["Assign SA", "user-check"]],
    ];
    const cell = (v, icon) => v === 2 ? `<span class="y" title="Not needed">${ic("minus")}</span>` : `<span class="${v ? "y" : "n"}">${ic(v ? "check" : icon)}</span>`;
    return page({ who: "receptionist", active: "testdrives", crumb: crumbOf("Test Drives", "Upcoming"), title: "Test Drives", sub: "Upcoming visits at Al Quoz",
      actions: `<button class="v2-btn primary" data-go="I1" data-part="open">${ic("door-open")}Open today's arrivals</button>`,
      extra: { top: `<div class="v2-note">${ic("sparkles")}<span><b>Readiness is the exit check for Plan.</b> Each amber square is a task for someone: the customer (DL), the Yardie (car prepped and parked in the yard), the receptionist (SA) or the system (reminder).</span></div>` },
      tabs: [["Today &middot; 6"], ["Upcoming &middot; 14", true], ["Hub &middot; 11"], ["Virtual &middot; 3"]],
      table: table(["Customer", "Slot", "Car", "Type", "DL &middot; Car &middot; SA &middot; Reminder", ""], rows.map(([trk, nm, id, slot, car, type, r, [act, aic]]) => ({ hl: trk === t,
        cells: [cust(nm, id), slot, car, pill("grey", type), `<div class="v2-ready" ${trk === t ? `data-part="readiness"` : ""}>${cell(r[0], "file-text")}${cell(r[1], "wrench")}${cell(r[2], "user-x")}${cell(r[3], "bell")}</div>`, `<button class="v2-btn sm" ${trk === t ? `data-part="row-action"` : ""}>${ic(aic)}${act}</button>`] })), "table") });
  },

  // the TD reminder call: confirm, reschedule or cancel on one page
  P8r: (t) => {
    const st = tdrState(t), p = PEOPLE[t], fn = first(t), tds = tdrToday(t), video = t === "vtd", cc = PSTAFF.cc.name.split(" ")[0];
    const chipRow = (key, opts, on) => `<div class="tu-chips">${opts.map(v => TU.chip(v, { active: on === v, attrs: `data-tdr="${key}" data-v="${v}"` })).join("")}</div>`;
    const field = (label, html) => `<div class="tdr-f"><span class="sa-k">${label}</span>${html}</div>`;
    const which = tds.length > 1 ? field("Which test drives", `<div class="tu-list">${tds.map(o => TU.checkbox(`${carShort(o.car)} &middot; ${o.slot}`, { checked: st.tds.includes(o.id), value: o.id, attrs: `data-tdr="tds" data-v="${o.id}"` })).join("")}</div>`) : "";
    const today = TU.sectionCard({ title: tds.length > 1 ? `Today's ${tds.length} test drives` : "Today's test drive", framed: false, attrs: `data-part="today"`,
      items: tds.map(o => TU.carContext({ title: PCARS[o.car].title, subtitle: `${o.id} &middot; ${video ? "video TD" : MK.hub}`, color: PCARS[o.car].color, right: TU.badge(`Today, ${o.slot}`, { variant: "information" }) })) });
    const outcome = TU.sectionCard({ title: "What did they say?", attrs: `data-part="outcome"`, items: [TU.choiceTiles("tdr-out", [
      { value: "confirm", label: "Coming", sub: "Confirm, note their interest", icon: "check-badge-outline" },
      { value: "resched", label: "Reschedule", sub: "Pick another slot", icon: "calendar-line" },
      { value: "cancel", label: "Cancel", sub: "Record the reason", icon: "close-line" }], st.out, 3)] });
    const panels = {
      confirm: () => TU.sectionCard({ title: "Coming today", subtitle: "Their interest goes to the SA before they arrive", attrs: `data-part="answer"`, items: [
        field("Interest", chipRow("interest", ["Ready to buy today", "Comparing cars", "Just exploring"], st.interest)),
        field(video ? "Joining" : "Arriving", chipRow("arrive", ["On time", "About 15 min late", "About 30 min late"], st.arrive)),
        field("Paying by", chipRow("pay", PAY_MODES.map(([, l]) => l), payLabel(st.pay))),
        `<div class="tu-list">${TU.checkbox("Bringing a car to trade in", { checked: st.trade, attrs: `data-tdr="trade"` })}</div>`,
        field("Send the confirmation", `<div class="tu-chips">${[["whatsapp", "WhatsApp"], ["bubble-text-message-chat-outline", "SMS"], ["email-envelope-outline", "Email"]].map(([i, l]) => TU.chip(l, { leadingIcon: i, green: true, active: st.sent.includes(l), trailing: tui("check-outline", "xs"), attrs: `data-tdr="sent" data-v="${l}"` })).join("")}</div>`)] }),
      resched: () => TU.sectionCard({ title: "Another slot", subtitle: video ? "A new video slot" : `Same hub; the SA and the car move with it`, attrs: `data-part="answer"`, items: [which,
        field("Day", TU.dateSlots(`data-tdr="day"`, TDR_DAYS.map(([value, label, sub]) => ({ value, label, sub })), st.day)),
        st.day ? field("Time", TU.timeSlots(`data-tdr="time"`, tdrTimes(st.day), st.time)) : "",
        field("Why", chipRow("rReason", ["Running late", "Not free today", "Not well", "Something else"], st.rReason))].filter(Boolean) }),
      cancel: () => TU.sectionCard({ title: "Cancel", subtitle: "The car goes back on sale", attrs: `data-part="answer"`, items: [which,
        field("Why", TU.choiceTiles("tdr-why", ["Bought elsewhere", "Changed their mind", "Price", "Finance", "Car not right", "Something else"].map(v => ({ value: v, label: v })), st.cReason, 3)),
        TU.textInput({ label: "Note", value: st.note, placeholder: "Anything the team should know", id: "tdr-note", attrs: "data-tdr-note" }),
        `<div class="tu-list">${TU.checkbox("Alert them about similar cars", { checked: st.alerts, attrs: `data-tdr="alerts"` })}</div>`,
        `<div class="tu-btns">${TU.link("Offer another slot instead", { icon: "calendar-line", attrs: `data-choice="tdr-out" data-value="resched"` })}</div>`].filter(Boolean) }),
    };
    const o = TDR_OUT[st.out], ok = tdrOk(st);
    const hint = !st.out ? "Pick what they said" : ok ? { confirm: "Ready to confirm", resched: "Ready to reschedule", cancel: "Ready to cancel" }[st.out] : st.out === "confirm" ? "Note their interest" : st.out === "resched" ? "Pick a day and a time" : "Pick a reason";
    return callTask(t, 5, "P8r", { dls: true, wide: true, secs: "01:20", steps: TDR_STEPS, cur: "Calling now", prev: "P8", crumb: crumbOf("Tasks", "TD reminder call", `${p.name} - TK-6188`),
      title: "Today's TD reminder", desc: `${fn} ${video ? "has a video TD" : `has ${tds.length > 1 ? `${tds.length} test drives` : "a test drive"} at ${MK.hub}`} today. Remind them, then record what they said.`,
      right: TU.badge(o ? o[0] : "Not confirmed yet", { variant: o ? o[1] : "neutral", attrs: `data-part="status"` }),
      body: `<div class="tu-stack">${today}${outcome}${st.out ? panels[st.out]() : ""}</div>`, hint: `<span>${hint}</span>`,
      buttons: [["No answer: call back later", "P9", "", "phone-forwarded"], [o ? o[2] : "Pick what they said", o ? o[3] : null, "primary", o ? o[4] : "arrow-right", false, ok ? "" : "disabled"]],
      cards: [["Say this", "message-square", `<p>&ldquo;Hi ${fn}, it's ${cc} from CARS24. Just checking you're still good for ${video ? "your video test drive" : "your test drive"} today at ${tds[0].slot}?&rdquo;</p>`],
        ["If they can't make it", "lightbulb", `<p>Offer another slot before a cancel. A cancelled car goes back on sale.</p>`]] });
  },

  P9: (t) => {
    const p = PEOPLE[t];
    const rows = [[p.name, "callbacks", "Busy, call after work", "Today, 5:30 PM", "1 of 3", true, "Orders and interest"], ["Hamad Al Ketbi", "callbacks", "No answer", "Today, 4:00 PM", "2 of 3", false, "Orders and interest"],
      ["Sana Malik", "callbacks", "Call after payday", "Tomorrow, 10:00 AM", "2 of 3", false, "Discovery"], ["Maryam Rashidi", "missed", "Missed the 11:00 AM TD", "Today, 1:00 PM", "0 of 3", false, "Hub slot"]];
    return page({ who: "cc", active: "tasks", crumb: crumbOf("Tasks", "TD booking call", "Callbacks"), title: "TD booking call", sub: `Lead &middot; ${PSTAFF.cc.name}'s callbacks`,
      filterTabs: [["All &middot; 44", "all"], ["Queue &middot; 12", "queue"], ["Callbacks &middot; 3", "callbacks", true], ["Closed today &middot; 27", "closed"], ["Today missed TD &middot; 2", "missed"]],
      table: table(["Lead", "Why", "Callback", "Attempts", "Resumes at"], rows.map(([nm, cat, why, when, att, hl, step]) => ({ hl, cat, hide: cat !== "callbacks", cells: [cust(nm), why, when, pill(att.startsWith("2") ? "amber" : "grey", att), `<span ${hl ? `data-part="resume"` : ""}>${step}</span>`] })), "table"),
      extra: { bottom: `<div class="v2-card" style="margin-top:12px;"><div class="v2-ch" style="margin-bottom:6px;"><div><h3>Call ${first(t)} back</h3><p>The task resumes where the last call stopped. After 3 attempts it closes as dropped.</p></div></div>
          ${row("Move the callback", chips("cbk", ["In 2 hours", "This evening", "Tomorrow morning", "Pick a time"], ["This evening"]), "reschedule")}
          <div class="v2-btnrow"><button class="v2-btn primary" data-go="P2" data-part="call-now">${ic("phone")}Call now</button><button class="v2-btn">${ic("phone-missed")}No answer: try later</button><button class="v2-btn" data-go="N7">${ic("circle-x")}Not interested</button></div></div>` } });
  },

  // ------------------------------------------------------------ I · Introduce: welcome and check-in, one gesture
  I1: (t) => {
    const p = PEOPLE[t];
    if (!isHub(t)) {
      return vtdVisit({ id: "I1", title: `Welcome ${first(t)} and check in`, desc: "Joined 1 min before the 3:00 PM slot. Admit, welcome on camera, then ask for the code sent to the booked mobile. One gesture, no separate arrival.",
        body: `<div class="v2-card" data-part="waiting"><div class="v2-kvs">${kv("Car", PCARS[p.car].title)}${kv("Booked via", VISIT[t].src)}${kv("Language", p.language)}${kv("Car on camera", "Studio 1, helper ready")}</div></div>
          <div class="v2-card" data-part="otp"><div class="v2-otp-wrap"><div class="v2-otp">${"284611".split("").map(d => `<span>${d}</span>`).join("")}</div><button class="v2-btn" data-otp-verify>${ic("shield-check")}Verify OTP</button><span class="v2-ok" hidden>${ic("circle-check")}Verified &middot; ${p.phone}</span></div></div>
          <div>${toggle(true, "Recording consent", `${first(t)} agrees to record this call for AI notes and service quality. Saying no doesn't stop the call.`, "consent")}</div>`,
        footer: foot(t, "I1", "Exit: OTP verified, recording answered", [["Check in and start car finding", "T2", "primary", "arrow-right", true]]) });
    }
    const walk = t === "walkin", qr = CTX.mode === "qr", tk = TOKEN[t];
    // the Today list: Check in is the row action, there is no Mark arrived
    const checkBtn = (focus) => `<button class="v2-btn ${focus ? "primary" : ""} sm" ${focus ? `data-open-flow="ci" data-part="check-in"` : ""}>${ic("log-in")}Check in</button>${focus && DISPO_AT("I1") ? dispoIcon(t) : ""}`;
    // a no-show or a rebook is recorded from the row: Add disposition, as an icon next to Check in
    const dispoIcon = (tr) => `<button type="button" class="v2-btn sm df-ib" data-dispo-open="${tr}" data-dispo-step="I1" data-part="dispo" title="Add disposition" aria-label="Add disposition">${ic("phone")}</button>`;
    const status = qr
      ? (walk ? `<span class="v2-pill violet" data-on-submitted="Checked in" data-cls-submitted="violet>green">Checking in by QR</span>`
              : `<span class="v2-pill amber" data-on-scanned="Checking in by QR" data-cls-scanned="amber>violet" data-on-submitted="Checked in" data-cls-submitted="amber>green violet>green">Expected</span>`)
      : pill("amber", "Expected");
    const tokenCell = `<span class="v2-tok" ${qr ? `data-on-submitted="${tk.no}"` : ""}>&mdash;</span>`;
    const rows = [
      ["", "Hamdan Saeed", "Walk-in", "1:10 PM", "Kia Sportage", "Faisal Noor", `<span class="v2-tok">W-09</span>`, pill("green", "TD conducted"), ""],
      ["", "Aisha Al Mazrouei", "050 774 2210", "11:00 AM", "Nissan Altima SV", "Layla Ahmed", `<span class="v2-tok">B-03</span>`, pill("green", "Token paid"), ""],
      ["", "Khalid Al Jaberi", "055 987 1230", "3:00 PM", "Toyota Camry GLE", "Sara Ibrahim", "&mdash;", pill("violet", "Video"), `<button class="v2-btn sm">${ic("video")}Open video room</button>`],
      ["", "Maryam Rashidi", "052 445 9981", "4:15 PM", "Hyundai Tucson", "Layla Ahmed", "&mdash;", pill("amber", "Expected"), checkBtn(false)],
    ];
    rows.unshift(walk
      ? ["walkin", qr ? `<span data-on-you="${p.name}">New walk-in</span>` : "New walk-in", qr ? `<span data-on-verified="${p.phone}">Scanned the seat QR</span>` : "At the desk", "Now", "Chosen with the SA", qr ? `<span data-on-submitted="${PDAS[0].name}">Not assigned</span>` : "Not assigned", tokenCell, qr ? status : pill("violet", "Checking in"), qr ? "" : `<button class="v2-btn primary sm" data-open-flow="ci" data-part="check-in">${ic("log-in")}Check in</button>${DISPO_AT("I1") ? dispoIcon(t) : ""}`]
      : ["booked", "Fatima Al Suwaidi", "050 123 4567", "2:30 PM", "Nissan Altima SV", "Omar Hassan", tokenCell, status, qr ? "" : checkBtn(true)]);
    const purposes = ["Buy or test drive", "Drop off a car", "Pick up a car", "Service", "Sell my car", "Something else"];
    const [fName, ...lName] = p.name.split(" ");
    const tel = p.phone.replace(/^0/, ""), post = (VISIT[t].area.match(/\d{4}/) || [VISIT[t].area])[0];
    const req = (l) => `${l} <i class="v2-req">*</i>`;
    const field = (label, val, id, part) => `<div class="v2-field"${part ? ` data-part="${part}"` : ""}><label for="${id}">${req(label)}</label><input class="v2-input" id="${id}" value="${val}" placeholder="${label}"></div>`;
    // by staff: the same form the seat QR opens, filled with the customer. First the mobile, the purpose and the OTP;
    // then Existing order? Yes finds today's order and checks it in at once; No opens the basic details form
    const modal = `<div class="v2-dim" data-flow-dim></div>
      <div class="v2-modal" data-flow="ci" data-flow-step="details" data-part="details">
        <div class="v2-mh"><div><h4>${walk ? "Check in a walk-in" : "Check in"}</h4><p>Step 1 of 2 &middot; the mobile, why they're here, and the OTP. The same form the seat QR opens.</p></div><span class="v2-ib box x" data-close-flow>${ic("x")}</span></div>
        <div class="v2-mb">
          <div class="v2-field"><label for="ci-mb">${req("Mobile number")}</label><div class="v2-tel"><span>${MK.dial}</span><input class="v2-input" id="ci-mb" value="${tel}"></div></div>
          <div class="v2-field" data-part="purpose"><label>Purpose of visit</label>${chips("purpose", purposes, ["Buy or test drive"])}<small class="v2-small" style="display:block; margin-top:6px;">Only buy or test drive goes on to an SA; the rest go to that desk.</small></div>
          <div class="ci-otp" data-ci-otp data-part="otp" hidden><label>OTP sent to ${MK.dial} ${tel}</label><div class="v2-otp">${"481902".split("").map(d => `<span>${d}</span>`).join("")}</div><p class="v2-small">Didn't get it? <b>Resend OTP</b></p></div>
        </div>
        <div class="v2-mf"><span class="v2-small" style="margin:0; align-self:center;">The OTP proves who is checking in</span><button class="v2-btn primary" data-reveal="[data-ci-otp], [data-ci-verify]" data-reveal-hide>${ic("send")}Send OTP</button><button class="v2-btn primary" data-ci-verify hidden data-step-to="ci:order">${ic("shield-check")}Verify OTP</button></div>
      </div>
      <div class="v2-modal sm" data-flow="ci" data-flow-step="order" data-part="order" hidden>
        <div class="v2-mh"><div><h4>Do they have an existing order?</h4><p>Step 2 of 2 &middot; a test drive booked for today, or a car they've ordered.</p></div><span class="v2-ib box x" data-close-flow>${ic("x")}</span></div>
        <div class="v2-mb"><div class="ci-yn">
          <button class="ci-opt" data-step-to="ci:${walk ? "none" : "found"}">${ic("file-check")}<b>Yes</b><small>Find today's order and check them in</small></button>
          <button class="ci-opt" data-step-to="ci:you">${ic("user-plus")}<b>No</b><small>Take their basic details</small></button></div></div>
        <div class="v2-mf"><button class="v2-btn" data-step-to="ci:details">${ic("arrow-left")}Go back</button><span class="v2-ok sm" style="align-self:center;">${ic("circle-check")}Verified &middot; ${MK.dial} ${tel}</span></div>
      </div>
      ${walk ? `<div class="v2-modal sm" data-flow="ci" data-flow-step="none" hidden>
        <div class="v2-mh"><div><h4>No order on this mobile today</h4><p>Nothing is booked on ${MK.dial} ${tel} for today. Take their basic details instead.</p></div><span class="v2-ib box x" data-close-flow>${ic("x")}</span></div>
        <div class="v2-mf"><button class="v2-btn" data-step-to="ci:order">${ic("arrow-left")}Go back</button><button class="v2-btn primary wide" data-step-to="ci:you">Add their details</button></div>
      </div>`
      : `<div class="v2-modal sm" data-flow="ci" data-flow-step="found" hidden>
        <div class="v2-mb center"><div class="v2-success"><span class="big">${ic("check")}</span><h4>${first(t)} is checked in</h4><p>Today's order found on ${MK.dial} ${tel}. Please take ${tk.seat.toLowerCase()}; ${PSTAFF.da.name.split(" ")[0]}, the SA, is being told now.</p></div>
          <div class="v2-found" data-part="booking" style="margin-top:14px; text-align:left;">${ic("calendar-check")}<div><b>Test drive &middot; 2:30 PM &middot; ${p.id}</b><small>${PCARS[p.car].title} &middot; licence uploaded before the visit</small></div><span class="v2-pill green">${ic("check")}Checked in</span></div>
          <div class="v2-tokcard" data-part="token-card"><small>Token</small><b>${tk.no}</b><span>On the ground TV now. Sent to ${first(t)}'s WhatsApp with a live tracker.</span>${tokDa("da", "Their sales associate (SA)")}</div>
          ${finCard(t, "need", "fin-card")}</div>
        <div class="v2-mf"><button class="v2-btn primary wide" data-go="I2">Done: show the token on the TV</button></div>
      </div>`}
      <div class="v2-modal" data-flow="ci" data-flow-step="you" ${walk ? `data-part="you"` : ""} hidden>
        <div class="v2-mh"><div><h4>Their details</h4><p>No existing order, so this creates the lead.</p></div><span class="v2-ib box x" data-close-flow>${ic("x")}</span></div>
        <div class="v2-mb">
          <div class="v2-field"><label for="ci-ph">${req("Phone number")}</label><div class="v2-tel"><span>${MK.dial}</span><input class="v2-input" id="ci-ph" value="${tel}" readonly><em>${ic("circle-check")}Verified</em></div></div>
          ${field("Email", p.email, "ci-em")}
          <div class="v2-grid2">${field("First name", fName, "ci-fn")}${field("Last name", lName.join(" "), "ci-ln")}</div>
          ${field(MK.postcode, post, "ci-pc")}
          <div class="v2-field" ${walk ? `data-part="finance"` : ""}><label>Do you need financing after the test drive?</label>${radios("fin", FIN.map(([, l]) => l), FIN[0][1])}</div>
          <div class="v2-field" ${walk ? `data-part="heard"` : ""}><label for="ci-hd">Where did you hear about us?</label><select class="v2-input" id="ci-hd"><option value="" disabled>Select where did you hear about us</option>${MK.heard.map((h, i) => `<option${i === 3 ? " selected" : ""}>${h}</option>`).join("")}</select></div>
        </div>
        <div class="v2-mf"><button class="v2-btn" data-step-to="ci:order">${ic("arrow-left")}Go back</button><button class="v2-btn primary wide" data-step-to="ci:token">${ic("log-in")}Check in</button></div>
      </div>
      <div class="v2-modal sm" data-flow="ci" data-flow-step="token" ${walk ? `data-part="token"` : ""} hidden>
        <div class="v2-mb center"><div class="v2-success"><span class="big">${ic("check")}</span><h4>${first(t)} is checked in</h4><p>Please take ${tk.seat.toLowerCase()}. ${PSTAFF.da.name.split(" ")[0]}, your SA, is being told now.</p></div>
          <div class="v2-tokcard" ${walk ? `data-part="token-card"` : ""}><small>Token</small><b>${tk.no}</b><span>On the ground TV now. Sent to ${first(t)}'s WhatsApp with a live tracker.</span>${tokDa(walk ? "da" : "", "Their sales associate (SA)")}</div>
          ${finCard(t, "need", walk ? "fin-card" : "")}</div>
        <div class="v2-mf"><button class="v2-btn primary wide" data-go="I2">Done: show the token on the TV</button></div>
      </div>`;
    // by QR: the receptionist only watches; the answers arrive in the side panel as the customer gives them
    const answers = walk
      ? [["purpose", "Purpose", "", ""], ["order", "Existing order", "", ""], ["name", "Name and email", "", `data-on-you="${p.name} &middot; ${p.email}"`], ["post", MK.postcode, "", `data-on-you="${post}"`],
        ["pay", "Finance", "", `data-def-you="Not answered"`], ["heard", "Heard about us", "", `data-def-you="Not answered"`], ["licence", "Licence", "", `data-def-submitted="Not added: scan it at the car"`], ["da", "SA", "", `data-on-submitted="${PDAS[0].name} &middot; auto-assigned"`]]
      : [["purpose", "Purpose", "", ""], ["order", "Existing order", "", ""], ["booking", "Today's order", "", `data-on-submitted="${p.id} &middot; 2:30 PM &middot; checked in"`], ["licence", "Licence", "On file &middot; uploaded 2 days ago", ""], ["da", "SA", "", `data-on-submitted="${PDAS[0].name} &middot; auto-assigned"`]];
    const tl = [["Scanned", walk ? "2:41 PM" : "2:24 PM", walk ? "done" : "", walk ? "" : `data-cls-scanned="done"`],
      ["Mobile verified", "", "", `data-cls-verified="done"`], [walk ? "Details" : "Order found", "", "", walk ? `data-cls-you="done"` : `data-cls-submitted="done"`], ["Checked in", "", "", `data-cls-submitted="done"`]];
    const side = `<aside class="v2-drawer side" data-part="live-checkin">
        <div class="v2-dh"><div class="sc-top"><span class="sc-dot ${walk ? "live" : ""}" ${walk ? "" : `data-cls-scanned="live"`} data-cls-submitted="live>done"></span><div class="sc-tt"><b ${walk ? `data-on-you="${p.name} is checking in"` : `data-on-scanned="${first(t)} is checking in"`} data-on-submitted="${first(t)} checked in &middot; token ${tk.no}">${walk ? "A walk-in is checking in" : `Waiting for ${first(t)}`}</b><small>From the QR on ${tk.seat.toLowerCase()}</small></div></div>
          <div class="sc-tl">${tl.map(([k, v, cls, a]) => `<div class="${cls}"${a ? " " + a : ""}><i>${ic("check")}</i><b>${k}</b><small>${v || "&nbsp;"}</small></div>`).join("")}</div></div>
        <div class="v2-db"><div class="sc-h"><b>Answers, synced live</b></div>
          ${answers.map(([k, label, v, hooks]) => `<div class="sc-row${v ? " got" : ""}" data-sync-row><label>${label}</label><span data-synced="${k}"${hooks ? " " + hooks : ""}>${v || "Waiting&hellip;"}</span></div>`).join("")}
          <p class="v2-small">Same questions as the staff form. Nothing to type here.</p></div>
        <div class="v2-df"><button class="v2-btn" data-mode-set="staff">${ic("user-check")}Finish it for ${walk ? "them" : first(t)}</button>${DISPO_AT("I1") ? dispoBtn(t, "I1") : ""}</div>
      </aside>`;
    return page({ who: "receptionist", active: "testdrives", crumb: crumbOf("Test Drives", "Today"), title: "Test Drives", sub: "Today's bookings and walk-ins at Al Quoz",
      cls: qr ? "with-side" : "",
      actions: `<button class="v2-btn primary" ${walk && !qr ? `data-open-flow="ci"` : ""}>${ic("user-plus")}New walk-in</button>`,
      extra: { top: `<div class="v2-note">${ic("sparkles")}<span><b>Check-in is the arrival.</b> Welcome the customer and check them in, in one go: they scan the QR on their seat, or you fill the same form with them. Every check-in gets a token on the ground TV, and the SA roster and the Yardie are told.</span></div>` },
      tools: toolsRow("Search by name, order ID or mobile", [["Filters", "list-filter"], ["Today", "chevron-down"]]),
      tabs: [["Today &middot; 6", true], ["Hub &middot; 5"], ["Virtual &middot; 1"], ["Upcoming &middot; 14"]],
      table: table(qr ? ["Customer", "Slot", "Car", "SA", "Token", "Status"] : ["Customer", "Slot", "Car", "SA", "Token", "Status", ""],
        rows.map(([trk, nm, ph, slot, car, da, tok, st, act]) => ({ hl: trk === t, cells: qr ? [cust(nm, ph), slot, car, da, tok, st] : [cust(nm, ph), slot, car, da, tok, st, act] })), "table"),
      overlay: qr ? side : modal });
  },

  // the ground TV, with the customer's own token page next to it
  I2: (t) => tvBoard(t, "i2"),

  // ------------------------------------------------------------ S · Set up: an SA, and for a booking the car
  S1: (t) => {
    const walk = t === "walkin", fn = first(t), tk = TOKEN[t], da = PDAS[0], daFirst = da.name.split(" ")[0];
    const reasons = [["circle-check", "Free now"], ["gauge", `${da.today} of ${da.max} drives today`], ["calendar-clock", "Free for the next hour"], ["languages", da.lang]];
    if (!walk) reasons.unshift(["bookmark", "Pre-assigned at booking"]);
    const rule = ["Free now: not on a drive or a break", "Under today's cap", "A free slot for the next hour", walk ? "Then the best language match, then the fewest drives today" : "The booking's pre-assigned SA first, then the fewest drives today"];
    const eta = ["free in about 5 min", "free in about 12 min", "on a break until 3:00 PM", "at today's cap"];
    const busyList = PDAS.map((d, i) => {
      const cap = d.today >= d.max, brk = d.status === "ON_BREAK", off = cap || brk;
      return `<div class="v2-da ${i === 0 ? "on" : ""} ${off ? "off" : ""}" ${off ? "" : `data-pick="da"`} ${i === 0 ? `data-part="da-row"` : ""}>
        <span class="v2-av">${inits(d.name)}<i style="background:${brk ? "#F79009" : cap ? "#98A2B3" : "#F04438"}"></i></span>
        <div class="mid"><b>${d.name}</b><small>${off ? (cap ? "At today's cap" : "On a break") : `With a customer &middot; ${eta[i]}`}</small></div>
        <div class="load"><span class="bar"><i style="width:${Math.round(d.today / d.max * 100)}%; background:${cap ? "#F04438" : "#4736FE"}"></i></span><small>${d.today}/${d.max} today</small></div></div>`;
    }).join("");
    return visit({ t, id: "S1", who: "receptionist", title: `An SA for ${fn}`, desc: `Assigned automatically when ${fn} checked in. You only step in when every SA is busy.`,
      right: `<div class="v2-seg2" data-tabs data-part="state"><button class="on" data-tab="auto">Auto-assigned</button><button data-tab="busy">Every SA busy</button></div>`,
      body: `<div data-panel="auto">
          <div class="v2-card sa-card" data-part="auto"><span class="v2-av lg">${inits(da.name)}</span>
            <div class="mid"><b>${da.name}</b><small>Assigned automatically at ${tk.at}, the moment ${fn} checked in. Pushed to ${daFirst}'s tablet with the token and seat.</small>
              <div class="v2-chips" style="margin-top:8px;">${reasons.map(([icon, txt]) => `<span class="v2-tag">${ic(icon)}${txt}</span>`).join("")}</div></div>
            <button class="v2-btn sm">${ic("repeat")}Change SA</button></div>
          <div class="v2-card" data-part="rule"><div class="v2-sec" style="margin-top:0;">How the rule picks an SA</div><ol class="sa-rule">${rule.map(r => `<li>${r}</li>`).join("")}</ol></div>
          <div class="v2-note" data-part="tv-note">${ic("tv")}<span>The ground TV now shows <b>${tk.no} &middot; ${daFirst} is coming to you</b>.${walk ? "" : " The Yardie is already bringing the car."}</span></div>
        </div>
        <div data-panel="busy" hidden>
          <div class="v2-alert amber" data-part="busy">${ic("hourglass")}<span>Every SA is busy or at their cap. ${tk.no} is next in line, about 5 min. Pick the next free SA, or let the rule assign when one frees up.</span></div>
          <div class="v2-card" data-part="pick">${busyList}</div>
        </div>`,
      footer: foot(t, "S1", "Exit: SA assigned, automatically or by hand", [[walk ? "Next: meet the customer" : "Next: the car from the yard", walk ? "T1" : "S2", "primary", "arrow-right", true]]),
      leadOpts: { pill: ["green", "Checked in"] },
      gptOpts: { cards: [["Queue", "list-ordered", `<p>${tk.no} is ${walk ? "third" : "second"} in today's queue. Bookings at their slot time go first, then tokens in order.</p>`]] } });
  },
  S2: (t) => tvBoard(t, "s2"),

  // ------------------------------------------------------------ T · Tailor
  T1: (t) => saInterest(t),
  T2: (t) => {
    if (isHub(t)) return saDl(t);
    const p = PEOPLE[t], n = p.needs;
    const body = `<div class="v2-card" data-part="needs">
        ${row("Budget", chips("budget", MK.budgets, [n.budget]))}
        ${row("Body type", chips("multi", ["Sedan", "SUV", "Hatchback", "Pickup"], n.body))}
        ${row("Transmission", chips("trans", ["Automatic", "Manual"], [n.trans]))}
        ${row("Drive", chips("drive", ["2WD", "4WD"], [n.drive]))}
        ${row("Mostly for", chips("multi", MK.usage, n.usage))}
        ${row("Must-haves", chips("multi", ["Apple CarPlay", "Rear camera", "7 airbags", "Adaptive cruise", "Sunroof", "7 seats"], n.must))}
        ${row("Paying by", chips("pay", [...PAY_MODES.map(([, l]) => l), "Not sure yet"], ["In-house finance"]))}
      </div>`;
    return daStep(t, { id: "T2", title: "What are you looking for?", desc: "Prefilled from the booking and app browsing. Confirm or change; the booked car stays pinned next.",
      right: `<div data-part="prefill"><span class="v2-tag ai">${ic("sparkles")}Prefilled</span></div>`,
      body, footer: foot(t, "T2", "Exit: budget and body type captured", [["Show matching cars", "T3", "primary", "arrow-right", true]]),
      video: videoPanel({ main: vtdTile(), pip: "You &middot; Sara", share: "Sharing your screen" }) });
  },

  // booked and walk-in: the SA's cars page; video TD: the cars over screen share
  T3: (t) => {
    if (isHub(t)) return saCars(t);
    const p = PEOPLE[t];
    const rows = p.picks.map(([cid, match, why], i) => {
      const booked = cid === p.car;
      return carRow(cid, { check: true, selected: booked, oid: booked ? p.id : null, part: i === 0 ? "car-rows" : null,
        badge: `${booked ? `<span class="v2-badge booked">Booked</span>` : ""}<span class="v2-badge match">${match}% match</span>`,
        sub: `${money(PCARS[cid].price)} &middot; ${PCARS[cid].km} &middot; ${why}` });
    }).join("");
    return daStep(t, { id: "T3", title: "Cars for today", desc: `Shown to ${first(t)} over screen share.`,
      right: `<div class="v2-btnrow" style="margin:0;"><button class="v2-btn" data-open="cmpx" data-part="compare">${ic("git-compare")}Compare</button></div>`,
      body: rows, footer: foot(t, "T3", "Exit: a car chosen", [["Nothing fits: share shortlist", "N4", "", "share-2"], ["Next: why this car", "T4", "primary", "arrow-right", true]]),
      video: videoPanel({ main: vtdTile(), pip: "You &middot; Sara", share: "Sharing your screen" }),
      overlay: cmpModal(["c2", "c1"]) });
  },

  // video TD only: the promise, shared on screen
  T4: (t) => {
    const c = PCARS[PEOPLE[t].car];
    const promise = `<div class="v2-promise" data-part="promise">${[["clipboard-check", "Inspected", "Full inspection report for this car, shared with you."], ["shield-check", "Warranty", "Included with the car. Terms apply."], ["rotate-ccw", "Return window", "Change your mind within the return window."], ["landmark", "Finance", `From about ${money(Math.round(c.price / 52))} a month. Example only.`]].map(([icon, k, s]) => `<div>${ic(icon)}<b>${k}</b><span>${s}</span></div>`).join("")}</div>`;
    return vtdVisit({ id: "T4", title: `${c.title}: why you can trust it`, desc: `Shared on screen with ${first(t)}. Inspection: passed, 2 small marks noted (example).`,
      body: promise, footer: foot(t, "T4", "Exit: customer wants to see the car", [["Wants to think", "N4", "", "clock"], ["Show the car on camera", "T5", "primary", "video"]]),
      video: videoPanel({ main: vtdTile(), pip: "You &middot; Sara", share: "Sharing your screen" }) });
  },
  T5: (t) => {
    const p = PEOPLE[t], yard = PSTAFF.prep.name;
    return vtdVisit({ id: "T5", title: "Car on camera", desc: `${yard.split(" ")[0]} has the Camry at Studio 1 with the yard camera on.`,
      body: `<div class="v2-card" data-part="drives"><div class="v2-kvs">${kv("Car", PCARS[p.car].title)}${kv("Where", "Studio 1")}${kv("Yard helper", `${yard}, camera on`)}${kv("Order", `${p.id} (unchanged)`)}</div></div>`,
      footer: foot(t, "T5", "Exit: car confirmed and on camera", [["Start the walkaround", "O5", "primary", "video"]]) });
  },

  // ------------------------------------------------------------ O · On the road
  // booked and walk-in: every TD of the visit in the SA's task; video TD: the walkaround on camera, then the wrap-up
  O1: (t) => saDrives(t),

  O5: (t) => {
    const c = PCARS[PEOPLE[t].car];
    const zones = [["Exterior", "scan", "Paint and panels, tyres, lights", true], ["Interior", "armchair", "Seats, screen and CarPlay, rear seats", true], ["Under the bonnet", "wrench", "Engine bay, service history", false], ["Boot", "luggage", "Boot space, spare wheel", false]];
    const body = `<div class="v2-zones" data-part="zones">${zones.map(([nm, icon, pts, d]) => `<button class="v2-check ${d ? "done" : ""}" data-zone>${ic(icon)}<b>${nm}</b><span>${pts}</span></button>`).join("")}</div>`;
    return vtdVisit({ id: "O5", title: `Walk round the ${c.title.replace(/^\d{4} /, "")}`, desc: "The yard helper moves the camera; tick each zone as you cover it.", body,
      footer: foot(t, "O5", "Exit: walkaround and drive clip done", [["Play drive clip and wrap up", "O7", "primary", "play"]]),
      video: videoPanel({ main: carTile("c2"), pip: first(t) }) });
  },

  O7: (t) => {
    return vtdVisit({ id: "O7", title: "Wrap up the video viewing", desc: "Walkaround done, drive clip played. 24 min on the call.",
      body: `<div class="v2-card" data-part="end-form">${row(`${first(t)}'s reaction`, chips("react", ["Loved it", "It's okay", "Not for me"], ["Loved it"]))}${row("Wants a real drive?", chips("rd", ["Yes, at a hub", "No need"], ["Yes, at a hub"]))}</div>`,
      footer: foot(t, "O7", "Exit: call wrapped up", [["End video TD", "N1", "primary", "flag"]]) });
  },

  // ------------------------------------------------------------ N · Next step
  N1: (t) => {
    const hub = isHub(t);
    const notes = t === "walkin" ? "Liked the space and the rear camera. Paying cash; wants the service history before reserving." : t === "vtd" ? "Liked the clean interior and adaptive cruise. Wants to feel it on the road before deciding." : "Customer liked the car. Wants EMI options and confirmation of the scratch repair before payment.";
    const decs = [["Ready to buy", "badge-check", "Take the token now", "good", "N2"], ["Needs time", "clock", "Agree a date", "warn", "N4"], [t === "vtd" ? "Hub drive" : "Another car", "car", t === "vtd" ? "Book a real drive" : "Book another drive", "warn", "N6"], ["Not interested", "circle-x", "Record the reason", "bad", "N7"]];
    const suggested = t === "vtd" ? 2 : 0;
    return daStep(t, { id: "N1", ordered: true, title: "Disposition form", desc: "Prefilled from the recording since Start TD. Edit anything that's off.",
      body: `<div class="v2-acc" data-part="outcome"><div class="v2-acc-h">Outcome${ic("chevron-down")}</div><div class="v2-acc-b">${radios("out", [hub ? "TD conducted: interested" : "Video TD conducted: interested", hub ? "TD conducted: not interested" : "Video TD conducted: not interested", "TD not conducted"], hub ? "TD conducted: interested" : "Video TD conducted: interested")}</div></div>
        <div class="v2-acc" data-part="objection"><div class="v2-acc-h">Primary objection <span class="v2-tag ai">${ic("sparkles")}AI: Price</span>${ic("chevron-down")}</div></div>
        <div class="v2-acc" data-part="notes"><div class="v2-acc-h">Agent notes <span class="v2-tag ai">${ic("sparkles")}AI draft</span></div><div class="v2-acc-b"><div class="v2-textarea">${notes}</div></div></div>
        ${hub ? `<div class="v2-card" data-part="finance"><div class="v2-grid2">${inp("Monthly salary", "AED 18,000", "n-sal")}${inp("Existing EMI", "AED 1,200", "n-emi")}</div></div>` : ""}
        <div class="v2-sec">What happens next?</div>
        <div class="v2-decs" data-part="decision">${decs.map(([nm, icon, s, tone, go], i) => `<button class="v2-dec ${tone} ${i === suggested ? "on" : ""}" data-go="${go}">${ic(icon)}<b>${nm}</b><span>${s}</span></button>`).join("")}</div>`,
      footer: foot(t, "N1", "Exit: one of four decisions", [[decs[suggested][0], decs[suggested][4], "primary", "arrow-right", true]]),
      cards: [["Suggested", "sparkles", `<p>${t === "vtd" ? "Khalid wants to feel it on the road: book a hub drive." : `${first(t)} would reserve today if the price holds.`}</p>`], ["Objections tagged", "tag", `<p>Price (1), at 12:02 in the transcript.</p>`]] });
  },

  N2: (t) => {
    if (isHub(t)) return saCheckoutPage(t);
    const p = PEOPLE[t], link = !isHub(t);
    const tabs = [["qr", "QR code", "qr-code"], ["bank", "Bank transfer", "landmark"], ["link", "Payment link", "link"]];
    const on = link ? "link" : "qr";
    const ref = t === "walkin" ? "BK-89004" : p.id;
    return daStep(t, { id: "N2", ordered: true, title: "Collect the token", desc: `${money(MK.token)} to reserve ${t === "walkin" ? "the Kia Sportage" : link ? "the Camry" : "the Altima"}. Example amount.`,
      body: `<div class="v2-card"><div class="v2-seg2" data-tabs data-part="pay-tabs">${tabs.map(([k, l, icon]) => `<button class="${k === on ? "on" : ""}" data-tab="${k}">${ic(icon)}${l}</button>`).join("")}</div>
        <div class="v2-pay">
          <div data-panel="qr" ${on === "qr" ? "" : "hidden"} data-part="pay-method">${qrSvg(21, 6)}</div>
          <div data-panel="bank" ${on === "bank" ? "" : "hidden"} class="v2-kvs one">${kv("Account name", "CARS24 UAE")}${kv("IBAN", "AE07 0331 0000 0123 4567 890")}${kv("Reference", ref)}</div>
          <div data-panel="link" ${on === "link" ? "" : "hidden"} class="v2-kvs one" ${on === "link" ? `data-part="pay-method"` : ""}>${kv("Sent by WhatsApp and SMS", `${p.phone} &middot; expires in 24 h`)}</div>
          <div class="v2-gw" data-part="gateway"><span class="v2-warn">${ic("loader")}Waiting for the payment gateway</span><p class="v2-small">The status changes by itself when the gateway confirms. There is no manual Mark as paid.</p><button class="v2-btn" data-go="N3">${ic("zap")}Simulate gateway confirmation</button></div>
        </div></div>`,
      footer: foot(t, "N2", "Exit: gateway confirms the payment", [["Pays later: keep link live", "N4", "", "clock"]]),
      cards: [["If asked", "message-square", `<p>The token reserves this car while documents and finance are done.</p>`]] });
  },

  N3: (t) => {
    const p = PEOPLE[t], hub = isHub(t);
    const id = t === "walkin" ? "BK-89004" : p.id;
    const tasks = [["Documents", "Order &rsaquo; RM", "Rania Haddad"], ["Finance application", "Order &rsaquo; FinOps", "FinOps queue"], ["VAS offer", "Order &rsaquo; VAS Refurb", "VAS team"], ["Delivery slot", "Order &rsaquo; Delivery Schedule", "Delivery team"]];
    return daStep(t, { id: "N3", ordered: true, title: hub ? "Booking confirmed" : "Token paid", desc: `${id} &middot; car reserved &middot; ${first(t)} gets a WhatsApp confirmation with the RM's name.`,
      right: `<span class="hex good" data-part="paid">${hub ? "BOOKING CONFIRMED" : "TOKEN PAID"}</span>`,
      body: `<div class="v2-card" data-part="tasks"><div class="v2-sec" style="margin-top:0;">Created in Leadverse Tasks, in existing Order personas</div>
        <div class="v2-tl">${tasks.map(([k, persona, who]) => `<div>${ic("circle-check")}<div><b>${k}</b><small>${persona}</small></div><span>${who}</span></div>`).join("")}</div></div>`,
      footer: foot(t, "N3", "Exit: delivery tasks created, RM assigned", [["Back to my queue", isHub(t) ? "T1" : null, "primary", "list"]]) });
  },

  N4: (t) => {
    const p = PEOPLE[t];
    return daStep(t, { id: "N4", ordered: true, title: "Agree a follow-up", desc: `Set the date with ${first(t)} now. The RM gets a task for that day.`,
      body: `<div class="v2-card">
          ${row("Day", chips("day", ["Thu 8 Oct", "Fri 9 Oct", "Sat 10 Oct", "Pick a date"], ["Sat 10 Oct"]), "when")}
          ${row("Time", chips("time", ["Morning", "Afternoon", "Evening"], ["Morning"]))}
          ${row("Channel", chips("ch", ["Call", "WhatsApp"], ["Call"]), "channel")}
          ${row("Shortlist", `<div class="v2-chips">${p.picks.map(([cid], i) => `<button class="v2-chip ${i < 2 ? "on" : ""}" data-pick="multi">${ic("car")}${PCARS[cid].title}</button>`).join("")}</div>`, "shortlist")}
          <div style="margin-top:8px;" data-part="note">${inp("Note for the RM", "Discussing with family. Price is the open question.", "n-note")}</div>
        </div>`,
      footer: foot(t, "N4", "Exit: date agreed, shortlist sent, RM task created", [["Schedule and send shortlist", "N5", "primary", "calendar-check"]]) });
  },

  N5: (t) => {
    const p = PEOPLE[t];
    const body = `<div class="v2-body">
      ${leadPane(t, "N5", { ordered: true })}
      <section class="v2-center"><div class="v2-taskhead"><span class="v2-pill amber">${ic("clock")}Due now</span><b>Follow up with ${p.name}</b><small>Lead &middot; TD follow-up &middot; due today 11:00 AM &middot; attempt 1 of 3</small></div>
        <div class="v2-content">
          <div class="v2-card" data-part="summary"><div class="v2-sec" style="margin-top:0;">Last visit</div><p class="v2-p">${t === "vtd" ? "Video TD of the Camry." : t === "walkin" ? "Drove the Kia Sportage." : "Drove the Altima and the Tucson."} Liked it. Price is the open question. Said: &ldquo;Let me discuss with family this weekend.&rdquo;</p></div>
          <div class="v2-sec">Shortlist today</div>
          <div data-part="shortlist">${p.picks.slice(0, 2).map(([cid], i) => carRow(cid, { sub: i === 1 ? "Price down AED 1,000 since the visit" : "Available, price unchanged", badge: i === 1 ? `<span class="v2-badge match">Price drop</span>` : "", right: " " })).join("")}</div>
          <div class="v2-sec">Call outcome</div>
          <div data-part="outcome">${radios("rmout", ["Ready: send a payment link", "Book another drive", "No answer: try again", "Not interested"], "Ready: send a payment link")}</div>
        </div>
        ${foot(t, "N5", "Exit: one call outcome", [["Not interested", "N7", "", "circle-x"], ["Book another drive", "N6", "", "calendar"], ["Send payment link", "N2", "primary", "link"]])}
      </section>
      ${gpt("rm", { cards: [["Visit summary", "sparkles", `<p>Liked it; price is the question. A shortlisted car dropped AED 1,000 since the visit.</p>`]] })}
    </div>`;
    return shell({ active: "tasks", who: "rm", crumb: crumbOf("Tasks", "TD follow-up", p.name), body });
  },

  N6: (t) => {
    const p = PEOPLE[t];
    const car = t === "walkin" ? PCARS.c3 : PCARS.c2;
    return daStep(t, { id: "N6", ordered: true, title: t === "vtd" ? "Book a hub test drive" : "Book another drive", desc: t === "vtd" ? "Khalid wants to drive the Camry. Same slot picker as P5." : `${car.title} for ${first(t)}. Same slot picker as P5.`,
      body: `<div class="v2-card">${row("Where", `<b class="v2-b">Al Quoz hub, Dubai</b>`)}${row("Day", chips("dday", ["Today", "Thu 8 Oct", "Fri 9 Oct", "Sat 10 Oct"], ["Thu 8 Oct"]))}<div style="margin-top:8px;">${slotGrid("4:00 PM")}</div></div>`,
      footer: foot(t, "N6", "Exit: slot confirmed", [["Confirm booking", "P8", "primary", "calendar-check"]]) });
  },

  N7: (t) => {
    return daStep(t, { id: "N7", ordered: true, title: "Close the visit", desc: "Why did the customer say no? Reasons follow CRUISE.",
      body: `<div class="v2-card">
          ${row("Reason", chips("rsn", ["Mechanical", "Non-mechanical", "Pricing", "Assortment", "No response", "Other"], ["Pricing"]), "reason")}
          ${row("Detail", chips("sub", ["Found cheaper elsewhere", "Over budget", "Expected a discount"], ["Found cheaper elsewhere"]), "detail")}
          <div style="margin-top:8px;" data-part="note">${inp("Note", "Saw a similar car for AED 3,000 less on another site.", "n-why")}</div>
        </div>
        <div style="margin-top:10px;">${toggle(true, "OK to stay in touch", "Send new arrivals that match the shortlist. Only with the customer's agreement.", "keep-in-touch")}</div>`,
      footer: foot(t, "N7", "Exit: reason saved", [["Close visit", null, "primary", "check"]]) });
  },

  // ------------------------------------------------------------ M · Oversight
  M1: () => {
    const rows = [["BOOKED TODAY", 24, "", ""], ["CHECKED IN", 26, "incl. 7 walk-ins", ""], ["SA ASSIGNED", 26, "1 min &middot; 3 by hand", ""], ["MET CUSTOMER", 25, "4 min", "late"], ["CAR AT HUB", 23, "8 min", ""], ["TD STARTED", 21, "3 min", ""], ["TD CONSENT SIGNED", 20, "1 min", ""], ["DL VERIFIED", 19, "2 min", ""], ["TD CONDUCTED", 17, "18 min", ""], ["TOKEN PAID", 5, "9 min", "good"]];
    return page({ who: "manager", active: "oversight", manager: true, crumb: crumbOf("Manager Oversight", "TD funnel"), title: "Test drive funnel", sub: "Al Quoz &middot; today &middot; every hexagon on the PISTON board is a row here",
      actions: pill("green", `${ic("circle-dot")}Live`),
      extra: { top: `<div class="v2-alert" data-part="alert">${ic("triangle-alert")}<span>B-07 Fatima Al Suwaidi has waited 7 min since check-in for a handshake (target 5 min)</span><button class="v2-btn sm" data-go="S1">${ic("users")}Reassign SA</button></div>
          <div class="v2-kpis" data-part="kpis"><div><b>26</b><span>Visits</span></div><div><b>5</b><span>Token paid</span></div><div><b>19%</b><span>Visit to token</span></div><div><b>6 min</b><span>Arrival to handshake, median</span></div><div data-part="by-qr"><b>${CTX.market === "au" ? "19 of 26" : "4 of 26"}</b><span>Checked in by seat QR</span></div></div>
          <div class="v2-card" data-part="funnel"><div class="v2-funnel"><div class="frow head"><span>STATE</span><span></span><span>COUNT</span><span>FROM LAST STATE</span></div>
            ${rows.map(([nm, n, tm, tone]) => `<div class="frow"><span><span class="hex ${tone === "good" ? "good" : ""}">${nm}</span></span><span class="bar"><i class="${tone === "good" ? "good" : ""}" style="width:${Math.round(n / 26 * 100)}%"></i></span><span class="n">${n}</span><span class="t ${tone === "late" ? "late" : ""}">${tm}${tone === "late" ? " &middot; target 5" : ""}</span></div>`).join("")}</div>
            <div class="v2-chips" style="margin-top:10px;" data-part="outcomes"><span class="hex good">TOKEN PAID 5</span><span class="hex warn">FOLLOW-UP SCHEDULED 11</span><span class="hex warn">NEW TD BOOKED 3</span><span class="hex bad">DROPPED 3</span></div></div>` } });
  },
};

// ================================================================== the ground TV (hospital logic)
// Everyone in the hub sees it. Each row is a token; its status, SA and car change only when staff act.
// The row of this track's customer carries data-on-EVENT and data-cls-EVENT hooks, fired by staff actions on the
// stage (see mountSync in piston.js): yard, met, chosen, prepped, picked, hub, drive. The SA is auto-assigned at check-in.
const carShort = (cid) => PCARS[cid].title.replace(/^\d{4} /, "").split(" ").slice(0, 2).join(" ");
const boardName = (t) => { const [f, ...rest] = PEOPLE[t].name.split(" "); return `${f} ${(rest.join(" ")[0] || "")}.`; };
const TV_TONES = [["wait", "Waiting for an SA"], ["coming", "SA coming to you"], ["with", "With your SA"], ["ready", "Car ready"], ["live", "On test drive"]];
function tvBoard(t, ctx) {
  const walk = t === "walkin", p = PEOPLE[t], tk = TOKEN[t];
  const da = PDAS[0].name.split(" ")[0], daOf = (i) => i == null ? "&mdash;" : PDAS[i].name.split(" ")[0];
  const carB = carShort(PEOPLE.booked.car), carW = carShort("c4");
  // where this customer's row starts, and how each staff action moves it: { event: text } or { event: [text, class swap] }
  const F = {
    i2: walk
      ? { tone: "coming", status: `${da} is coming to you`, da, car: "Chosen with the SA", wait: "1 min",
          hooks: { status: { met: [`With ${da} &middot; car finding`, "coming>with"], chosen: ["Waiting for the car", "with>wait"], hub: [`Car ready &middot; ${da} is coming`, "wait>ready"], drive: ["On test drive", "ready>live"] },
            car: { chosen: `${carW} &middot; being prepped`, hub: `${carW} &middot; at the hub, Bay 1`, drive: `${carW} &middot; on the road` }, wait: { met: "&mdash;", chosen: "car in ~12 min", hub: "&mdash;" } } }
      // a booking: the SA meets the customer once the car is at the hub; the key handover starts the drive
      : { tone: "coming", status: `${da} assigned &middot; car coming`, da, car: `${carB} &middot; in the yard, prepped`, wait: "2 min",
          hooks: { status: { hub: [`Car ready &middot; ${da} is coming`, "coming>ready"], met: ["On test drive", "ready>live"] },
            car: { yard: `${carB} &middot; on its way, about 3 min`, hub: `${carB} &middot; at the hub, Bay 2`, met: `${carB} &middot; on the road` }, wait: { hub: "&mdash;" } } },
    s2: { tone: "coming", status: `${da} assigned &middot; car coming`, da, car: `${carB} &middot; in the yard, prepped`, wait: "2 min",
      hooks: { car: { picked: `${carB} &middot; on its way, about 3 min`, hub: `${carB} &middot; at the hub, Bay 2` }, status: { hub: [`Car ready &middot; ${da} is coming`, "coming>ready"] }, wait: { hub: "&mdash;" } } },
    o1: { tone: "wait", status: "Waiting for the car", da, car: `${carW} &middot; being prepped`, wait: "car in ~12 min",
      hooks: { car: { prepped: `${carW} &middot; prepped, leaving the yard`, picked: `${carW} &middot; on its way, about 3 min`, hub: `${carW} &middot; at the hub, Bay 1` }, status: { hub: [`Car ready &middot; ${da} is coming`, "wait>ready"] }, wait: { picked: "car in ~3 min", hub: "&mdash;" } } },
  }[ctx];
  const hooks = (h) => !h ? "" : " " + Object.entries(h).map(([ev, v]) => Array.isArray(v) ? `data-on-${ev}="${v[0]}" data-cls-${ev}="${v[1]}"` : `data-on-${ev}="${v}"`).join(" ");
  const me = `<tr class="me" data-part="tv-row"><td><b class="tv-tok">${tk.no}</b></td><td>${boardName(t)}</td><td><span class="tv-st ${F.tone}"${hooks(F.hooks.status)}>${F.status}</span></td>
    <td${hooks(F.hooks.da)}>${F.da}</td><td${hooks(F.hooks.car)}>${F.car}</td><td${hooks(F.hooks.wait)}>${F.wait}</td></tr>`;
  // the other hub customer of this prototype sits on the board too, at a plausible point
  const other = walk
    ? ["B-07", boardName("booked"), "live", "On test drive", 0, PEOPLE.booked.car, "on the road"]
    : ["W-12", boardName("walkin"), "wait", "Waiting for an SA", null, null, "Chosen with the SA"];
  const rows = [...BOARD.rows, other].map(([tok, nm, tone, st, di, cid, cs]) => ({ tok, html: `<tr><td><b class="tv-tok">${tok}</b></td><td>${nm}</td><td><span class="tv-st ${tone}">${st.replace("{da}", daOf(di))}</span></td><td>${daOf(di)}</td><td>${cid ? `${carShort(cid)} &middot; ${cs}` : cs}</td><td>${tone === "wait" ? "4 min" : "&mdash;"}</td></tr>` }));
  rows.push({ tok: tk.no, html: me });
  rows.sort((a, b) => a.tok.localeCompare(b.tok));
  return `<div class="tv" data-part="tv">
    <div class="tv-head"><span class="v2-logo">${ic("car-front")}</span><div class="tv-hub"><b>CARS24 &middot; ${MK.hub}</b><small>Test drives today</small></div>
      <div class="tv-clock"><b>2:31</b><small>PM</small></div>
      <div class="tv-qr" data-part="tv-qr">${qrSvg(15, 3)}<span><b>Not checked in yet?</b><small>Scan the QR on your seat</small></span></div></div>
    <table class="tv-table"><thead><tr><th>Token</th><th>Name</th><th>Status</th><th>SA</th><th>Car</th><th>Waiting</th></tr></thead><tbody>${rows.map(r => r.html).join("")}</tbody></table>
    <div class="tv-foot" data-part="tv-legend">${TV_TONES.map(([tone, l]) => `<span class="tv-st ${tone}">${l}</span>`).join("")}<span class="tv-note">${ic("smartphone")}Your token is on your phone too. Your SA comes to your seat.</span></div>
  </div>`;
}

// ================================================================== the customer's phone: a form, a token, and nothing else
// PHONES[stepId](track) returns one 360 x 740 phone screen, shown next to the panel or the TV. It has no Leadverse
// chrome. Its panels (data-flow) are the page's steps; data-sync="key" sends an answer to the screen beside it,
// and data-sync-event fires a status change there.
const phStatus = (time) => `<div class="ph-status"><b>${time}</b><span>${ic("signal")}${ic("wifi")}${ic("battery-full")}</span></div>`;
const phBrand = () => `<div class="ph-brand"><span class="v2-logo sm">${ic("car-front")}</span><b>CARS24</b><span>${MK.hub}</span></div>`;
// After check-in, the next thing to do depends on the financing answer and whether the customer is pre-approved:
// might need finance and not pre-approved: the 2-minute pre-approval; own loan: a check against their lender;
// no finance, or already pre-approved: take a seat, with the listing page to browse. Each has a QR and a link.
const FIN = [["need", "I might need finance from CARS24"], ["none", "I don't need finance"], ["own", "I have already arranged my own loan"]];
function finCard(t, key, part, hidden) {
  const pre = VISIT[t].pre === "Eligible";
  const kind = key === "own" ? "lender" : key === "need" && !pre ? "pre" : "seat";
  const [text, url, cta] = {
    pre: ["While you wait, please do our 2-minute finance pre-approval. It helps us show you the best payment plan options.", `${MK.site}/finance/pre-approval`, "Start pre-approval"],
    lender: [`Want to see if we can beat your lender? 2-minute check. We work with ${MK.lenders}.`, `${MK.site}/finance/pre-approval`, "Start the 2-minute check"],
    seat: [`${pre && key === "need" ? "You're already pre-approved. " : ""}Please take a seat. Our team will show you to your car shortly.`, `${MK.site}/buy-used-cars`, "Browse our cars"],
  }[kind];
  return `<div class="ph-fin ${kind}" data-part="${part}" data-when="fin=${key}"${hidden ? " hidden" : ""}>${qrSvg(15, 3)}<div><p>${text}</p><small>${url}</small><button class="ph-btn sm">${cta}</button></div></div>`;
}
// the SA, in the token card: auto-assigned the moment the customer checks in (S1), so the last check-in screen names them
function tokDa(part, label = "Your sales associate (SA)") {
  const da = PDAS[0].name;
  return `<div class="tok-da"${part ? ` data-part="${part}"` : ""}><span class="v2-av staff">${inits(da)}</span><div><small>${label}</small><b>${da}</b></div></div>`;
}
function tokenPanel(t, { flowed } = {}) {
  const p = PEOPLE[t], walk = t === "walkin", tk = TOKEN[t], daFirst = PDAS[0].name.split(" ")[0];
  const steps = walk
    ? [["Checked in", "done", ""], ["SA on the way", "done", ""], ["With your SA", "", `data-cls-met="done"`], ["Car ready", "", `data-cls-hub="done"`], ["Test drive", "", `data-cls-drive="done"`]]
    : [["Checked in", "done", ""], ["SA assigned", "done", ""], ["Car ready", "", `data-cls-hub="done"`], ["Test drive", "", `data-cls-met="done"`]];
  const live = walk ? "drive" : "met";
  return `<div class="ph-scr"${flowed ? ` data-flow="ph" data-flow-step="token" hidden` : ""} data-part="ph-token">
    ${phStatus(walk ? "2:44" : "2:27")}<div class="ph-url">${ic("lock")}<span>${pick(stepById("I2").screen.phone, t)}</span></div>
    <div class="ph-page">${phBrand()}
      <div class="ph-token"><small>Your token</small><b>${tk.no}</b><span>${tk.seat} &middot; checked in ${tk.at}</span>${tokDa("ph-da")}</div>
      <div class="ph-live"><div class="ph-live-h"><i class="sc-dot live" data-cls-${live}="live>done"></i><b ${walk
        ? `data-on-chosen="Your car is being prepped" data-on-met="You're with ${daFirst}" data-on-hub="Your car is ready" data-on-drive="Enjoy the drive"`
        : `data-on-yard="Your car is on its way from the yard" data-on-hub="Your car is ready. ${daFirst} is coming to your seat" data-on-met="Enjoy the drive"`}>${walk ? `${daFirst} is coming to your seat` : `${daFirst} is your SA. Your car is coming`}</b></div>
        <div class="ph-steps">${steps.map(([k, cls, a]) => `<span class="${cls}"${a ? " " + a : ""}><i></i>${k}</span>`).join("")}</div></div>
      <div class="ph-row">${ic("car-front")}<div><small>Your car</small><b${walk ? ` data-on-chosen="${PCARS.c4.title}"` : ""}>${walk ? "You'll choose it with your SA" : PCARS[p.car].title}</b>
        <span${walk ? ` data-on-chosen="Being prepped in the yard, about 12 min. Wait at your seat" data-on-hub="At the hub, Bay 1. ${daFirst} is coming back to you"` : ` data-on-yard="On its way from the yard, about 3 min" data-on-hub="At the hub, Bay 2"`} data-on-${live}="On the road with you">${walk ? "&nbsp;" : "Prepped, waiting in the yard"}</span></div></div>
      ${FIN.map(([key]) => finCard(t, key, "ph-fin", key !== "need")).join("")}
      <p class="ph-legal">This page updates by itself. We've sent it to your WhatsApp too.</p>
    </div></div>`;
}
// the Yardie's phone: Leadverse mobile, a task list. kind: "bring" (a booked car, prepped before the day) or "prep"
function yardPhone(t, kind) {
  const walk = t === "walkin", tk = TOKEN[t], y = PSTAFF.prep, daFirst = PDAS[0].name.split(" ")[0], prep = kind === "prep";
  const c = PCARS[kind === "bring" ? PEOPLE[t].car : walk ? "c4" : "c3"];
  const checklist = [["droplets", "Quick wash"], ["armchair", "Wipe the inside"], ["fuel", "Fuel at least half"], ["gauge", "Tyre pressure"]];
  const card = `<div class="yd-card" data-part="yard-task">
      <div class="yd-meta"><span class="yd-kind">${prep ? "Prep and bring" : "Bring to the hub"}</span><span class="v2-tok">${tk.no}</span><span>${boardName(t)} &middot; SA ${daFirst}</span></div>
      <b class="yd-car">${c.title}</b><small class="yd-plate">${c.plate}</small>
      <div class="yd-route"><div><small>From</small><b>Yard, row C &middot; spot 14</b></div>${ic("arrow-right")}<div><small>To</small><b>Hub, ${c.bay}</b></div></div>
      ${prep ? `<div data-flow="yd" data-flow-step="prep"><div class="yd-check">${checklist.map(([icon, l], i) => `<button class="yd-item ${i < 2 ? "done" : ""}" data-zone>${ic(icon)}<span>${l}</span>${ic("check")}</button>`).join("")}</div>
        <button class="ph-btn" data-step-to="yd:ready" data-sync-event="prepped">Prep done</button></div>` : ""}
      <div data-flow="yd" data-flow-step="ready"${prep ? " hidden" : ""}><p class="yd-ok">${ic("circle-check")}${prep ? "Prepped at 2:46 PM" : "Prepped yesterday (P8)"}</p><button class="ph-btn" data-step-to="yd:moving" data-sync-event="picked">${ic("key-round")}Picked up, driving over</button></div>
      <div data-flow="yd" data-flow-step="moving" hidden><p class="yd-live">${ic("navigation")}On the way &middot; about 3 min</p><button class="ph-btn" data-step-to="yd:done" data-sync-event="hub">${ic("map-pin")}Parked at the hub, ${c.bay}</button></div>
      <div data-flow="yd" data-flow-step="done" hidden><p class="yd-ok">${ic("circle-check")}At the hub, ${c.bay}. ${daFirst} and the TV are told.</p><button class="ph-btn ghost">Next task</button></div>
    </div>`;
  const others = `<div class="yd-other"><span class="yd-kind grey">Prep for tomorrow</span><b>${PCARS.c2.title}</b><small>B-11 &middot; 10:00 AM booking</small></div>
    <div class="yd-other"><span class="yd-kind grey">Back to the yard</span><b>${PCARS.c1.title}</b><small>B-05 &middot; after the drive</small></div>`;
  return `<div class="ph"><div class="ph-scr yd">${phStatus(prep ? "2:46" : "2:27")}
    <div class="yd-bar"><span class="v2-logo sm">${ic("layers")}</span><div><b>Yard tasks</b><small>${y.name} &middot; Yardie &middot; ${MK.hub}</small></div><span class="v2-av staff">${inits(y.name)}</span></div>
    <div class="yd-tabs"><span class="on">To do &middot; 3</span><span>Done today &middot; 11</span></div>
    <div class="ph-page">${card}${others}</div></div></div>`;
}
const PHONE_LABEL = { I1: "Customer's phone &middot; the form only", I2: "Customer's phone &middot; their token", S2: "Yardie's phone &middot; Leadverse mobile", O1: "Yardie's phone &middot; Leadverse mobile" };
const PHONES = {
  // I1 by seat QR: scan; mobile, purpose and OTP; Existing order? Yes: today's order, checked in at once.
  // No: the basic details form, with the licence optional. Then the token, with the SA's name
  I1: (t) => {
    const p = PEOPLE[t], walk = t === "walkin", fn = first(t), c = PCARS[p.car], tk = TOKEN[t];
    const url = pick(stepById("I1").screen.phone, t);
    const times = walk ? ["2:41", "2:42", "2:43", "2:44"] : ["2:24", "2:25", "2:26", "2:27"];
    const top = (i) => `${phStatus(times[i])}<div class="ph-url">${ic("lock")}<span>${url}</span></div>`;
    const prog = (n, label) => `<div class="ph-prog"><div>${[0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div><small>Step ${n} of 3 &middot; ${label}</small></div>`;
    const purposes = [["car-front", "Buy or test drive"], ["package", "Drop off a car"], ["key-round", "Pick up a car"], ["wrench", "A booked service"], ["banknote", "Sell my car"], ["message-circle", "Something else"]];
    const [fName, ...lName] = p.name.split(" ");
    const tel = p.phone.replace(/^0/, ""), post = (VISIT[t].area.match(/\d{4}/) || [VISIT[t].area])[0];
    const req = (l) => `${l} <i class="ph-req">*</i>`;
    const field = (label, val) => `<b class="ph-q">${req(label)}</b><div class="ph-input">${val}</div>`;
    return `<div class="ph">
      <div class="ph-scr ph-cam" data-flow="ph" data-flow-step="scan" data-part="ph-scan">
        ${phStatus(times[0])}
        <div class="ph-view"><div class="ph-seatqr"><span class="v2-logo sm">${ic("car-front")}</span><b>Check in here</b>${qrSvg(17, 5)}<small>${MK.hub} &middot; ${tk.seat}</small></div><i class="ph-aim"></i></div>
        <button class="ph-banner" data-step-to="ph:mobile" data-sync-event="scanned">${ic("qr-code")}<span><b>Open ${MK.site}</b><small>${url}</small></span>${ic("chevron-right")}</button>
        <p class="ph-camhint">Point your camera at the QR on your seat</p>
      </div>
      <div class="ph-scr" data-flow="ph" data-flow-step="mobile" data-part="ph-mobile" hidden>
        ${top(0)}
        <div class="ph-page">${phBrand()}
          <h3>Welcome to the ${MK.hub}</h3>
          <p class="ph-sub">Check in here and we'll find you an SA. About 2 minutes.</p>
          ${prog(1, "Mobile and visit")}
          <b class="ph-q">${req("Your mobile number")}</b><div class="ph-input ph-tel"><span>${MK.dial}</span>${tel}</div>
          <b class="ph-q">What brings you in today?</b><div class="ph-opts" data-part="ph-purpose">${purposes.map(([icon, l]) => `<button class="ph-opt" data-pick="purpose" data-sync="purpose">${ic(icon)}<span>${l}</span></button>`).join("")}</div>
          <div data-ph-otp hidden><b class="ph-q">The code we just sent</b><div class="ph-otp">${"481902".split("").map(d => `<span>${d}</span>`).join("")}</div><p class="ph-legal">Filled in from your messages.</p></div>
        </div>
        <div class="ph-foot"><button class="ph-btn" data-reveal="[data-ph-otp], [data-ph-verify]" data-reveal-hide>Send code</button><button class="ph-btn" data-ph-verify hidden data-step-to="ph:order" data-sync-event="verified">Verify and continue</button></div>
      </div>
      <div class="ph-scr" data-flow="ph" data-flow-step="order" data-part="ph-order" hidden>
        ${top(1)}
        <div class="ph-page">${phBrand()}
          <h3>Do you have an existing order?</h3>
          <p class="ph-sub">A test drive booked for today, or a car you've ordered with us.</p>
          ${prog(2, "Your order")}
          <div class="ph-yn">
            <button class="ph-opt big" data-pick="order" data-sync="order" data-sync-val="${walk ? "Yes, but none found" : `Yes &middot; ${p.id}`}" data-step-to="ph:${walk ? "none" : "found"}" data-sync-event="${walk ? "order" : "order submitted"}">${ic("file-check")}<span><b>Yes</b><small>Find my order and check me in</small></span></button>
            <button class="ph-opt big" data-pick="order" data-sync="order" data-sync-val="No: new customer" data-step-to="ph:you" data-sync-event="order">${ic("user-plus")}<span><b>No</b><small>I'm new here: add my details</small></span></button>
          </div>
          <p class="ph-legal">By checking in you agree to the CARS24 <u>${MK.privacy}</u>.</p>
        </div>
      </div>
      ${walk ? `<div class="ph-scr" data-flow="ph" data-flow-step="none" hidden>
        ${top(1)}
        <div class="ph-page">${phBrand()}
          <h3>We couldn't find an order</h3>
          <p class="ph-sub">Nothing is booked on ${MK.dial} ${tel} for today. Add your details and we'll check you in.</p>
        </div>
        <div class="ph-foot"><button class="ph-btn" data-step-to="ph:you" data-sync="order" data-sync-val="No order found: new customer">Add my details</button></div>
      </div>`
      : `<div class="ph-scr" data-flow="ph" data-flow-step="found" data-part="ph-found" hidden>
        ${top(1)}
        <div class="ph-page">${phBrand()}
          <div class="ph-checked">${ic("circle-check")}<div><b>You're checked in, ${fn}</b><small>${tk.at} &middot; we've told your SA</small></div></div>
          <b class="ph-q">Your order for today</b>
          <div class="ph-visit">${ic("calendar-check")}<div><b>Test drive &middot; today 2:30 PM</b><small>${c.title} &middot; order ${p.id}</small></div></div>
          <div class="ph-token sm"><small>Your token</small><b>${tk.no}</b><span>Stay at ${tk.seat.toLowerCase()}: your SA will come to you</span>${tokDa()}</div>
        </div>
        <div class="ph-foot"><button class="ph-btn" data-step-to="ph:token">See my token</button></div>
      </div>`}
      <div class="ph-scr" data-flow="ph" data-flow-step="you" ${walk ? `data-part="ph-you"` : ""} hidden>
        ${top(2)}
        <div class="ph-page scroll">${phBrand()}
          <h3>Tell us about you</h3>
          ${prog(3, "Your details")}
          <b class="ph-q">${req("Phone number")}</b><div class="ph-input ph-tel"><span>${MK.dial}</span>${tel}<em>${ic("circle-check")}</em></div>
          ${field("Email", p.email)}
          <div class="ph-two"><div>${field("First name", fName)}</div><div>${field("Last name", lName.join(" "))}</div></div>
          ${field(MK.postcode, post)}
          <b class="ph-q">Do you need financing after the test drive?</b>
          <div class="ph-radios"${walk ? ` data-part="ph-finance"` : ""}>${FIN.map(([key, label]) => `<button class="ph-radio" data-pick="fin" data-sync="pay" data-sync-key="fin=${key}" data-sync-val="${label}"><i></i>${label}</button>`).join("")}</div>
          <b class="ph-q">Where did you hear about us?</b>
          <select class="ph-input ph-sel" data-sync-select="heard" aria-label="Where did you hear about us?"${walk ? ` data-part="ph-heard"` : ""}><option value="" selected disabled>Select where did you hear about us</option>${MK.heard.map(h => `<option>${h}</option>`).join("")}</select>
          <b class="ph-q">Your driving licence <span class="ph-tag">optional</span></b><div class="ph-tiles sm">${["Front", "Back"].map((side, i) => `<button class="ph-tile" data-zone data-sync="licence" data-sync-val="${i ? "Front and back added" : "Front added"}">${ic("camera")}<b>${side}</b><small>Take a photo</small></button>`).join("")}</div><p class="ph-legal">Or show it to your SA at the car.</p>
        </div>
        <div class="ph-foot"><button class="ph-btn" data-step-to="ph:token" data-sync-event="you submitted">Check in</button></div>
      </div>
      ${tokenPanel(t, { flowed: true })}
    </div>`;
  },
  I2: (t) => `<div class="ph">${tokenPanel(t)}</div>`,
  S2: (t) => yardPhone(t, "bring"),
};
