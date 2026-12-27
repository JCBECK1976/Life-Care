// Z7 (Architect 26 Dec 18:20): the UI_BASELINE.md rule audit. It runs IN THE PAGE on whatever state is open and returns
// findings as "RULE · what · where". The expected values below are copied from docs/design/UI_BASELINE.md (v1.0), NOT
// imported from the app's tokens: if the code drifts from the document, this audit fails. (A test that passes while a
// screen breaks a rule is a test defect — UI_BASELINE §8.2.)
import { COLOUR_THEMES } from "../src/constants/themes.js";
import { accentVariant } from "../src/lib/colour.js";

export const DOC = {
  L0: "#f8fafc",
  section: { bg: "#ffffff", radius: 16, border: "1px solid #e2e8f0", shadow: "none" },                 // L1
  panel: { bg: "#f1f5f9", radius: 14, border: "1px solid #e2e8f0", shadow: "lift" },                   // L2
  theme: { radius: 12, border: "none", shadow: "none" },                                                // L3 (bg = accent L88)
  card: { bg: "#ffffff", radius: 12, border: "1px solid #e2e8f0", shadow: "card" },                     // L4
  shadow: {
    card: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)",
    lift: "0 2px 4px rgba(15,23,42,.06), 0 8px 20px rgba(15,23,42,.08)",
    btn: "0 1px 2px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.10)",
    btnSm: "0 1px 2px rgba(15,23,42,.10)",
    field: "0 1px 3px rgba(15,23,42,.07)",
  },
  field: { bg: "#ffffff", radius: 10, border: "1px solid #cbd5e1", placeholder: "#94a3b8" },            // F1, F3
  label: { size: 13, weight: 600, color: "#334155" },                                                   // F2
  info: { L: 93, borderL: 80, radius: 10, color: "#334155", size: 13 },                                 // I1
  error: { bg: "#fee2e2", color: "#991b1b" },                                                           // I6
  note: { radius: 8 },                                                                                   // I5
  // §5 buttons: [fill, text, border]; "grad" = the electric-blue gradient; "none" = no border
  buttons: {
    ai: ["grad", "#ffffff", "none"], primary: ["grad", "#ffffff", "none"],
    close: ["#1e293b", "#ffffff", "none"], edit: ["#475569", "#ffffff", "none"], secondary: ["#cbd5e1", "#0f172a", "none"],
    cancel: ["#f1f5f9", "#334155", "1px solid #cbd5e1"], danger: ["#dc2626", "#ffffff", "none"],
    "danger-soft": ["#fee2e2", "#b91c1c", "1px solid #fecaca"], "view-open": ["#eff6ff", "#1d4ed8", "1px solid #93c5fd"],
    "view-log": ["#f1f5ff", "#1e3a8a", "1px solid #a5b4fc"], "view-progress": ["#eef2ff", "#4338ca", "1px solid #c7d2fe"],
    outline: ["transparent", "#334155", "1px solid #cbd5e1"], tile: ["#ffffff", "#0f172a", "1px solid #e2e8f0"],
    soft: ["#f1f5f9", "#334155", "1px solid #e2e8f0"],
  },
  size: { md: { h: 44, radius: 10 }, sm: { h: 32, radius: 8 } },
  grad: ["rgb(30, 58, 95)", "rgb(37, 99, 235)"],   // #1e3a5f → #2563eb
};

/** The doc's themed values for the open theme (accent from the theme list; the lightness rules from the document). */
export function themed(themeKey) {
  const t = COLOUR_THEMES[themeKey] || COLOUR_THEMES.blue, a = t.accent;
  return { accent: a, noteBg: accentVariant(a, 88), infoBg: accentVariant(a, DOC.info.L), infoBorder: accentVariant(a, DOC.info.borderL) };
}

