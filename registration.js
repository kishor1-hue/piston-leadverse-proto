// ---- The Registration persona (Australia): the 06_Registration ticket, from pre-checks to a registered car ----
// HubSpot today: workflow TW04 opens the ticket at To be Registered once the RWC is done, and gives it to the rego team.
// The registration associate types the rego number and expiry and moves it to Registration Complete in one save; an
// order without rego (an EGC sale) is moved to No Rego - EGC Sale by hand. On Leadverse: G1 pre-checks, read-only,
// except the rego option of an order that didn't opt for rego (CX may come back with the customer's change of mind);
// G2 the registration itself: the details, the documents, the status. The left panel lists every registration
// property under its HubSpot label; the spec shows the ones each step's tap updates.
// Reuses the PISTON data (PEOPLE, PCARS in the Australian market) and the shell (piston-screens.js, dls.js).

applyMarket("au");
PSTAFF.rego = { name: "Chris Taylor", init: "CT", role: "Registration" };
STAFF_AV.rego = "CT";

const $g = (q) => document.querySelector(q);
const G_T = "booked";
const G_CAR = "c1";
const G_ORDER = { id: "BK-88213", ticket: "TK-8842", sale: "22 Nov 2026", delivery: "Sat 28 Nov 2026", rwc: "27 Nov 2026", gfd: "26 Nov 2026", payment: "100% Online", entered: "27 Nov 2026, 3:12 PM" };
const G_VEH = { vin: "JM0BP2HY3M0123456", engine: "PE20456789", body: "Sedan", colour: "Machine Grey", build: "03/2021", compliance: "04/2021" };
const G_CUST = { VIC: { address: "12 Swan Street, Richmond VIC 3121", licence: "&bull;&bull;&bull;&bull;4821", exp: "14 Aug 2029" },
  NSW: { address: "4 King Street, Newtown NSW 2042", licence: "&bull;&bull;&bull;&bull;9017", exp: "02 Mar 2028" },
  QLD: { address: "88 Logan Road, Woolloongabba QLD 4102", licence: "&bull;&bull;&bull;&bull;3365", exp: "19 Jan 2030" } };
// the rego and CTP per term (placeholder rates, as on the delivery page: the build reads each state's fee table),
// the optional rego handling charge, the plates per state with their charges, the payment cards
const G_FEES = { 3: { rego: 173, ctp: 147 }, 6: { rego: 346, ctp: 294 }, 12: { rego: 692, ctp: 588 } };
const G_HANDLING = 599;
const G_PLATES = { VIC: [["STANDARD", "Standard plates", 0], ["BW", "Black & White plates", 207], ["SLIM", "Slimline Blue plates", 172]],
  NSW: [["STANDARD", "Standard plates", 0], ["PREMIUM", "Premium plates", 139]], QLD: [["STANDARD", "Standard plates", 0]] };
const G_PAY = ["Company card 1", "Company card 2", "Direct debit"];
// the ticket's stages by state: VIC generates a certificate, QLD submits to TMR, NSW goes straight to complete
const G_STAGES = { VIC: ["To be Registered", "Generate VIC certificate", "Registration Complete"], QLD: ["To be Registered", "Registration Submitted (QLD)", "Registration Complete"], NSW: ["To be Registered", "Registration Complete"] };
const G_AUTH = { VIC: "VicRoads", NSW: "Service NSW", QLD: "TMR" };
const G_STEPS = [["G1", "Pre-checks", "Registration pre-checks"], ["G2", "Register", "Register the car"]];
const G_TODAY = "2026-11-29";

// ---------------------------------------------------------------- state
function gNew(scen, st) {
  const opted = scen !== "egc";
  return { step: 0, scen, st, months: opted ? 3 : 0, plate: "STANDARD", choice: opted ? "rego" : "", addMonths: 3, addPlate: "STANDARD", saved: false, egc: false, g1done: false,
    regoNo: "", created: "", expiry: "", checkDigit: "", fees: "", tac: "", payMode: "", docs: [], plates: false, status: 0, registered: false };
}
let GS = gNew("opted", "VIC");
const gOpted = (s) => s.months > 0;
const gVic = (s) => s.st === "VIC";
const gFee = (s) => gOpted(s) ? G_FEES[s.months] : { rego: 0, ctp: 0 };
const gPlate = (s, v = s.plate) => (G_PLATES[s.st].find(p => p[0] === v) || G_PLATES[s.st][0]);
const gDate = (iso) => iso ? iso.split("-").reverse().join("/") : "";
const gAddMonths = (iso, m) => { const d = new Date(iso + "T00:00:00"); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };
const gDocs = (s) => [["cert", "Registration certificate", `From ${G_AUTH[s.st]}`], ["receipt", "Registration fee receipt", `The tax invoice from ${G_AUTH[s.st]}`], ...(s.st === "NSW" ? [["ctp", "CTP green slip", "The insurer's certificate"]] : [])];
const gStage = (s) => s.egc ? "No Rego - EGC Sale" : s.registered ? "Registration Complete" : G_STAGES[s.st][s.status];
// G2's required fields; the VIC ones are VicRoads requirements (empty on every completed ticket in HubSpot today)
function gErr(s) {
  const e = {};
  if (s.regoNo && !/^[A-Z0-9 ]{2,8}$/i.test(s.regoNo.trim())) e.regoNo = "Letters and numbers only, up to 8";
  if (s.checkDigit && !/^\d$/.test(s.checkDigit)) e.checkDigit = "One digit";
  if (s.expiry && s.created && s.expiry <= s.created) e.expiry = "After the created date";
  return e;
}
function gTodo(s) {
  const e = gErr(s), miss = (v) => !String(v).trim();
  return [miss(s.regoNo) && "the rego number", gVic(s) && miss(s.created) && "the created date", miss(s.expiry) && "the expiry date", gVic(s) && miss(s.checkDigit) && "the check digit",
    miss(s.fees) && "the fees charged", gVic(s) && miss(s.tac) && "the TAC charge", !s.payMode && "the payment mode",
    ...gDocs(s).filter(([k]) => !s.docs.includes(k)).map(([, l]) => l.toLowerCase()), !s.plates && "the plates fitted", Object.keys(e).length && "fix the errors"].filter(Boolean);
}

