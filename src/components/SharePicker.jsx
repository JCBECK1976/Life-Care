import { personalLimits } from "../lib/goals.js";   // v2.89.0 (H1)
import React from "react";
import Button from "./Button.jsx";
import PersonTabs from "./PersonTabs.jsx";
import { bodyPhotosOn } from "../lib/platform.js";
import { planAllows } from "../lib/myPlan.js";

import { eatCategoryFor } from "../lib/eatShare.js";
import SnapEatForm from "./SnapEatForm.jsx";
import PhotoPick from "./PhotoPick.jsx";
import { FoodCheckForm, HealthForm, BodyStatsForm, HelpEatForm } from "./BoxForms.jsx";

// v2.11.0 F8 "Share to Lifecare Companion" (Android). The service worker keeps images shared from another app in
// Cache Storage ("lc-share"). This picker appears once the user is signed in (so nothing is lost while signing in),
// asks "What is this?" and hands the image(s) to the EXISTING upload for that kind, by setting the files on that
// upload's file input. The images are deleted from the device as soon as an upload has taken them.
export var SHARE_CACHE = "lc-share";

export async function readSharedFiles() {
  if (typeof caches === "undefined") return [];
  var cache = await caches.open(SHARE_CACHE); var keys = await cache.keys(); var out = [];
  for (var i = 0; i < keys.length; i++) {
    var r = await cache.match(keys[i]); if (!r) continue;
    var b = await r.blob();
    out.push(new File([b], decodeURIComponent(r.headers.get("X-Name") || "shared.jpg"), { type: b.type || r.headers.get("Content-Type") || "image/jpeg" }));
  }
  return out;
}
export async function clearShared() { if (typeof caches !== "undefined") await caches.delete(SHARE_CACHE); }

