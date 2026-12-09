// ---- PISTON v2: one level deeper ----
// Every step of the ideal test-drive journey with its source, screen, entry and exit conditions,
// per track (booked hub TD, walk-in hub TD, video TD), per market (UAE, Australia) and per check-in way
// (by staff, or by the customer from the QR on their seat). Mock people and numbers are examples only.
//
// A field can be a plain value, or an object keyed by track { booked, walkin, vtd, hub, all },
// by market { ae, au } or by check-in way { staff, qr }, nested in any order. "hub" covers booked + walk-in.
// pick() resolves all three for the active context.

const TRACKS = {
  booked: { key: "booked", label: "Booked hub TD", short: "Booked", who: "Fatima Al Suwaidi" },
  walkin: { key: "walkin", label: "Walk-in hub TD", short: "Walk-in", who: "Ahmed Saleh" },
  vtd:    { key: "vtd",    label: "Video TD", short: "VTD", who: "Khalid Al Jaberi" },
};

// ---------------------------------------------------------------- markets and check-in ways
// One journey, configured per market. Welcome and check-in are one gesture: checking in is the arrival.
// Both ways to check in exist in every market, with the same form; the market only sets the default.
//   staff: a receptionist or SA fills the check-in form with the customer
//   qr:    the customer scans the QR on their seat and fills the same form on their own phone
const MARKETS = {
  ae: { key: "ae", label: "UAE", checkin: "staff", tenant: "cars24-ae" },
  au: { key: "au", label: "Australia", checkin: "qr", tenant: "cars24-au" },
};
const CHECKIN_WAYS = {
  staff: { key: "staff", label: "By staff", phrase: "by staff", icon: "user-check" },
  qr: { key: "qr", label: "Seat QR", phrase: "from the seat QR", icon: "qr-code" },
};

// the context keyed values resolve against; the viewer sets it
const CTX = { market: "ae", mode: "staff" };
const MODE_KEYS = ["staff", "qr"], MARKET_KEYS = ["ae", "au"], TRACK_KEYS = ["all", "booked", "walkin", "vtd", "hub"];

// resolves check-in-way and market keys only (the check-in way applies to hub tracks; video TD always uses staff)
function ctxResolve(val, track) {
  while (val && typeof val === "object" && !Array.isArray(val)) {
    if (MODE_KEYS.some(k => k in val)) { const m = track === "vtd" ? "staff" : CTX.mode; val = m in val ? val[m] : val.staff; continue; }
    if (MARKET_KEYS.some(k => k in val)) { val = CTX.market in val ? val[CTX.market] : val.ae; continue; }
    break;
  }
  return val;
}

function pick(val, track) {
  val = ctxResolve(val, track);
  if (val == null || typeof val !== "object" || Array.isArray(val)) return val;
  if (!TRACK_KEYS.some(k => k in val)) return val;
  if (track in val) return pick(val[track], track);
  if (track !== "vtd" && "hub" in val) return pick(val.hub, track);
  return pick(val.all, track);
}

// ---------------------------------------------------------------- flow level
const FLOWS = {
  booked: {
    source: ["Leads from the consumer app or website", "Chatbot", "Ads and missed calls", "Self-serve booking in the app, which skips the call"],
    entry: ["A lead with a mobile number, booked on the TD booking call, one or more TDs on the day", "On the day: customer arrives at the booked hub"],
    exit: [
      ["good", "BOOKING CONFIRMED", "deposit paid at the SA's checkout, handed to delivery"],
      ["good", "CAR RESERVED", "a deposit taken on the call, no TD needed"],
      ["warn", "FOLLOW-UP SCHEDULED", "date agreed, shortlist shared"],
      ["warn", "NEW TD BOOKED", "another car, restarts at Plan"],
      ["bad", "DROPPED", "reason recorded"],
      ["warn", "No-show", "back to the callback queue (P9)"],
    ],
  },
  walkin: {
    source: ["Drive-by", "Referral", "Social or search ad", "Radio and outdoor"],
    entry: ["Customer at the hub without a booking", "A valid licence is needed to drive; car finding works without one"],
    exit: [
      ["good", "BOOKING CONFIRMED", "deposit paid at the SA's checkout, handed to delivery"],
      ["warn", "FOLLOW-UP SCHEDULED", "includes browse-only visits"],
      ["warn", "NEW TD BOOKED", "another day or another car"],
      ["bad", "DROPPED", "reason recorded"],
    ],
  },
  vtd: {
    source: ["Leads from the consumer app or website", "Chatbot", "Ads and missed calls", "Self-serve booking in the app, which skips the call"],
    entry: ["A lead with a mobile number, booked on a video TD", "On the day: customer joins the video link within 15 min of the slot"],
    exit: [
      ["good", "TOKEN PAID", "by payment link"],
      ["good", "CAR RESERVED", "a deposit taken on the call"],
      ["warn", "NEW TD BOOKED", "a hub TD after the video"],
      ["warn", "FOLLOW-UP SCHEDULED", "date agreed"],
      ["bad", "DROPPED", "reason recorded"],
    ],
  },
};

// ---------------------------------------------------------------- phase level
const PHASES = [
  { id: "P", name: "Plan", when: "Before arrival. The pitch decides what comes next: a TD booking or a deposit, with a finance pre-approval at any point", owner: "Calling team, then the system",
    entry: "An enquiry with a mobile number: an order, or a contact with cars of interest. Self-serve app bookings skip the call and start at P8", exit: "Every TD from the call booked and the calling task closed, then ready for the visit. Or a deposit taken and the car reserved" },
  { id: "I", name: "Introduce", when: "First 3 minutes: welcome and check-in in one gesture",
    owner: { hub: { staff: "Receptionist or SA, with the customer", qr: "Customer, from the QR on their seat" }, vtd: "VTD operator" },
    entry: { hub: "Customer walks in and sits down", vtd: "Customer opens the video link" },
    exit: { hub: "CHECKED IN, with a token on the ground TV, the visit's UUID found on the lead", vtd: "VTD CHECKED IN" } },
  { id: "S", name: "Set up", when: "While the customer waits", owner: "System, then the Yardie",
    entry: "CHECKED IN", exit: { booked: "SA ASSIGNED, and the booked cars at the hub", walkin: "SA ASSIGNED", vtd: "Not used: the operator is set at booking" } },
  { id: "T", name: "Tailor", when: { booked: "The SA's task: interest, the licence, then today's orders", walkin: "The SA's task: interest, the licence, then the cars to drive", vtd: "Car finding over screen share" }, owner: { hub: "SA, in one task for the whole visit", vtd: "VTD operator" },
    entry: { hub: "SA ASSIGNED, the lead found by the check-in UUID", vtd: "VTD CHECKED IN" }, exit: { booked: "ORDERS CONFIRMED: today's orders, and any car added", walkin: "ORDER BOOKED for each car picked, yard prep requested, or a follow-up", vtd: "Car confirmed for the video walkaround" } },
  { id: "O", name: "On the road", when: { hub: "Every TD of the visit in one page: walkthrough, key handover, TD done, disposition", vtd: "Walkaround on video" }, owner: { hub: "SA, with the Yardie bringing each car", vtd: "VTD operator" },
    entry: { booked: "ORDERS CONFIRMED", walkin: "ORDER BOOKED", vtd: "Car on camera" }, exit: { hub: "TD CONDUCTED for every car, each with a disposition", vtd: "VTD CONDUCTED" } },
  { id: "N", name: "Next step", when: { hub: "Checkout, one car at a time, or another next step. No visit ends without one", vtd: "No visit ends without one" }, owner: { hub: "SA, then RM", vtd: "VTD operator, then RM" },
    entry: { hub: "A disposition on every TD'd order", vtd: "VTD conducted" }, exit: { hub: "BOOKING CONFIRMED, FOLLOW-UP SCHEDULED, NEW TD BOOKED or DROPPED", vtd: "TOKEN PAID, FOLLOW-UP SCHEDULED, NEW TD BOOKED or DROPPED" } },
  { id: "M", name: "Oversight", when: "All day", owner: "Manager (SATL)",
    entry: "Manager role", exit: "Late steps caught and reassigned" },
];

