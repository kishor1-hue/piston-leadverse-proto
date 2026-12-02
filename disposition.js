// ---- Add disposition: the CMS form JSON (td-disposition-form.js), drawn on Turbo UI, its conditions live ----
// The engine reads the export as it is. A field's conditions.visible, .required and .disabled are lists of
// { fieldId, operator, value }, joined by meta.fieldConditionLogicOperator (AND or OR). An empty visible list shows the
// field; field.required, or a required list that holds, makes a shown field required. When a field hides, its value
// is cleared (runtime.clearHiddenFieldValues), which can hide the fields under it in turn; hidden fields are not
// submitted (runtime.submitHiddenFields). Save validates the shown fields, then builds the request of
// navigation.next (its apiSource's body, {{field}} and {{context_*}} filled in). The prototype shows that request;
// it doesn't send it.
//
// The CTA: a button with data-dispo-open="<track>" data-dispo-step="<step>" anywhere in a screen opens it
// (the lead pane's Details & contacts on every visit step, the video TD's header, the receptionist's Today row).

const DF = { form: typeof TD_DISPOSITION_FORM !== "undefined" ? TD_DISPOSITION_FORM : null, last: {} };

const dfEsc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const dfEmpty = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
const DF_ALIAS = { eq: "equals", neq: "notEquals", ne: "notEquals", not_equals: "notEquals", not_in: "notIn", not_contains: "notContains", gt: "greaterThan", lt: "lessThan", gte: "greaterThanOrEqual", lte: "lessThanOrEqual", is_empty: "isEmpty", is_not_empty: "isNotEmpty", exists: "isNotEmpty" };
const dfHas = (a, x) => Array.isArray(a) ? a.map(String).includes(String(x)) : String(a ?? "") === String(x);
const DF_OPS = {
  equals: (a, v) => dfHas(a, v),
  notEquals: (a, v) => !dfHas(a, v),
  in: (a, v) => [].concat(v).some(x => dfHas(a, x)),
  notIn: (a, v) => ![].concat(v).some(x => dfHas(a, x)),
  contains: (a, v) => Array.isArray(a) ? dfHas(a, v) : String(a ?? "").includes(String(v)),
  notContains: (a, v) => !(Array.isArray(a) ? dfHas(a, v) : String(a ?? "").includes(String(v))),
  isEmpty: (a) => dfEmpty(a),
  isNotEmpty: (a) => !dfEmpty(a),
  greaterThan: (a, v) => !dfEmpty(a) && Number(a) > Number(v),
  lessThan: (a, v) => !dfEmpty(a) && Number(a) < Number(v),
  greaterThanOrEqual: (a, v) => !dfEmpty(a) && Number(a) >= Number(v),
  lessThanOrEqual: (a, v) => !dfEmpty(a) && Number(a) <= Number(v),
};
const dfOp = (op) => DF_OPS[DF_ALIAS[op] || op] ? DF_ALIAS[op] || op : null;
// null when there is no rule, else whether the rule holds
function dfHolds(list, vals, logic) {
  if (!list || !list.length) return null;
  const one = (c) => { const op = dfOp(c.operator); if (!op) { console.warn("Disposition form: unknown operator", c.operator); return false; } return DF_OPS[op](vals[c.fieldId], c.value); };
  return logic === "OR" ? list.some(one) : list.every(one);
}