// ---------------------------------------------------------------- the properties each step updates (HubSpot names)
// { at: the step whose tap sets it, obj: ticket | deal, key, label, before, after }
function gProps(s) {
  const P = (at, obj, key, label, before, after) => ({ at, obj, key, label, before, after });
  const out = [];
  if (s.scen === "egc") {
    if (s.choice === "egc") out.push(P(0, "ticket", "hs_pipeline_stage", "Ticket status", "To be Registered", "No Rego - EGC Sale"), P(0, "deal", "customer_promise_rego", "Customer Promise (Rego)", "No Rego - EGC Sale", "No Rego - EGC Sale (confirmed)"));
    if (s.choice === "rego") {
      const f = G_FEES[s.addMonths], pl = gPlate(s, s.addPlate);
      out.push(P(0, "deal", "rego_months", "Registration months opted", "0", String(s.addMonths)), P(0, "deal", "customer_promise_rego", "Customer Promise (Rego)", "No Rego - EGC Sale", `${s.addMonths} months rego`),
        P(0, "deal", "registration_fee", "Registration Fee", money(0), money(f.rego)), P(0, "deal", "ctp", "CTP", money(0), money(f.ctp)),
        P(0, "deal", "optional_rego_handling_charges", "Optional Rego handling charges", money(0), money(G_HANDLING)), P(0, "deal", "number_plate", "number plate", "&mdash;", pl[0] === "STANDARD" ? "STANDARD" : "PREMIUM"),
        P(0, "task", "rm_task", "RM task", "&mdash;", `Collect ${money(f.rego + f.ctp + G_HANDLING + pl[2])}, new tax invoice`));
    }
  }
  if (!s.egc) {
    const v = (x) => String(x).trim() || "";
    out.push(P(1, "ticket", "registration_number", "Registration Number (Ticket)", "&mdash;", v(s.regoNo).toUpperCase()));
    if (gVic(s)) out.push(P(1, "ticket", "registration_created_date", "Registration created date", "&mdash;", gDate(s.created)));
    out.push(P(1, "ticket", "registration_expiry_date", "Registration Expiry Date", "&mdash;", gDate(s.expiry)));
    if (gVic(s)) out.push(P(1, "ticket", "check_digit", "Check digit", "&mdash;", v(s.checkDigit)), P(1, "ticket", "tac", "TAC charge", "&mdash;", s.tac ? money(+s.tac) : ""));
    out.push(P(1, "ticket", "registration_fees_charged", "Registration Fees Charged", "&mdash;", s.fees ? money(+s.fees) : ""), P(1, "ticket", "registration_payment_mode", "Registration Payment Mode", "&mdash;", s.payMode),
      P(1, "ticket", "registration_invoice_link", "Registration Invoice Link", "&mdash;", s.docs.includes("receipt") ? "receipt.pdf" : ""));
    if (gVic(s)) out.push(P(1, "ticket", "publicly_shared_registration_certificate__vic_only_", "Publicly shared registration certificate", "&mdash;", s.docs.includes("cert") ? "certificate.pdf" : ""));
    out.push(P(1, "ticket", "number_plates_attached__front_and_back__with_cars24_plate_frames_", "Number plates attached with Cars24 frames?", "&mdash;", s.plates ? "Yes" : ""),
      P(1, "ticket", "registration_complete_confirmation", "Registration Complete Confirmation", "&mdash;", "Yes"),
      P(1, "ticket", "hs_pipeline_stage", "Ticket status", G_STAGES[s.st][Math.min(s.status, G_STAGES[s.st].length - 2)], "Registration Complete"),
      P(1, "deal", "registration_details", "Registration Number (deal)", "&mdash;", v(s.regoNo).toUpperCase()), P(1, "deal", "registration_expiry_date__ticket_", "Registration Expiry Date (Ticket)", "&mdash;", gDate(s.expiry)),
      P(1, "deal", "registration_readiness", "Registration readiness", "Ready for registration", "Registered"), P(1, "deal", "dealstage", "Deal stage (workflow TW05)", "5: Awaiting Registration", "6: Awaiting Refurb GFD"));
  }
  return out;
}
const gPSt = (s, p) => (p.at === 0 ? s.g1done : s.registered) ? "upd" : p.at === s.step ? "now" : "later";