/** Run the audit in the page. Returns an array of findings (strings starting with the rule ID). */
export async function audit(page) {
  const theme = await page.evaluate(() => document.documentElement.getAttribute("data-lc-theme") || "blue");
  return page.evaluate(({ DOC, T }) => {
    const out = [], seen = new Set();
    const tmp = document.createElement("div"); document.body.appendChild(tmp);
    const norm = (prop, v) => { tmp.style.cssText = ""; tmp.style[prop] = v; return getComputedStyle(tmp)[prop]; };
    const C = (hex) => norm("color", hex), SH = (s) => norm("boxShadow", s);
    const BORDER = (b) => { if (b === "none") return "none"; const [w, , c] = b.split(" "); return w + " " + C(c); };
    const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(el); return cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05; };
    const where = (el) => { const t = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("data-testid") || "").replace(/\s+/g, " ").trim().slice(0, 48); return (el.getAttribute("data-testid") ? "[" + el.getAttribute("data-testid") + "] " : "") + JSON.stringify(t); };
    const add = (rule, msg, el) => { const s = rule + " · " + msg + " · " + where(el); if (!seen.has(s)) { seen.add(s); out.push(s); } };
    const bOf = (cs) => (cs.borderRightStyle === "none" || parseFloat(cs.borderRightWidth) === 0) ? "none" : cs.borderRightWidth + " " + cs.borderRightColor;   // right edge: a Section attached under a tab bar has no top border
    const bg = (cs) => cs.backgroundColor;
    const opaque = (c) => c && c !== "transparent" && !/rgba\(.*, 0\)$/.test(c);
    const rad = (cs) => Math.max(parseFloat(cs.borderTopLeftRadius) || 0, parseFloat(cs.borderBottomLeftRadius) || 0);   // a Section under a tab bar is rounded at the bottom only
    const shadowOk = (cs, key) => key === "none" ? cs.boxShadow === "none" : cs.boxShadow === SH(DOC.shadow[key]);
    const excluded = (el) => !!el.closest('[data-keep], header, [data-lc-bubble], [role="tablist"], [data-ui-exempt], [data-testid$="person-tabs"]') || (el.children.length > 1 && Array.from(el.children).every((c) => c.matches("[data-keep]")));   // tab bars / person switch (§5 Excluded)
    const rgb = (c) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : null; };
    const hsl = (c) => { const v = rgb(c); if (!v) return null; let [r, g, b] = v.map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
      if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; };
    const WHITE = C("#ffffff"), GREY = C(DOC.panel.bg), NOTE = C(T.noteBg), INFO = C(T.infoBg);
    const all = Array.from(document.querySelectorAll("body *")).filter(vis);

    // L0 page background
    if (getComputedStyle(document.body).backgroundColor !== C(DOC.L0)) add("L0", "page background is " + getComputedStyle(document.body).backgroundColor + ", should be " + DOC.L0, document.body);

    // §5 buttons: every button has a variant, the variant's exact colours, size and shadow
    all.filter((el) => el.matches("button, [data-variant]")).forEach((el) => {
      const v = el.getAttribute("data-variant"), cs = getComputedStyle(el);
      if (!v || v === "missing") return add("§8.3", "button without a variant", el);
      if (v === "keep") return;
      if (v === "select") {
        const on = el.getAttribute("data-on") === "true", acc = getComputedStyle(document.documentElement).getPropertyValue("--lc-select-on").trim() || "#1e3a8a";
        if (on ? bg(cs) !== C(acc) : bg(cs) !== WHITE) add("B12", "select " + (on ? "on" : "off") + " fill " + bg(cs), el);
        if (on && cs.color !== WHITE) add("B12", "select on text " + cs.color + ", should be white", el);
      } else {
        const exp = DOC.buttons[v]; if (!exp) return add("B", "unknown variant '" + v + "'", el);
        const [fill, text, border] = exp;
        if (fill === "grad") { if (!(cs.backgroundImage.includes(DOC.grad[0]) && cs.backgroundImage.includes(DOC.grad[1]))) add(v === "ai" ? "B1" : "B2", "not the electric-blue gradient", el); }
        else if (fill === "transparent" ? opaque(bg(cs)) : bg(cs) !== C(fill)) add("B", v + " fill " + bg(cs) + ", should be " + fill, el);
        if (cs.color !== C(text)) add("B", v + " text " + cs.color + ", should be " + text, el);
        if (bOf(cs) !== BORDER(border)) add("B", v + " border " + bOf(cs) + ", should be " + border, el);
      }
      const h = el.getBoundingClientRect().height, size = el.getAttribute("data-size");
      if (v !== "tile") {
        if (size !== "md" && size !== "sm") add("§5", "button without a size (md 44 / sm 32)", el);
        else { const s = DOC.size[size]; if (h < s.h - 0.5 || (size === "sm" && h > 40 && !/\n/.test(el.innerText.trim()))) add("§5", size + " button " + Math.round(h) + "px high, should be " + s.h + (window.__UI_STYLE ? " {" + (el.getAttribute("style") || "").slice(0, 120) + "}" : ""), el); if (Math.abs(rad(cs) - s.radius) > 0.5) add("§5", size + " radius " + rad(cs) + ", should be " + s.radius, el); }
      }
      if (v === "tile") { if (!shadowOk(cs, "card")) add("§2", "tile without shadow-card", el); return; }
      const want = h >= 36 ? "btn" : "btnSm";
      if (!shadowOk(cs, want) && !el.closest('[data-testid="floating-save"]')) add("§2", "button shadow should be shadow-" + (want === "btn" ? "btn" : "btn-sm") + " (" + Math.round(h) + "px high)", el);
    });

    // F1–F3 fields
    all.filter((el) => el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=hidden]), textarea, select') && !excluded(el)).forEach((el) => {
      const cs = getComputedStyle(el);
      if (bg(cs) !== WHITE) add("F1", "field fill " + bg(cs), el);
      if (Math.abs(rad(cs) - DOC.field.radius) > 0.5) add("F1", "field radius " + rad(cs) + ", should be 10", el);
      if (bOf(cs) !== BORDER(DOC.field.border)) add("F1", "field border " + bOf(cs), el);
      if (!shadowOk(cs, "field")) add("F1", "field without shadow-field", el);
      if (el.placeholder) { const ps = getComputedStyle(el, "::placeholder"); if (ps.color !== C(DOC.field.placeholder)) add("F3", "placeholder colour " + ps.color, el); if (/mono/i.test(ps.fontFamily)) add("F3", "placeholder in monospace", el); }
      // N2: a field sits on a grey Panel or a theme box, never directly on white
      let p = el.parentElement; while (p && !opaque(bg(getComputedStyle(p)))) p = p.parentElement;
      if (p && bg(getComputedStyle(p)) === WHITE && !p.closest('[role="dialog"][data-ui-sheet]')) add("N2", "field on a white container (forms are grey Panels)", p);
    });
    all.filter((el) => el.tagName === "LABEL" && !el.querySelector("input,select,textarea") && !el.matches("[data-variant]") && (el.innerText || "").trim().length && (el.innerText || "").length < 60 && !excluded(el)).forEach((el) => {
      const cs = getComputedStyle(el);
      if (parseFloat(cs.fontSize) !== DOC.label.size || +cs.fontWeight !== DOC.label.weight || cs.color !== C(DOC.label.color)) add("F2", "label " + cs.fontSize + "/" + cs.fontWeight + " " + cs.color + ", should be 13px/600 #334155", el);
    });

    // §1 layers: every tagged container has its layer's exact look; every untagged rounded box is reported
    const LAYER = { section: DOC.section, panel: DOC.panel, card: DOC.card };
    all.forEach((el) => {
      if (excluded(el) || el.matches("button, [data-variant], input, select, textarea, img, svg, canvas, video, option")) return;
      const cs = getComputedStyle(el), L = el.getAttribute("data-layer") || (el.hasAttribute("data-formcard") ? "panel" : null), box = el.getAttribute("data-box");
      if (L === "theme") {
        if (bg(cs) !== NOTE) add("L3", "theme box fill " + bg(cs) + ", should be accent L88 " + T.noteBg, el);
        if (Math.abs(rad(cs) - 12) > 0.5) add("L3", "theme box radius " + rad(cs), el);
        if (bOf(cs) !== "none") add("L3", "theme box has a border", el);
        if (cs.boxShadow !== "none") add("L3", "theme box has a shadow", el);
      } else if (L && LAYER[L]) {
        const d = LAYER[L], id = { section: "L1", panel: "L2", card: "L4" }[L];
        if (bg(cs) !== C(d.bg)) add(id, L + " fill " + bg(cs) + ", should be " + d.bg, el);
        if (Math.abs(rad(cs) - d.radius) > 0.5) add(id, L + " radius " + rad(cs) + ", should be " + d.radius, el);
        if (bOf(cs) !== BORDER(d.border)) add(id, L + " border " + bOf(cs) + ", should be " + d.border, el);
        if (!shadowOk(cs, d.shadow)) add(L === "section" ? "N3" : "§2", L + (d.shadow === "none" ? " must have no shadow" : " without shadow-" + d.shadow), el);
      } else if (box) {
        const info = () => { if (bg(cs) !== INFO) add("I1", box + " fill " + bg(cs) + ", should be accent L93 " + T.infoBg, el); if (bOf(cs) !== "1px " + C(T.infoBorder) && box !== "companion") add("I1", box + " border " + bOf(cs) + ", should be 1px accent L80", el);
          if (Math.abs(rad(cs) - 10) > 0.5) add("I1", box + " radius " + rad(cs), el); if (cs.boxShadow !== "none") add("I1", box + " has a shadow", el); };
        if (box === "info" || box === "editing" || box === "dismiss") info();
        if (box === "companion") { info(); if (!(parseFloat(cs.borderLeftWidth) === 3 && cs.borderLeftColor === C(T.accent))) add("I3", "Companion box without the 3px accent left border", el); if (!/💬/.test(el.innerText)) add("I3", "Companion box without 💬", el); }
        if (box === "editing" && !/✏️/.test(el.innerText)) add("I4", "editing banner without ✏️", el);
        if (box === "dismiss") { const x = el.querySelector('[data-variant="close"]'); if (!x) add("I7", "dismissable banner without a close (✕) button", el); }
        if (box === "note") { if (bg(cs) !== NOTE) add("I5", "note pill fill " + bg(cs), el); if (Math.abs(rad(cs) - 8) > 0.5) add("I5", "note pill radius " + rad(cs), el); if (!/📋/.test(el.innerText)) add("I5", "note pill without 📋", el); }
        if (box === "error") { if (bg(cs) !== C(DOC.error.bg) || cs.color !== C(DOC.error.color)) add("I6", "error box " + bg(cs) + " / " + cs.color, el); }
      } else {
        // anything else that looks like a container must be classified (so the checks above apply to it)
        const r = el.getBoundingClientRect();
        if (opaque(bg(cs)) && rad(cs) >= 6 && r.width >= 60 && r.height >= 28 && !el.closest("[data-box=chip]")) add("§1", "unclassified rounded box (" + bg(cs) + ", r" + rad(cs) + "): tag it as a layer or a box" + (window.__UI_STYLE ? " {" + (el.getAttribute("style") || "").slice(0, 140) + "}" : ""), el);
      }
      // I2: no yellow / cream / amber, and no status colour, as a box background
      const c = bg(cs); if (opaque(c) && !el.closest("[data-box=chip]")) { const x = hsl(c), r = el.getBoundingClientRect();
        if (x && x[1] > 35 && x[2] > 55 && x[0] >= 25 && x[0] <= 65 && (r.height > 26 || r.width > 200)) add("I2", "yellow/amber box " + c, el);
        if (x && x[1] > 35 && x[2] > 55 && ((x[0] > 90 && x[0] < 160) || x[0] < 12 || x[0] > 345) && (r.height > 26 || r.width > 200) && box !== "error") add("I2", "status colour (green/red) as a box " + c, el); }
    });

    // N1 nesting: Section → Panel → Theme box → Content card (a Panel may hold cards; a theme box may sit in a Section)
    const ALLOWED = { section: ["panel", "theme"], panel: ["panel", "theme", "card"], theme: ["card"], card: [] };
    all.filter((el) => el.hasAttribute("data-layer") || el.hasAttribute("data-formcard")).forEach((el) => {
      const L = el.getAttribute("data-layer") || "panel"; const par = el.parentElement && el.parentElement.closest("[data-layer], [data-formcard]");
      if (!par) { if (L !== "section" && !el.closest('[role="dialog"]')) add("N1", L + " not inside a Section", el); return; }
      const P = par.getAttribute("data-layer") || "panel";
      if (!ALLOWED[P].includes(L)) add("N1", L + " inside a " + P, el);
    });

    // ── §7 STRUCTURE (Z7.1, Architect 26 Dec 22:05): catch MISSING structure, not only wrong styles ──
    const layerOf = (el) => { const l = el.closest("[data-layer], [data-formcard]"); return l ? (l.getAttribute("data-layer") || "panel") : null; };
    const parentLayer = (el) => { const l = el.closest("[data-layer], [data-formcard]"); const p = l && l.parentElement && l.parentElement.closest("[data-layer], [data-formcard]"); return p ? (p.getAttribute("data-layer") || "panel") : null; };
    // C8 each exercise in the day list is a content card (rows are id="ex-<day>-<i>")
    all.filter((el) => /^ex-[A-Za-z]+-\d+$/.test(el.id || "")).forEach((el) => { if (layerOf(el) !== "card" && !el.querySelector(':scope > [data-layer="card"]')) add("C8", "exercise row not in a content card", el); });
    // C8 Warm-up / Cool-down headers are plain headers in a content card
    all.filter((el) => el.children.length <= 3 && /^(🔥\s*)?(WARM-UP|COOL-DOWN)|^(🧊|❄️)?\s*COOL-DOWN/i.test((el.innerText || "").trim()) && (el.innerText || "").trim().length < 40 && !el.closest("button")).forEach((el) => { if (layerOf(el) !== "card") add("C8", "warm-up / cool-down header not in a content card", el); });
    // C2 / C8 row actions (Progress / Log) live on content cards, size sm
    all.filter((el) => (el.matches('[data-variant="view-log"]') || (el.matches('[data-variant="view-progress"]') && / progress$/i.test(el.getAttribute("aria-label") || ""))) && !el.closest("[data-ui-exempt]")).forEach((el) => {
      if (layerOf(el) !== "card") add("C2", "row action '" + el.getAttribute("data-variant") + "' not on a content card", el);
      if (el.getAttribute("data-size") !== "sm") add("C2", "row action '" + el.getAttribute("data-variant") + "' not size sm", el); });
    // C2 body stat cards: content cards on a theme box grid
    all.filter((el) => el.matches('button[title^="View "]')).forEach((el) => { if (layerOf(el) !== "card" || parentLayer(el) !== "theme") add("C2", "stat card not a content card on a theme box", el); });
    // C9 charts: in a titled content card; value labels at least 28 px apart
    all.filter((el) => el.matches('svg[role="img"]')).forEach((el) => {
      const card = el.closest("[data-layer]"); if (!card || card.getAttribute("data-layer") !== "card") { add("C9", "chart not in a content card", el); return; }
      const before = Array.from(card.querySelectorAll("*")).filter((x) => x !== el && !el.contains(x) && x.children.length === 0 && (x.textContent || "").trim() && (x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && vis(x));
      if (!before.length) add("C9", "chart card without a title", el);
      el.querySelectorAll("g").forEach((g) => { const ps = Array.from(g.querySelectorAll(':scope > [data-testid="chart-value"]')).map((t) => { const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom]; });
        let mn = Infinity; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) mn = Math.min(mn, Math.hypot(ps[i][0] - ps[j][0], ps[i][1] - ps[j][1]));
        if (mn < 28 - 0.5) add("C9", "chart value labels " + Math.round(mn) + "px apart (min 28)", el); }); });
    // C10 symptom check-in: each symptom a content card of select options
    all.filter((el) => el.matches('[data-testid="symptoms"] [role="radio"]')).forEach((el) => {
      if (layerOf(el) !== "card") add("C10", "symptom options not in a content card", el);
      if (el.getAttribute("data-variant") !== "select") add("C10", "symptom option is '" + el.getAttribute("data-variant") + "', should be select", el); });
    // C11 Energy and Snap: content cards; Refresh = small soft button
    const en = document.querySelector('[data-testid="energy-box"]'); if (en && vis(en)) { if (en.getAttribute("data-layer") !== "card") add("C11", "Energy is not a content card", en);
      en.querySelectorAll("button, [role=button], a").forEach((b) => { if (/Refresh/.test(b.innerText || "") && !(b.getAttribute("data-variant") === "soft" && b.getAttribute("data-size") === "sm")) add("C11", "Refresh is not a small soft button", b); }); }
    // C12 floating Save: primary, shadow-lift, the page reserves its height
    const fs = document.querySelector('[data-testid="floating-save"]'); if (fs && vis(fs)) { const b = fs.querySelector("button");
      if (!b || b.getAttribute("data-variant") !== "primary") add("C12", "floating Save is not primary", fs);
      else if (getComputedStyle(b).boxShadow !== SH(DOC.shadow.lift)) add("C12", "floating Save without shadow-lift", b);
      const pb = parseFloat(getComputedStyle(document.body).paddingBottom) || 0, ph = Math.max(...Array.from(document.querySelectorAll("#root, #root > *")).map((x) => parseFloat(getComputedStyle(x).paddingBottom) || 0), pb);
      if (ph + 0.5 < fs.getBoundingClientRect().height) add("C12", "page does not reserve the floating Save's height (" + ph + "px < " + Math.round(fs.getBoundingClientRect().height) + "px)", fs); }
    // C5 / N2 every form is a Panel: each field sits in a Panel (or a sheet/dialog)
    all.filter((el) => el.matches('input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]), select, textarea') && !excluded(el)).forEach((el) => { if (!el.closest('[data-layer="panel"], [data-formcard], [role="dialog"], [data-layer="theme"][data-form="theme"]')) add("C5", "field not inside a Panel", el); });   // data-form="theme": the two theme-box forms §7 names (Session Quality C5, Help Me with What to Eat)
    // I5 every note pill is a note box (anything in the note colour that is not a theme box)
    all.filter((el) => bg(getComputedStyle(el)) === NOTE && !el.matches('[data-layer="theme"], [data-box="note"]') && !excluded(el)).forEach((el) => add("I5", "note-coloured pill is not a note box (data-box=note, 📋)", el));
    // I2 no yellow / amber / cream background anywhere (computed, every element, any size)
    all.filter((el) => !excluded(el)).forEach((el) => { const c = bg(getComputedStyle(el)); if (!opaque(c)) return; const x = hsl(c); if (x && x[1] > 30 && x[2] > 45 && x[0] >= 25 && x[0] <= 65) add("I2", "yellow/amber background " + c, el); });
    // T2 heading tiers: a Section's / Panel's own title (its first bold text) and every real heading
    const TIERS = { page: [22, 800], section: [18, 800], panel: [16, 700], group: [13, 700] };
    const tierOf = (cs) => { const f = Math.round(parseFloat(cs.fontSize)), w = +cs.fontWeight; return Object.keys(TIERS).find((k) => TIERS[k][0] === f && TIERS[k][1] === w && (k !== "group" || cs.color === C("#475569"))); };
    const OK = { section: ["page", "section", "group"], panel: ["panel", "group"] };
    all.filter((el) => el.matches('[data-layer="section"], [data-layer="panel"], [data-formcard]')).forEach((box) => {
      const kind = box.getAttribute("data-layer") || "panel";
      const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, { acceptNode: (n) => { const pe = n.parentElement; if (!n.textContent.trim() || !pe || !vis(pe)) return NodeFilter.FILTER_SKIP;
        if (pe.closest("button, label, select, textarea, svg, [data-box], [data-variant], [role=status], summary") || pe.closest("[data-layer], [data-formcard]") !== box) return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; } });
      const t = w.nextNode(); if (!t) return; const h = t.parentElement.closest("div, span, b, strong, h1, h2, h3, h4, h5, p") || t.parentElement; const cs = getComputedStyle(h);
      if (+cs.fontWeight < 600 && !h.matches("h1,h2,h3,h4,h5,[role=heading]")) return;   // no title: starts with body text
      const tr = tierOf(cs); if (!tr || !OK[kind].includes(tr)) add("T2", kind + " title " + Math.round(parseFloat(cs.fontSize)) + "/" + cs.fontWeight + " " + cs.color + ", should be " + OK[kind].map((k) => TIERS[k].join("/")).join(" or ") + (window.__UI_STYLE ? " {" + (h.getAttribute("style") || "").slice(0, 140) + "}" : ""), h); });
    all.filter((el) => el.matches("h1,h2,h3,h4,[role=heading]") && !excluded(el)).forEach((h) => { if (!tierOf(getComputedStyle(h))) add("T2", "heading not on a tier (22/800, 18/800, 16/700, 13/700 #475569)", h); });

    // T1 Title Case short labels
    all.filter((el) => el.children.length === 0 && !el.closest("button, [data-variant]") && /^(My [a-z]|Session quality)/.test((el.textContent || "").trim()) && (el.textContent || "").trim().length < 40).forEach((el) => add("T1", "label not in Title Case", el));
    // B16 no electric blue in a title/header row
    all.filter((el) => el.matches("h1,h2,h3,h4")).forEach((h) => { const row = h.parentElement; if (!row || getComputedStyle(row).display !== "flex") return;
      Array.from(row.children).forEach((c) => { if (c !== h && c.matches('[data-variant="ai"], [data-variant="primary"]')) add("B16", "electric-blue button in a header row", c); }); });
    // T3 actions are buttons, not links
    all.filter((el) => el.matches("a:not([href]), [role=link]:not(a)")).forEach((el) => add("T3", "an action styled as a link", el));
    tmp.remove();
    return out;
  }, { DOC, T: themed(theme) });
}