async function handTo(kind, files) {
  for (var i = 0; i < 50; i++) {
    var el = document.querySelector('input[type="file"][data-share="' + kind + '"]');
    if (el) {
      var dt = new DataTransfer();
      (el.multiple ? files : files.slice(0, 1)).forEach(function(f) { dt.items.add(f); });
      el.files = dt.files;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    await new Promise(function(res) { setTimeout(res, 100); });
  }
  return false;
}

var KINDS = [
  /* v2.62.0 (30 Nov B1): ONE list for share-in and Home Snap; Home Snap shows only the options with a Snap feature (snapCapable).
     "Add to today's eating" (snapCapable) is drawn separately below because its form opens inside this overlay.
     v2.78.0 (Architect 1 Dec 12:10, E3): + Body stats and Health in Home Snap, both inside the box. */
  { k: "food", label: "🍽 Food Checker", hint: "checked here, then add it to a list", snapCapable: true, inBox: true },
  { k: "help", label: "🍽 Help me with what to eat", hint: "a menu, buffet or shelf — your Companion picks the best option", snapCapable: true, inBox: true },   // v2.72.0
  { k: "body", label: "⚖️ Body stats (weight)", hint: "a scale or a screenshot from your scales app — read here, you confirm", snapCapable: true, inBox: true },   // v2.78.0
  { k: "health", label: "❤️ Health", hint: "medicines, blood tests, readings or a letter — read here, you confirm", snapCapable: true, inBox: true },   // v2.70.0 (B3), v2.78.0
  { k: "progress", label: "📸 Progress photo", hint: "body balance check (analysed, never stored)", bodyPhotos: true, snapCapable: false },   // v2.37.2: hidden with Body Balance
];

export default function SharePicker(props) {
  var _f = React.useState(null); var files = _f[0]; var setFiles = _f[1];
  var _m = React.useState(""); var msg = _m[0]; var setMsg = _m[1];
  // v2.16.4: whose upload is it? Defaults to the current person (same toggle style as the Log form).
  var _p = React.useState(null); var who = _p[0] || props.activeKey; var setWho = _p[1];
  var _e = React.useState(false); var eatOpen = _e[0]; var setEatOpen = _e[1];
  var _s = React.useState("share"); var source = _s[0]; var setSource = _s[1];   // "share" (another app) | "home" (Home's Snap tile)
  var _x = React.useState(""); var formOpen = _x[0]; var setFormOpen = _x[1];   // v2.70.0: "food" | "health" open inside the box
  var _k = React.useState(false); var picking = _k[0]; var setPicking = _k[1];   // v2.65.0: Home Snap opens HERE first (Take / Choose)
  var _t = React.useState(""); var dest = _t[0]; var setDest = _t[1];   // v2.79.0 (E4): "body" | "health:<tab>" — opened from that page, straight to its form
  var _c = React.useState(function() { return eatCategoryFor(new Date()); }); var eatCat = _c[0]; var setEatCat = _c[1];
  React.useEffect(function() {
    var read = function() { readSharedFiles().then(function(f) { if (f.length) setFiles(f); }).catch(function() {}); };
    read(); window.addEventListener("lc-shared", read);   // v2.44.0: Android hands an image over (lib/nativeShare.js)
    var wit = function(e) { var d = e.detail || {}; setSource(d.source || "home"); setEatOpen(!!d.eat); setWho(null); setMsg(""); setDest(d.dest || ""); setFormOpen(d.dest ? String(d.dest).split(":")[0] : ""); setPicking(!!d.pick); setFiles(d.files || null); };   // v2.62.0: Home Snap opens this overlay
    window.addEventListener("lc-whatisthis", wit);
    return function() { window.removeEventListener("lc-shared", read); window.removeEventListener("lc-whatisthis", wit); };
  }, [setFiles, setEatOpen, setSource, setWho, setPicking, setFormOpen, setMsg, setDest]);
  if (!files && !picking) return null;
  var tidyUrl = function() { if (/[?&]share=1/.test(window.location.search)) window.history.replaceState(null, "", window.location.pathname); };
  var choose = async function(kind) {
    if (props.setPerson && who && who !== props.activeKey) props.setPerson(who);
    props.go(kind);
    var ok = await handTo(kind, files);
    if (ok) { await clearShared(); setFiles(null); tidyUrl(); }
    else setMsg("Couldn't open that upload. The image is still kept on this phone; try again.");
  };
  var btn = { display: "block", width: "100%", textAlign: "left", padding: "10px 12px", marginBottom: 6, background: "#fff", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#0f172a", cursor: "pointer" };
  return (<div role="dialog" aria-modal="true" aria-label="What is this?" data-testid="share-picker" style={{ position: "fixed", inset: 0, zIndex: 120, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
    <div style={{ background: "#fff", width: "100%", maxWidth: 480, borderRadius: "16px 16px 0 0", padding: 16, boxSizing: "border-box" }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>What is this?</div>
      {!files ? (<div data-testid="wit-pick">
        <div style={{ fontSize: 11, color: "#475569", marginBottom: 12 }}>Take a photo, or choose one from your photos. It's only looked at, never stored.</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 8 }}><PhotoPick testPrefix="wit" onFile={function(f) { setPicking(false); setFiles([f]); }} /></div>
        <Button variant="close" type="button" data-testid="wit-cancel" onClick={function() { setPicking(false); setFiles(null); }} style={{ width: "100%", minHeight: 40, padding: 10, background: "#fff", border: "1px solid var(--lc-open-text, #2563eb)", borderRadius: 8, fontSize: 13, fontWeight: 700, color: "var(--lc-banner-text2, #1e3a8a)", cursor: "pointer", marginTop: 4 }}>✕ Close</Button>
      </div>) : (<>
      <div style={{ fontSize: 11, color: "#475569", marginBottom: 12 }}>{source !== "share" ? (dest ? "Your photo — it's only looked at, never stored." : "Your photo — choose what it is. It's only looked at, never stored.") : (files.length === 1 ? "1 image" : files.length + " images") + " shared with Lifecare Companion. It stays on this phone until you choose."}</div>
      {props.people && props.people.length > 1 && (<div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 4 }}>For</div>
        <div style={{ display: "flex", background: props.accentMid || "#1e3a5f", borderRadius: 6, padding: 2 }}>
          <PersonTabs testId="share-person-tabs" people={props.people} activeKey={who} rowStyle={{ gap: 0 }}
            tabStyle={{ padding: "5px 10px", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer" }}
            activeStyle={{ background: "#fff", color: "#0f172a" }} inactiveStyle={{ background: "transparent", color: "rgba(255,255,255,0.8)" }}
            onSelect={function(k) { setWho(k); }} />
        </div>
      </div>)}
      {!dest && planAllows("snap") && (!eatOpen ? <Button variant="select" on={false} data-testid="share-eat" onClick={function() { setEatOpen(true); }} style={btn}>🍴 Add to today's eating<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>a new row today, checked by your Companion</div></Button>
        : <SnapEatForm file={files[0]} who={who} cat={eatCat} setCat={setEatCat} limits={personalLimits(props.data && props.data[who])} addSnapToToday={props.addSnapToToday}
            onCancel={function() { setEatOpen(false); setFiles(null); tidyUrl(); }}
            onDone={async function(done) { if (source === "share") await clearShared(); setEatOpen(false); setFiles(null); tidyUrl(); if (props.goEat) props.goEat(done.who, done.slot, done.id); }} />)}
      {KINDS.filter(function(o) { return (!o.bodyPhotos || bodyPhotosOn()) && (source === "share" || o.snapCapable) && (!dest || o.k === formOpen); }).map(function(o) {
        var close = function() { setFormOpen(""); setFiles(null); tidyUrl(); };
        var done = async function(t) { if (source === "share") await clearShared(); close(); if (props.say) props.say("✓ " + t); };
        if (o.inBox && formOpen === o.k && o.k === "help") return <HelpEatForm key={o.k} file={files[0]} who={who} person={props.data && props.data[who]} addSnapToToday={props.addSnapToToday} onCancel={close}
          onEat={async function(d) { if (source === "share") await clearShared(); close(); if (props.goEat) props.goEat(d.who, d.slot, d.id); }} />;
        var goWho = function() { if (props.setPerson && who && who !== props.activeKey) props.setPerson(who); };
        if (o.inBox && formOpen === o.k && o.k === "body") return <BodyStatsForm key={o.k} file={files[0]} who={who} ai={planAllows("snap")} data={props.data} saveData={props.saveData} onCancel={close}
          onDone={async function(t, metric) { await done(t); goWho(); if (props.goBody) props.goBody(metric); }} />;   // v2.78.0 (E3)
        if (o.inBox && formOpen === o.k && o.k === "health") return <HealthForm key={o.k} file={files[0]} who={who} ai={planAllows("snap")} startKind={dest.indexOf("health:") === 0 ? dest.slice(7) : undefined} data={props.data} saveData={props.saveData} customBloodTests={props.customBloodTests} onCancel={close}
          onDone={async function(t, tab) { await done(t); goWho(); if (props.goHealth) props.goHealth(tab); }} />;   // v2.78.0 (E3)
        if (o.inBox && formOpen === o.k) return <FoodCheckForm key={o.k} file={files[0]} who={who} person={props.data && props.data[who]} addToList={props.addToList} addToShopping={props.addToShopping} onCancel={close} onDone={done} />;
        return <Button variant="select" on={false} key={o.k} data-testid={"wit-opt-" + o.k} onClick={function() { if (o.inBox) setFormOpen(o.k); else choose(o.k); }} style={btn}>{o.label}<div style={{ fontSize: 10, fontWeight: 400, color: "#475569" }}>{o.hint}</div></Button>; })}
      {msg && <div role="alert" style={{ fontSize: 11, color: "#991b1b", fontWeight: 600, margin: "4px 0 8px" }}>{msg}</div>}
      {source !== "share" ? <Button variant="close" type="button" data-testid="wit-cancel" onClick={function() { setEatOpen(false); setFiles(null); setDest(""); }} style={{ width: "100%", minHeight: 40, padding: 10, background: "#fff", border: "1px solid var(--lc-open-text, #2563eb)", borderRadius: 8, fontSize: 13, fontWeight: 700, color: "var(--lc-banner-text2, #1e3a8a)", cursor: "pointer", marginTop: 4 }}>✕ Close</Button> :
      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
        <Button variant="cancel" onClick={function() { setFiles(null); tidyUrl(); }} style={{ flex: 1, padding: 10, background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 12, fontWeight: 600, color: "#475569", cursor: "pointer" }}>Later (keep it)</Button>
        <Button variant="cancel" onClick={async function() { await clearShared(); setFiles(null); tidyUrl(); }} style={{ flex: 1, padding: 10, background: "#fff", border: "1px solid #fecaca", borderRadius: 8, fontSize: 12, fontWeight: 600, color: "#b91c1c", cursor: "pointer" }}>Discard</Button>
      </div>}
      </>)}
    </div>
  </div>);
}
