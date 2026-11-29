// ---- The RM's delivery handover (Australia), for the next month: the RM, not a delivery associate, hands the car over ----
// After the delivery is booked, two steps on the RM's Leadverse task. R1, one page: VAS, the rego term, a discount, the
// tax invoice and the contract (with the updated booking confirmation), and the balance. R2: the handover, at the hub
// or by home delivery. The Delivery persona's route (/delivery) is unchanged; this page reuses its state, prices,
// actions and handover parts (delivery.js) and the shell (piston-screens.js, dls.js), on Turbo UI.

const $r = (q) => document.querySelector(q);
D_HOST.max = 1;
D_HOST.root = "#rm-stage";
D_HOST.redraw = () => rmRedraw();

// the steps: [id, stage bar label, title on the screen]
const R_STEPS = [["R1", "Changes and balance", "Changes and balance"], ["R2", "Handover", "Hand the car over"]];

// what still stops R1 from moving on: anything that changes the money must be settled before the keys go
const rmTodo = (s) => [s.disc && s.disc.status === "Awaiting approval" && "the sales manager's approval of the discount", dOutdated(s) && "regenerate the tax invoice",
  !s.signed && "the contract signed", dNeedsConf(s) && "send the updated confirmation", dBalance(s) > 0 && `collect ${money(dBalance(s))}`].filter(Boolean);
const rmGates = (s) => { const g = dGates(s); return { gates: g, clear: g.filter(x => x[1]).length }; };