// ---------------------------------------------------------------- step level
const STEPS = [
  // ============================== P · Plan: the TD booking call, a persona task of its own, then pre-arrival
  // No lead, no call: the calling team works a Tasks persona (b2c-lead-td-booking-by-cc) as a step-by-step journey.
  { id: "P1", phase: "P", name: "Lead in the call queue", tracks: ["booked", "vtd"],
    owner: "System, then the calling agent", device: "desktop",
    purpose: "Every enquiry with a mobile number lands as a task in the TD booking call queue. Tabs filter it: all, the queue, callbacks, closed today, and today's missed test drives.",
    source: { trigger: "A customer shows interest in a car: consumer app, website, chatbot, ad or missed call",
      data: ["Lead: mobile, source, and the cars of interest (appointment IDs)", "OMS: the order, when mobile and email were both given", "Task allocation: queue, priority, agent load", "Today's TDs that were missed (no-shows)"] },
    entry: ["A mobile number", "No open TD booking for this enquiry"],
    exits: [{ when: "Agent picks the task and dials; the lead view opens", to: "P2" }],
    state: null,
    screen: { name: "Tasks &rsaquo; Lead &rsaquo; TD booking call", build: "extend",
      pattern: "The existing Tasks queue with a new persona, b2c-lead-td-booking-by-cc, and saved-filter tabs: All, Queue, Callbacks, Closed today, Today missed TD", route: "/tasks?entity=lead&persona=td-booking-call" },
    changed: "New tabs: All, Queue, Callbacks, Closed today, Today missed TD. Each row says whether there is an order or only cars of interest.",
  },
  { id: "P2", phase: "P", name: "Orders and cars of interest", tracks: ["booked", "vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: {
      booked: "Everything CARS24 knows before the agent speaks, as context on top and detail below. Context: orders, finance, wishlist and what was viewed. Detail, in tabs: current and past orders with their cars (appointment IDs), the wishlist and recently viewed cars, and the finance picture (pre-approval, amount, repayment). Mobile and email were both given, so an order already exists: a clear intent to take forward.",
      vtd: "Everything CARS24 knows before the agent speaks, as context on top and detail below. Only a mobile was given, so no order exists: the cars of interest (appointment IDs) sit on the contact, next to the wishlist and the finance picture. Ask which cars to drive. Picking them creates the orders, once the email is added on the left.",
    },
    source: { trigger: "Call connected",
      data: {
        booked: ["OMS: current and previous orders for this mobile", "Listing: each order's car, by appointment ID, with availability and price changes", "Consumer app: wishlist and cars viewed", "Finance service: pre-approval status, amount, validity and repayment", "Lead: mobile and email (editable in the left pane)", "CarGPT: the opening line and the CARS24 pitch"],
        vtd: ["Lead: the contact and its cars of interest (appointment IDs), no order", "Consumer app: wishlist and cars viewed", "Finance service: pre-approval status, amount, validity and repayment", "Lead: mobile only; the email is added on the call, in the left pane", "OMS: create one order per car picked", "CarGPT: the opening line and the CARS24 pitch"],
      } },
    entry: ["Call connected"],
    exits: {
      booked: [
        { when: "An order exists: continue with it", to: "P4" },
        { when: "The customer is convinced and wants to pay a deposit now (a car is picked)", to: "P7d" },
        { when: "The customer is unsure: discover cars together", to: "P3" },
        { when: "Call back later, or no answer", to: "P9" },
        { when: "Wrong number or not interested: disposition", to: "N7", state: "DROPPED" },
      ],
      vtd: [
        { when: "The customer picks cars from their interest; with mobile and email, one order is created per car", to: "P4", state: "BOOKING INITIATED" },
        { when: "The customer is convinced and wants to pay a deposit now (a car is picked)", to: "P7d" },
        { when: "The customer is unsure: discover cars together", to: "P3" },
        { when: "Call back later, or no answer", to: "P9" },
        { when: "Wrong number or not interested: disposition", to: "N7", state: "DROPPED" },
      ],
    },
    state: { booked: null, vtd: "BOOKING INITIATED" },
    screen: { name: "TD booking call &rsaquo; Orders and interest", build: "new",
      pattern: { booked: "Context and detail: four context tiles (orders, finance, wishlist, viewed), then tabs for Orders, Cars and Finance. Opens on Orders, the current order selected. Script and pitch in CarGPT", vtd: "Context and detail: four context tiles, then tabs for Orders, Cars and Finance. Opens on Cars: the cars of interest as selectable rows, wishlisted ones marked. Script and pitch in CarGPT" },
      route: { booked: "/tasks/TK-6120?step=interest", vtd: "/tasks/TK-6127?step=interest" } },
    changed: "Replaces Welcome, Contact and Pitch. Now the customer's whole picture before the pitch: orders, finance (pre-approved or not), wishlist and viewed cars, as context tiles and detail tabs.",
  },
  // Discovery, only when the customer is unsure: the website's listing inside the call, then one car's page, or 2 to 3 side by side
  { id: "P3", phase: "P", name: "Discovery: car listing", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "Only when the customer is unsure: browse live stock together, the way the website does. Search by make, model or appointment ID, filter, and read the car cards. The filters start from what the customer said and wanted. Open a car for its full page, or tick 2 or 3 cars to compare them on the same page.",
    source: { trigger: "Customer is unsure which car",
      data: ["Listing service: live stock, the same as the consumer listing", "Search: make, model or appointment ID", "Filters prefilled from the needs, the wishlist and the budget", "Consumer app: wishlist and cars viewed", "Recommendation model: best match first"] },
    entry: ["Customer is unsure"],
    exits: [
      { when: "A car card is opened", to: "P3a" },
      { when: "2 or 3 cars ticked: compare them on the same page", to: "P3b" },
      { when: "Nothing fits: alert on new arrivals, call back", to: "P9" },
    ],
    state: null,
    screen: { name: "TD booking call &rsaquo; Discovery &rsaquo; Listing", build: "extend",
      pattern: "The consumer listing inside the call task: a search that takes an appointment ID, filter pills, tabs (best for the customer, wishlist, price drops), and car cards with a Compare tick in the corner. CarGPT folds to a strip to give the cars room",
      route: { booked: "/tasks/TK-6120/discovery", vtd: "/tasks/TK-6127/discovery" } },
    changed: "Discovery is now the website's listing, its car page and a compare, instead of a stepper of questions.",
  },
  { id: "P3a", phase: "P", name: "Car details (CDP)", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "One car in full, as on the website's car page, without leaving the call: gallery, price and repayment, why this car, overview and specs, condition and imperfections, service history, finance, and the CARS24 promises. On top of it, what only the agent sees: the customer's own context for this car (wishlist, views, price drop, pre-approval, where they live).",
    source: { trigger: "A car card is opened",
      data: ["Listing service: the car page data (photos, specs, features)", "Inspection report: condition, imperfections, the checks passed", "Service history", "Finance: calculator and the customer's pre-approval", "Consumer app: wishlist and views for this car", "Similar cars (recommendation model)"] },
    entry: ["A car opened from the listing, the compare or the similar cars"],
    exits: [
      { when: "Customer wants to drive it: an order is created if none exists", to: "P4", state: "BOOKING INITIATED" },
      { when: "Compare it with others", to: "P3b" },
      { when: "The customer is convinced and wants to pay a deposit now (a car is picked)", to: "P7d" },
      { when: "Back to the results", to: "P3" },
      { when: "Nothing fits: alert on new arrivals, call back", to: "P9" },
    ],
    state: null,
    screen: { name: "TD booking call &rsaquo; Discovery &rsaquo; Car details", build: "extend",
      pattern: "The consumer car page (CDP) sections in the call task, with a sticky price card on the right and the customer's context for this car above it",
      route: { booked: "/tasks/TK-6120/discovery/car/10213456", vtd: "/tasks/TK-6127/discovery/car/10198762" } },
    changed: "New: the car page inside the call, with the customer's own context for the car.",
  },
  { id: "P3b", phase: "P", name: "Compare", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "The cars ticked on the listing, side by side on the same page: 2 or 3 columns with the same sections as the car page, row by row. The best value in each row is marked, and the grid scrolls as one. Pick the cars to drive, or open one in full.",
    source: { trigger: "2 or 3 cars ticked on the listing", data: ["Listing service: the car page data for each car", "Inspection reports", "Finance: repayment per car against the pre-approval", "Consumer app: wishlist and views"] },
    entry: ["2 or 3 cars ticked"],
    exits: [
      { when: "Cars picked to drive: orders created if none exist", to: "P4", state: "BOOKING INITIATED" },
      { when: "Open one car in full", to: "P3a" },
      { when: "The customer is convinced and wants to pay a deposit now (a car is picked)", to: "P7d" },
      { when: "Back to the results", to: "P3" },
    ],
    state: null,
    screen: { name: "TD booking call &rsaquo; Discovery &rsaquo; Compare", build: "new",
      pattern: "The same listing page with the results swapped for a compare grid: a label column and 2 or 3 car columns, a sticky car header, sections row by row, Best marks, and Pick for TD on each car",
      route: { booked: "/tasks/TK-6120/discovery?compare=c1,c3,c5", vtd: "/tasks/TK-6127/discovery?compare=c2,c1,c3" } },
    changed: "New: compare on the same page as the listing, in 2 or 3 columns.",
  },
  { id: "P4", phase: "P", name: "TD type per car", tracks: ["booked", "vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: "For each car, a hub TD or a video TD. The mix decides the next steps: one slot step if all cars share a type, two (hub, then video) if not. Two more answers here: the payment mode (Cash, In-house finance or BYOF) and whether a trade-in is opted.",
    source: { trigger: "Cars picked", data: ["Listing: where each car is, and whether it can be shown on video", "OMS: the orders for these cars", "Lead: the payment mode (the same value as in the lead pane) and trade-in opted, saved on each order"] },
    entry: ["At least one car picked", { booked: "Order exists", vtd: "Orders created" }],
    exits: {
      booked: [{ when: "All cars for a hub TD: one slot step", to: "P5" }],
      vtd: [{ when: "Hub and video cars: the hub slot, then the video slot", to: "P5" }, { when: "All cars for a video TD: one slot step", to: "P6" }],
    },
    state: null,
    screen: { name: "TD booking call &rsaquo; TD type", build: "new",
      pattern: "One row per car with Hub TD or Video TD; video-only cars say why", route: { booked: "/tasks/TK-6120?step=td-type", vtd: "/tasks/TK-6127?step=td-type" } },
    changed: "TD type is now picked per car, so one call can book a hub TD and a video TD.",
  },
  { id: "P5", phase: "P", name: "Hub TD slot", tracks: ["booked", "vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: "One hub visit for every hub car: pick the day and the slot.",
    source: { trigger: "At least one car for a hub TD", data: ["Slot planner capacity (moving to the central Appointment Service): an SA and the cars free together"] },
    entry: ["At least one car for a hub TD"],
    exits: {
      booked: [{ when: "Hub slot picked; no video cars", to: "P7" }, { when: "No slot works: call back", to: "P9" }],
      vtd: [{ when: "Hub slot picked; the video cars are next", to: "P6" }, { when: "No slot works: call back", to: "P9" }],
    },
    state: null,
    screen: { name: "TD booking call &rsaquo; Hub slot", build: "new",
      pattern: "Day chips + slot grid for the hub, for all hub cars at once", route: { booked: "/tasks/TK-6120?step=hub-slot", vtd: "/tasks/TK-6127?step=hub-slot" } },
    changed: "Shown only when at least one car is for a hub TD.",
  },
  { id: "P6", phase: "P", name: "Video TD slot", tracks: ["vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: "One video call for every video car: pick the day and the slot.",
    source: { trigger: "At least one car for a video TD", data: ["Slot planner capacity: a video operator, and the cars at the studio"] },
    entry: ["At least one car for a video TD"],
    exits: [{ when: "Video slot picked", to: "P7" }, { when: "No slot works: call back", to: "P9" }],
    state: null,
    screen: { name: "TD booking call &rsaquo; Video slot", build: "new",
      pattern: "Day chips + slot grid for video, for all video cars at once", route: { vtd: "/tasks/TK-6127?step=video-slot" } },
    changed: "Shown only when at least one car is for a video TD; after the hub slot when there are both.",
  },
  { id: "P7", phase: "P", name: "Confirm and book", tracks: ["booked", "vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: "Read back each booking, book it, and close the calling task.",
    source: { trigger: "Slots picked", data: ["OMS: book each order", "Slot planner: hold each slot", "Notification engine: confirmation, and the video link for a video TD"] },
    entry: ["A slot for every TD type picked"],
    exits: {
      booked: [{ when: "Hub TD booked; the calling task closes", to: "P8", state: "ORDER BOOKED" }],
      vtd: [{ when: "Hub TD and video TD booked; the calling task closes", to: "P8", state: "VTD BOOKED" }],
    },
    state: { booked: "ORDER BOOKED", vtd: "VTD BOOKED" },
    screen: { name: "TD booking call &rsaquo; Book", build: "new",
      pattern: "Summary card per booking: TD type, slot, cars and order IDs", route: { booked: "/tasks/TK-6120?step=book", vtd: "/tasks/TK-6127?step=book" } },
    changed: "Books every TD from the call at once, then closes the calling task.",
  },
  // A convinced customer can skip the TD: the agent takes a deposit on the call and reserves the car
  { id: "P7d", phase: "P", name: "Deposit and reserve", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "A lead does not always need a TD: when the pitch lands and the customer wants the car now, the agent takes a deposit instead. The journey is not fixed: the agent's choice is sent with Next, and the next-step API answers with this step and the deposit stages. One page, three sub-steps on a numbered stepper. 1, the delivery details on the order. 2, the deposit: send a payment link (WhatsApp, email or SMS) and refresh its status, or, for a bank transfer, share the account details (the order ID is the reference), enter the receipt amount and upload the receipt. 3, set the car to Reserved, with the order's payments and its price breakup in view, and complete the step.",
    source: { trigger: "Pay a deposit, from the Next menu, once at least one car is picked (P2, P3a or P3b)",
      data: ["OMS: the order for the picked car, created if none exists, with its delivery details and price breakup", "Lead: the customer's address and the payment mode", "Payment service: the deposit link and its status", "Notification engine: WhatsApp, email and SMS", "Market config: the bank account for deposits by transfer, with the order ID as the reference", "Docs: the payment receipt, stored on the order", "Market rule: the least deposit (Australia 10% of the amount due; the UAE the token)", "Listing: the car's status (Available, Reserved)"] },
    entry: ["A car picked", "The customer wants to pay a deposit"],
    exits: [
      { when: "Deposit paid (by the link, or a receipt recorded) and the car set to Reserved: complete. The order goes to the delivery journey", to: "N3", state: "CAR RESERVED" },
      { when: "Not paid yet: call back to check", to: "P9" },
      { when: "Changes their mind: book a TD instead", to: "P4" },
    ],
    state: "CAR RESERVED",
    screen: { name: "TD booking call &rsaquo; Deposit", build: "new",
      pattern: "The call task with its stages switched to Interest, Discovery, Deposit, Reserved. Inside the page, a numbered stepper with three sub-steps, one on screen at a time: 1 Delivery details; 2 Deposit, in two sections, Send the deposit link and Manual payment confirmation (refresh; the bank account, always shown, with the order ID as the reference; the receipt amount and the receipt); 3 Reserve, in three, Car status, Payment transactions and Payment breakup. Continue moves on once a sub-step is done; Complete stays off until the deposit is paid and the car is Reserved",
      route: { booked: "/tasks/TK-6120/deposit", vtd: "/tasks/TK-6127/deposit" } },
    dap: "No deposit on the call today. The token is collected at the hub after the TD (N2).",
    changed: "New: a customer convinced on the call can pay a deposit and reserve the car without a TD.",
  },
  // Paying by finance or an own loan: a pre-approval from any step of the call, skippable, back to the same step
  { id: "P7f", phase: "P", name: "Finance pre-approval", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "When the payment mode is In-house finance or BYOF, the agent can run a pre-approval at any point of the call, from the Next menu, and comes back to the same step. It is skippable. First the credit score: a soft check that matches on identity. Then the questions, as the customer is asked them, in one of two forms with the same goal: Partial, on the fly, gives a cohort and an interest rate range, as on the car listing page; Full also gives the amount they can borrow. The questions come from the market.",
    source: { trigger: "Run a finance pre-approval, from the Next menu of any call step, when the payment mode is In-house finance or BYOF",
      data: ["Lead: the payment mode, set in the lead pane", "Credit bureau: a soft check on name, date of birth and the market's ID or address", "Finance service: the pre-approval (status, cohort, rate range, amount, expiry)", "OMS: the amount to finance, from the order's car", "Market config: the partial and full question sets"] },
    entry: ["Payment mode is In-house finance or BYOF", "Opened from any step of the call"],
    exits: [
      { when: "Pre-approved, or skipped: back to the step it was opened from (the lead view here)", to: "P2" },
    ],
    state: null,
    screen: { name: "TD booking call &rsaquo; Pre-approval", build: "new",
      pattern: "The call task, still on the stage it was opened from. Three folding sections: Result, Credit score, Pre-approval questions (Partial on the fly, or Full). Next reads Skip until it runs, then Done; both go back",
      route: { booked: "/tasks/TK-6120/pre-approval", vtd: "/tasks/TK-6127/pre-approval" } },
    changed: "New: a finance pre-approval inside the call, from any step, when the customer pays by finance or an own loan.",
  },
  { id: "P8", phase: "P", name: "Pre-arrival readiness", tracks: ["booked", "vtd"],
    owner: "System; receptionist watches the list", device: "desktop",
    purpose: "Customer, car and SA are all ready before the slot starts.",
    source: { trigger: "Order booked for the next 24 hours",
      data: ["Notification engine: reminders at T-24h and T-2h, with a DL upload link", "Docs: DL uploaded by the customer", "Yard task: the Yardie preps the car and parks it in the yard, ready to bring over", "SA roster: pre-assigned by daily capacity"] },
    entry: [{ booked: "ORDER BOOKED", vtd: "VTD BOOKED" }, "Slot within the next 24 hours"],
    exits: {
      booked: [{ when: "TD day: the reminder call (TDR)", to: "P8r" }, { when: "Customer arrives and checks in", to: "I1" }, { when: "Customer reschedules", to: "P5" }, { when: "No-show 30 min after the slot: Today missed TD", to: "P9" }],
      vtd: [{ when: "TD day: the reminder call (TDR)", to: "P8r" }, { when: "Customer opens the video link", to: "I1" }, { when: "Customer reschedules", to: "P6" }, { when: "Not joined 10 min after the slot: Today missed TD", to: "P9" }],
    },
    state: null,
    screen: { name: "Test Drives &rsaquo; Upcoming", build: "extend",
      pattern: "Test Drives queue with readiness columns: DL, car prepped by the Yardie, SA, reminder", route: "/test-drives?view=upcoming" },
  },
  // the same-day reminder call: the calling journey's last stage. One page takes every answer: coming (with how keen
  // they are), a new slot, or a cancellation with the reason
  { id: "P8r", phase: "P", name: "TD reminder call (TDR)", tracks: ["booked", "vtd"],
    owner: "Calling agent", device: "desktop",
    purpose: "On the TD day the calling team rings the customer to remind them. One page takes whatever they say: they're coming (note how keen they are for the SA), they need another slot, or they cancel. Confirm, Reschedule and Cancel sit side by side; picking one opens only its few inputs.",
    source: { trigger: "TD today: a reminder task in the calling queue, a few hours before the first slot",
      data: ["OMS: the lead's TDs today, with car, slot and hub (or video)", "Slot planner: open slots at the same hub for the next days", "Lead: payment mode from the booking call", "Notification engine: the confirmation with directions, or the new slot", "Listing: release a cancelled car"] },
    entry: ["A TD booked for today", "Not yet checked in"],
    exits: [
      { when: "Coming: interest noted for the SA, confirmation sent", to: "I1", state: "TD CONFIRMED" },
      { when: "Another slot: the TD moves, readiness is re-planned", to: "P8", state: "TD RESCHEDULED" },
      { when: "Cancelled, with the reason: the car is released", to: "N7", state: "TD CANCELLED" },
      { when: "No answer: call back", to: "P9" },
    ],
    state: "TD CONFIRMED",
    screen: { name: "Tasks &rsaquo; TD reminder call", build: "new",
      pattern: "The calling journey with a last stage, Reminder. Today's TDs on top, then the outcome as three ChoiceTiles (Coming, Reschedule, Cancel); each opens only its inputs. DLS components",
      route: "/tasks?entity=lead&persona=td-reminder-call" },
    changed: "New: the same-day reminder call, as the last stage of the calling journey. Confirm, reschedule or cancel on one page.",
  },
  { id: "P9", phase: "P", name: "Callback and retry", tracks: ["booked", "vtd"], branch: true,
    owner: "Calling agent", device: "desktop",
    purpose: "Bring the customer back: a callback at an agreed time, a retry after no answer, or a call about today's missed TD.",
    source: { trigger: "No answer, call back later, nothing fits, no slot, or a no-show",
      data: ["Tasks: the same TD booking call task, back in the queue", "Call history and attempt count"] },
    entry: ["Callback time reached, or a retry is due"],
    exits: [
      { when: "Customer picks up: the task resumes at the step where the last call stopped", to: "P2" },
      { when: "No answer: retry, up to 3 attempts", to: "P9" },
      { when: "3 attempts used, or not interested", to: "N7", state: "DROPPED" },
    ],
    state: null,
    screen: { name: "Tasks &rsaquo; TD booking call &rsaquo; Callbacks", build: "reuse",
      pattern: "The same task back in the queue, on the Callbacks or Today missed TD tab, with a callback time and attempt count", route: "/tasks?entity=lead&persona=td-booking-call&view=callbacks" },
  },

  // ============================== I · Introduce: welcome and check-in, one gesture
  // Checking in is the arrival. The customer sits down and either scans the QR on the seat, or a receptionist or SA
  // fills the same form for them. Booked and walk-in use the same form; for a walk-in it also creates the lead.
  { id: "I1", phase: "I", name: "Welcome and check-in", tracks: ["booked", "walkin", "vtd"],
    owner: { hub: { staff: "Receptionist or SA, filling the form with the customer", qr: "Customer, on their own phone, from the QR on the seat" }, vtd: "VTD operator" },
    device: { hub: { staff: "desktop", qr: "pair" }, vtd: "video" },
    purpose: {
      hub: "Welcome and check-in are one gesture: greet the customer, seat them, and check them in on the spot. They scan the QR on their seat, or a receptionist or SA fills the same form for them. Checking in is the arrival: it starts the clock, issues a token for the ground TV, and tells the SA roster and the Yardie.",
      vtd: "Admit the customer, welcome them on camera and check them in on the call, in one go.",
    },
    source: {
      trigger: { hub: { staff: "A receptionist or SA starts the check-in with the customer", qr: "Customer scans the QR on their seat" }, vtd: "Customer opens the video link" },
      data: {
        booked: {
          staff: ["The check-in form: the same one the seat QR opens. Mobile and purpose of visit first", "User auth: OTP to that mobile", "Existing order? Yes: today's order (OMS + slot planner) is found by the mobile and checked in at once"],
          qr: ["Seat QR: one link per hub, the same for everyone", "Mobile and purpose of visit, then User auth: OTP", "Existing order? Yes: today's order is found by the mobile and checked in at once", "Optional: an I'm here link in the day-of reminder opens the same form, already signed in"],
        },
        walkin: {
          staff: ["Mobile and purpose of visit first, then User auth: OTP", "Existing order? No: the basic details form (email, first and last name, post code or area, financing after the TD, where they heard about us). This is Add lead", "SA auto-assignment: the token shows the SA's name"],
          qr: ["Seat QR: the same hub link", "Mobile and purpose of visit, then User auth: OTP", "Existing order? No: the basic details form, the same as the staff one. This is Add lead", "Licence (optional), at the end of the details form", "SA auto-assignment: the token page shows the SA's name"],
        },
        vtd: ["Video provider: join event", "OMS order, prefilled", "OTP read out on the call"],
      },
    },
    entry: { booked: ["ORDER BOOKED for today at this hub", "Customer at the hub"], walkin: ["None. Anyone can walk in"], vtd: ["VTD BOOKED", "Within 15 min of the slot"] },
    exits: {
      booked: {
        staff: [
          { when: "OTP verified, Yes to an existing order: today's order is found and checked in at once. A token is issued, an SA is assigned and the Yardie is told to bring the booked car", to: "I2", state: "CHECKED IN" },
          { when: "OTP fails 3 times: the receptionist checks Emirates ID, then finishes the check-in", to: "I2", state: "CHECKED IN" },
        ],
        qr: [
          { when: "Mobile verified, Yes to an existing order: today's order found and checked in at once, token issued with the SA's name", to: "I2", state: "CHECKED IN" },
          { when: "Customer is stuck or has no phone: a receptionist or SA finishes it for them, and what was filled carries over", to: "I1", mode: "staff" },
        ],
      },
      walkin: {
        staff: [
          { when: "OTP verified, purpose buy or test drive, No to an existing order: the details form creates the lead and the visit, token issued", to: "I2", state: "CHECKED IN" },
          { when: "Purpose is drop-off, pickup, service or selling: routed to that desk", to: null },
        ],
        qr: [
          { when: "Customer submits the details form (no existing order) with purpose buy or test drive: lead and visit created, token issued", to: "I2", state: "CHECKED IN" },
          { when: "Purpose is drop-off, pickup, service or selling: the page points them to that desk", to: null },
          { when: "Customer is stuck or has no phone: a receptionist or SA finishes it for them", to: "I1", mode: "staff" },
        ],
      },
      vtd: [{ when: "OTP verified on the call, recording consent answered", to: "T2", state: "VTD CHECKED IN" }, { when: "Not joined 10 min after the slot", to: "P9" }],
    },
    state: { hub: "CHECKED IN", vtd: "VTD CHECKED IN" },
    screen: {
      name: { hub: { staff: "Test Drives &rsaquo; Today &rsaquo; Check-in", qr: "Seat QR check-in page + Test Drives &rsaquo; Today (live)" }, vtd: "VTD console &rsaquo; Welcome and check-in" },
      build: { hub: { staff: "extend", qr: "new" }, vtd: "extend" },
      pattern: {
        hub: {
          staff: "The Today list, where Check in is the row action (there is no separate Mark arrived). One form for booked and walk-in. Step 1: mobile, purpose of visit, Send OTP and verify. Step 2: Existing order? Yes shows today's order, already checked in; No opens the basic details form, then Check in. Then the token, with the SA's name.",
          qr: "A public, form-only page opened from the seat QR: no Leadverse, no login. The same steps as the staff form: mobile, purpose and OTP; Existing order? Yes: today's order, checked in at once; No: the details form, licence optional, then Check in. The last screen is the token with the SA's name; no recording question. The Today list shows the check-in live, with the answers in a side panel.",
        },
        vtd: "Video panel + OTP widget + recording consent",
      },
      route: { booked: "/test-drives?view=today&visit=BK-88213", walkin: "/test-drives?view=today&visit=VS-2041", vtd: "/test-drives/BK-88190?stage=video&step=check-in" },
      phone: { hub: { qr: { ae: "cars24.ae/check-in/AQZ", au: "cars24.com.au/check-in/MEL" } } },
    },
    dap: {
      ae: { hub: "DAP has no arrival event and no self check-in. The receptionist checks the customer in; POST /customer-check-in creates the work order.", vtd: "VTD work orders already move ASSIGNED, then CUSTOMER_JOINED_CALL." },
      au: { hub: { qr: "Customers already check themselves in with a form today. Here that form opens from the seat QR, and its answers land on the visit.", staff: null }, vtd: null },
    },
    changed: {
      hub: "Arrival, welcome and check-in are now one step: checking in is the arrival, so there is no Mark arrived. The same form serves booked and walk-in customers, from the seat QR or filled by a receptionist or SA: mobile, purpose and OTP first, then Existing order? Yes checks today's order in at once; No opens the basic details form. It issues a token for the ground TV, and the last screen names the SA, auto-assigned at that moment. No recording question here: the SA asks at Start TD. No handshake here.",
      vtd: "Join, welcome and check-in are now one step on the call.",
    },
  },
  { id: "I2", phase: "I", name: "Token on the ground TV", tracks: ["booked", "walkin"],
    owner: "Customer, waiting. The screens change only when staff act", device: "tvpair",
    purpose: "Hospital logic. Every check-in gets a token. The ground TV and the customer's phone show where each token is: who the SA is, where the car is, what happens next. Nobody types a status. Each one comes from a staff action: the system assigns an SA, the Yardie moves the car, the SA meets the customer and starts the drive.",
    source: { trigger: "CHECKED IN (I1)",
      data: ["Token: one queue per hub and day, B for bookings and W for walk-ins, numbered in order", "State events from the SA, the Yardie and the system", "WhatsApp: the token and a live tracker link, for customers checked in by staff"] },
    entry: ["CHECKED IN", "Token issued"],
    exits: [{ when: "An SA is assigned, automatically", to: "S1" }],
    state: null,
    screen: { name: "Ground TV + the customer's token page", build: "new",
      pattern: "A full-screen hub board (token, name, status, SA, car, waiting) and the same token on the customer's phone. Both are read-only and live; they change when staff act",
      route: "/test-drives/board?view=tv",
      phone: { ae: "cars24.ae/t/7Kq2Xw", au: "cars24.com.au/t/7Kq2Xw" } },
    dap: "DAP has no token and no ground display.",
    changed: "New. A token for every check-in, on a ground TV and on the customer's phone. Every status on them comes from a staff action.",
  },

  // ============================== S · Set up: an SA, and for a booking the car, while the customer waits
  { id: "S1", phase: "S", name: "Assign SA", tracks: ["booked", "walkin"],
    owner: "System. The receptionist steps in only when every SA is busy", device: "desktop",
    purpose: "Give the customer one SA, automatically, the moment they check in. The rule picks an SA who is free now and has room in today's slots. Only when every SA is busy or at their cap does a person assign one.",
    source: { trigger: "CHECKED IN",
      data: {
        booked: ["Pre-assigned SA from P8, if still free", "SA roster: live status and today's slots", "Daily TD capacity per SA", "Token order: bookings at their slot time first, then tokens in order"],
        walkin: ["SA roster: live status and today's slots", "Daily TD capacity per SA", "Language match", "Token order"],
      } },
    entry: ["CHECKED IN", "Token issued"],
    exits: {
      booked: [
        { when: "An SA is free: assigned automatically, pushed to the SA, shown on the TV. Meanwhile the Yardie brings the car", to: "S2", state: "SA ASSIGNED" },
        { when: "Every SA is busy or at their cap: the receptionist picks the next free SA by hand", to: "S2", state: "SA ASSIGNED" },
        { when: "Still no SA after 10 min: manager alerted", to: "M1" },
      ],
      walkin: [
        { when: "An SA is free: assigned automatically, pushed to the SA, shown on the TV", to: "T1", state: "SA ASSIGNED" },
        { when: "Every SA is busy or at their cap: the receptionist picks the next free SA by hand", to: "T1", state: "SA ASSIGNED" },
        { when: "Still no SA after 10 min: manager alerted", to: "M1" },
      ],
    },
    state: "SA ASSIGNED",
    screen: { name: "Visit &rsaquo; SA assignment", build: "extend",
      pattern: "Auto-assignment card with the reason. When every SA is busy, a pick list (ManualAssignmentModal) with today's load and the queue position",
      route: { booked: "/test-drives/BK-88213?stage=assign-da", walkin: "/test-drives/VS-2041?stage=assign-da" } },
    dap: "Manual assignment with BI-advisory ranking. Nothing blocks an SA who is at capacity.",
    changed: "Now automatic, by availability and today's slots, straight after check-in. Manual only when every SA is busy. DL verify no longer comes first.",
  },
  { id: "S2", phase: "S", name: "Car to the hub", tracks: ["booked"],
    owner: "Yardie", device: "tvpair",
    purpose: "The booked car was prepped before the day and waits in the yard, about 500 m away. The moment the customer checks in, the Yardie gets a task to bring it to the hub. Once it is parked, the SA meets the customer and the SA's task opens; the key handover starts the TD.",
    source: { trigger: "CHECKED IN (booked)", data: ["Yard task: car, plate, yard spot, target bay", "Prep done before the day (P8)", "Token and SA, for the TV and the push"] },
    entry: ["CHECKED IN", "Car prepped (P8)"],
    exits: [
      { when: "Car parked at the hub: the SA is told and the TV shows Car ready. The SA meets the customer: the SA's task opens", to: "T1", state: "CAR AT HUB" },
      { when: "The car can't be used (damage, flat battery): the SA offers another car or another day", to: "N6" },
    ],
    state: "CAR AT HUB",
    screen: { name: "Yard tasks (Yardie's phone) + ground TV", build: "new",
      pattern: "A Leadverse mobile task list for the Yardie: Picked up, then At the hub. Each tap updates the TV's car column and notifies the SA",
      route: "/yard/tasks" },
    dap: "DAP has a prep user role for getting cars ready. Bringing a car from the yard, and its arrival at the hub, are not tracked.",
    changed: "New persona: the Yardie. For a booking, the car is called from the yard the moment the customer checks in.",
  },

  // ============================== T · Tailor
  // Booked and walk-in: after check-in and assignment, the SA works one Leadverse task for the whole visit, the lead
  // found from the check-in UUID. Five pages: interest (T1), the DL (T2), the cars (T3), the test drives (O1) and the
  // checkout (N2). Every TD of the lead's day runs in this one task. A walk-in is the same, with no TD booked today.
  // Video TD keeps its own steps: needs, recommend, promise, confirm, then the walkaround on camera.
  { id: "T1", phase: "T", name: "Interest and check-in", tracks: ["booked", "walkin"],
    owner: "SA", device: "tablet",
    purpose: { booked: "The SA's task opens on the customer, found by the check-in UUID. Check-in is the first tab; today's test drives, finance, wishlist, trade-in, coupons and notes sit in the others, so the SA meets the customer knowing everything.",
      walkin: "The SA's task opens on the customer, found by the check-in UUID. Check-in is the first tab; finance, wishlist, trade-in, coupons and notes sit in the others. A walk-in has no test drive booked today." },
    source: { trigger: "SA ASSIGNED (S1)",
      data: { booked: ["Check-in: UUID, token, seat, time, way (staff or seat QR), purpose", "Lead: found by the check-in UUID", "OMS: today's TD orders for the lead", "Finance service: payment mode and pre-approval", "Consumer app: wishlist", "Trade-in on the lead", "Coupons: code, value and validity", "Notes from the booking call and the AI summary"],
        walkin: ["Check-in: UUID, token, seat, time, way, purpose, the finance answer", "Lead: created or matched at check-in by the UUID", "Finance service: pre-approval, if any", "Coupons: code, value and validity", "Notes from check-in"] } },
    entry: ["SA ASSIGNED", "Check-in UUID matched to a lead"],
    exits: [
      { when: "SA meets the customer: on to the licence", to: "T2", state: "MET CUSTOMER" },
      { when: "Not met within 5 min: receptionist and manager alerted, SA reassigned", to: "S1" },
    ],
    state: "MET CUSTOMER",
    screen: { name: "SA task &rsaquo; Interest", build: "new",
      pattern: "The visit page with tabs (NotchTabs): Check-in first, then Today's TD, Finance, Wishlist, Trade-in, Coupons and Notes. DLS components, little text",
      route: { booked: "/tasks/sa/BK-88213?page=interest", walkin: "/tasks/sa/VS-2041?page=interest" } },
    dap: "DAP opens the SA's work order per booking; the customer's other TDs, finance and wishlist are not on it.",
    changed: "One SA task per visit, found by the check-in UUID, with every TD of the day in it. Check-in is the first tab.",
  },
  { id: "T2", phase: "T", name: { hub: "Upload and verify the DL", vtd: "Needs" }, tracks: ["booked", "walkin", "vtd"],
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: { hub: "Check the driving licence once, for every drive of the visit. The photos come from before the visit or the seat QR, or the SA takes them now; the details are read off the licence and the SA ticks the checks.", vtd: "Understand what the customer needs before showing any car." },
    source: { trigger: { hub: "MET CUSTOMER", vtd: "Checked in on the call" },
      data: { booked: { staff: ["Docs: the licence uploaded before the visit (P8)", "OCR: name, number, expiry, state", "The ID document name for the match"], qr: ["Docs: the licence uploaded before the visit (P8), confirmed on the seat QR form", "OCR: name, number, expiry, state", "The ID document name for the match"] },
        walkin: { staff: ["The licence photographed now by the SA, front and back", "OCR: name, number, expiry, state", "Home-country licence if needed"], qr: ["Docs: the licence photos from the seat QR form, if added", "OCR: name, number, expiry, state", "Home-country licence if needed"] },
        vtd: ["Prefilled from the booked car (CDP)"] } },
    entry: { hub: ["MET CUSTOMER"], vtd: ["VTD CHECKED IN"] },
    exits: {
      hub: [{ when: "Licence valid, name matches, not expired", to: "T3", state: "DL VERIFIED" }, { when: "No valid licence: cars can be shown, no drive today; book one for later", to: "N6" }],
      vtd: [{ when: "At least budget and body type captured", to: "T3" }],
    },
    state: { hub: "DL VERIFIED", vtd: null },
    screen: { name: { hub: "SA task &rsaquo; DL", vtd: "Car finding &rsaquo; Needs" }, build: "new",
      pattern: { hub: "FileUploadCard for the front and back, the details read off the licence (FetchedInfoCard) and the checks as checkboxes", vtd: "Journey stage Car finding, step Needs: DYNAMIC_FORM with chips" },
      route: { booked: "/tasks/sa/BK-88213?page=dl", walkin: "/tasks/sa/VS-2041?page=dl", vtd: "/test-drives/BK-88190?stage=video&step=needs" } },
    dap: { hub: "DAP uploads the licence inside the SA's test-drive checkout form, after the TD has started, once per drive.", vtd: "No needs capture in DAP." },
    changed: { hub: "Once per visit, before any drive, right after meeting the customer. Not once per car.", vtd: null },
  },
  { id: "T3", phase: "T", name: { hub: "Today's orders or more cars", vtd: "Recommend and compare" }, tracks: ["booked", "walkin", "vtd"],
    owner: { hub: "SA", vtd: "VTD operator, sharing their screen" }, device: { hub: "tablet", vtd: "video" },
    purpose: { booked: "Two tabs: today's orders, and more cars to discover. Most bookings go ahead with today's orders; a car found here joins the visit as one more order.", walkin: "Two tabs: today's orders, empty for a walk-in, and more cars to discover. Each car picked becomes an order for the current slot, and the Yardie gets a prep request.", vtd: "Show the cars that fit, side by side, over screen share." },
    source: { trigger: { hub: "DL VERIFIED", vtd: "Needs captured" },
      data: { booked: ["OMS: today's TD orders for the lead", "Yard: where each car is (at the hub, in the yard)", "Listing: live stock at this hub, not reserved", "Wishlist and the needs from the call"], walkin: ["Listing: live stock at this hub, not reserved", "Recommendation model (BI)", "Slot planner: the current slot", "OMS: create an order per car picked", "Yard task: prep and bring each car"], vtd: ["Listing service: live stock, not reserved", "Recommendation model (BI)", "CDP: cars viewed"] } },
    entry: { booked: ["DL VERIFIED", "At least one TD order today"], walkin: ["DL VERIFIED"], vtd: ["Needs captured, or the booked car is known"] },
    exits: {
      booked: [{ when: "Today's orders kept, any new car added as an order", to: "O1", state: "ORDERS CONFIRMED" }, { when: "Nothing fits today: shortlist shared", to: "N4", state: "FOLLOW-UP SCHEDULED" }],
      walkin: [{ when: "Cars picked: an order each for the current slot, prep requested", to: "O1", state: "ORDER BOOKED" }, { when: "Nothing fits today: shortlist shared", to: "N4", state: "FOLLOW-UP SCHEDULED" }],
      vtd: [{ when: "A car chosen to see on camera", to: "T4" }, { when: "Nothing fits today: shortlist shared", to: "N4", state: "FOLLOW-UP SCHEDULED" }],
    },
    state: { booked: "ORDERS CONFIRMED", walkin: "ORDER BOOKED", vtd: null },
    screen: { name: { hub: "SA task &rsaquo; Cars", vtd: "Car finding &rsaquo; Cars" }, build: { hub: "new", vtd: "extend" },
      pattern: { hub: "SegmentTabs: Today's orders and Discover more cars. Each car a CarContextCard with a checkbox; picking one in Discover creates its order", vtd: "Car rows with order ID and match reason, like the TD Journey booked list" },
      route: { booked: "/tasks/sa/BK-88213?page=cars", walkin: "/tasks/sa/VS-2041?page=cars", vtd: "/test-drives/BK-88190?stage=video&step=cars" } },
    dap: { hub: "A walk-in's car is picked and booked at the desk before the SA sees them. A booking shows one car.", vtd: "DAP's compare-car tool, used at the desk." },
    changed: { hub: "Today's orders and more cars in one place. A booked customer keeps their cars; a new car joins the same visit as one more order.", vtd: null },
  },
  { id: "T4", phase: "T", name: "Quality promise", tracks: ["vtd"],
    owner: { hub: "SA, with the customer", vtd: "VTD operator, sharing their screen" }, device: { hub: "tablet", vtd: "video" },
    purpose: "Give the customer reasons to trust this car before the drive.",
    source: { trigger: "Car chosen", data: ["Inspection report of the chosen car", "Warranty and return policy settings", "Finance calculator", "Finance answer from check-in"] },
    entry: ["At least one car chosen"],
    exits: [
      { when: { hub: "Customer wants to drive now", vtd: "Customer wants to see the car on video now" }, to: "T5" },
      { when: "Wants to think: shortlist shared", to: "N4", state: "FOLLOW-UP SCHEDULED" },
    ],
    state: null,
    screen: { name: "Car finding &rsaquo; Quality promise", build: "new",
      pattern: { hub: "The visit layout: lead pane, the promise in the middle column (the car, then inspection, warranty and return, finance in three columns), CarGPT on the right", vtd: "Shared on screen: info cards" },
      route: { walkin: "/test-drives/VS-2041?stage=car-finding&step=promise", vtd: "/test-drives/BK-88190?stage=video&step=promise" } },
    changed: { walkin: "Now in the visit layout, in the middle column, instead of a separate customer screen.", vtd: null },
  },
  { id: "T5", phase: "T", name: { walkin: "Book now and request prep", vtd: "Confirm cars" }, tracks: ["vtd"],
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: { walkin: "Book the current slot for the chosen car. That creates the order, booked for a TD, and sends the Yardie a prep request. The customer waits on their token until the car is at the hub.", vtd: "Confirm which car goes on camera." },
    source: { trigger: { walkin: "Customer wants to drive now", vtd: "Customer picks the car to see" },
      data: { walkin: ["Slot planner: today's slots at this hub; the current one is picked", "OMS: create the order (car + customer), booked for a TD", "Yard task: prep the car and bring it to a bay", "Listing: hold the car for the TD window"], vtd: ["OMS order", "Yard helper task: car on camera"] } },
    entry: { walkin: ["Car chosen", "Customer wants to drive now", "The current slot has room"], vtd: ["Car chosen"] },
    exits: {
      walkin: [{ when: "Current slot booked, order created, prep requested; the customer waits on their token until the car is at the hub", to: "O1", state: "ORDER BOOKED" }, { when: "Car is in another TD: pick again", to: "T2" }, { when: "No room in the current slot: book a later one today", to: "N6" }],
      vtd: [{ when: "Car confirmed, helper has it on camera", to: "O5" }],
    },
    state: { walkin: "ORDER BOOKED", vtd: null },
    screen: { name: { walkin: "Car finding &rsaquo; Book now", vtd: "Car finding &rsaquo; Confirm" }, build: { walkin: "new", vtd: "extend" },
      pattern: { walkin: "Three blocks, one tap: the current slot, the new order booked for a TD, and the yard prep request. Reuses booking-initiate and booking-confirm", vtd: "Journey step with the car on camera" },
      route: { walkin: "/test-drives/VS-2041?stage=car-finding&step=book", vtd: "/test-drives/BK-88190?stage=video&step=confirm" } },
    dap: { walkin: "booking-initiate, then booking-confirm on OMS, done by the receptionist before check-in.", vtd: null },
    changed: { walkin: "One tap books the current slot, creates the order for the TD and requests the prep. No licence check here: it is at O4, after Start TD and the consent.", vtd: null },
  },

  // ============================== O · On the road: the car to the hub, then the TD: start, consent, DL, walkaround, drive
  // Start TD is the moment the SA meets the customer at the car and starts the recording. Consent and the licence follow.

  // ============================== O · On the road: every TD of the day, in the same task
  { id: "O1", phase: "O", name: "Conduct the test drives", tracks: ["booked", "walkin"],
    owner: "SA, with the Yardie bringing each car", device: "tablet",
    purpose: "Every order of the visit has its own section with a stepper: walkthrough, key handover (the TD starts: consent and recording), TD done, then the disposition. A customer who wants to pay a deposit goes to the checkout for that car. A second or third order runs the same way, below the first.",
    source: { trigger: { booked: "ORDERS CONFIRMED", walkin: "ORDER BOOKED" },
      data: ["OMS: the visit's orders, one section each", "Yard: car ready and its bay", "Test-drive service: START_TEST_DRIVE at the key handover, COMPLETE_TEST_DRIVE at TD done", "E-sign: TD consent per car; recording consent, asked at the key handover", "Odometer at the start", "Disposition per order"] },
    entry: ["The visit's orders confirmed", "DL VERIFIED"],
    exits: [
      { when: "Disposition Pay deposit on an order: Start checkout for that car", to: "N2", state: "TD CONDUCTED" },
      { when: "Needs time: date agreed", to: "N4", state: "FOLLOW-UP SCHEDULED" },
      { when: "Wants another car: discover more in the same task", to: "T3" },
      { when: "Not interested", to: "N7", state: "DROPPED" },
    ],
    state: "TD CONDUCTED",
    screen: { name: "SA task &rsaquo; Test drives", build: "new",
      pattern: "One SectionCard per order with a Stepper: Walkthrough, Key handover, TD done, Disposition, Checkout. The current step's controls under it",
      route: { booked: "/tasks/sa/BK-88213?page=test-drives", walkin: "/tasks/sa/VS-2041?page=test-drives" } },
    dap: "One work order per booking: Start Test Drive, the declaration, Mark Test Drive Complete and the checkout form, booking by booking.",
    changed: "Every TD of the visit in one page, a section per order. The key handover starts the TD; the disposition is per car.",
  },
  { id: "O5", phase: "O", name: "Walkaround", tracks: ["vtd"],
    owner: { hub: "SA", vtd: "VTD operator, with a yard helper on camera" }, device: { hub: "tablet", vtd: "video" },
    purpose: { hub: "Show the car zone by zone before driving off. The recording is already on.", vtd: "Walk the customer round the car on video, then play a drive clip." },
    source: { trigger: { hub: "DL verified", vtd: "Car on camera" }, data: ["Inspection report", "Car features (Listing)", "Co-pilot talking points"] },
    entry: { hub: ["DL VERIFIED"], vtd: ["Car on camera"] },
    exits: {
      booked: [{ when: "Zones covered", to: "O6" }, { when: "Customer goes off the car: end this TD and talk it through", to: "O7" }],
      walkin: [{ when: "Zones covered", to: "O6" }, { when: "Customer goes off the car: end this TD, find another", to: "T2" }],
      vtd: [{ when: "Walkaround and drive clip done", to: "O7" }],
    },
    state: null,
    screen: { name: { hub: "Test drive &rsaquo; Walkaround", vtd: "VTD console &rsaquo; Live walkaround" }, build: "new",
      pattern: { hub: "Zone checklist with talking points", vtd: "Video panel (IFRAME_RENDERER) + zone checklist" },
      route: { booked: "/test-drives/BK-88213?stage=test-drive&step=walkaround", walkin: "/test-drives/BK-89004?stage=test-drive&step=walkaround", vtd: "/test-drives/BK-88190?stage=video&step=walkaround" } },
  },
  { id: "O7", phase: "O", name: "End TD", tracks: ["vtd"],
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: { hub: "Close the drive and stop the recording, then another car or the debrief.", vtd: "Close the video session." },
    source: { trigger: { hub: "Car back at the hub", vtd: "Walkaround done" }, data: { hub: ["Test-drive service: end time and odometer", "Customer's quick reaction"], vtd: ["Video provider: session end", "Customer's quick reaction"] } },
    entry: { hub: ["Car back at the hub"], vtd: ["Video walkaround done"] },
    exits: {
      booked: [{ when: "Another car on the booking is at the hub: start it here, then its own consent. The licence is already verified", to: "O3", state: "TD CONDUCTED" }, { when: "Done driving", to: "N1", state: "TD CONDUCTED" }],
      walkin: [{ when: "Another car is queued: start its TD, with its own consent. The licence is already verified", to: "O2", state: "TD CONDUCTED" }, { when: "Done driving", to: "N1", state: "TD CONDUCTED" }],
      vtd: [{ when: "Call wrapped up", to: "N1", state: "VTD CONDUCTED" }],
    },
    state: { hub: "TD CONDUCTED", vtd: "VTD CONDUCTED" },
    screen: { name: "Test drive &rsaquo; End", build: "extend",
      pattern: "Car row turns TD done; the stage bar shows 1/2 done when a second car is queued. Maps to Mark Test Drive Complete", route: { booked: "/test-drives/BK-88213?stage=test-drive&step=end", walkin: "/test-drives/BK-89004?stage=test-drive&step=end", vtd: "/test-drives/BK-88190?stage=video&step=end" } },
    dap: { hub: "Mark Test Drive Complete sends COMPLETE_TEST_DRIVE with the checkout form.", vtd: "A VTD is complete once its slot is marked COMPLETED." },
  },

  // ============================== N · Next step

  // ============================== N · Next step
  { id: "N1", phase: "N", name: "Debrief and decision", tracks: ["vtd"],
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: "Agree what happens next. No visit ends without a next step.",
    source: { trigger: { hub: "TD CONDUCTED, or a visit with no drive", vtd: "VTD CONDUCTED" },
      data: ["AI context engine: summary of the recording since Start TD", "Objection tags from the drive", "Finance pre-check: salary, existing EMI"] },
    entry: { hub: ["TD CONDUCTED, consent refused, or no drive today"], vtd: ["VTD CONDUCTED"] },
    exits: [
      { when: "Ready to buy", to: "N2" },
      { when: "Needs time", to: "N4", state: "FOLLOW-UP SCHEDULED" },
      { when: { hub: "Wants another car", vtd: "Wants to drive it at a hub" }, to: "N6", state: "NEW TD BOOKED" },
      { when: "Not interested", to: "N7", state: "DROPPED" },
    ],
    state: null,
    screen: { name: "Next step &rsaquo; Debrief", build: "extend",
      pattern: "Disposition form from the TD Journey file: outcome, primary objection, agent notes; prefilled by CarGPT", route: { booked: "/test-drives/BK-88213?stage=next-step&step=debrief", walkin: "/test-drives/BK-89004?stage=next-step&step=debrief", vtd: "/test-drives/BK-88190?stage=next-step&step=debrief" } },
    dap: "The checkout form (payment mode, salary, EMI) and the checkout popup with a drop-off category.",
  },
  { id: "N2", phase: "N", name: { hub: "Checkout", vtd: "Collect token" }, tracks: ["booked", "walkin", "vtd"],
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: { hub: "Check out one car, start to end, with a numbered stepper inside the page: Address (where the car goes, pickup or home delivery with their dates and charges, the registration), VAS (the warranty, the add-ons, confirmed with the customer), then Payment (the payment mode as three cards: a loan, cash or the customer's own loan; then the payment method, a deposit of at least 10% of the order total, the receipt, and last the trade-in). Reserve car asks first in an alert, then shows the customer Booking complete (with In-house finance, a Pre-approval section there: on file or run now from the Edit form), then Booking details records the agreed pricing adjustment and the sales promise. The footer carries the total and View price breakdown on every step. Another TD'd car is checked out the same way, from the test drives page.", vtd: "Send a payment link while the customer is still on the call." },
    source: { trigger: { hub: "Disposition Pay deposit on an order (O1)", vtd: "Decision: ready to buy" },
      data: { hub: ["OMS: the order, price and price breakup", "Customer address", "VAS catalogue", "Pickup hubs and delivery dates and charges by postcode", "Registration charges by period (Australia)", "Trade-in: a saved offer on the lead", "Discount rules (approval above a limit)", "Sales promise refurbishment checklist", "Finance service: pre-approval, prefilled when it exists, or the link to send", "Payments: a secure card link, or a bank transfer receipt FinOps verifies"], vtd: ["Payment service: Noon, DAPI, CBD UAE", "OMS: token amount for this order", "Notification engine: payment link"] } },
    entry: { hub: ["Disposition Pay deposit", "Car still available"], vtd: ["Ready to buy", "Car still available"] },
    exits: {
      hub: [{ when: "Booking complete and the booking details saved", to: "N3", state: "BOOKING CONFIRMED" }, { when: "Another TD'd car to check out: back to the test drives", to: "O1" }, { when: "Customer leaves before paying: the link stays live, follow-up set", to: "N4" }],
      vtd: [{ when: "Gateway confirms the payment", to: "N3", state: "TOKEN PAID" }, { when: "Customer leaves before paying: link stays live, follow-up set", to: "N4" }],
    },
    state: { hub: "BOOKING CONFIRMED", vtd: "TOKEN PAID" },
    screen: { name: { hub: "SA task &rsaquo; Checkout", vtd: "Next step &rsaquo; Token" }, build: "new",
      pattern: { hub: "One car's checkout: a numbered Stepper (Address, VAS, Payment, Booking complete, Booking details; In-house finance's Pre-approval is a section of Booking complete, edited in a Modal), each step a SectionCard with a Step n of 5 badge and its DLS controls (RichRadioButton for the delivery; payment-mode cards, PaymentTile for the method), and a BottomActionBar with the total, View price breakdown, Previous and the step's button. The breakdown and the edits open in a Modal; missing input shows in a Toast", vtd: "QR, bank transfer or payment link. Status comes from the gateway, with no manual Mark as paid" },
      route: { booked: "/tasks/sa/BK-88213?page=checkout", walkin: "/tasks/sa/VS-2041?page=checkout", vtd: "/test-drives/BK-88190?stage=next-step&step=token" } },
    dap: { hub: "Read-only. The customer pays the token in the consumer app and DAP shows TOKEN_PAYMENT_SUCCESS; VAS, discount and delivery are set later by the RM.", vtd: "Read-only. The customer pays in the consumer app and DAP shows TOKEN_PAYMENT_SUCCESS." },
    changed: { hub: "The SA checks out the car in the visit, step by step: address, VAS, payment (mode, method, a 10% minimum deposit and its receipt) and trade-in, then Reserve car, confirmed in an alert, and the customer sees Booking complete. The pricing adjustment and the sales promise come after, in Booking details. The price breakdown opens from the footer on every step. One car at a time.", vtd: null },
  },
  { id: "N3", phase: "N", name: "Handoff to delivery", tracks: ["booked", "walkin", "vtd"],
    owner: "System, then RM", device: { hub: "tablet", vtd: "video" },
    purpose: "Start the delivery journey with nothing lost.",
    source: { trigger: { hub: "BOOKING CONFIRMED at the checkout, or CAR RESERVED with a deposit taken on the call (P7d)", vtd: "TOKEN PAID, or CAR RESERVED with a deposit taken on the call (P7d)" }, data: ["Delivery service: documents, finance, VAS, agreement, registration, delivery", "Leadverse Order personas", "Docs: the deposit confirmation, when the deposit was taken on the call"] },
    entry: { hub: ["BOOKING CONFIRMED, or a deposit confirmed and the car reserved"], vtd: ["TOKEN PAID, or a deposit confirmed and the car reserved"] },
    exits: [{ when: "Delivery tasks created, RM assigned. The TD journey closes", to: null, state: "CONVERTED" }],
    state: null,
    screen: { name: "Next step &rsaquo; Handoff", build: "reuse",
      pattern: "Existing Order personas: Delivery Schedule, FinOps, VAS Refurb, RM", route: { booked: "/test-drives/BK-88213?stage=next-step&step=handoff", walkin: "/test-drives/BK-89004?stage=next-step&step=handoff", vtd: "/test-drives/BK-88190?stage=next-step&step=handoff" } },
  },

  { id: "N4", phase: "N", name: "Schedule follow-up", tracks: ["booked", "walkin", "vtd"], branch: true,
    owner: { hub: "SA", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: "Agree a date and send the shortlist before the customer leaves.",
    source: { trigger: "Needs time, nothing fits today, or payment pending", data: ["Shortlist from car finding", "RM calendar"] },
    entry: ["Needs time, nothing fits, or payment pending"],
    exits: [{ when: "Date agreed, shortlist sent, RM task created", to: "N5", state: "FOLLOW-UP SCHEDULED" }],
    state: "FOLLOW-UP SCHEDULED",
    screen: { name: "Next step &rsaquo; Follow-up", build: "extend",
      pattern: "Journey step that creates a Tasks entry for the RM", route: { booked: "/test-drives/BK-88213?stage=next-step&step=follow-up", walkin: "/test-drives/BK-89004?stage=next-step&step=follow-up", vtd: "/test-drives/BK-88190?stage=next-step&step=follow-up" } },
  },
  { id: "N5", phase: "N", name: "Follow-up call", tracks: ["booked", "walkin", "vtd"], branch: true,
    owner: "RM", device: "desktop",
    purpose: "Call on the agreed date and move the customer forward.",
    source: { trigger: "Follow-up date reached", data: ["Tasks: TD follow-up persona", "Visit summary from the co-pilot", "Listing: shortlist availability and price changes"] },
    entry: ["FOLLOW-UP SCHEDULED date reached"],
    exits: [
      { when: "Ready to buy: send a payment link", to: "N2" },
      { when: "Wants another drive", to: "N6" },
      { when: "No answer after 3 attempts, or not interested", to: "N7", state: "DROPPED" },
    ],
    state: null,
    screen: { name: "Tasks &rsaquo; TD follow-up", build: "reuse",
      pattern: "Tasks &rarr; Lead &rarr; TD follow-up persona", route: "/tasks/TK-5012" },
  },
  { id: "N6", phase: "N", name: "Book another TD", tracks: ["booked", "walkin", "vtd"], branch: true,
    owner: { hub: "SA or RM", vtd: "VTD operator" }, device: { hub: "tablet", vtd: "video" },
    purpose: { hub: "Book the next drive before the customer leaves.", vtd: "Turn the video viewing into a hub test drive." },
    source: { trigger: { hub: "Wants another car, or no valid DL today", vtd: "Wants to drive the car" }, data: ["Slot capacity", "OMS"] },
    entry: ["Decision: another car, or a hub TD"],
    exits: [{ when: "Slot confirmed", to: "P8", state: "NEW TD BOOKED" }],
    state: "NEW TD BOOKED",
    screen: { name: "Book test drive &rsaquo; Slot picker", build: "reuse",
      pattern: "The same slot pickers as P5 and P6", route: { booked: "/test-drives/BK-88213?panel=book-td", walkin: "/test-drives/BK-89004?panel=book-td", vtd: "/test-drives/BK-88190?panel=book-td" } },
  },
  { id: "N7", phase: "N", name: "Close as dropped", tracks: ["booked", "walkin", "vtd"], branch: true,
    owner: "SA or RM", device: { hub: "tablet", vtd: "video" },
    purpose: "Record why the customer said no.",
    source: { trigger: "Not interested, or follow-up attempts used up", data: ["Drop reasons from CRUISE: mechanical, non-mechanical, pricing, assortment"] },
    entry: ["Not interested, or 3 follow-up attempts used"],
    exits: [{ when: "Reason saved", to: null, state: "DROPPED" }],
    state: "DROPPED",
    screen: { name: "Next step &rsaquo; Close", build: "extend",
      pattern: "Journey step with reason and sub-reason", route: { booked: "/test-drives/BK-88213?stage=next-step&step=close", walkin: "/test-drives/BK-89004?stage=next-step&step=close", vtd: "/test-drives/BK-88190?stage=next-step&step=close" } },
    dap: "The checkout popup asks for a drop-off category from a config list.",
  },

  // ============================== M · Oversight
  { id: "M1", phase: "M", name: "Live funnel", tracks: ["booked", "walkin", "vtd"],
    owner: "Manager (SATL)", device: "desktop",
    purpose: "See every visit by state, and step in when a step runs late.",
    source: { trigger: "Always on", data: ["Every state on this page, with timestamps"] },
    entry: ["Manager role"],
    exits: {
      hub: [{ when: "Customer waiting more than 5 min for an SA: reassign", to: "S1" }],
      vtd: [{ when: "Customer waiting in the video room more than 5 min: reassign the operator", to: "I1" }],
    },
    state: null,
    screen: { name: "Manager Oversight &rsaquo; TD funnel", build: "extend",
      pattern: "Manager Oversight + a funnel widget over the same state events", route: "/test-drives/oversight?view=funnel" },
  },
];

// the pre-approval opens from any step of the call (when the payment mode is finance or an own loan) and returns to it
const PRE_FROM = ["P2", "P3", "P3a", "P3b", "P4", "P5", "P6", "P7", "P7d"];
STEPS.filter(s => PRE_FROM.includes(s.id)).forEach(s => {
  const x = { when: "Paying by finance or an own loan: a pre-approval, then back here", to: "P7f" };
  if (Array.isArray(s.exits)) s.exits.push(x); else Object.values(s.exits).forEach(l => l.push(x));
});

function stepById(id) { return STEPS.find(s => s.id === id); }
function stepsForTrack(track) { return STEPS.filter(s => s.tracks.includes(track)); }
function phaseById(id) { return PHASES.find(p => p.id === id); }

// ---------------------------------------------------------------- market tables
// The UAE values below are the base. applyMarket() swaps each registered table's contents in place, so every
// screen reads the active market without knowing about markets. In the build these come from tenant config.
const MARKET_TABLES = [];
function marketTable(table, byMarket) {
  MARKET_TABLES.push({ table, base: JSON.parse(JSON.stringify(table)), byMarket: byMarket || {} });
  return table;
}
function applyMarket(m) {
  CTX.market = m;
  MARKET_TABLES.forEach(({ table, base, byMarket }) => {
    const next = JSON.parse(JSON.stringify(byMarket[m] || base));
    if (Array.isArray(table)) { table.length = 0; next.forEach(x => table.push(x)); return; }
    Object.keys(table).forEach(k => delete table[k]);
    Object.assign(table, next);
  });
}

// ---------------------------------------------------------------- mock entities for the screens
const PCARS = marketTable({
  c1: { id: "c1", appt: "10213456", title: "2023 Nissan Altima SV", price: 62900, km: "18,400 km", body: "Sedan", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#DCE3EA", url: "https://www.cars24.ae/buy-used-nissan-altima-cars-dubai/", plate: "Dubai P 48213", bay: "Bay 2" },
  c2: { id: "c2", appt: "10198762", title: "2022 Toyota Camry GLE", price: 71500, km: "24,100 km", body: "Sedan", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#E5DED0", url: "https://www.cars24.ae/buy-used-toyota-camry-cars-dubai/", plate: "Dubai K 30190", bay: "Studio 1" },
  c3: { id: "c3", appt: "10224519", title: "2023 Hyundai Tucson", price: 68200, km: "12,900 km", body: "SUV", drive: "4WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#D9E2DC", url: "https://www.cars24.ae/buy-used-hyundai-tucson-cars-dubai/", plate: "Dubai R 77105", bay: "Bay 4" },
  c4: { id: "c4", appt: "10187733", title: "2022 Kia Sportage", price: 59900, km: "31,200 km", body: "SUV", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#E6D9D9", url: "https://www.cars24.ae/buy-used-kia-sportage-cars-dubai/", plate: "Dubai M 21877", bay: "Bay 1" },
  c5: { id: "c5", appt: "10230871", title: "2021 Mitsubishi Outlander GLX", price: 64999, km: "38,500 km", body: "SUV", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 7, color: "#D8DCE6", url: "https://www.cars24.ae/buy-used-cars-dubai/", plate: "Dubai T 50871", bay: "Bay 5" },
  c6: { id: "c6", appt: "10241102", title: "2023 MG ZS Comfort", price: 45999, km: "29,800 km", body: "SUV", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#E3E0D6", url: "https://www.cars24.ae/buy-used-cars-dubai/", plate: "Sharjah 3 41102", bay: "Bay 6" },
}, { au: {
  c1: { id: "c1", appt: "10213456", title: "2021 Mazda3 G20 Evolve", price: 27990, km: "41,200 km", body: "Sedan", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#DCE3EA", url: "https://www.cars24.com.au/", plate: "VIC 1QZ 4KT", bay: "Bay 2" },
  c2: { id: "c2", appt: "10198762", title: "2022 Toyota Camry Ascent Hybrid", price: 36490, km: "38,900 km", body: "Sedan", drive: "2WD", fuel: "Hybrid", trans: "Automatic", seats: 5, color: "#E5DED0", url: "https://www.cars24.com.au/", plate: "VIC 2BR 7LM", bay: "Studio 1" },
  c3: { id: "c3", appt: "10224519", title: "2022 Hyundai Tucson Elite", price: 34990, km: "29,500 km", body: "SUV", drive: "AWD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#D9E2DC", url: "https://www.cars24.com.au/", plate: "VIC 1TX 9PW", bay: "Bay 4" },
  c4: { id: "c4", appt: "10187733", title: "2022 Kia Sportage S", price: 31490, km: "33,800 km", body: "SUV", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#E6D9D9", url: "https://www.cars24.com.au/", plate: "VIC 1KS 3RD", bay: "Bay 1" },
  c5: { id: "c5", appt: "10230871", title: "2020 Mazda CX-5 GT", price: 28790, km: "47,000 km", body: "SUV", drive: "AWD", fuel: "Petrol", trans: "Automatic", seats: 5, color: "#E8D6D6", url: "https://www.cars24.com.au/buy-used-cars-australia/", plate: "VIC 1CX 5GT", bay: "Bay 5" },
  c6: { id: "c6", appt: "10241102", title: "2019 Mazda CX-9 Touring", price: 25790, km: "63,000 km", body: "SUV", drive: "2WD", fuel: "Petrol", trans: "Automatic", seats: 7, color: "#DADDE3", url: "https://www.cars24.com.au/buy-used-cars-australia/", plate: "NSW CX9 19T", bay: "Bay 6" },
} });

// ---------------------------------------------------------------- the car page (CDP) details, per car
// variant, engine, fuel use, colour, where it is, the listing badge, imperfections, services on record, a price drop
const CARX = marketTable({
  c1: { variant: "SV &middot; 2.5 L", engine: "2.5 L 4-cyl, petrol", cons: "7.2 L/100 km", colour: "Pearl white", loc: "Dubai", badge: "1.99% interest", imp: 3, svc: 4, drop: 0 },
  c2: { variant: "GLE &middot; 2.5 L", engine: "2.5 L 4-cyl, petrol", cons: "6.8 L/100 km", colour: "Silver", loc: "Abu Dhabi", badge: "", imp: 2, svc: 5, drop: 0 },
  c3: { variant: "GL &middot; 2.0 L", engine: "2.0 L 4-cyl, petrol", cons: "8.4 L/100 km", colour: "Amazon grey", loc: "Dubai", badge: "New stock", imp: 1, svc: 3, drop: 1000 },
  c4: { variant: "LX &middot; 2.0 L", engine: "2.0 L 4-cyl, petrol", cons: "8.1 L/100 km", colour: "Snow white", loc: "Dubai", badge: "", imp: 4, svc: 4, drop: 0 },
  c5: { variant: "GLX &middot; 2.5 L", engine: "2.5 L 4-cyl, petrol", cons: "8.0 L/100 km", colour: "Black", loc: "Dubai", badge: "1.99% interest", imp: 2, svc: 3, drop: 0 },
  c6: { variant: "Comfort &middot; 1.5 L", engine: "1.5 L 4-cyl, petrol", cons: "6.9 L/100 km", colour: "Dover white", loc: "Sharjah", badge: "", imp: 5, svc: 2, drop: 500 },
}, { au: {
  c1: { variant: "G20 Evolve", engine: "2.0 L 4-cyl, petrol", cons: "6.2 L/100 km", colour: "Soul Red", loc: "Melbourne", badge: "Cars24 Select", imp: 3, svc: 5, drop: 0 },
  c2: { variant: "Ascent Hybrid", engine: "2.5 L 4-cyl, hybrid", cons: "4.2 L/100 km", colour: "Graphite", loc: "Sydney", badge: "Cars24 Select", imp: 2, svc: 4, drop: 0 },
  c3: { variant: "Elite (AWD)", engine: "2.0 L 4-cyl, petrol", cons: "8.1 L/100 km", colour: "Amazon Grey", loc: "Melbourne", badge: "New stock", imp: 1, svc: 3, drop: 300 },
  c4: { variant: "S (2WD)", engine: "2.0 L 4-cyl, petrol", cons: "7.7 L/100 km", colour: "Clear White", loc: "Melbourne", badge: "", imp: 4, svc: 4, drop: 0 },
  c5: { variant: "GT (AWD)", engine: "2.5 L 4-cyl, turbo petrol", cons: "8.2 L/100 km", colour: "Soul Red", loc: "Melbourne", badge: "Cars24 Select", imp: 2, svc: 6, drop: 300 },
  c6: { variant: "Touring (FWD)", engine: "2.5 L 4-cyl, turbo petrol", cons: "8.4 L/100 km", colour: "Machine Grey", loc: "Sydney", badge: "", imp: 5, svc: 4, drop: 0 },
} });

// ---------------------------------------------------------------- what CARS24 knows about the customer before the call
// wishlist (hearted cars), cars viewed this week, the most viewed car, finance (pre-approval), and past orders
const P360 = marketTable({
  booked: { wish: ["c1", "c3", "c5"], viewed: 6, top: ["c1", 3], past: ["BK-87410", "2019 Toyota Corolla Ascent", "09981230", "March 2026", "TD done, not bought"],
    fin: { status: "Pre-approved", amount: "AED 70,000", until: "12 Nov 2026", lender: "CARS24 Finance", repay: "AED 1,060/mo", deposit: "AED 0", term: "5 years", when: "3 days ago, in the app" }, pay: "fin", trade: "None recorded", tradeIn: "no" },
  vtd: { wish: ["c2", "c4"], viewed: 9, top: ["c2", 4], past: null,
    fin: { status: "Not run yet", amount: null }, pay: "fin", trade: "2016 Honda Accord, asked the chatbot", tradeIn: "yes" },
}, { au: {
  booked: { wish: ["c1", "c3", "c5"], viewed: 6, top: ["c1", 3], past: ["BK-87410", "2019 Toyota Corolla Ascent", "09981230", "March 2026", "TD done, not bought"],
    fin: { status: "Pre-approved", amount: "$35,000", until: "12 Nov 2026", lender: "CARS24 Finance", repay: "$139/week", deposit: "$0", term: "5 years", when: "3 days ago, in the app" }, pay: "fin", trade: "None recorded", tradeIn: "no" },
  vtd: { wish: ["c2", "c4"], viewed: 9, top: ["c2", 4], past: null,
    fin: { status: "Not run yet", amount: null }, pay: "fin", trade: "2016 Honda Accord, asked the chatbot", tradeIn: "yes" },
} });

// ---------------------------------------------------------------- the SA's task (T1 to N2, booked and walk-in)
// The visit as the SA sees it, found by the check-in UUID: today's TD orders (a booking can have two or three), what a
// walk-in picks in Discover (each becomes an order), coupons with validity, notes and the delivery address
const SA_DAY = marketTable({
  booked: { uuid: "3f9c2a1e-7b41-4d0e-9a52-8c6e1d0b7f24", lead: "LD-55120",
    orders: [{ id: "BK-88213", car: "c1", slot: "2:30 PM" }, { id: "BK-88214", car: "c3", slot: "3:15 PM" }],
    coupons: [{ value: "AED 500", title: "AED 500 off on your TD day", code: "TDDAY500", valid: "30 Nov 2026" }, { value: "AED 1,000", title: "AED 1,000 off with CARS24 Finance", code: "FIN1000", valid: "15 Dec 2026" }],
    notes: ["Wants Apple CarPlay; city driving and family weekends", "Budget AED 55k&ndash;70k, pre-approved 3 days ago", "Booked two TDs on the call: the Altima, then the Tucson for boot space"],
    address: ["Home", "Villa 14, Street 21, Al Barsha 2, Dubai"] },
  walkin: { uuid: "b71e09d4-2c6a-4f3e-8d15-0a9f6c3e2b58", lead: "LD-55194",
    orders: [], picks: [{ id: "BK-89004", car: "c4" }, { id: "BK-89005", car: "c3" }],
    coupons: [{ value: "AED 750", title: "AED 750 off, first visit", code: "WELCOME750", valid: "31 Dec 2026" }],
    notes: ["Drive-by, first visit; checked in by staff", "Family car, long drives; must have 7 airbags and a rear camera"],
    address: ["Home", "Apt 1203, Al Rigga Road, Deira, Dubai"] },
}, { au: {
  booked: { uuid: "3f9c2a1e-7b41-4d0e-9a52-8c6e1d0b7f24", lead: "LD-55120",
    orders: [{ id: "BK-88213", car: "c1", slot: "2:30 PM" }, { id: "BK-88214", car: "c3", slot: "3:15 PM" }],
    coupons: [{ value: "$100", title: "$100 off on your TD day", code: "TDDAY100", valid: "30 Nov 2026" }, { value: "$250", title: "$250 off with CARS24 Finance", code: "FIN250", valid: "15 Dec 2026" }],
    notes: ["Wants Apple CarPlay; city driving and family weekends", "Budget $25k&ndash;35k, pre-approved 3 days ago", "Booked two TDs on the call: the Mazda3, then the Tucson for boot space"],
    address: ["Home", "12 Swan Street, Richmond VIC 3121"] },
  walkin: { uuid: "b71e09d4-2c6a-4f3e-8d15-0a9f6c3e2b58", lead: "LD-55194",
    orders: [], picks: [{ id: "BK-89004", car: "c4" }, { id: "BK-89005", car: "c3" }],
    coupons: [{ value: "$150", title: "$150 off, first visit", code: "WELCOME150", valid: "31 Dec 2026" }],
    notes: ["Drive-by, first visit; checked in from the seat QR", "Family car, long drives; must have 7 airbags and a rear camera"],
    address: ["Home", "7 Barkly Street, Footscray VIC 3011"] },
} });
// the checkout: VAS (Australia from the B2C admin catalogue, as in the RM flow; examples), home delivery, the discount
// an SA can give without a manager, and the sales promise checklist
const SA_VAS = marketTable([["Extended warranty, 1 yr", 1499], ["Service contract, 1 yr", 1290], ["Window tinting", 799], ["Ceramic coating, 3 yr", 1990], ["Comprehensive insurance, 12 months", 2450]],
  { au: [["Extended warranty, 1 yr", 699], ["Service contract, 1 yr / 15,000 km", 690], ["Tinting, 3M FX-ST", 399], ["Ceramic coating, 3 yr", 990], ["Comprehensive insurance, 12 months", 1250]] });
const SA_RULES = marketTable({ delivery: 299, discountLimit: 2000 }, { au: { delivery: 299, discountLimit: 500 } });
// the sales promise refurbishment checklist's categories, as on the live order screen
const CO_REFURB = ["AC", "Brake/Accel", "Electrical", "Engine", "Exteriors", "Interiors", "Lights", "Servicing", "Steering", "Suspension", "Transmission", "Tyres", "Comments"];
// the checkout's address step: the states (Australia) or emirates (UAE) to pick from, when the car can be picked up or
// delivered, and the trade-in value a saved offer prefills
const CO_STATES = marketTable(["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Fujairah", "Umm Al Quwain"], { au: ["QLD", "NSW", "VIC", "ACT", "SA", "WA", "TAS", "NT"] });
const CO_AVAIL = { hub: "23&ndash;27 Nov", home: "25&ndash;27 Nov" };
// the trade-in form's sample car (Use sample details), and Australia's PPSR document; the UAE has no PPSR
const CO_TRADE = marketTable({ value: 15000, unit: "AED", sample: { vin: "", value: "15000", rego: "P 48213", state: "Dubai", make: "Honda", year: "2016", model: "Accord", variant: "EX", km: "112000", fin: "No", wo: "No" } },
  { au: { value: 4500, unit: "AUD", ppsr: true, sample: { vin: "", value: "4500", rego: "1HA6KD", state: "VIC", make: "Honda", year: "2016", model: "Accord", variant: "VTi", km: "98400", fin: "No", wo: "No" } } });

// ---------------------------------------------------------------- finance pre-approval (P7f)
// How the customer pays, set in the lead pane on the call and confirmed at TD type (P4). In-house finance and BYOF
// offer the pre-approval.
// In-house finance is CARS24's own; BYOF is bring your own finance (their own loan)
const PAY_MODES = [["cash", "Cash"], ["fin", "In-house finance"], ["own", "BYOF"]];
// BYOF at the checkout (N2), Australia: the deposit they can pay (from min up to the order total), how the loan is
// organised, the lender, and the handling fee for an outside lender. A broker loan asks the broker, the rate and the
// weekly repayment; a direct lender or a novated lease gets the early-repayment nudge to CARS24 Finance. The UAE has
// no BYOF questions yet: BYOF there skips straight to the deposit, as before
const BYOF = marketTable({}, { au: { min: 500, fee: 500, step: 100,
  how: [["broker", "Broker"], ["direct", "Direct lender"], ["novated", "Novated lease"]],
  lenders: ["CBA", "Westpac", "Now Finance", "ANZ", "Money3", "Plenti", "Latitude", "Branded Financial", "NAB", "OMM", "Other"] } });
// One form in every market; the questions come from the market (in the build, tenant config from the finance
// service). Items: sec (heading), pills, in (input), sel (select), date, month, freq (an amount and how often),
// check, reveal (a check that shows a field), slider, pair (two side by side), hint, consent.
// Tokens in values: {name} {first} {last} {email} {amount}. run: what a pre-approval returns, per track.
const PREQ = marketTable({
  bureau: "AECB", cohort: "Prime", expires: "6 Nov 2026", rate: "2.99% to 4.49% flat p.a.", rateFull: "2.99% to 3.75% flat p.a.",
  run: { booked: { score: "742", band: "Good", amount: "AED 70,000", repay: "AED 1,060/mo" }, vtd: { score: "768", band: "Very good", amount: "AED 80,000", repay: "AED 1,180/mo" } },
  idFields: [
    { k: "pair", items: [{ k: "in", label: "Full name", val: "{name}" }, { k: "date", label: "Date of birth" }] },
    { k: "in", label: "Emirates ID number", ph: "784-XXXX-XXXXXXX-X" },
  ],
  fetchNote: "A soft check against these details. The full AECB report is pulled at Stage 2.",
  partial: [
    { k: "pair", items: [{ k: "in", label: "Amount to finance (AED)", val: "0", num: true }, { k: "sel", label: "Preferred term (years)", opts: ["1", "2", "3", "4", "5"], on: "5" }] },
    { k: "pair", items: [{ k: "sel", label: "Employment type", opts: ["Salaried", "Self employed", "Business owner", "Unemployed", "Retired"], on: "Salaried" }, { k: "in", label: "Months with the employer", ph: "18", num: true }] },
    { k: "pair", items: [{ k: "in", label: "Monthly salary (AED)", ph: "18000", num: true }, { k: "in", label: "Monthly loan and card payments (AED)", ph: "2500", num: true }] },
    { k: "pair", items: [{ k: "date", label: "Date of birth" }, { k: "in", label: "Dependents", val: "0", num: true }] },
    { k: "sel", label: "Residency", opts: ["UAE National", "Resident visa", "GCC national"], on: "UAE National" },
  ],
  full: [
    { k: "sec", label: "Loan details" },
    { k: "pills", q: "Is the loan in your own name?", hint: "A loan in a company's name needs a trade licence and the company's documents", opts: ["Yes", "No, my company's"], on: 0 },
    { k: "pills", q: "What is your preferred loan term (years)?", hint: "Up to 5 years for a car loan in the UAE", opts: ["1", "2", "3", "4", "5"], on: 4 },
    { k: "slider", label: "Down payment", min: 20, max: 50, val: 20, hint: "At least 20% of the car's price for a car loan. A bigger down payment, a smaller monthly instalment." },
    { k: "in", label: "Amount to finance (AED)", val: "{amount}", num: true, hint: "From the order where there is one." },
    { k: "sec", label: "Employment details" },
    { k: "pills", q: "What is your employment type?", hint: "Salaried means a fixed monthly salary from an employer", opts: ["Salaried", "Self employed", "Business owner", "Unemployed", "Retired"], on: 0 },
    { k: "pair", items: [{ k: "in", label: "Employer", ph: "Company name" }, { k: "month", label: "When did you join?" }] },
    { k: "in", q: "What is your monthly salary?", hint: "Fixed salary and allowances, as on the salary certificate", ph: "Enter amount", num: true },
    { k: "pills", q: "Is your salary transferred to a UAE bank?", hint: "Most lenders ask for a salary transfer; without one the rate is higher", opts: ["Yes", "No"], on: 0 },
    { k: "in", q: "How much do you pay each month on loans and cards?", hint: "Existing EMIs, plus 5% of each credit card limit", ph: "Enter amount", num: true },
    { k: "sec", label: "Personal details" },
    { k: "pair", items: [{ k: "in", label: "First name", val: "{first}" }, { k: "in", label: "Last name", val: "{last}" }] },
    { k: "pair", items: [{ k: "date", label: "Date of birth" }, { k: "in", label: "Email", val: "{email}" }] },
    { k: "hint", text: "As on the Emirates ID" },
    { k: "pills", q: "What is your residency status?", hint: "A residence visa must be valid for the loan term", opts: ["UAE National", "Resident visa", "GCC national"], on: 0 },
    { k: "pills", q: "What is your current living situation?", hint: "Helps map lenders", opts: ["Own home", "Renting", "Company accommodation", "Living with family"], on: 1 },
    { k: "in", label: "Number of dependents", val: "0", num: true, half: true, hint: "Non-earning spouse, children and other family members" },
    { k: "in", label: "Current address", ph: "Building, area and emirate", hint: "As on the tenancy contract (Ejari) or a utility bill." },
    { k: "reveal", text: "They have lived in the UAE less than 2 years", field: { k: "in", label: "Previous country of residence", hint: "Some lenders need 2 years in the UAE" } },
    { k: "sec", label: "Consent" },
    { k: "consent", text: "Customer accepted the privacy notice and the <b>key facts statement</b>, and consented to the AECB credit check" },
  ],
}, { au: {
  bureau: "Equifax", cohort: "Prime", expires: "6 Nov 2026", rate: "8.95% to 12.4% p.a.", rateFull: "8.95% to 10.9% p.a.",
  run: { booked: { score: "742", band: "Very good", amount: "$35,000", repay: "$139/week" }, vtd: { score: "768", band: "Very good", amount: "$40,000", repay: "$181/week" } },
  idFields: [
    { k: "pair", items: [{ k: "in", label: "Full name", val: "{name}" }, { k: "date", label: "Date of birth" }] },
    { k: "in", label: "Address", ph: "As it appears on their ID" },
  ],
  fetchNote: "A soft check against these details. The full file is pulled at Stage 2.",
  partial: [
    { k: "pair", items: [{ k: "in", label: "Amount to finance", val: "0", num: true }, { k: "sel", label: "Preferred term", opts: ["3", "4", "5", "7"], on: "5" }] },
    { k: "pair", items: [{ k: "sel", label: "Employment status", opts: ["Full Time", "Part Time", "Self Employed", "Casual", "Contractor", "Unemployed", "Pension"], on: "Full Time" }, { k: "in", label: "Months in the role", ph: "18", num: true }] },
    { k: "freq", label: "Net income", ph: "2284", opts: ["Weekly", "Fortnightly", "Monthly", "Annually"], on: "Fortnightly" },
    { k: "freq", label: "Rent or mortgage", ph: "480", opts: ["Weekly", "Fortnightly", "Monthly", "Annually"], on: "Weekly" },
    { k: "pair", items: [{ k: "date", label: "Date of birth" }, { k: "in", label: "Dependents", val: "0", num: true }] },
    { k: "sel", label: "Residency", opts: ["Australian Citizen", "Permanent Resident", "New Zealand Citizen", "Temporary Visa", "Bridging Visa"], on: "Australian Citizen" },
  ],
  full: [
    { k: "sec", label: "Loan details" },
    { k: "pills", q: "Will you use the car for business purposes?", hint: "Select yes if you have an ABN and will use the car for business for more than 50% of the time. Driving to work is not business use.", opts: ["Yes", "No"], on: 1 },
    { k: "pills", q: "What is your preferred loan term (years)?", hint: "You can change it later if you wish", opts: ["3", "4", "5", "7"], on: 2 },
    { k: "slider", label: "Balloon amount", min: 0, max: 50, val: 0, hint: "0 to 50% of the loan. A lump sum at the end of the term: lower repayments, more interest overall." },
    { k: "in", label: "Amount to finance", val: "{amount}", num: true, hint: "From the order where there is one." },
    { k: "sec", label: "Employment details" },
    { k: "pills", q: "What is your current employment status?", hint: "Select full-time or part-time for permanent employment only", opts: ["Full Time", "Part Time", "Self Employed", "Casual", "Contractor", "Unemployed", "Pension"], on: 0 },
    { k: "month", label: "When did you start your current job?" },
    { k: "freq", q: "What is your gross income?", hint: "Salary and bonuses, excluding super, before tax", ph: "Enter amount", opts: ["Weekly", "Fortnightly", "Monthly", "Annually"], on: "Annually" },
    { k: "freq", q: "How much do you spend on house mortgage or rent?", hint: "Your share only, if you split payments with someone", ph: "Enter amount", opts: ["Weekly", "Fortnightly", "Monthly", "Annually"], on: "Annually", id: "rent" },
    { k: "check", text: "I have my own house with no mortgage", off: "rent" },
    { k: "sec", label: "Personal details" },
    { k: "pair", items: [{ k: "in", label: "First name", val: "{first}" }, { k: "in", label: "Last name", val: "{last}" }] },
    { k: "pair", items: [{ k: "date", label: "Date of birth" }, { k: "in", label: "Email", val: "{email}" }] },
    { k: "hint", text: "As it appears on their ID" },
    { k: "pills", q: "What is your current living situation?", hint: "Helps map lenders based on whether they own a home", opts: ["Owner without Mortgage", "Owner with Mortgage", "Renting", "Living with parents", "Boarding"], on: 2 },
    { k: "in", label: "Number of dependents", val: "0", num: true, half: true, hint: "Non-earning spouse, children and other family members" },
    { k: "pills", q: "What is your relationship status?", opts: ["Single", "Married", "De-facto", "Divorced / Widowed"], on: 0 },
    { k: "pills", q: "What is your residency status?", hint: "Lender and loan policies differ by residency category", opts: ["Australian Citizen", "Permanent Resident", "New Zealand Citizen", "Temporary Visa", "Bridging Visa"], on: 0 },
    { k: "in", label: "Current address", ph: "Start typing the address", hint: "As it appears on their ID. Used for verification, so it must match the primary ID; delivery can go elsewhere." },
    { k: "reveal", text: "They have lived here less than 2 years", field: { k: "in", label: "Previous address", hint: "Lenders require 3 years of address history" } },
    { k: "sec", label: "Consent" },
    { k: "consent", text: "Customer accepted the privacy policy, the fee disclosure guide and the <b>credit code</b>, and consented to the credit check" },
  ],
} });

const PEOPLE = marketTable({
  booked: { name: "Fatima Al Suwaidi", phone: "050 123 4567", email: "fatima.s@example.com", id: "BK-88213", visit: "BK-88213", nationality: "UAE", language: "Arabic", dl: "DXB-882134", source: "Consumer app", slot: "Today, 2:30 PM", car: "c1",
    needs: { budget: "AED 55k&ndash;70k", body: ["Sedan", "SUV"], fuel: "Petrol", trans: "Automatic", drive: "2WD", usage: ["City", "Family weekends"], must: ["Apple CarPlay"] },
    picks: [["c1", 94, "Booked car &middot; in budget &middot; CarPlay"], ["c3", 88, "SUV, more boot space &middot; in budget"], ["c2", 81, "Sedan &middot; AED 1,500 over budget"]] },
  walkin: { name: "Ahmed Saleh", phone: "058 330 4471", email: "ahmed.saleh@example.com", id: "BK-89004", visit: "VS-2041", nationality: "Egypt", language: "Arabic, English", dl: "DXB-1190245", homeDl: "EG-55120988 (Egypt)", source: "Drive-by", car: "c4",
    needs: { budget: "AED 55k&ndash;65k", body: ["SUV"], fuel: "Petrol", trans: "Automatic", drive: "2WD", usage: ["Family", "Long drives"], must: ["7 airbags", "Rear camera"] },
    picks: [["c4", 92, "SUV &middot; in budget &middot; rear camera"], ["c3", 86, "SUV, 4WD &middot; AED 3,200 over budget"], ["c1", 70, "Sedan &middot; in budget"]] },
  vtd: { name: "Khalid Al Jaberi", phone: "055 987 1230", email: "khalid.j@example.com", id: "BK-88190", visit: "BK-88190", nationality: "UAE", language: "English", dl: "AUH-190552", source: "Chatbot", slot: "Today, 3:00 PM", car: "c2",
    needs: { budget: "AED 65k&ndash;75k", body: ["Sedan"], fuel: "Petrol", trans: "Automatic", drive: "2WD", usage: ["Commute to Dubai"], must: ["Adaptive cruise"] },
    picks: [["c2", 93, "Booked car &middot; adaptive cruise"], ["c1", 84, "Sedan &middot; AED 8,600 cheaper"]] },
}, { au: {
  booked: { name: "Emily Carter", phone: "0412 345 678", email: "emily.c@example.com", id: "BK-88213", visit: "BK-88213", nationality: "Australia", language: "English", dl: "048 219 345 (VIC)", source: "Consumer app", slot: "Today, 2:30 PM", car: "c1",
    needs: { budget: "$25k&ndash;35k", body: ["Sedan", "SUV"], fuel: "Petrol", trans: "Automatic", drive: "2WD", usage: ["City", "Family weekends"], must: ["Apple CarPlay"] },
    picks: [["c1", 94, "Booked car &middot; in budget &middot; CarPlay"], ["c3", 88, "SUV, more boot space &middot; in budget"], ["c2", 81, "Sedan &middot; $1,490 over budget"]] },
  walkin: { name: "Jack Thompson", phone: "0433 210 987", email: "jack.t@example.com", id: "BK-89004", visit: "VS-2041", nationality: "Australia", language: "English", dl: "061 774 208 (VIC)", homeDl: null, source: "Drive-by", car: "c4",
    needs: { budget: "$27k&ndash;33k", body: ["SUV"], fuel: "Petrol", trans: "Automatic", drive: "2WD", usage: ["Family", "Long drives"], must: ["7 airbags", "Rear camera"] },
    picks: [["c4", 92, "SUV &middot; in budget &middot; rear camera"], ["c3", 86, "SUV, AWD &middot; $1,990 over budget"], ["c1", 70, "Sedan &middot; in budget"]] },
  vtd: { name: "Liam Walsh", phone: "0455 876 210", email: "liam.w@example.com", id: "BK-88190", visit: "BK-88190", nationality: "Australia", language: "English", dl: "773 1094 (ACT)", source: "Chatbot", slot: "Today, 3:00 PM", car: "c2",
    needs: { budget: "$32k&ndash;38k", body: ["Sedan"], fuel: "Hybrid", trans: "Automatic", drive: "2WD", usage: ["Commute to the city"], must: ["Adaptive cruise"] },
    picks: [["c2", 93, "Booked car &middot; adaptive cruise"], ["c1", 84, "Sedan &middot; $8,500 cheaper"]] },
} });

const PSTAFF = marketTable({
  receptionist: { name: "Kishor", init: "K", role: "RECEPTIONIST" },
  da: { name: "Omar Hassan", init: "OH", role: "COMMON_SA" },
  operator: { name: "Sara Ibrahim", init: "SI", role: "VIRTUAL_SA" },
  manager: { name: "Aaliya Patel", init: "AP", role: "SATL" },
  cc: { name: "Reem Khalifa", init: "RK", role: "Call centre" },
  rm: { name: "Rania Haddad", init: "RH", role: "RM" },
  prep: { name: "Bilal Raza", init: "BR", role: "PREP_USER" },
}, { au: {
  receptionist: { name: "Kishor", init: "K", role: "RECEPTIONIST" },
  da: { name: "Josh Miller", init: "JM", role: "COMMON_SA" },
  operator: { name: "Priya Sharma", init: "PS", role: "VIRTUAL_SA" },
  manager: { name: "Aaliya Patel", init: "AP", role: "SATL" },
  cc: { name: "Chloe Davis", init: "CD", role: "Call centre" },
  rm: { name: "Grace Lee", init: "GL", role: "RM" },
  prep: { name: "Tom Nguyen", init: "TN", role: "PREP_USER" },
} });

const PDAS = marketTable([
  { id: "da1", name: "Omar Hassan", role: "COMMON_SA", lang: "Arabic, English", status: "AVAILABLE", today: 6, max: 10, score: 92, pre: true },
  { id: "da2", name: "Layla Ahmed", role: "HUB_SA", lang: "English, Hindi", status: "AVAILABLE", today: 3, max: 10, score: 88 },
  { id: "da5", name: "Faisal Noor", role: "HUB_SA", lang: "Arabic, Urdu", status: "ON_BREAK", today: 5, max: 10, score: 84 },
  { id: "da4", name: "Yusuf Khan", role: "HOME_SA", lang: "English", status: "AVAILABLE", today: 10, max: 10, score: 75 },
], { au: [
  { id: "da1", name: "Josh Miller", role: "COMMON_SA", lang: "English", status: "AVAILABLE", today: 6, max: 10, score: 92, pre: true },
  { id: "da2", name: "Mia Wilson", role: "HUB_SA", lang: "English, Mandarin", status: "AVAILABLE", today: 3, max: 10, score: 88 },
  { id: "da5", name: "Ben Clarke", role: "HUB_SA", lang: "English, Hindi", status: "ON_BREAK", today: 5, max: 10, score: 84 },
  { id: "da4", name: "Sam Patel", role: "HOME_SA", lang: "English", status: "AVAILABLE", today: 10, max: 10, score: 75 },
] });

// market strings the screens read directly
const MK = marketTable({
  hub: "Al Quoz hub", hubFull: "Al Quoz hub, Dubai", hubCode: "AQZ", site: "cars24.ae", credit: "AECB score", idDoc: "Emirates ID", area: "Area",
  // the check-in details form (no existing order)
  dial: "+971", postcode: "Emirate and area", heard: ["Radio", "Billboards", "YouTube", "Social media", "Google", "News", "Friends or family"],
  langs: ["Arabic", "English", "Hindi", "Urdu", "Other"],
  budgets: ["Under AED 55k", "AED 55k&ndash;65k", "AED 55k&ndash;70k", "AED 65k&ndash;75k", "AED 75k+"],
  usage: ["City", "Family", "Family weekends", "Long drives", "Commute to Dubai", "Off-road"],
  token: 5000, privacy: "privacy notice",
  // the account a deposit by bank transfer goes to; the order ID is the reference
  bank: [["Name", "CARS24 UAE"], ["IBAN", "AE07 0331 0000 0123 4567 890"]],
  lenders: "the UAE's top lenders", videoOnly: "At another hub: video only",
  // the listing and the car page, as on cars24.ae
  stock: "1,652 used cars in Dubai", per: "/mo", perDiv: 66, perNote: "for 5 yrs, 0 down payment", priceNote: "Listed price", dap: "See what's included", cardTags: ["GCC", "Flood free"],
  filters: ["Make &amp; model", "Budget", "Monthly EMI", "Body type", "Kms driven", "Fuel"], inspect: "150+ point inspection", safety: "GCC spec, flood free",
  edge: ["30-day free return", "150+ point inspection", "Up to 6 months warranty", "Transparent documents, no hidden costs", "Help with the transfer"],
  assure: ["GCC specification", "Flood free", "No major accidental damage"],
}, { au: {
  hub: "Melbourne hub", hubFull: "Melbourne hub, VIC", hubCode: "MEL", site: "cars24.com.au", credit: "Credit score", idDoc: "Licence state", area: "Suburb",
  dial: "+61", postcode: "Post code", heard: ["Radio", "Billboards", "YouTube", "Social media", "Bus/Tram wraps", "News", "Google"],
  langs: ["English", "Mandarin", "Vietnamese", "Hindi", "Other"],
  budgets: ["Under $25k", "$25k&ndash;35k", "$27k&ndash;33k", "$32k&ndash;38k", "$40k+"],
  usage: ["City", "Family", "Family weekends", "Long drives", "Commute to the city", "Off-road"],
  token: 1000, privacy: "privacy collection notice",
  bank: [["Name", "Global Cars Aus Pty Ltd"], ["Account number", "850046"], ["BSB", "032-044"]],
  lenders: "Australia's top lenders", videoOnly: "Interstate: video only",
  // the listing and the car page, as on cars24.com.au
  stock: "1,107 used cars in Australia", per: "/week", perDiv: 202, perNote: "", priceNote: "Excl. Govt charges", dap: "See drive away price", cardTags: [],
  filters: ["Seller type", "Make &amp; Model", "Video tour", "Price", "Finance", "Body type"], inspect: "300-point inspection", safety: "5-star ANCAP rating",
  edge: ["30-Day Return Guarantee", "300-Point Inspection", "Car Condition Report", "RWC &amp; PPSR included", "3-month roadside assistance", "Rego &amp; transfer included"],
  assure: ["No stolen vehicle", "No outstanding loan", "No write-offs on record", "No major accidental damage"],
} });

function money(n) { return CTX.market === "au" ? "$" + n.toLocaleString("en-AU") : "AED " + n.toLocaleString("en-US"); }
function inits(name) { return (name || "?").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase(); }

// ---------------------------------------------------------------- copy layer
// The screens are written once, with UAE copy. For another market, localize() swaps the copy that is not already
// data (people in sentences, places, documents, money in sentences). In the build this is tenant config, not a table.
const COPY = {
  au: [
    // places and rules
    ["Al Quoz hub, Dubai", "Melbourne hub, VIC"], ["at Al Quoz hub", "at the Melbourne hub"], ["Al Quoz &middot; today", "Melbourne hub &middot; today"], ["Al Quoz", "the Melbourne hub"],
    ["Dubai RTA (example)", "VicRoads (example)"], ["UAE traffic laws", "Victorian road rules"], ["traffic fines during this drive", "traffic fines and tolls during this drive"],
    ["CARS24 UAE", "CARS24 Australia"], ["Payment service: Noon, DAPI, CBD UAE", "Payment service: the Australian payment gateway"],
    ["IBAN", "BSB and account"], ["AE07 0331 0000 0123 4567 890", "000-000 &middot; 1234 5678"],
    // documents and formats
    ["Name matches the Emirates ID", "Name matches the booking"], ["checks Emirates ID by hand", "checks photo ID by hand"], ["checks Emirates ID", "checks photo ID"],
    ["Emirates ID name for the match", "Booking name for the match"], ["OCR against the Emirates ID", "OCR against the booking"], ["an Emirates ID check", "a photo ID check"], ["Emirates ID", "Photo ID"],
    ["UAE mobile, 05X XXX XXXX", "AU mobile, 04XX XXX XXX"], ["UAE mobile", "AU mobile"], ["Hubs in the customer's emirate", "Hubs in the customer's state"],
    ["Emirate and area", "Suburb and postcode"], ["Arabic, English, Hindi, Urdu, other", "English, Mandarin, Vietnamese, Hindi, other"], ["AED bands", "AUD bands"],
    // money and finance words in sentences
    ["Camry: AED 1,500 over budget", "Camry: $1,490 over budget"], ["AED 18,000", "$7,500"], ["AED 1,200", "$450"], ["AED 1,000", "$500"], ["AED 3,000 less", "$1,500 less"],
    ["Monthly salary", "Monthly income"], ["Existing EMI", "Existing repayments"], ["Loan EMI", "Car finance"], ["loan EMI", "car finance"], ["EMI, down payment", "repayments, deposit"],
    ["an EMI estimate", "a repayment estimate"], ["Wants EMI options", "Wants finance options"], ["salary, existing EMI", "income, existing repayments"],
    ["Salary and existing EMI", "Income and existing repayments"], ["payment mode, salary, EMI", "payment mode, income, repayments"],
    // cars named in sentences
    ["Nissan Altima SV", "Mazda3 G20 Evolve"], ["Nissan Altima", "Mazda3"], ["Altima", "Mazda3"], ["Camry GLE", "Camry Ascent Hybrid"], ["Tucson: 4WD for long drives", "Tucson: AWD for long drives"],
    // people named in sentences and lists
    ["Fatima Al Suwaidi", "Emily Carter"], ["Fatima", "Emily"], ["fatima.s@example.com", "emily.c@example.com"],
    ["Ahmed Saleh", "Jack Thompson"], ["Layla Ahmed", "Mia Wilson"], ["Ahmed", "Jack"], ["Saleh", "Thompson"],
    ["Khalid Al Jaberi", "Liam Walsh"], ["Khalid", "Liam"], ["khalid.j@example.com", "liam.w@example.com"],
    ["Omar Hassan", "Josh Miller"], ["Omar", "Josh"], ["Bilal Raza", "Tom Nguyen"], ["Bilal", "Tom"], ["Reem Khalifa", "Chloe Davis"], ["Reem", "Chloe"],
    ["Rania Haddad", "Grace Lee"], ["Sara Ibrahim", "Priya Sharma"], ["Sara", "Priya"], ["Faisal Noor", "Ben Clarke"], ["Yusuf Khan", "Sam Patel"],
    ["Hamad Al Ketbi", "Oliver Brown"], ["hamad.k@example.com", "oliver.b@example.com"], ["Sana Malik", "Sophie Martin"], ["Maryam Rashidi", "Ava Robinson"],
    ["Noora Al Shamsi", "Isla Thomas"], ["Hamdan Saeed", "Noah White"], ["Aisha Al Mazrouei", "Ruby Hall"], ["Rashid Al Falasi", "Ethan King"],
    ["050 123 4567", "0412 345 678"], ["055 987 1230", "0455 876 210"], ["052 445 9981", "0421 778 093"], ["050 774 2210", "0438 552 761"],
  ],
};
const COPY_RE = {};
function localize(html) {
  const pairs = COPY[CTX.market];
  if (!pairs || !html) return html;
  if (!COPY_RE[CTX.market]) {
    const keys = pairs.map(p => p[0]).sort((a, b) => b.length - a.length);
    COPY_RE[CTX.market] = { re: new RegExp(keys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g"), map: Object.fromEntries(pairs) };
  }
  const { re, map } = COPY_RE[CTX.market];
  return html.replace(re, (m) => map[m]);
}

// ---------------------------------------------------------------- what is configured per market (for the docs view)
// [setting, UAE, India, Australia]. India is listed for the decision; the screens show the UAE and Australia.
const MARKET_CONFIG = [
  ["Check-in default", "By staff: a receptionist or SA fills the form with the customer", "By staff", "Seat QR: the customer checks in on their own phone"],
  ["The other way", "Seat QR, for any visit", "Seat QR, for any visit", "By staff, for any visit"],
  ["Proof of mobile", "OTP, both ways", "Same", "Same"],
  ["Token and live tracker sent on", "WhatsApp", "WhatsApp", "WhatsApp, or SMS (to decide)"],
  ["Identity document", "Emirates ID", "To confirm", "Driver licence; no national ID"],
  ["Credit check", "AECB", "CIBIL", "Credit bureau to confirm"],
  ["Currency", "AED", "INR", "AUD, shown as $"],
  ["Address on the form", "Emirate and area", "Pincode", "Suburb and postcode"],
  ["Mobile format", "05X XXX XXXX", "+91", "04XX XXX XXX"],
  ["Privacy wording", "Privacy notice", "To confirm", "Privacy collection notice"],
  ["Road rules on the TD consent", "UAE traffic laws", "To confirm", "State road rules, fines and tolls"],
  ["Hub in these screens", "Al Quoz, Dubai", "Not shown", "Melbourne, VIC"],
];