// ================================================================== state
function dfNew(t, step) {
  const form = DF.form, page = form.pages.find(p => p.id === form.meta.startPageId) || form.pages[0];
  const sa = t === "vtd" ? PSTAFF.operator : PSTAFF.da;
  const mail = (n) => n.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".") + "@cars24.com";
  const desk = step === "I1" && t !== "vtd";  // at check-in the front desk records it; the SA isn't assigned yet
  const st = {
    t, step, form, page,
    F: Object.fromEntries(page.fields.map(f => [f.id, f])),
    logic: String(form.meta.fieldConditionLogicOperator || "AND").toUpperCase(),
    vals: {}, errs: {}, tried: false, view: "form", rules: false,
    ctx: { context_referenceId: t === "walkin" ? VISIT[t].order : VISIT[t].id, context_uuid: "9c1f4e2a-6b7d-4f3e-a8c5-2d0b71e94f60", context_taskType: "TD_DISPOSITION", context_source: "LEADVERSE", context_userEmail: desk ? "front.desk@cars24.com" : mail(sa.name) },
  };
  // the page prefill: the SA who has the visit (not yet at the receptionist's check-in)
  if (st.F.ticket_owner && !desk) st.vals.ticket_owner = mail(sa.name);
  st.ev = dfEval(st);
  return st;
}
// visibility to a fixed point: a hidden field loses its value, which can hide the fields that depend on it
function dfEval(st) {
  const clear = st.form.runtime?.clearHiddenFieldValues !== false;
  let vis = {};
  for (let pass = 0; pass < 20; pass++) {
    vis = {};
    st.page.fields.forEach(f => { const h = dfHolds(f.conditions?.visible, st.vals, st.logic); vis[f.id] = h === null ? true : h; });
    let cleared = false;
    if (clear) st.page.fields.forEach(f => { if (!vis[f.id] && !dfEmpty(st.vals[f.id])) { delete st.vals[f.id]; cleared = true; } });
    if (!cleared) break;
  }
  const req = {}, dis = {};
  st.page.fields.forEach(f => {
    req[f.id] = vis[f.id] && (f.required === true || dfHolds(f.conditions?.required, st.vals, st.logic) === true);
    dis[f.id] = dfHolds(f.conditions?.disabled, st.vals, st.logic) === true;
  });
  return { vis, req, dis };
}
function dfValidate(st) {
  const errs = {};
  st.page.fields.forEach(f => {
    if (!st.ev.vis[f.id] || st.ev.dis[f.id]) return;
    const v = st.vals[f.id], val = f.validation || {}, msg = f.errorMessages || {};
    if (dfEmpty(v)) { if (st.ev.req[f.id]) errs[f.id] = msg.required || `${f.label} is required.`; return; }
    if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim())) errs[f.id] = msg.email || msg.pattern || "Enter a valid email.";
    if (f.type === "money" || f.type === "number") {
      const n = Number(String(v).replace(/[, ]/g, ""));
      if (isNaN(n)) errs[f.id] = msg.number || "Enter a number.";
      else if (val.min != null && n < val.min) errs[f.id] = msg.min || `It can't be less than ${val.min}.`;
      else if (val.max != null && n > val.max) errs[f.id] = msg.max || `It can't be more than ${val.max}.`;
    }
    if (val.maxLength && String(v).length > val.maxLength) errs[f.id] = msg.maxLength || `Up to ${val.maxLength} characters.`;
    if (val.pattern && !new RegExp(val.pattern).test(String(v))) errs[f.id] = msg.pattern || `Check the ${f.label.toLowerCase()}.`;
  });
  return errs;
}
// the request of navigation.next: its apiSource, the body with {{name}} filled from the context and the bindings
function dfRequest(st) {
  const nav = st.page.navigation?.next || {};
  const src = st.form.apiSources.find(a => a.key === nav.apiSourceId) || {};
  const bind = nav.apiVariableBindings || {};
  const hiddenToo = st.form.runtime?.submitHiddenFields === true;
  const val = (name) => {
    if (name in st.ctx) return st.ctx[name];
    const fid = bind[name] || name;
    if (!st.F[fid] || (!hiddenToo && !st.ev.vis[fid])) return "";
    const v = st.vals[fid];
    return dfEmpty(v) ? "" : st.F[fid].type === "money" || st.F[fid].type === "number" ? Number(String(v).replace(/[, ]/g, "")) : v;
  };
  const fill = (x) => {
    if (typeof x === "string") { const m = x.match(/^\{\{\s*([\w.]+)\s*\}\}$/); return m ? val(m[1]) : x.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, n) => n in st.ctx || st.F[bind[n] || n] ? String(val(n)) : `{{${n}}}`); }
    if (Array.isArray(x)) return x.map(fill);
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fill(v)]));
    return x;
  };
  return { key: src.key, method: src.method || "POST", url: fill(src.url || ""), body: fill(src.body || {}) };
}