// ---------------------------------------------------------------- R1: the one page, a SectionCard per part
// the money at a glance: what was booked, what it is now, what's paid and what's left
function rmSummary(s) {
  const a = dPrice(D_BOOKED), b = dPrice(s), bal = dBalance(s);
  return TU.fetchedInfo({ items: [["DAP at booking", money(a.dap)], ["DAP now", `${money(b.dap)}${b.dap !== a.dap ? `<small class="rm-chg">${dDiff(b.dap - a.dap)}</small>` : ""}`],
    ["Paid", money(dPaid(s))], [bal < 0 ? "Refund due" : "Balance due", money(Math.abs(bal))]], cols: 4, attrs: `data-part="summary"` });
}
// the section chips: one per part, green once nothing is left to do there; a tap scrolls to the part
function rmJump(s) {
  const vc = dVasChanges(s), nv = vc.added.length + vc.removed.length, out = dOutdated(s), bal = dBalance(s), wait = s.disc && s.disc.status === "Awaiting approval";
  const items = [["rm-vas", "VAS", nv ? `${nv} change${nv > 1 ? "s" : ""}` : "as booked", true], ["rm-rego", "Rego", `${s.months} months`, true],
    ["rm-disc", "Discount", s.disc ? (wait ? "awaiting approval" : `&minus;${money(s.disc.amount)}`) : "none", !wait],
    ["rm-docs", "Invoice and contract", out ? "to regenerate" : !s.signed ? "to sign" : dNeedsConf(s) ? "confirmation to send" : "up to date", !out && s.signed && !dNeedsConf(s)],
    ["rm-bal", "Balance", bal > 0 ? `${money(bal)} due` : bal < 0 ? `${money(-bal)} refund` : "settled", bal <= 0]];
  return `<div class="tu-chips rm-jump" data-part="jump">${items.map(([id, l, sub, ok]) => TU.chip(`${l} <small>${sub}</small>`, { leadingIcon: ok ? "check-outline" : "caution-outline", active: ok, green: true, attrs: `data-rm-jump="${id}"` })).join("")}</div>`;
}
// VAS: the products on the order and the add row, in one card
function rmVas(s) {
  const vc = dVasChanges(s), n = vc.added.length + vc.removed.length;
  const rows = s.vas.map(v => {
    const booked = D_BOOKED.vas.some(b => b.name === v.name), fixed = v.base ? "Can't remove" : v.state === "Installed" ? "Installed: can't remove" : "";
    return { name: v.name, type: v.type, price: v.price ? money(v.price) : "Free",
      status: { label: v.base ? "Included" : booked ? v.state : "Added today", variant: v.base ? "neutral" : v.state === "Installed" ? "success" : booked ? "information" : "warning" },
      act: fixed ? `<span class="dv-dim">${fixed}</span>` : TU.link("Remove", { attrs: `data-d="vas-rm" data-v="${v.name}"` }) };
  });
  const plans = s.addType ? D_CATALOG[s.addType].filter(([nm]) => !s.vas.some(v => v.name === nm)) : [];
  return TU.sectionCard({ title: "VAS", subtitle: `${s.vas.length} products &middot; ${money(dPrice(s).vas)} &middot; change only if the customer asks`, attrs: `data-part="vas"`,
    badge: n ? { label: `${n} change${n > 1 ? "s" : ""}`, variant: "warning" } : { label: "As booked", variant: "neutral" }, items: [
      TU.dataTable({ columns: [{ key: "name", label: "Product", subTextKey: "type" }, { key: "price", label: "Price", align: "right" }, { key: "status", label: "Status", isBadge: true }, { key: "act", label: "", align: "right" }], rows }),
      `<div class="rm-add">${TU.dropdown({ id: "rm-type", label: "Add a plan type", options: Object.keys(D_CATALOG), value: s.addType, placeholder: "Select plan type", attrs: `data-d-f="addType"` })}
        ${TU.dropdown({ id: "rm-plan", label: "Plan", options: plans.map(([nm, p]) => [nm, `${nm} &middot; ${money(p)}`]), value: s.addPlan, placeholder: s.addType ? "Select plan" : "Pick a plan type first", attrs: `data-d-f="addPlan"${s.addType ? "" : " disabled"}` })}
        ${TU.button("Add", { variant: "secondary", size: "medium", icon: "plus-large-outline", attrs: `data-d="vas-add"${s.addPlan ? "" : " disabled"}` })}</div>`] });
}
// discount: the one on the order (with remove and, above the limit, the approval), or the form to add one
function rmDisc(s) {
  if (s.disc) return D_VIEWS.D4(s).body;
  const f = s.dForm;
  return TU.sectionCard({ title: "Discount", subtitle: `Only if the customer asks. Up to ${money(D_LIMIT)} applies now; above it waits for the sales manager.`, badge: { label: "None", variant: "neutral" }, attrs: `data-part="disc-add"`, items: [
    TU.segmentTabs("d-dtype", [["flat", "Flat ($)"], ["pct", "Percent (%)"]], f.type),
    `<div class="tu-row2">${TU.textInput({ label: f.type === "flat" ? "Amount (AUD)" : "Percent of the car price", value: f.value, id: "dv-dval", required: true, error: s.dErr, hint: f.type === "pct" ? `Of ${money(PCARS[D_CAR].price)}` : "", attrs: `data-d-f="dval" inputmode="numeric"` })}
      ${TU.dropdown({ id: "dv-reason", label: "Reason", options: D_REASONS, value: f.reason, placeholder: "Select a reason", required: true, attrs: `data-d-f="reason"` })}</div>`,
    `<div class="tu-btns">${TU.button("Apply discount", { variant: "secondary", size: "medium", attrs: `data-d="disc-add"` })}</div>`] });
}
// the tax invoice, the contract and the updated confirmation: what changed, then the documents
function rmDocs(s) {
  const a = dPrice(D_BOOKED), b = dPrice(s), out = dOutdated(s), changed = dChanged(s), need = dNeedsConf(s), sent = s.confKey && s.confKey === dKey(s);
  const lab = { rego: `Registration (${s.months === 3 ? "3 months" : `3 &rarr; ${s.months} months`})`, ctp: "CTP insurance", vas: "VAS", delivery: s.free ? "Home delivery (free exception)" : "Delivery", disc: "Discount" };
  const lines = Object.keys(lab).filter(k => a[k] !== b[k]).map(k => ({ label: lab[k], value: k === "disc" ? dDiff(a[k] - b[k]) : dDiff(b[k] - a[k]) }));
  const diff = changed ? TU.paymentDetails([{ label: "DAP at booking", value: money(a.dap) }, ...lines, "sep", { label: "DAP now", value: money(b.dap), highlight: true }], { showShadow: false, attrs: `data-part="docs-diff"` })
    : TU.info("Nothing changed: the booking's tax invoice, contract and confirmation stand.", { state: "positive", icon: "check-outline" });
  const docs = TU.fetchedInfo({ items: [["Tax invoice", `v${s.inv} &middot; ${out ? "outdated" : s.invAt}`], ["Contract of sale", `v${s.contractV} &middot; ${s.signed ? "signed" : "awaiting signature"}`], ["Booking confirmation", sent ? "Updated one sent" : need ? "To send" : "Sent at booking"]], cols: 3 });
  const regen = out ? `<div class="tu-btns">${TU.button("Regenerate the tax invoice", { variant: "primary", size: "medium", icon: "file-text-outline", attrs: `data-d="regen"` })}<span class="dv-dim">${b.dap !== s.contractDap ? "The DAP changed: the contract goes out again on DocuSign." : "Same DAP: the contract stands."}</span></div>` : "";
  const sign = s.signed ? "" : `<div class="tu-btns">${TU.badge(`Contract v${s.contractV} on DocuSign: awaiting the customer's signature`, { variant: "warning", icon: "page-check-signed-document-outline" })}<span class="sp"></span>${TU.link("Simulate: the customer signs", { attrs: `data-d="sign"` })}</div>`;
  const conf = changed && !out ? `<div class="rm-conf" data-part="conf-send"><b>Send the updated booking confirmation</b><div class="tu-chips">${[["email", "email-envelope-outline", "Email"], ["sms", "bubble-text-message-chat-outline", "SMS"], ["whatsapp", "whatsapp", "WhatsApp"]]
    .map(([k, i, l]) => TU.chip(l, { leadingIcon: i, active: sent && s.sent.includes(k), green: true, trailing: `${tui("check-outline", "xs")}Sent`, attrs: `data-d="conf" data-v="${k}"` })).join("")}</div></div>` : "";
  const badge = out ? { label: "To regenerate", variant: "warning" } : !s.signed ? { label: "Awaiting signature", variant: "warning" } : need ? { label: "Confirmation to send", variant: "warning" } : { label: "Up to date", variant: "success" };
  return TU.sectionCard({ title: "Tax invoice and contract", subtitle: "Every change lands on one new tax invoice; a new DAP needs the contract signed again.", badge, attrs: `data-part="docs"`, items: [diff, docs, regen, sign, conf] });
}
function rmPage1(s) {
  const todo = rmTodo(s), ready = s.scen !== "notready", { gates, clear } = rmGates(s), bal = dBalance(s);
  const gateRow = `<div class="tu-sec framed dv-gates" data-part="gates"><b>${clear} of 4 delivery gates clear</b>${gates.map(([n, ok]) => TU.badge(n, { variant: ok ? "success" : "warning", icon: ok ? "check-outline" : "clock-timer-outline" })).join("")}</div>`;
  const sec = (id, html) => `<div class="rm-sec" id="${id}">${html}</div>`;
  const body = rmJump(s) + rmSummary(s) + gateRow
    + (ready ? "" : TU.info("<b>The car isn't ready</b> (QC rework, so Refurb GFD is open). Settle the changes and the balance here; at the handover, offer free home delivery.", { state: "warning", icon: "caution-outline" }))
    + sec("rm-vas", rmVas(s)) + sec("rm-rego", D_VIEWS.D3(s).body) + sec("rm-disc", rmDisc(s)) + sec("rm-docs", rmDocs(s)) + sec("rm-bal", dBalanceCard(s, false));
  return { desc: `${PEOPLE[D_T].name}'s ${PCARS[D_CAR].title}, order ${D_ORDER.id}. The delivery is booked: settle any change and the balance, then hand over.`,
    right: TU.badge(bal > 0 ? `${money(bal)} to collect` : bal < 0 ? `${money(-bal)} refund` : "Settled", { variant: bal > 0 ? "warning" : "success", attrs: `data-part="bal-badge"` }),
    body, hint: todo.length ? `To go: ${todo.join(", ")}` : "All settled: on to the handover", main: { act: "next", label: "Next: handover", ok: !todo.length, icon: "arrow-right", after: true },
    cards: [["Say this", "message-square", "<p>&ldquo;Before I hand over the keys, is there anything you'd like to add or change: extras, the rego term?&rdquo;</p>"],
      ["Rule", "shield-check", `<p>Discounts above ${money(D_LIMIT)} wait for the sales manager. The car can't go while the invoice is outdated, the contract unsigned or money is owed.</p>`]] };
}