// ---------------------------------------------------------------- the left panel: registration properties, HubSpot labels
function gPane(s) {
  const p = PEOPLE[G_T], c = PCARS[G_CAR], f = gFee(s), pl = gPlate(s), vic = gVic(s), stage = gStage(s);
  const [tone, label] = s.egc ? ["amber", "No Rego - EGC Sale"] : s.registered ? ["green", "Registration Complete"] : ["violet", stage];
  const f1 = (k, v, tag = "", fresh = false) => `<div class="v2-f"><div><small>${k}</small><b class="${v ? (fresh ? "fresh" : "") : "empty"}">${v || "&mdash;"}</b></div>${tag ? `<span class="tag">${tag}</span>` : ""}</div>`;
  const vicOnly = (k, v, fresh) => vic ? f1(k, v, "VIC", fresh) : f1(k, `Not used in ${s.st}`, "VIC only");
  const reg = s.registered, val = (x) => reg ? x : "";
  return `<aside class="v2-lead rg-pane" data-part="pane">
    <div class="v2-lh"><span class="v2-av lg">${inits(p.name)}</span><div><b>${p.name}</b><span class="v2-pill ${tone}">${label}</span></div><div class="v2-lh-ic">${ic("square-pen")}${ic("menu")}</div></div>
    <div class="v2-ltabs"><span class="on">${ic("file-badge")}Registration</span><span>${ic("car")}Order</span><span>${ic("file-text")}Documents</span><span>${ic("history")}Activity</span></div>
    <div class="v2-lscroll">
      <div class="v2-sec">Ticket<small>06_Registration</small></div>
      <div class="v2-group">${f1("Ticket name", `${c.appt}-${G_ORDER.id}, Mazda:Mazda3(Registration)`)}${f1("Ticket status", stage, "", s.egc || reg)}${f1("Ticket owner", PSTAFF.rego.name)}${f1("Delivery state (Ticket)", s.st)}${f1("Date entered current stage", G_ORDER.entered)}${f1("Escalation Category: Registration (Ticket)", "")}</div>
      <div class="v2-sec">Rego on the order<small>deal</small></div>
      <div class="v2-group">${f1("Registration months opted", String(s.months), "", s.saved)}${f1("Customer Promise (Rego)", gOpted(s) ? `${s.months} months rego` : "No Rego - EGC Sale", "", s.saved)}${f1("Registration Fee", money(f.rego), "", s.saved)}${f1("CTP", money(f.ctp), "", s.saved)}
        ${f1("Optional Rego handling charges", money(gOpted(s) ? G_HANDLING : 0), "", s.saved)}${f1("number plate", gOpted(s) ? (pl[0] === "STANDARD" ? "STANDARD" : "PREMIUM") : "")}${f1("Number Plate Type & Respective Charges", gOpted(s) && pl[2] ? `${pl[1]} (${money(pl[2])})` : "")}${f1("Registration readiness", reg ? "Registered" : gOpted(s) ? "Ready for registration" : "", "", reg)}</div>
      <div class="v2-sec">Registration<small>ticket</small></div>
      <div class="v2-group">${f1("Registration Number (Ticket)", val(s.regoNo.toUpperCase()), "", reg)}${vicOnly("Registration created date", val(gDate(s.created)), reg)}${f1("Registration Expiry Date", val(gDate(s.expiry)), "", reg)}${vicOnly("Check digit", val(s.checkDigit), reg)}${vicOnly("TAC charge", val(s.tac ? money(+s.tac) : ""), reg)}
        ${f1("Registration Fees Charged", val(s.fees ? money(+s.fees) : ""), "", reg)}${f1("Registration Payment Mode", val(s.payMode), "", reg)}${f1("Registration Invoice Link", val(s.docs.includes("receipt") ? "receipt.pdf" : ""), "", reg)}${vicOnly("Publicly shared registration certificate", val(s.docs.includes("cert") ? "certificate.pdf" : ""), reg)}
        ${f1("Number plates attached with Cars24 frames?", val(s.plates ? "Yes" : ""), "", reg)}${f1("Registration Complete Confirmation", val("Yes"), "", reg)}${f1("Registration Plates Returned to Rego Team", "")}</div>
      <div class="v2-sec">Vehicle</div>
      <div class="v2-group">${f1("VIN from Deal", G_VEH.vin)}${f1("Engine Number (Ticket)", G_VEH.engine)}${f1("Body Type", G_VEH.body)}${f1("Vehicle Colour", G_VEH.colour)}${f1("Build date", G_VEH.build)}${f1("Compliance date", G_VEH.compliance)}${f1("Odometer", c.km)}${f1("Vehicle State", "VIC")}</div>
      <div class="v2-sec">Customer</div>
      <div class="v2-group">${f1("Name", p.name)}${f1("Customer drivers licence number", G_CUST[s.st].licence)}${f1("Driver Licence State", s.st)}${f1("Customer Licence Expiry Date", G_CUST[s.st].exp)}${f1("Customer Current Address", G_CUST[s.st].address)}${f1("Customer Type", "Post BC")}</div>
      <div class="v2-sec">Order<small>deal</small></div>
      <div class="v2-group">${f1("Order ID", G_ORDER.id)}${f1("Date of Sale", G_ORDER.sale)}${f1("Payment mode", G_ORDER.payment)}${f1("Finance GFD Date", G_ORDER.gfd)}${f1("RWC Completed Date", G_ORDER.rwc)}${f1("Booked Delivery Date", G_ORDER.delivery)}</div>
    </div>
  </aside>`;
}

