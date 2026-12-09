// Turbo UI, the CARS24 DLS (CSPL-CARS24/turbo-ui), as plain markup. Each helper mirrors one @cspl component: the
// same structure, states and props by the same names, styled by dls.css. A screen's action area moves onto the DLS
// by building from these inside an element with class "dls"; the Leadverse shell around it keeps its own look.

// an icon from the DLS icon font, by its DLS name (getIconClass(name, size))
const tui = (name, size = "base") => `<i class="tui tui-${name} icon-${size}" aria-hidden="true"></i>`;

const TU = {
  // SectionCard, display card (framed) or plain. The badge sits right of the title, Badge subtle xs; or an action (right)
  sectionCard({ title, subtitle, badge, right = "", items = [], framed = true, attrs = "" }) {
    return `<section class="tu-sec${framed ? " framed" : ""}"${attrs ? " " + attrs : ""}>
      <div class="hd"><div class="tx"><h4>${title}</h4>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${badge ? TU.badge(badge.label, { variant: badge.variant, attrs: badge.attrs }) : ""}${right}</div>
      <div class="grid">${items.join("")}</div></section>`;
  },
  // DataTable (@cspl/table). columns: [{ key, label, align, isBadge, subTextKey }]; rows: plain objects, a badge cell
  // as { label, variant }; row.$cls and row.$attrs are this screen's own row renderers (totals, sub-rows)
  dataTable({ columns, rows, attrs = "" }) {
    const cell = (c, r) => {
      const v = r[c.key], sub = c.subTextKey ? r[c.subTextKey] : null, at = r.$cell && r.$cell[c.key] ? " " + r.$cell[c.key] : "";
      const inner = c.isBadge && v ? TU.badge(v.label, { variant: v.variant }) : `<span class="p">${v ?? "&mdash;"}</span>`;
      return `<td class="${c.align || "left"}"${at}>${inner}${sub != null ? `<span class="s">${sub}</span>` : ""}</td>`;
    };
    return `<div class="tu-table"${attrs ? " " + attrs : ""}><div class="shell"><table>
      <thead><tr>${columns.map(c => `<th class="${c.align || "left"}">${c.label}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr${r.$cls ? ` class="${r.$cls}"` : ""}${r.$attrs ? " " + r.$attrs : ""}>${columns.map(c => cell(c, r)).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  },
  // Badge, appearance subtle. variant: neutral | information | success | warning | error; size xs (default) or s
  badge(text, { variant = "neutral", size = "xs", icon, attrs = "" } = {}) {
    return `<span class="tu-badge ${variant}${size === "s" ? " s" : ""}"${attrs ? " " + attrs : ""}>${icon ? tui(icon, "xs") : ""}${text}</span>`;
  },
  // PaymentDetailsCard breakup rows. items: [{ label, value, highlight, valueAction: { icon, ariaLabel, attrs } }];
  // "sep" draws the dashed separator. heading sits on top over a hairline. showShadow off inside another card
  paymentDetails(items, { heading = "", showShadow = true, attrs = "" } = {}) {
    return `<div class="tu-pay${showShadow ? " shadow" : ""}"${attrs ? " " + attrs : ""}>${heading ? `<h5 class="hd">${heading}</h5>` : ""}${items.map(x => x === "sep" ? `<div class="sep"></div>` : `<div class="it${x.highlight ? " hl" : ""}${x.cls ? " " + x.cls : ""}"><span>${x.label}</span><span class="v">${x.valueAction ? `<button type="button" class="va" aria-label="${x.valueAction.ariaLabel}"${x.valueAction.attrs ? " " + x.valueAction.attrs : ""}>${tui(x.valueAction.icon, "sm")}</button>` : ""}${x.value}</span></div>`).join("")}</div>`;
  },
  // Chip, size default, rounded. Active is the brand tone, or chipTheme Green (green) for a done state; trailing shows only while active
  chip(label, { leadingIcon, active, trailing, green, attrs = "" } = {}) {
    return `<button type="button" class="tu-chip${green ? " green" : ""}${active ? " on" : ""}"${attrs ? " " + attrs : ""}>${leadingIcon ? tui(leadingIcon, "sm") : ""}${label}${trailing ? `<span class="ok">${trailing}</span>` : ""}</button>`;
  },
  // FileUploadCard, one item. The upload button is pending until a file lands, then shows the document preview
  fileUploadCard({ title, description, badge = "", cta = "", accept = "image/*,.pdf", attrs = "", buttonAttrs = "", previewLabel = "File", uploaded = false }) {
    return `<div class="tu-fuc"${attrs ? " " + attrs : ""}><div class="row">
      <div class="tx"><div class="tt"><b>${title}</b>${badge}</div><p data-fuc-desc>${description}</p>${cta}</div>
      <label class="up${uploaded ? " done" : ""}" aria-label="Upload ${title}"${buttonAttrs ? " " + buttonAttrs : ""}><input type="file" accept="${accept}" hidden>
        <span class="in">${tui("arrow-out-of-box-upload-share-outline", "xl")}<span>Upload</span></span>
        <span class="doc">${tui("file-text-outline", "xl")}<span data-fuc-type>${previewLabel}</span></span>
        <span class="corner">${tui("edit-outline", "sm")}</span></label></div></div>`;
  },
  // CarContextCard: media (the car's colour), title, subtitle, and whatever sits on the right
  carContext({ title, subtitle, color, right = "", attrs = "" }) {
    return `<div class="tu-ccc"${attrs ? " " + attrs : ""}><span class="md" style="background:${color}">${tui("car-outline", "2xl")}</span><div class="cx"><b>${title}</b><small>${subtitle}</small></div>${right}</div>`;
  },
  // Dropdown, size medium, as a native select so the screen's change handlers keep working. options: labels, or
  // [value, label] pairs. placeholder shows until a value is picked; required puts FieldLabel's red asterisk on the label
  dropdown({ id, label, options, value, placeholder, required, hint = "", error = "", attrs = "" }) {
    const opt = (o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${v}"${v === value ? " selected" : ""}>${l}</option>`; };
    return `<div class="tu-dd${error ? " err" : ""}"><label for="${id}">${label}${required ? `<span class="rq">*</span>` : ""}</label><div class="trig"><select id="${id}"${placeholder && !value ? ` class="ph"` : ""}${attrs ? " " + attrs : ""}>${placeholder ? `<option value="" disabled${value ? "" : " selected"}>${placeholder}</option>` : ""}${options.map(opt).join("")}</select>${tui("chevron-down-small-outline")}</div>${hint || error ? `<small class="hl">${error || hint}</small>` : ""}</div>`;
  },
  // LinkButton, tone brand, size sm
  link(text, { icon, attrs = "" } = {}) {
    return `<button type="button" class="tu-link"${attrs ? " " + attrs : ""}>${icon ? tui(icon, "sm") : ""}${text}</button>`;
  },
  // NotchTabs: text tabs on a hairline, the active one with the brand bar under it. Panels pair by data-tab
  notchTabs(group, items, active, attrs = "") {
    return `<div class="tu-notch" role="tablist" data-tu-tabs="${group}"${attrs ? " " + attrs : ""}>${items.map(([k, label]) => `<button type="button" role="tab" class="${k === active ? "on" : ""}" data-tab="${k}">${label}</button>`).join("")}</div>`;
  },
  // SegmentTabs, light, md: a toggle on the slate track, the active segment on a white slider
  segmentTabs(group, items, active, attrs = "") {
    return `<div class="tu-seg" role="tablist" data-tu-tabs="${group}"${attrs ? " " + attrs : ""}>${items.map(([k, label]) => `<button type="button" role="tab" class="${k === active ? "on" : ""}" data-tab="${k}">${label}</button>`).join("")}</div>`;
  },
  tabPanel(group, key, active, html) {
    return `<div class="tu-panel" data-tab-panel="${group}:${key}"${key === active ? "" : " hidden"}>${html}</div>`;
  },
  // FetchedInfoCard: a header row, then label-over-value items (description, then label, as the DLS orders them)
  fetchedInfo({ title, description, items, cols = 2, right = "", attrs = "" }) {
    return `<div class="tu-fic"${attrs ? " " + attrs : ""}>${title ? `<div class="hd"><div><b>${title}</b>${description ? `<small>${description}</small>` : ""}</div>${right}</div>` : ""}
      <div class="items c${cols}">${items.map(([k, v, a]) => `<div class="it"${a ? " " + a : ""}><small>${k}</small><b>${v}</b></div>`).join("")}</div></div>`;
  },
  // Stepper, variant default: a 36px marker per step (an icon, a check once completed), the connector, the label and
  // description under it. steps: [{ label, description, icon, number, status: default | active | completed, attrs }]. A
  // numbered stepper gives each step its number: the marker shows the digit in the marker's own colours (the font's
  // number-1... glyphs are solid discs, a circle inside the circle), and the check once completed
  // A step with attrs is clickable (onStepClick with allowStepNavigation): a completed step to go back to
  stepper(steps, attrs = "") {
    return `<ol class="tu-stepper"${attrs ? " " + attrs : ""}>${steps.map((s, i) => `<li class="st ${s.status || "default"}${s.skip ? " skip" : ""}${s.attrs ? " nav" : ""}" data-status="${s.status || "default"}"${s.status === "active" ? ` aria-current="step"` : ""}${s.attrs ? " " + s.attrs : ""}>
      <span class="trk"><span class="mk">${s.status !== "completed" && s.number ? `<span class="num">${s.number}</span>` : tui(s.status === "completed" ? "check-outline" : s.icon || "edit-outline", "lg")}</span>${i < steps.length - 1 ? `<span class="cn"></span>` : ""}</span>
      <span class="tx"><b>${s.label}</b>${s.description ? `<small>${s.description}</small>` : ""}</span></li>`).join("")}</ol>`;
  },
  // ChoiceTile: a rounded tile, an inset ring once selected. One pick per group
  choiceTiles(group, items, selected, cols = items.length) {
    return `<div class="tu-tiles" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${items.map(x => `<button type="button" class="tu-tile${x.sub || x.icon ? "" : " lbl"}${x.value === selected ? " on" : ""}" data-choice="${group}" data-value="${x.value}"${x.attrs ? " " + x.attrs : ""}>
      ${x.icon ? tui(x.icon, "xl") : ""}<b>${x.label}</b>${x.sub ? `<small>${x.sub}</small>` : ""}</button>`).join("")}</div>`;
  },
  // Checkbox, size md, with its label (and a value on the right when given)
  checkbox(label, { checked, value = "", sub = "", attrs = "" } = {}) {
    return `<label class="tu-cb${checked ? " on" : ""}"${attrs ? " " + attrs : ""}><span class="box">${tui("check-outline", "sm")}</span><span class="lb">${label}${sub ? `<small>${sub}</small>` : ""}</span>${value ? `<span class="vl">${value}</span>` : ""}</label>`;
  },
  // TextInput: label over the field; helper text under it, red with the field's border in the error state
  textInput({ label, value = "", id, placeholder = "", required, hint = "", error = "", type = "text", attrs = "" }) {
    return `<div class="tu-ti${error ? " err" : ""}"><label for="${id}">${label}${required ? `<span class="rq">*</span>` : ""}</label><input id="${id}" type="${type}" value="${value}" placeholder="${placeholder}"${attrs ? " " + attrs : ""}>${hint || error ? `<small class="hl" data-ti-hint="${hint}">${error || hint}</small>` : ""}</div>`;
  },
  // RadioButton group, size md, variant default: the label over a row of radios, the checked one filled in the brand
  // tone with the white dot. items: [value, label] pairs; each radio carries attrs and data-v="value"
  radios({ label, items, value, required, attrs = "" }) {
    return `<div class="tu-radios" role="radiogroup" aria-label="${label}"><span class="lbl">${label}${required ? `<span class="rq">*</span>` : ""}</span><div class="row">${items.map(([v, l]) =>
      `<button type="button" role="radio" aria-checked="${v === value}" class="tu-radio${v === value ? " on" : ""}" ${attrs} data-v="${v}"><span class="rd"></span>${l}</button>`).join("")}</div></div>`;
  },
  // RangeSlider, horizontal, one handle: the track filled in the brand tone up to the value, the min and max under it
  rangeSlider({ id, min, max, value, step = 1, minLabel, maxLabel, attrs = "" }) {
    const p = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
    return `<div class="tu-range"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" style="--p:${p}%"${attrs ? " " + attrs : ""}><div class="ends"><span>${minLabel ?? min}</span><span>${maxLabel ?? max}</span></div></div>`;
  },
  // Coupon: the brand strip with the value, the card with the title, a dashed divider, the code and the validity
  coupon({ value, title, code, valid, action = "", attrs = "" }) {
    return `<div class="tu-coupon"${attrs ? " " + attrs : ""}><span class="dec"><span>${value}</span></span><div class="cd"><b>${title}</b><span class="dv"></span>
      <div class="ft"><span><small>Code</small><b>${code}</b></span><span><small>Valid till</small><b>${valid}</b></span>${action}</div></div></div>`;
  },
  // AddressCard: the address, its tag, and an action
  addressCard({ title, lines, tag, action = "", attrs = "" }) {
    return `<div class="tu-addr"${attrs ? " " + attrs : ""}><div class="tt">${tui("location-outline")}<b>${title}</b>${tag ? TU.badge(tag, { variant: "neutral" }) : ""}${action}</div><p>${lines}</p></div>`;
  },
  // PaymentTile: a logo square, the name and a subtitle, selected with a radio
  paymentTile({ name, sub, icon, value, group, selected, attrs = "" }) {
    return `<button type="button" class="tu-ptile${selected ? " on" : ""}" data-choice="${group}" data-value="${value}"${attrs ? " " + attrs : ""}><span class="lg">${tui(icon, "xl")}</span><span class="tx"><b>${name}</b><small>${sub}</small></span><span class="rd"></span></button>`;
  },
  // a payment-mode card, as on the consumer checkout: the icon in a tinted circle, the title and the line under it; an
  // optional ribbon (top left) and footer strip; picked, a brand border and a corner tick. Clicks as data-choice
  modeCard({ group, value, title, sub, icon, selected, ribbon = "", foot = "", attrs = "" }) {
    return `<button type="button" class="tu-mode${selected ? " on" : ""}${ribbon ? " rib" : ""}" role="radio" aria-checked="${!!selected}" data-choice="${group}" data-value="${value}"${attrs ? " " + attrs : ""}>${ribbon ? `<span class="rb">${ribbon}</span>` : ""}<span class="mn"><span class="ic">${tui(icon, "2xl")}</span><span class="tx"><b>${title}</b><small>${sub}</small></span></span>${foot ? `<span class="ft">${foot}</span>` : ""}<span class="ck">${tui("check-outline", "sm")}</span></button>`;
  },
  // Toggle (switch): the label, then the track with its knob; on in the brand tone
  toggle({ label = "", on, attrs = "" }) {
    return `<button type="button" class="tu-tog${on ? " on" : ""}" role="switch" aria-checked="${!!on}"${attrs ? " " + attrs : ""}>${label ? `<span>${label}</span>` : ""}<span class="tr"><span class="kn"></span></span></button>`;
  },
  // NoDataFound, presentation desktop-compact
  noData({ title, sub = "", cta = "" }) {
    return `<div class="tu-nodata">${tui("info-outline", "2xl")}<b>${title}</b>${sub ? `<small>${sub}</small>` : ""}${cta}</div>`;
  },
  // Button. variant: primary | secondary | tertiary; size: small | medium
  button(text, { variant = "primary", size = "small", icon, iconAfter, attrs = "" } = {}) {
    return `<button type="button" class="tu-btn ${variant} ${size}"${attrs ? " " + attrs : ""}>${icon ? tui(icon, "sm") : ""}${text}${iconAfter ? tui(iconAfter, "sm") : ""}</button>`;
  },
  // Accordion (@cspl/accordion): a header (leading icon, title, the muted line under it, a badge, the chevron) that opens
  // its content; closed unless open is set. btnAttrs go on the header button, so the screen's handler toggles it
  accordion({ title, subtitle = "", icon, badge = "", body = "", open, btnAttrs = "", attrs = "" }) {
    return `<div class="tu-acc${open ? " open" : ""}"${attrs ? " " + attrs : ""}><button type="button" class="hd" aria-expanded="${open ? "true" : "false"}"${btnAttrs ? " " + btnAttrs : ""}>${icon ? `<span class="li">${tui(icon, "base")}</span>` : ""}<span class="tx"><b>${title}</b>${subtitle ? `<small>${subtitle}</small>` : ""}</span>${badge}<span class="cv">${tui("chevron-down-small-outline", "base")}</span></button>${open ? `<div class="bd">${body}</div>` : ""}</div>`;
  },
  // VerticalStepper (@cspl/vertical-stepper): a column of steps, a numbered marker and a line each; the ones before
  // current are done (a check), current is in the brand tone. steps: [{ label, sub, icon }]
  vstepper(steps, current = 0, attrs = "") {
    return `<ol class="tu-vstep"${attrs ? " " + attrs : ""}>${steps.map((x, i) => `<li class="${i < current ? "completed" : i === current ? "active" : "default"}"><span class="mk">${i < current ? tui("check-outline", "sm") : x.icon ? tui(x.icon, "sm") : `<span class="num">${i + 1}</span>`}</span><div class="tx"><b>${x.label}</b>${x.sub ? `<small>${x.sub}</small>` : ""}</div></li>`).join("")}</ol>`;
  },
  // DoSuccessHeader's layout on a light surface: the badge, the title and the line under it
  successHeader({ title, sub }) {
    return `<div class="tu-success"><span class="bd">${tui("circle-check-filled", "2xl")}</span><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
  },
  // InformationMessage, with its background: an icon in the state's tone and the message. state: general | brand |
  // positive | warning | negative
  info(text, { state = "general", icon = "info-outline", cta = "", attrs = "" } = {}) {
    return `<div class="tu-info ${state}"${attrs ? " " + attrs : ""}>${tui(icon, "base")}<div class="tx"><p>${text}</p>${cta}</div></div>`;
  },
  // Modal: the dimmed backdrop, then the card with its title bar (title, the line under it, close), the slate body,
  // which scrolls when long, and an optional footer for the actions. It covers the screen it is drawn in; closeAttrs
  // go on the close button and the backdrop. size "lg" is the wider card, for a form
  modal({ title, sub = "", body, foot = "", size = "", closeAttrs = "", attrs = "" }) {
    return `<div class="dls tu-modal${size ? " " + size : ""}" role="dialog" aria-modal="true" aria-label="${title}"${attrs ? " " + attrs : ""}><div class="bk"${closeAttrs ? " " + closeAttrs : ""}></div>
      <div class="ct"><div class="hd"><div class="tx"><h5>${title}</h5>${sub ? `<p>${sub}</p>` : ""}</div><button type="button" class="x" aria-label="Close"${closeAttrs ? " " + closeAttrs : ""}>${tui("cross-large-outline", "lg")}</button></div><div class="bdy">${body}</div>${foot ? `<div class="ft">${foot}</div>` : ""}</div></div>`;
  },
  // DateSlot, desktop-compact: a row of days, the day over the date; TimeSlot, desktop-compact: a grid of times.
  // items: [{ value, label, sub, disabled }]; the picked one in the brand tone
  dateSlots(attrs, items, selected) {
    return `<div class="tu-dslots">${items.map(x => `<button type="button" class="tu-dslot${x.value === selected ? " on" : ""}"${x.disabled ? " disabled" : ""} ${attrs} data-v="${x.value}"><small>${x.label}</small><b>${x.sub}</b></button>`).join("")}</div>`;
  },
  timeSlots(attrs, items, selected) {
    return `<div class="tu-tslots">${items.map(x => `<button type="button" class="tu-tslot${x.value === selected ? " on" : ""}"${x.disabled ? " disabled" : ""} ${attrs} data-v="${x.value}">${x.label}${x.sub ? `<small>${x.sub}</small>` : ""}</button>`).join("")}</div>`;
  },
  // RichRadioButton (@cspl/rich-radio-button): a bordered option with the radio, the title and the description under
  // it, the brand ring once checked. rows add label-value lines under the description (a delivery option's location,
  // dates and charge). It carries data-choice and data-value, so the screen's choice handler picks it
  richRadio({ name, value, title, description = "", rows = [], checked, attrs = "" }) {
    return `<button type="button" role="radio" aria-checked="${checked ? "true" : "false"}" class="tu-rr${checked ? " on" : ""}" data-choice="${name}" data-value="${value}"${attrs ? " " + attrs : ""}><span class="rd"></span>
      <span class="bd"><b>${title}</b>${description ? `<small>${description}</small>` : ""}${rows.length ? `<span class="kv">${rows.map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join("")}</span>` : ""}</span></button>`;
  },
  // BottomActionBar, presentation desktop-compact: the label over the price and a link on the left, the actions (the
  // secondary before the primary) on the right. more sits after the actions (another exit, a menu)
  bottomActionBar({ label, price, link = "", actions = [], more = "", attrs = "" }) {
    return `<div class="tu-bab"${attrs ? " " + attrs : ""}><div class="pr"><div class="am"><small>${label}</small><b data-bab-price>${price}</b></div>${link}</div>
      <div class="ac">${actions.filter(Boolean).join("")}${more}</div></div>`;
  },
  // Toast: the dark pill with its text, placed over the screen it is drawn in
  toast(text, { icon = "info-outline", attrs = "" } = {}) {
    return `<div class="dls tu-toast" role="status"${attrs ? " " + attrs : ""}>${tui(icon, "base")}<span>${text}</span></div>`;
  },
  // TextArea: the label over a multi-line field, as TextInput
  textArea({ label, value = "", id, placeholder = "", rows = 4, required, attrs = "" }) {
    return `<div class="tu-ti"><label for="${id}">${label}${required ? `<span class="rq">*</span>` : ""}</label><textarea id="${id}" rows="${rows}" placeholder="${placeholder}"${attrs ? " " + attrs : ""}>${value}</textarea></div>`;
  },
  // Divider, default: a hairline across the card
  divider() {
    return `<hr class="tu-div">`;
  },
};