// ---------------------------------------------------------------- R2: the handover
function rmPage2(s) {
  const v = D_VIEWS.D7(s);
  if (s.delivered) return v;
  const { clear } = rmGates(s), bal = dBalance(s), out = dOutdated(s);
  const check = TU.fetchedInfo({ title: "Before the keys go", description: "Settled on the previous step", items: [["Delivery gates", `${clear} of 4 clear`], ["Tax invoice", `v${s.inv}${out ? " &middot; outdated" : ""}`],
    ["Contract", s.signed ? "Signed" : "Awaiting signature"], ["Balance", bal > 0 ? `${money(bal)} due` : bal < 0 ? `Refund ${money(-bal)}` : "Settled"]], cols: 4,
    right: rmTodo(s).length ? TU.link("Back to changes and balance", { attrs: `data-d="prev"` }) : TU.badge("Settled", { variant: "success", icon: "check-outline" }), attrs: `data-part="before-keys"` });
  return { ...v, desc: "Confirm how the car goes, then hand it over.", body: check + dModeCard(s) + dHandCard(s) };
}

// ---------------------------------------------------------------- the frame
function rmStages(s) {
  const todo = rmTodo(s).length, sub = [todo ? `${todo} to go` : "Settled", s.delivered ? "Delivered" : s.scheduled ? "With logistics" : "Pending"];
  return `<div class="v2-stages" data-part="stages">${R_STEPS.map(([, n], i) => {
    const st = s.delivered || i < s.step ? "done" : i === s.step ? "cur" : "todo";
    return `<div class="v2-stg ${st} yd-stgd" data-rm-step="${i}"><span class="c">${ic(i ? "key-round" : "list-checks")}</span><b>${i + 1}. ${n}</b><span>${sub[i]}</span></div>`;
  }).join("")}</div>`;
}
function rmScreen(s) {
  const v = s.step ? rmPage2(s) : rmPage1(s), p = PEOPLE[D_T];
  const body = `<div class="v2-body">${dLead(s)}
    <section class="v2-center">${rmStages(s)}<div class="v2-content scrolls dls">${head2(R_STEPS[s.step][2], v.desc, v.right || "")}<div class="tu-stack">${v.body}</div></div>${dFoot(s, v.hint, v.main)}</section>
    ${gptMini(v.cards || [])}</div>`;
  return shell({ active: "tasks", who: "rm", crumb: crumbOf("Tasks", "Delivery handover", `${p.name} - ${D_ORDER.task}`), body }) + (s.modal ? dModal(s) : "");
}