// ---------------------------------------------------------------- the steps: the action area of each, on Turbo UI
const G_VIEWS = {
  // G1 · read-only pre-checks; the rego option is editable only when the order didn't opt for rego
  G1(s) {
    const p = PEOPLE[G_T], c = PCARS[G_CAR], f = gFee(s), pl = gPlate(s), egcOrder = s.scen === "egc";
    const checks = [["RWC complete", true], ["Finance GFD", true], ["Contract signed", true], [`Licence: ${s.st}`, true], [`Address in ${s.st}`, true]];
    const gates = `<div class="tu-sec framed dv-gates" data-part="prechecks"><b>${checks.length} of ${checks.length} pre-checks clear</b>${checks.map(([n, ok]) => TU.badge(n, { variant: ok ? "success" : "warning", icon: ok ? "check-outline" : "clock-timer-outline" })).join("")}</div>`;
    const ro = TU.info("Read-only: this comes from the order, the customer and the car. Only the rego option of an order without rego can change here.", { icon: "eye-open-show-see-reveal-look-visible-outline" });
    const cust = TU.fetchedInfo({ title: "Customer", items: [["Name", p.name], ["Licence", `${s.st} &middot; ${G_CUST[s.st].licence}`], ["Licence expiry", G_CUST[s.st].exp], ["Address", G_CUST[s.st].address], ["Delivery state", s.st], ["Customer type", "Post BC"]], cols: 3, attrs: `data-part="customer"` });
    const veh = TU.fetchedInfo({ title: "Vehicle", items: [["Car", c.title], ["VIN", G_VEH.vin], ["Engine number", G_VEH.engine], ["Body type", G_VEH.body], ["Colour", G_VEH.colour], ["Build and compliance", `${G_VEH.build} &middot; ${G_VEH.compliance}`], ["Odometer", c.km], ["Vehicle state", "VIC"], ["RWC completed", G_ORDER.rwc]], cols: 3, attrs: `data-part="vehicle"` });
    const order = TU.fetchedInfo({ title: "Order", items: [["Order ID", G_ORDER.id], ["Date of sale", G_ORDER.sale], ["Payment mode", G_ORDER.payment], ["Finance GFD", G_ORDER.gfd], ["Booked delivery", G_ORDER.delivery], ["Ticket", `${G_ORDER.ticket} &middot; ${gStage(s)}`]], cols: 3, attrs: `data-part="order"` });
    let rego;
    if (!egcOrder || s.saved) {
      // opted at checkout (or added through CX): read-only
      rego = TU.sectionCard({ title: "Rego option", subtitle: s.saved ? "Added on this ticket after the customer asked CX" : "Opted at checkout", attrs: `data-part="rego-option"`, badge: { label: s.saved ? "Added" : "Opted", variant: "success" },
        items: [TU.paymentDetails([{ label: "Registration term", value: `${s.months} months` }, { label: "Number plates", value: `${pl[1]}${pl[2] ? ` &middot; ${money(pl[2])}` : ""}` }, { label: "Registration fee", value: money(f.rego) }, { label: "CTP", value: money(f.ctp) }, { label: "Rego handling", value: money(G_HANDLING) }, "sep", { label: "Rego on the order", value: money(f.rego + f.ctp + G_HANDLING + pl[2]), highlight: true }], { showShadow: false }),
          s.saved ? TU.info(`The RM has a task to collect ${money(f.rego + f.ctp + G_HANDLING + pl[2])} and send the new tax invoice. Register once it's paid.`, { state: "brand" }) : ""] });
    } else if (s.egc) {
      rego = TU.sectionCard({ title: "Rego option", attrs: `data-part="rego-option"`, badge: { label: "EGC sale", variant: "warning" }, items: [TU.info("Closed as No Rego - EGC Sale: the customer registers the car themselves. If they change their mind, CX reopens the ticket.", { state: "warning", icon: "caution-outline" })] });
    } else {
      // not opted: editable, since CX may come back with the customer's change of mind
      const fa = G_FEES[s.addMonths], pa = gPlate(s, s.addPlate);
      rego = TU.sectionCard({ title: "Rego option", subtitle: "Not opted at checkout: the car was sold excluding government charges (EGC). CX may ask to add rego later.", attrs: `data-part="rego-option"`, badge: { label: "Not opted", variant: "warning" }, items: [
        TU.radios({ label: "What does the customer want?", items: [["egc", "Keep as EGC sale: they register it"], ["rego", "Add rego: the customer asked CX"]], value: s.choice, required: true, attrs: `data-g-r="choice"` }),
        ...(s.choice === "rego" ? [
          TU.choiceTiles("g-months", [3, 6, 12].map(m => ({ value: String(m), label: `${m} months`, sub: money(G_FEES[m].rego + G_FEES[m].ctp) })), String(s.addMonths), 3),
          TU.dropdown({ id: "g-plate", label: "Number plates", options: G_PLATES[s.st].map(([v, l, ch]) => [v, `${l}${ch ? ` &middot; ${money(ch)}` : ""}`]), value: s.addPlate, required: true, attrs: `data-g-f="addPlate"` }),
          TU.paymentDetails([{ label: "Registration fee", value: money(fa.rego) }, { label: "CTP", value: money(fa.ctp) }, { label: "Rego handling", value: money(G_HANDLING) }, ...(pa[2] ? [{ label: pa[1], value: money(pa[2]) }] : []), "sep", { label: "Added to the balance", value: money(fa.rego + fa.ctp + G_HANDLING + pa[2]), highlight: true }], { showShadow: false }),
          TU.info("Saving updates the deal's rego fields and gives the RM a task to collect the difference and send the new tax invoice.", { state: "brand" })] : [])] });
    }
    const main = s.egc ? { act: "none", label: "Closed: EGC sale", ok: false, icon: "check" }
      : egcOrder && !s.saved ? (s.choice === "egc" ? { act: "egc", label: "Close as No Rego - EGC Sale", ok: true, icon: "check" } : s.choice === "rego" ? { act: "saverego", label: "Save and continue", ok: true, icon: "arrow-right", after: true } : { act: "none", label: "Next: register", ok: false, icon: "arrow-right", after: true })
      : { act: "next", label: "Next: register the car", ok: true, icon: "arrow-right", after: true };
    return { desc: `${p.name}'s ${c.title}, order ${G_ORDER.id}, delivering in ${s.st}. Check everything the transport department needs.`,
      right: TU.badge(egcOrder && !s.saved ? (s.egc ? "EGC sale" : "Rego not opted") : `${s.months} months rego`, { variant: egcOrder && !s.saved ? "warning" : "success" }),
      body: gates + ro + rego + cust + veh + order,
      hint: s.egc ? "Ticket closed as No Rego - EGC Sale" : egcOrder && !s.saved ? (s.choice ? (s.choice === "egc" ? "Ready to close as an EGC sale" : "Save the rego option to continue") : "To go: what the customer wants") : "All pre-checks clear", main,
      cards: [["Check", "list-checks", `<p>The licence and the address must match the delivery state (${s.st}); ${G_AUTH[s.st]} rejects a mismatch.</p>`]] };
  },

  // G2 · the registration: the details, the documents, the status
  G2(s) {
    const e = gErr(s), vic = gVic(s), pl = gPlate(s), stages = G_STAGES[s.st];
    if (s.registered) {
      const body = TU.successHeader({ title: "Car registered", sub: `${s.regoNo.toUpperCase()} &middot; ${s.months} months, expires ${gDate(s.expiry)} &middot; ${G_AUTH[s.st]}` })
        + TU.fetchedInfo({ title: "Recorded on the ticket and the deal", items: [["Registration number", s.regoNo.toUpperCase()], ["Expiry", gDate(s.expiry)], ...(vic ? [["Created", gDate(s.created)], ["Check digit", s.checkDigit], ["TAC charge", money(+s.tac)]] : []), ["Fees charged", money(+s.fees)], ["Paid with", s.payMode], ["Ticket status", "Registration Complete"], ["Deal", "6: Awaiting Refurb GFD"]], cols: 3, attrs: `data-part="registered"` })
        + TU.info("The deal moves on to Awaiting Refurb GFD (workflow TW05). The RM and the delivery associate see the rego number and expiry on the order.", { state: "brand" });
      return { desc: "The ticket is closed.", right: TU.badge("Registration Complete", { variant: "success", icon: "check-outline" }), body, hint: "Ticket closed", main: { act: "none", label: "Registered", ok: false, icon: "check" } };
    }
    const status = TU.sectionCard({ title: "Status", subtitle: `${G_AUTH[s.st]} &middot; ${stages.join(" &rarr; ")}`, attrs: `data-part="status"`, badge: { label: stages[s.status], variant: "information" }, items: [
      TU.stepper(stages.map((n, i) => ({ label: n.replace(" (QLD)", ""), number: i + 1, status: i < s.status ? "completed" : i === s.status ? "active" : "default" }))),
      s.status < stages.length - 2 ? `<div class="tu-btns">${TU.button(`Move to ${stages[s.status + 1]}`, { variant: "secondary", size: "small", icon: "arrow-right-outline", attrs: `data-g="status"` })}<span class="dv-dim">${s.st === "VIC" ? "Once the certificate is generated in VicRoads." : "Once it's submitted to TMR."}</span></div>` : ""] });
    const sample = `<div class="rg-sample">${TU.link("Use sample details", { attrs: `data-g="sample"` })}</div>`;
    const det = TU.sectionCard({ title: "Registration details", subtitle: `As issued by ${G_AUTH[s.st]}. ${vic ? "VIC needs the created date, the check digit and the TAC charge." : ""}`, attrs: `data-part="details"`, items: [sample,
      `<div class="rg-row3">${TU.textInput({ label: "Registration number", value: s.regoNo, id: "g-rego", required: true, placeholder: "1QZ4KT", hint: "The plate", error: e.regoNo, attrs: `data-g-f="regoNo" autocomplete="off"` })}
        ${vic ? TU.textInput({ label: "Registration created date", type: "date", value: s.created, id: "g-created", required: true, hint: "VicRoads required field", attrs: `data-g-f="created"` }) : ""}
        ${TU.textInput({ label: "Registration expiry date", type: "date", value: s.expiry, id: "g-expiry", required: true, hint: `${s.months} months from registration`, error: e.expiry, attrs: `data-g-f="expiry"` })}
        ${vic ? TU.textInput({ label: "Check digit", value: s.checkDigit, id: "g-check", required: true, hint: "VicRoads registration requirement", error: e.checkDigit, attrs: `data-g-f="checkDigit" inputmode="numeric" maxlength="1" autocomplete="off"` }) : ""}</div>`,
      `<div class="rg-row3">${TU.textInput({ label: "Registration fees charged (AUD)", value: s.fees, id: "g-fees", required: true, hint: `On the order: ${money(gFee(s).rego)}`, attrs: `data-g-f="fees" inputmode="numeric"` })}
        ${vic ? TU.textInput({ label: "TAC charge (AUD)", value: s.tac, id: "g-tac", required: true, hint: `CTP on the order: ${money(gFee(s).ctp)}`, attrs: `data-g-f="tac" inputmode="numeric"` }) : ""}
        ${TU.dropdown({ id: "g-pay", label: "Registration payment mode", options: G_PAY, value: s.payMode, placeholder: "Select how it was paid", required: true, attrs: `data-g-f="payMode"` })}</div>`,
      TU.fetchedInfo({ items: [["Term", `${s.months} months`], ["Number plates", pl[1]], ["State", s.st]], cols: 3 })] });
    const docs = TU.sectionCard({ title: "Documents", subtitle: "JPG, PNG or PDF, up to 5 MB each", attrs: `data-part="docs"`, badge: { label: `${s.docs.length} of ${gDocs(s).length}`, variant: s.docs.length === gDocs(s).length ? "success" : "neutral" },
      items: gDocs(s).map(([k, t, d]) => TU.fileUploadCard({ title: t, description: d, uploaded: s.docs.includes(k), previewLabel: "PDF", badge: s.docs.includes(k) ? TU.badge("Uploaded", { variant: "success", size: "xs" }) : "", cta: s.docs.includes(k) ? "" : TU.link("Use a sample", { attrs: `data-g="doc" data-v="${k}"` }) })) });
    const plates = TU.sectionCard({ title: "Number plates", attrs: `data-part="plates"`, items: [TU.checkbox("Number plates attached front and back, with CARS24 plate frames", { checked: s.plates, sub: pl[1], attrs: `data-g="plates"` })] });
    const todo = gTodo(s);
    return { desc: `Fill what ${G_AUTH[s.st]} issued, upload the papers, then mark the car registered.`, right: TU.badge(stages[s.status], { variant: "information" }),
      body: status + det + docs + plates, hint: todo.length ? `To go: ${todo.join(", ")}` : "Ready: mark the car registered", main: { act: "register", label: "Mark car registered", ok: !todo.length, icon: "check" },
      cards: [["Rule", "shield-check", "<p>Copy the number and the dates exactly as on the certificate. The expiry goes on the order for the customer and the delivery team.</p>"]] };
  },
};