// ================================================================== how a value and a rule read
const dfOptLabel = (f, v) => { const o = (f.options || []).find(o => String(o.value) === String(v)); return o ? o.label : v; };
function dfShow(f, v) {
  if (dfEmpty(v)) return "&mdash;";
  if (Array.isArray(v)) return v.map(x => dfEsc(dfOptLabel(f, x))).join(", ");
  if (f.type === "money") return `${MK_CUR()} ${Number(String(v).replace(/[, ]/g, "")).toLocaleString("en")}`;
  if (f.type === "date") { const d = new Date(v + "T00:00:00"); return isNaN(d) ? dfEsc(v) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  return dfEsc(dfOptLabel(f, v));
}
const MK_CUR = () => (typeof CTX !== "undefined" && CTX.market === "au" ? "$" : "AED");
const DF_OPTXT = { equals: "is", notEquals: "is not", in: "is one of", notIn: "is none of", contains: "includes", notContains: "doesn't include", isEmpty: "is empty", isNotEmpty: "is filled", greaterThan: "is over", lessThan: "is under", greaterThanOrEqual: "is at least", lessThanOrEqual: "is at most" };
function dfRuleText(st, list) {
  return list.map(c => {
    const f = st.F[c.fieldId], op = dfOp(c.operator) || c.operator;
    const v = c.value == null ? "" : [].concat(c.value).map(x => `<b>${dfEsc(f ? dfOptLabel(f, x) : x)}</b>`).join(" or ");
    return `${dfEsc(f ? f.label : c.fieldId)} ${DF_OPTXT[op] || dfEsc(op)} ${v}`;
  }).join(st.logic === "OR" ? " <i>or</i> " : " <i>and</i> ");
}
function dfRule(st, f) {
  const vis = f.conditions?.visible || [], req = f.conditions?.required || [];
  const parts = [];
  if (vis.length) parts.push(`Shows when ${dfRuleText(st, vis)}`);
  if (f.required) parts.push(vis.length ? "required" : "Always shown, required");
  else if (req.length) parts.push(JSON.stringify(req) === JSON.stringify(vis) ? "required when shown" : `required when ${dfRuleText(st, req)}`);
  else if (vis.length) parts.push("optional");
  if (!parts.length) parts.push("Always shown, optional");
  return `<div class="df-rule">${tui("eye-open-show-see-reveal-look-visible-outline", "xs")}<span>${parts.join(" &middot; ")}</span><code>${dfEsc(f.id)}</code></div>`;
}

// ================================================================== the form, on Turbo UI's markup
function dfLabel(f, forId) {
  return `<label${forId ? ` for="${forId}"` : ""} class="df-lb">${dfEsc(f.label)}<span class="rq" data-df-rq hidden>*</span></label>`;
}
function dfControl(st, f) {
  const id = `df-${f.id}`, v = st.vals[f.id], ph = dfEsc(f.placeholder || "");
  const opts = f.options || [];
  switch (f.type) {
    case "select": case "dropdown":
      return `<div class="tu-dd">${dfLabel(f, id)}<div class="trig"><select id="${id}" data-df="${f.id}"${dfEmpty(v) ? ` class="ph"` : ""}><option value="" disabled${dfEmpty(v) ? " selected" : ""}>${ph || "Select"}</option>${opts.map(o => `<option value="${dfEsc(o.value)}"${String(o.value) === String(v) ? " selected" : ""}>${dfEsc(o.label)}</option>`).join("")}</select>${tui("chevron-down-small-outline")}</div></div>`;
    case "radio":
      return `<div class="tu-radios${f.layout === "list" && opts.length > 3 ? " df-col" : ""}" role="radiogroup" aria-label="${dfEsc(f.label)}"><span class="lbl">${dfEsc(f.label)}<span class="rq" data-df-rq hidden>*</span></span><div class="row">${opts.map(o =>
        `<button type="button" role="radio" aria-checked="${String(o.value) === String(v)}" class="tu-radio${String(o.value) === String(v) ? " on" : ""}" data-df-radio="${f.id}" data-v="${dfEsc(o.value)}"><span class="rd"></span>${dfEsc(o.label)}</button>`).join("")}</div></div>`;
    case "checkbox": case "checkbox_group": case "multiselect":
      return `<div class="df-cbs"><span class="lbl">${dfEsc(f.label)}<span class="rq" data-df-rq hidden>*</span></span><div class="df-cbl">${opts.map(o =>
        TU.checkbox(dfEsc(o.label), { checked: [].concat(v || []).map(String).includes(String(o.value)), attrs: `data-df-cb="${f.id}" data-v="${dfEsc(o.value)}" role="checkbox" tabindex="0"` })).join("")}</div></div>`;
    case "textarea":
      return `<div class="tu-ti">${dfLabel(f, id)}<textarea id="${id}" data-df="${f.id}" placeholder="${ph}" rows="3"${f.validation?.maxLength ? ` maxlength="${f.validation.maxLength}"` : ""}>${dfEsc(v || "")}</textarea></div>`;
    case "money":
      return `<div class="tu-ti">${dfLabel(f, id)}<div class="df-money"><span>${MK_CUR()}</span><input id="${id}" data-df="${f.id}" inputmode="decimal" placeholder="${ph}" value="${dfEsc(v || "")}"></div></div>`;
    case "section_heading":
      return `<h5 class="df-h">${dfEsc(f.label)}</h5>`;
    case "read_only_display":
      return `<div class="df-ro"><span class="lbl">${dfEsc(f.label)}</span><b>${dfShow(f, v)}</b></div>`;
    default: {
      const type = { email: "email", date: "date", number: "number", phone: "tel", datetime: "datetime-local", time: "time" }[f.type] || "text";
      return `<div class="tu-ti">${dfLabel(f, id)}<input id="${id}" type="${type}" data-df="${f.id}" placeholder="${ph}" value="${dfEsc(v || "")}"${type === "number" ? ` inputmode="decimal"` : ""}></div>`;
    }
  }
}
function dfFieldBox(st, f) {
  return `<div class="df-f" data-df-f="${f.id}">${dfRule(st, f)}${dfControl(st, f)}${f.helperText ? `<small class="df-hl">${dfEsc(f.helperText)}</small>` : ""}<small class="df-er" hidden></small></div>`;
}
function dfFormBody(st) {
  const blocks = st.page.blocks && st.page.blocks.length ? st.page.blocks : st.page.fields.map(f => ({ kind: "field", fieldId: f.id }));
  const html = blocks.map(b => {
    if (b.kind === "field") { const f = st.F[b.fieldId]; return f ? dfFieldBox(st, f) : ""; }
    if (b.contentType === "heading") return `<div class="df-hblk" data-df-h="${dfEsc(b.id)}"><h5 class="df-h">${dfEsc(b.title)}</h5>${b.body ? `<p class="df-hp">${dfEsc(b.body)}</p>` : ""}</div>`;
    return `<div class="df-hblk" data-df-h="${dfEsc(b.id)}">${b.title ? `<b>${dfEsc(b.title)}</b>` : ""}${b.body ? `<p class="df-hp">${dfEsc(b.body)}</p>` : ""}</div>`;
  }).join("");
  return `<div class="df-card"><div class="df-title"><h3>${dfEsc(st.page.title)}</h3>${st.page.subtitle ? `<p>${dfEsc(st.page.subtitle)}</p>` : ""}</div>${html}</div>`;
}
function dfSavedBody(st) {
  const req = dfRequest(st);
  const shown = st.page.fields.filter(f => st.ev.vis[f.id] && !dfEmpty(st.vals[f.id]) && !["section_heading", "read_only_display"].includes(f.type));
  const first = st.F.test_drive_status ? dfShow(st.F.test_drive_status, st.vals.test_drive_status) : "";
  return `<div class="df-card">${TU.successHeader({ title: "Disposition saved", sub: `${first ? first + " &middot; " : ""}${shown.length} answers for ${dfEsc(req.body.leadId || PEOPLE[st.t].name)}` })}
    <div class="df-sum">${shown.map(f => `<div><small>${dfEsc(f.label)}</small><b>${dfShow(f, st.vals[f.id])}</b></div>`).join("")}</div>
    ${TU.info(`The prototype doesn't send it. In Leadverse, <b>${dfEsc(st.page.navigation?.next?.text || "Save")}</b> calls <code>${dfEsc(req.key || "the submit API")}</code> with the request below; hidden fields go empty.`, { state: "brand" })}
    <details class="df-req"><summary>${tui("chevron-down-small-outline", "sm")}The request it sends</summary><pre>${dfEsc(req.method)} ${dfEsc(req.url)}\n\n${dfEsc(JSON.stringify(req.body, null, 2))}</pre></details></div>`;
}
function dfModalHtml(st) {
  const p = PEOPLE[st.t];
  return `<div class="dls tu-modal df-modal" role="dialog" aria-modal="true" aria-label="Add disposition" data-df-modal><div class="bk" data-df-close></div>
    <div class="ct"><div class="hd"><div><h5>Add disposition</h5><p>${dfEsc(p.name)} &middot; ${dfEsc(st.ctx.context_referenceId)} &middot; complete the form to continue.</p></div>
      <div class="df-hr">${TU.checkbox("Show the rules", { attrs: `data-df-rules role="checkbox" tabindex="0" title="Under each field, when it shows and whether it's required, from the JSON"` })}<button type="button" class="x" aria-label="Close" data-df-close>${tui("cross-large-outline", "lg")}</button></div></div>
      <div class="bdy" data-df-body></div>
      <div class="df-ft" data-df-ft></div></div></div>`;
}

// ================================================================== mount: open, edit, show and hide, save
function dfOpen(root, t, step) {
  if (!DF.form) return;
  root.querySelectorAll("[data-df-modal]").forEach(m => m.remove());
  const st = dfNew(t, step);
  const host = root.querySelector(".v2") || root;
  host.insertAdjacentHTML("beforeend", typeof localize === "function" ? localize(dfModalHtml(st)) : dfModalHtml(st));
  const m = host.querySelector("[data-df-modal]");
  const body = m.querySelector("[data-df-body]"), ft = m.querySelector("[data-df-ft]");
  const close = () => m.remove();
  const draw = () => {
    m.classList.toggle("saved", st.view === "saved");
    if (st.view === "saved") {
      body.innerHTML = dfSavedBody(st);
      ft.innerHTML = `<div class="df-btns">${TU.button("Edit answers", { variant: "secondary", size: "medium", attrs: "data-df-edit" })}${TU.button("Done", { variant: "primary", size: "medium", attrs: "data-df-close" })}</div>`;
    } else {
      body.innerHTML = dfFormBody(st);
      ft.innerHTML = `<span class="df-count" data-df-count></span>${TU.button(dfEsc(st.page.navigation?.next?.text || "Save"), { variant: "primary", size: "medium", attrs: "data-df-save" })}`;
      sync(true);
    }
    if (window.lucide) lucide.createIcons();
  };
  // show and hide to match the state; a field that just appeared flashes once
  const sync = (first) => {
    const was = { ...st.ev.vis };
    st.ev = dfEval(st);
    if (st.tried) st.errs = dfValidate(st);
    st.page.fields.forEach(f => {
      const box = body.querySelector(`[data-df-f="${f.id}"]`);
      if (!box) return;
      const show = st.ev.vis[f.id];
      box.hidden = !show;
      if (show && !first && !was[f.id]) { box.classList.remove("new"); void box.offsetWidth; box.classList.add("new"); }
      box.querySelectorAll("[data-df-rq]").forEach(r => { r.hidden = !st.ev.req[f.id]; });
      box.classList.toggle("off", !!st.ev.dis[f.id]);
      box.querySelectorAll("input, select, textarea").forEach(x => { x.disabled = !!st.ev.dis[f.id]; });
      paint(box, f);
      const e = st.errs[f.id], er = box.querySelector(".df-er");
      box.classList.toggle("err", !!e);
      if (er) { er.hidden = !e; er.textContent = e || ""; }
    });
    // a heading shows while any field under it (up to the next heading) shows
    let cur = null; const any = {};
    (st.page.blocks || []).forEach(b => { if (b.kind !== "field") { cur = b.id; any[cur] = any[cur] || false; } else if (cur && st.ev.vis[b.fieldId]) any[cur] = true; });
    body.querySelectorAll("[data-df-h]").forEach(h => { h.hidden = any[h.dataset.dfH] === false; });
    const shown = st.page.fields.filter(f => st.ev.vis[f.id] && !["section_heading", "read_only_display"].includes(f.type));
    const need = shown.filter(f => st.ev.req[f.id] && dfEmpty(st.vals[f.id]));
    const cnt = ft.querySelector("[data-df-count]");
    if (cnt) cnt.innerHTML = `${shown.length} of ${st.page.fields.length} fields showing &middot; ${need.length ? `${need.length} required left` : "all required answered"}${st.tried && Object.keys(st.errs).length ? ` &middot; <b class="bad">${Object.keys(st.errs).length} to fix</b>` : ""}`;
  };
  // put a cleared value back on the control (a field the user is typing in is shown, so it is never cleared)
  const paint = (box, f) => {
    const v = st.vals[f.id];
    box.querySelectorAll(`[data-df-radio="${f.id}"]`).forEach(b => { const on = String(b.dataset.v) === String(v); b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    box.querySelectorAll(`[data-df-cb="${f.id}"]`).forEach(c => { const on = [].concat(v || []).map(String).includes(String(c.dataset.v)); c.classList.toggle("on", on); c.setAttribute("aria-checked", on); });
    const sel = box.querySelector(`select[data-df="${f.id}"]`);
    if (sel && dfEmpty(v)) { sel.value = ""; sel.classList.add("ph"); }
    const inp = box.querySelector(`input[data-df="${f.id}"], textarea[data-df="${f.id}"]`);
    if (inp && dfEmpty(v) && inp.value !== "" && document.activeElement !== inp) inp.value = "";
  };
  const setVal = (id, v) => { if (dfEmpty(v)) delete st.vals[id]; else st.vals[id] = v; sync(); };
  m.addEventListener("click", (e) => {
    const el = e.target.closest("[data-df-close], [data-df-radio], [data-df-cb], [data-df-rules], [data-df-save], [data-df-edit]");
    if (!el) return;
    e.preventDefault();
    if (el.matches("[data-df-close]")) return close();
    if (el.matches("[data-df-rules]")) { st.rules = !st.rules; el.classList.toggle("on", st.rules); el.setAttribute("aria-checked", st.rules); m.classList.toggle("rules", st.rules); return; }
    if (el.matches("[data-df-radio]")) return setVal(el.dataset.dfRadio, el.dataset.v);
    if (el.matches("[data-df-cb]")) {
      const id = el.dataset.dfCb, cur = [].concat(st.vals[id] || []).map(String), v = String(el.dataset.v);
      return setVal(id, cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]);
    }
    if (el.matches("[data-df-edit]")) { st.view = "form"; return draw(); }
    if (el.matches("[data-df-save]")) {
      st.tried = true;
      st.errs = dfValidate(st);
      if (Object.keys(st.errs).length) {
        sync();
        const bad = body.querySelector(".df-f.err");
        if (bad) { body.scrollTop += bad.getBoundingClientRect().top - body.getBoundingClientRect().top - 16; const x = bad.querySelector("input, select, textarea, button"); if (x) x.focus({ preventScroll: true }); }
        return;
      }
      st.view = "saved";
      dfSaved(root, st);
      draw();
      body.scrollTop = 0;
    }
  });
  m.addEventListener("input", (e) => { const x = e.target.closest("input[data-df], textarea[data-df]"); if (x) setVal(x.dataset.df, x.value); });
  m.addEventListener("change", (e) => { const x = e.target.closest("select[data-df]"); if (x) { x.classList.toggle("ph", !x.value); setVal(x.dataset.df, x.value); } });
  // keys stay in the form: Escape closes it, the arrows don't move the walkthrough, Space and Enter tick a checkbox
  m.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") return close();
    const cb = e.target.closest("[data-df-cb], [data-df-rules]");
    if (cb && (e.key === " " || e.key === "Enter")) { e.preventDefault(); cb.click(); }
  });
  draw();
  const firstCtl = body.querySelector("select, input, textarea");
  if (firstCtl) firstCtl.focus({ preventScroll: true });
}
// after a save: the lead pane's last disposition line, kept for the track while the walkthrough runs
function dfSaved(root, st) {
  const at = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const tag = (id) => st.F[id] && !dfEmpty(st.vals[id]) && st.ev.vis[id] ? dfShow(st.F[id], st.vals[id]) : "";
  DF.last[st.t] = [tag("test_drive_status"), tag("marketplace___follow_up_disposition")].filter(Boolean).join(" &middot; ") + ` &middot; ${at}`;
  root.querySelectorAll("[data-dispo-last]").forEach(el => { el.hidden = false; el.innerHTML = dfLastHtml(st.t); });
}
const dfLastHtml = (t) => DF.last[t] ? `${ic("history")}<span><small>Last disposition</small>${DF.last[t]}</span>` : "";

// the CTA and the last-disposition line, for the screens to place
function dispoBtn(t, step, cls = "") {
  return `<button type="button" class="v2-btn sm df-open${cls ? " " + cls : ""}" data-dispo-open="${t}" data-dispo-step="${step}" data-part="dispo" title="Record what happened: the Test Drive Disposition form">${ic("phone")}Add disposition</button>`;
}
const dispoLast = (t) => `<div class="df-last" data-dispo-last${DF.last[t] ? "" : " hidden"}>${dfLastHtml(t)}</div>`;

function mountDispo(root) {
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-dispo-open]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    dfOpen(root, b.dataset.dispoOpen, b.dataset.dispoStep);
  });
}