// ---------------------------------------------------------------- the spec beside the screen
const R_SPEC = {
  R1: { purpose: "For the next month the RM hands the car over. Once the delivery is booked, everything that can still change sits on one page: VAS, the rego term, a discount, the tax invoice and the contract, and the balance.",
    parts: ["VAS: add or remove, only if the customer asks", "Rego: 3, 6 or 12 months", `Discount: flat or a percent, with a reason; above ${money(D_LIMIT)} the sales manager approves`, "Tax invoice and contract: regenerate, sign again on DocuSign, send the updated confirmation", "Balance: a payment link or a bank transfer receipt; a refund goes to FinOps at delivery"],
    data: ["VAS catalogue (B2C admin, VAS Sales); 05b VAS Operations tickets", "06_Registration: months, fees, TAC; the state's fee table", "OMS: the price breakup at booking and now", "Document workflow: tax invoice and contract regenerate; DocuSign status", "Notification engine: email, SMS, WhatsApp", "Payments: Stripe link (webhook) or receipt"],
    rules: ["The DAP and the balance move as soon as anything changes", "Every change lands on one new tax invoice; a new DAP re-sends the contract", "The updated confirmation goes out once the invoice is current", "Next stays off until the invoice is current, the contract signed, the confirmation sent, any discount approved and the balance collected"],
    exits: ["R2 Handover"] },
  R2: { purpose: "Hand the car over: at the hub, or by home delivery when the customer asks or the car isn't ready.",
    parts: ["Before the keys go: gates, invoice, contract, balance (read-only)", "Delivery mode: pick-up, or home delivery with the fee or the free exception", "Handover: the actual date and time, or a logistics day and slot"],
    data: ["OMS: delivery mode, slot, actual delivery date, order status", "Logistics: the home delivery task and its handover", "HubSpot: the four gates (Finance GFD, contract signed, registered, Refurb GFD)"],
    rules: ["Pick-up: the car must be ready, the invoice current and the contract signed; then mark it delivered with the actual date", "Home delivery costs the fee unless it is the free delivery exception, confirmed behind a warning", "Home delivery creates a logistics task; their handover marks it delivered", "A refund due creates a FinOps task with the delivery"],
    exits: ["DELIVERED: the task closes", "HOME DELIVERY SCHEDULED, then DELIVERED at the logistics handover"] },
};
const R_OPEN = ["After the month: does the handover go back to the delivery associate (/delivery), or stay with the RM?", "Car prep status: is the four-gate strip enough for the RM, or do they need the Delivery persona's read-only pipelines page too?",
  "Free delivery exceptions given by RMs: the same limit as delivery associates?", "Does a discount above the limit block the handover, or can the car go with the approval pending?"];