// ---------------------------------------------------------------- the frame
function gStages(s) {
  const sub = [s.egc ? "EGC sale" : s.g1done ? "Done" : "Read-only", s.registered ? "Registered" : s.egc ? "Not needed" : "Pending"];
  return `<div class="v2-stages" data-part="stages">${G_STEPS.map(([, n], i) => {
    const st = (i === 0 && s.g1done) || (i === 1 && s.registered) ? "done" : i === s.step ? "cur" : "todo";
    return `<div class="v2-stg ${st} yd-stgd" data-g-step="${i}"><span class="c">${ic(i ? "file-badge" : "list-checks")}</span><b>${i + 1}. ${n}</b><span>${sub[i]}</span></div>`;
  }).join("")}</div>`;
}
function gFoot(s, hint, main) {
  return `<div class="v2-foot" data-part="foot"><button class="v2-btn" ${s.step ? `data-g="prev"` : "disabled"}>${ic("arrow-left")}Previous</button>
    <span class="v2-hint" data-g-hint>${hint}</span>
    <div class="v2-split"><button class="v2-btn primary" data-g="${main.act}" data-g-main${main.ok ? "" : " disabled"}>${main.icon && !main.after ? ic(main.icon) : ""}${main.label}${main.icon && main.after ? ic(main.icon) : ""}</button></div></div>`;
}
function gScreen(s) {
  const [, , title] = G_STEPS[s.step], v = G_VIEWS[G_STEPS[s.step][0]](s), p = PEOPLE[G_T];
  const body = `<div class="v2-body">${gPane(s)}
    <section class="v2-center">${gStages(s)}<div class="v2-content scrolls dls" data-g-scroll>${head2(title, v.desc, v.right || "")}<div class="tu-stack">${v.body}</div></div>${gFoot(s, v.hint, v.main)}</section>
    ${gptMini(v.cards || [])}</div>`;
  return shell({ active: "tasks", who: "rego", crumb: crumbOf("Tasks", "Registration", `${p.name} - ${G_ORDER.ticket}`), body });
}