function rmSpec(s) {
  const [id, , title] = R_STEPS[s.step], sp = R_SPEC[id];
  const list = (h, icon, items) => `<div class="sp-sec"><h4>${icon ? ic(icon) : ""}${h}</h4><ul class="sp-list">${items.map(x => `<li>${ic("chevron-right")}<span>${x}</span></li>`).join("")}</ul></div>`;
  return `<div class="sp-eyebrow">R &middot; RM handover <span class="trk" style="background:var(--lv-soft); color:var(--lv-soft-ink);">${s.scen === "notready" ? "Car not ready" : "Car ready"}</span><span class="trk" style="background:var(--surface-2);">Australia &middot; next month</span></div>
    <div class="sp-title"><span class="sid">${id}</span><h2>${title}</h2></div>
    <p class="sp-purpose">${sp.purpose}</p>
    <div class="sp-meta"><span>${ic("user")}RM</span><span>${ic("monitor")}Leadverse web</span><span>${ic("layers")}Turbo UI</span></div>
    <div class="sp-changed">${ic("git-merge")}<span>Same steps as the Delivery persona, stitched: D2 to D6 and the balance on one page, then the handover. /delivery is unchanged.</span></div>
    ${list("On this page", "layout-list", sp.parts)}${list("Data", "database", sp.data)}${list("Rules", "scale", sp.rules)}${list("Exits", "log-out", sp.exits)}${list("Open decisions", "circle-help", R_OPEN)}`;
}