// ---------------------------------------------------------------- the spec beside the screen
const G_SPEC = {
  G1: { purpose: "Before registering, check everything the transport department needs: the customer, the car, the order, and whether the customer opted for rego. All read-only, except the rego option of an order without rego: CX may come back with the customer's change of mind.",
    data: ["Ticket 06_Registration: opened by workflow TW04 when the RWC is done, owner from the rego team", "Deal: rego_months, customer_promise_rego, registration_fee, ctp, optional_rego_handling_charges, number_plate", "Customer: licence number, state and expiry; current address", "Car: VIN, engine number, body type, colour, build and compliance dates, odometer"],
    rules: ["Licence and address must match the delivery state", "Opted (3, 6 or 12 months): read-only; changing the term belongs to the RM before handover", "Not opted: keep it as an EGC sale (the ticket closes as No Rego - EGC Sale) or add rego; adding it updates the deal and gives the RM a task to collect the difference", "In HubSpot since 1 Sep: 288 of 3,113 deposits had no rego (9%); 95 tickets closed as EGC"],
    exits: ["G2 Register the car", "NO REGO - EGC SALE: the ticket closes"] },
  G2: { purpose: "Register the car with the state's transport department, record what it issued, upload the papers, and close the ticket.",
    data: ["Ticket: registration_number, registration_expiry_date, registration_fees_charged, registration_payment_mode, registration_invoice_link", "VIC only: registration_created_date, check_digit, tac, the publicly shared certificate", "Deal: registration_details, registration_expiry_date__ticket_, registration_readiness"],
    rules: ["Required: the rego number, the expiry, the fees, the payment mode, the documents and the plates fitted", "VIC also needs the created date, the check digit and the TAC charge. In HubSpot these are empty on all 1,844 completed tickets since 1 Sep; Leadverse makes them required", "Status by state: VIC generates the certificate, QLD submits to TMR, NSW goes straight to complete", "Mark car registered sets Registration Complete; workflow TW05 moves the deal to Awaiting Refurb GFD"],
    exits: ["REGISTRATION COMPLETE: the ticket closes"] },
};
const G_OPEN = ["Adding rego after an EGC sale: who collects the money, the RM or CX, and does registration wait for it?", "Payment mode values: HubSpot lists two named company cards and direct debit; what should Leadverse show?", "NSW: is there a submitted stage at Service NSW worth tracking, like QLD's?", "Plates returned to the rego team: which case is it for, and should it be on this page?"];
const G_OBJ = { ticket: ["Ticket", "ticket"], deal: ["Deal", "handshake"], task: ["Task", "list-todo"] };
function gSpec(s) {
  const [id, , title] = G_STEPS[s.step], sp = G_SPEC[id], rows = gProps(s).filter(p => p.at === s.step);
  const list = (h, icon, items) => `<div class="sp-sec"><h4>${ic(icon)}${h}</h4><ul class="sp-list">${items.map(x => `<li>${ic("chevron-right")}<span>${x}</span></li>`).join("")}</ul></div>`;
  const props = rows.length ? `<div class="yp-list">${rows.map(p => { const st = gPSt(s, p);
      return `<div class="yp-row ${st}"><div class="yp-k"><span class="yp-obj">${ic(G_OBJ[p.obj][1])}${G_OBJ[p.obj][0]}</span><b>${p.label}</b><code>${p.key}</code></div>
        <div class="yp-v"><span class="b">${p.before}</span>${ic("arrow-right")}<span class="a">${p.after || "&mdash;"}</span><em>${st === "upd" ? "Updated" : st === "now" ? "On the tap" : "Later"}</em></div></div>`; }).join("")}</div>`
    : `<p class="yp-none">${s.scen === "egc" ? "Pick what the customer wants to see what changes." : "Nothing changes on this step for an order with rego: it's read-only."}</p>`;
  return `<div class="sp-eyebrow">G &middot; Registration <span class="trk" style="background:var(--lv-soft); color:var(--lv-soft-ink);">${s.scen === "egc" ? "Not opted (EGC)" : "Rego opted"}</span><span class="trk" style="background:var(--surface-2);">${s.st} &middot; Australia</span></div>
    <div class="sp-title"><span class="sid">${id}</span><h2>${title}</h2></div>
    <p class="sp-purpose">${sp.purpose}</p>
    <div class="sp-meta"><span>${ic("user")}Registration associate</span><span>${ic("monitor")}Leadverse web</span><span>${ic("layers")}Turbo UI</span></div>
    <div class="sp-sec yp-sec" data-part="props"><h4>${ic("database")}HubSpot properties this step updates<span class="yp-n">${rows.length}</span></h4>${props}</div>
    ${list("Data", "file-text", sp.data)}${list("Rules", "scale", sp.rules)}${list("Exits", "log-out", sp.exits)}${list("Open decisions", "circle-help", G_OPEN)}`;
}

// ---------------------------------------------------------------- the page
function gRail(s) {
  return `<div class="pv-group"><div class="pv-ghead"><span class="pv-gl">G</span><div class="pv-gt"><b>Registration</b><span>The 06_Registration ticket</span></div></div>
    ${G_STEPS.map(([id, , title], i) => `<button class="pv-item${i === s.step ? " on" : ""}" data-g-step="${i}"><span class="sid">${id}</span><span class="snm">${title}</span>${ic((i === 0 && s.g1done) || (i === 1 && s.registered) ? "circle-check" : "monitor")}</button>`).join("")}</div>
    <div class="pv-legend"><div>${ic("info")}The left panel lists every registration property under its HubSpot label; blue values were set on this ticket.</div><div>${ic("rotate-ccw")}<button class="linklike" data-g="reset">Start over</button></div></div>`;
}
function gRender() {
  const s = GS;
  $g("#rg-rail").innerHTML = gRail(s);
  $g("#rg-stagehead").innerHTML = `<span class="pv-devchip">${ic("monitor")}Leadverse web</span><span class="pv-scrname">${G_STEPS[s.step][0]} &middot; Registration &rsaquo; ${G_STEPS[s.step][2]}</span>`;
  $g("#rg-stage").innerHTML = `<div class="dev dev-desktop" data-kind="desktop"><div class="urlbar">${ic("lock")}<span class="u">c24-lead-verse-ui.cars24.team/tasks/${G_ORDER.ticket}/registration</span></div><div class="viewport"><div class="scr">${gScreen(s)}</div></div></div>`;
  $g("#rg-stagefoot").innerHTML = `<button class="pv-navbtn" data-g-step="0"${s.step ? "" : " disabled"}>${ic("chevron-left")}G1</button><span class="pos">Step ${s.step + 1} of 2</span><button class="pv-navbtn" data-g-step="1"${s.step || s.egc ? " disabled" : ""}>G2${ic("chevron-right")}</button>`;
  $g("#rg-spec").innerHTML = gSpec(s);
  document.querySelectorAll("#rg-scen button").forEach(b => b.classList.toggle("on", b.dataset.scen === s.scen));
  document.querySelectorAll("#rg-states button").forEach(b => b.classList.toggle("on", b.dataset.st === s.st));
  const h = `#${s.scen}-${s.st}-${G_STEPS[s.step][0]}`;
  try { if (location.hash !== h) history.replaceState(null, "", h); } catch (e) { /* sandboxed viewers may refuse */ }
  if (window.lucide) lucide.createIcons();
  gFit();
  gMount();
}
function gRedraw() {
  const sc = $g("#rg-stage [data-g-scroll]"), top = sc ? sc.scrollTop : 0, step = GS.step;
  gRender();
  const sc2 = $g("#rg-stage [data-g-scroll]");
  if (sc2 && GS.step === step) sc2.scrollTop = top;
}
function gFit() {
  const stage = $g("#rg-stage"), dev = stage && stage.querySelector(".dev");
  if (!dev) return;
  const narrow = window.matchMedia("(max-width: 760px)").matches;
  let k = (stage.clientWidth - 38) / 1180;
  if (!narrow) k = Math.min(k, (stage.clientHeight - 44) / 760);
  k = Math.max(0.18, Math.min(1, k));
  const vp = dev.querySelector(".viewport");
  vp.style.width = Math.round(1180 * k) + "px";
  vp.style.height = Math.round(760 * k) + "px";
  dev.querySelector(".scr").style.transform = `scale(${k})`;
}
// typing updates the state, the errors, the main button and the spec in place, so a tap right after still lands
function gSync() {
  const s = GS, v = G_VIEWS[G_STEPS[s.step][0]](s), e = gErr(s);
  document.querySelectorAll("#rg-stage [data-g-f]").forEach(f => {
    const box = f.closest(".tu-ti"), k = f.dataset.gF;
    if (!box) return;
    box.classList.toggle("err", !!e[k]);
    const hl = box.querySelector(".hl");
    if (hl) hl.textContent = e[k] || hl.dataset.tiHint || "";
  });
  const m = $g("#rg-stage [data-g-main]");
  if (m) m.disabled = !v.main.ok;
  const h = $g("#rg-stage [data-g-hint]");
  if (h) h.innerHTML = v.hint;
  $g("#rg-spec").innerHTML = gSpec(s);
  if (window.lucide) lucide.createIcons({ root: $g("#rg-spec") });
}
function gMount() {
  document.querySelectorAll("#rg-stage [data-g-f]").forEach(f => {
    const k = f.dataset.gF;
    if (f.tagName === "SELECT") f.addEventListener("change", () => { GS[k] = f.value; gRedraw(); });
    else if (f.type === "date") f.addEventListener("change", () => { GS[k] = f.value; if (k === "created" && f.value) GS.expiry = gAddMonths(f.value, GS.months); gRedraw(); });
    else f.addEventListener("input", () => { GS[k] = f.value; gSync(); });
  });
}
// entering G2 prefills what the order already knows: the fees and the TAC from the deal, the expiry from today
function gEnterG2(s) {
  const f = gFee(s);
  if (!s.fees) s.fees = String(f.rego);
  if (gVic(s) && !s.tac) s.tac = String(f.ctp);
  if (!s.expiry) s.expiry = gAddMonths(G_TODAY, s.months);
}
function gAct(a, el) {
  const s = GS, v = el.dataset.v;
  switch (a) {
    case "next": s.g1done = true; s.step = 1; gEnterG2(s); break;
    case "prev": s.step = 0; break;
    case "egc": s.egc = true; s.g1done = true; break;
    case "saverego": s.months = s.addMonths; s.plate = s.addPlate; s.saved = true; s.g1done = true; s.step = 1; gEnterG2(s); break;
    case "status": s.status = Math.min(G_STAGES[s.st].length - 2, s.status + 1); break;
    case "doc": if (!s.docs.includes(v)) s.docs.push(v); break;
    case "plates": s.plates = !s.plates; break;
    case "sample": Object.assign(s, { regoNo: "1QZ4KT", created: G_TODAY, expiry: gAddMonths(G_TODAY, s.months), checkDigit: "7", payMode: G_PAY[0] }); break;
    case "register": if (!gTodo(s).length) { s.registered = true; s.status = G_STAGES[s.st].length - 1; } break;
    case "reset": GS = gNew(s.scen, s.st); break;
    default: return;
  }
  gRedraw();
}
function gBoot() {
  const m = location.hash.match(/^#(opted|egc)-(VIC|NSW|QLD)-(G[12])$/);
  if (m) {
    GS = gNew(m[1], m[2]);
    if (m[3] === "G2") { if (m[1] === "egc") { GS.choice = "rego"; GS.months = 3; GS.saved = true; } GS.g1done = true; GS.step = 1; gEnterG2(GS); }
  }
  document.addEventListener("click", (e) => {
    const menu = e.target.closest("#rg-stage [data-menu]");
    document.querySelectorAll("#rg-stage .v2-menu").forEach(x => { if (!menu || x !== menu.nextElementSibling) x.hidden = true; });
    if (menu) { const pop = menu.nextElementSibling; if (pop) pop.hidden = !pop.hidden; return; }
    const sc = e.target.closest("#rg-scen [data-scen]");
    if (sc) { GS = gNew(sc.dataset.scen, GS.st); gRender(); return; }
    const st = e.target.closest("#rg-states [data-st]");
    if (st) { GS = gNew(GS.scen, st.dataset.st); gRender(); return; }
    const step = e.target.closest("[data-g-step]");
    if (step && !step.disabled) {
      const to = +step.dataset.gStep;
      if (to === 1 && !GS.g1done) { if (GS.egc) return; if (GS.scen === "egc") { GS.choice = "rego"; gAct("saverego", step); return; } gAct("next", step); return; }
      GS.step = to; gRender(); return;
    }
    const r = e.target.closest("#rg-stage [data-g-r]");
    if (r) { GS[r.dataset.gR] = r.dataset.v; gRedraw(); return; }
    const ch = e.target.closest("#rg-stage [data-choice]");
    if (ch && ch.dataset.choice === "g-months") { GS.addMonths = +ch.dataset.value; gRedraw(); return; }
    const a = e.target.closest("#rg-stage [data-g], #rg-rail [data-g]");
    if (a && !a.disabled) { e.preventDefault(); gAct(a.dataset.g, a); }
  });
  window.addEventListener("resize", gFit);
  gRender();
}
gBoot();