// ---------------------------------------------------------------- the page
function rmRail(s) {
  return `<div class="pv-group"><div class="pv-ghead"><span class="pv-gl">R</span><div class="pv-gt"><b>RM handover</b><span>For the next month</span></div></div>
    ${R_STEPS.map(([id, , title], i) => `<button class="pv-item${i === s.step ? " on" : ""}" data-rm-step="${i}"><span class="sid">${id}</span><span class="snm">${title}</span>${ic(s.delivered || i < s.step ? "circle-check" : "monitor")}</button>`).join("")}</div>
    <div class="pv-legend"><div>${ic("info")}VAS, rego and discount change only if the customer asks. The money must be settled before the handover.</div><div>${ic("rotate-ccw")}<button class="linklike" data-d="reset">Start over</button></div></div>`;
}
function rmRender() {
  const s = DS;
  $r("#rm-rail").innerHTML = rmRail(s);
  $r("#rm-stagehead").innerHTML = `<span class="pv-devchip">${ic("monitor")}Leadverse web</span><span class="pv-scrname">${R_STEPS[s.step][0]} &middot; Delivery handover &rsaquo; ${R_STEPS[s.step][2]}</span>`;
  $r("#rm-stage").innerHTML = `<div class="dev dev-desktop" data-kind="desktop"><div class="urlbar">${ic("lock")}<span class="u">c24-lead-verse-ui.cars24.team/tasks/${D_ORDER.task}/handover</span></div><div class="viewport"><div class="scr">${rmScreen(s)}</div></div></div>`;
  $r("#rm-stagefoot").innerHTML = `<button class="pv-navbtn" data-rm-step="0"${s.step ? "" : " disabled"}>${ic("chevron-left")}R1</button><span class="pos">Step ${s.step + 1} of 2</span><button class="pv-navbtn" data-rm-step="1"${s.step ? " disabled" : ""}>R2${ic("chevron-right")}</button>`;
  $r("#rm-spec").innerHTML = rmSpec(s);
  document.querySelectorAll("#rm-scen button").forEach(b => b.classList.toggle("on", b.dataset.scen === s.scen));
  const h = `#${s.scen === "notready" ? "notready-" : ""}${R_STEPS[s.step][0]}`;
  try { if (location.hash !== h) history.replaceState(null, "", h); } catch (e) { /* sandboxed viewers may refuse */ }
  if (window.lucide) lucide.createIcons();
  dFit();
  dMount();
}
// keep the action area's scroll when the same step draws again
function rmRedraw() {
  const sc = $r("#rm-stage .v2-content"), top = sc ? sc.scrollTop : 0, step = DS.step;
  rmRender();
  const sc2 = $r("#rm-stage .v2-content");
  if (sc2 && DS.step === step) sc2.scrollTop = top;
}
// scroll the long page to a part; the screen is scaled, so measure in its own pixels
function rmJumpTo(id) {
  const sc = $r("#rm-stage .v2-content"), el = $r(`#rm-stage #${id}`);
  if (!sc || !el) return;
  const k = sc.getBoundingClientRect().height / sc.offsetHeight || 1;
  sc.scrollTo({ top: sc.scrollTop + (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) / k - 56, behavior: "smooth" });
}
function rmBoot() {
  const m = location.hash.match(/^#(notready-)?(R[12])$/);
  if (m) { DS = dNew(m[1] ? "notready" : "ready"); DS.step = m[2] === "R2" ? 1 : 0; }
  document.addEventListener("click", (e) => {
    // the folded CarGPT strip opens its tips; a click elsewhere closes them
    const menu = e.target.closest("#rm-stage [data-menu]");
    document.querySelectorAll("#rm-stage .v2-menu").forEach(x => { if (!menu || x !== menu.nextElementSibling) x.hidden = true; });
    if (menu) { const pop = menu.nextElementSibling; if (pop) pop.hidden = !pop.hidden; return; }
    const step = e.target.closest("[data-rm-step]");
    if (step && !step.disabled) { DS.step = Math.max(0, Math.min(1, +step.dataset.rmStep)); rmRender(); return; }
    const sc = e.target.closest("#rm-scen [data-scen]");
    if (sc) { const at = DS.step; DS = dNew(sc.dataset.scen); DS.step = at; rmRender(); return; }
    const jump = e.target.closest("#rm-stage [data-rm-jump]");
    if (jump) { rmJumpTo(jump.dataset.rmJump); return; }
    const ch = e.target.closest("#rm-stage [data-choice]");
    if (ch) { const g = ch.dataset.choice; if (g === "d-months") DS.months = +ch.dataset.value; else if (g === "d-mode") { DS.mode = ch.dataset.value; if (DS.mode === "pickup") DS.free = false; } rmRedraw(); return; }
    const tab = e.target.closest("#rm-stage [data-tu-tabs] [data-tab]");
    if (tab) { const g = tab.closest("[data-tu-tabs]").dataset.tuTabs; if (g === "d-dtype") DS.dForm.type = tab.dataset.tab; else if (g === "d-payvia") DS.payVia = tab.dataset.tab; rmRedraw(); return; }
    const a = e.target.closest("#rm-stage [data-d], #rm-rail [data-d]");
    if (a && !a.disabled) { e.preventDefault(); dAct(a.dataset.d, a); }
  });
  window.addEventListener("resize", dFit);
  rmRender();
}
rmBoot();
