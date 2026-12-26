import { useEffect, useRef, useState } from "react";
import Button from "./Button.jsx";
import { APP_VERSION } from "../constants/version.js";
import { appInfo, listenAppLinks } from "../lib/native.js";
import { appLinkFor } from "../lib/appLink.js";
import { sendNativeEmailLink, completePastedLink, savedLinkEmail, linkSent, linkFacts, accountsOn, HOUSEHOLD_EMAIL_HINT } from "../lib/accounts.js";
import { box } from "../constants/ui.js";   // Z7 UI_BASELINE layers/boxes

/* v2.109.0 (Architect 8 Dec 09:40, SIGN-IN REDESIGN — pilot standard): the phone app's sign-in screen.
   A1 no Google here (Play's quantum-ready signing key isn't accepted by Google Sign-In; the website keeps Google).
   A2 "Sign in or create your account": a large email field, ONE button "Email me a sign-in link" → "Check your email…"
      with Resend (cooldown) and "Use a different email"; "👀 Look around first"; the app version at the bottom.
      "Paste link instead" is only a small fallback (the v2.108.x paste box, with "Tap received").
   A3 tapping the email's link OPENS THE APP (Android App Links) and signs in here; opened on another phone → "Open this
      link on the phone where you asked for it" (or type the email used).
   A4 the signed-out landing (app start, after Sign out);  A5 Look around always shown here.
   Every failure shows a red message with Details (as v2.108.1/2) — never silent. */
const navy = "#1e3a5f";
const primary = { width: "100%", minHeight: 52, padding: "14px 18px", border: "none", borderRadius: 12, fontSize: 17, fontWeight: 700, cursor: "pointer", background: navy, color: "#fff" };
const secondary = { minHeight: 44, padding: "10px 14px", borderRadius: 10, border: "1px solid " + navy, background: "#fff", color: navy, fontSize: 15, fontWeight: 700, cursor: "pointer" };
const textBtn = { minHeight: 44, padding: "8px 6px", border: "none", background: "none", color: navy, fontSize: 14, fontWeight: 600, textDecoration: "underline", cursor: "pointer" };
const field = { width: "100%", boxSizing: "border-box", minHeight: 52, padding: "12px 14px", fontSize: 17, borderRadius: 12, border: "1px solid #94a3b8", background: "#fff", color: "#0f172a" };
const DEV_HOSTS = import.meta.env.DEV ? ["127.0.0.1:9099"] : [];   // the local auth emulator's links (dev server and tests only)
const USED = "lc_link_used";
const usedCodes = new Set((function() { try { return JSON.parse(localStorage.getItem(USED) || "[]"); } catch (e) { return []; } })());
const codeOf = (l) => { try { return new URL(l).searchParams.get("oobCode") || l; } catch (e) { return l; } };
function markUsed(l) { usedCodes.add(codeOf(l)); try { localStorage.setItem(USED, JSON.stringify(Array.from(usedCodes).slice(-10))); } catch (e) { /* ignore */ } }
function cooldownS() { return (typeof window !== "undefined" && window.__lcResendCooldownS) || 60; }
function leftOf(sent) { return sent && sent.at ? Math.max(0, Math.ceil(cooldownS() - (Date.now() - sent.at) / 1000)) : 0; }

export default function NativeSignIn({ onLookAround }) {
  const [email, setEmail] = useState(savedLinkEmail());
  const [view, setView] = useState(linkSent() ? "sent" : "ask");   // ask | sent | paste | other
  const [busy, setBusy] = useState("");                           // "" | "send" | "signin"
  const [err, setErr] = useState(null);                           // { text, rows }
  const [left, setLeft] = useState(leftOf(linkSent()));
  const [version, setVersion] = useState(APP_VERSION);
  const [pending, setPending] = useState("");                     // a link opened on a phone that didn't ask for it
  const [other, setOther] = useState("");
  const [tap, setTap] = useState("");
  const errRef = useRef(null), pasteRef = useRef(null), tapTimer = useRef(null), running = useRef(false);

  useEffect(() => { appInfo().then((i) => { if (i && i.versionCode != null) setVersion(APP_VERSION + " (" + i.versionCode + ")"); }).catch(() => {}); }, []);
  useEffect(() => { if (left <= 0) return undefined; const t = setTimeout(() => setLeft(leftOf(linkSent())), 1000); return () => clearTimeout(t); }, [left]);
  useEffect(() => { if (err && errRef.current && errRef.current.scrollIntoView) errRef.current.scrollIntoView({ block: "center" }); }, [err]);

  function fail(what, er, pasted, how) {
    const code = String((er && er.code) || "");
    const text = code === "auth/invalid-action-code" || code === "auth/expired-action-code"
      ? "Sign-in didn't work: this link has already been used or is out of date. Use the link in the newest email (or tap Resend and use that one)."
      : code === "not-a-sign-in-link" || code === "empty" ? er.message
      : what + ": " + ((er && er.message) || er);
    let rows; try { rows = linkFacts(email.trim(), pasted || "", er); } catch (fe) { rows = [["Error code", String(code || "—")], ["Error", String((er && er.message) || er)], ["Details error", String((fe && fe.message) || fe)]]; }
    if (how) rows = rows.map((r) => r[0] === "Tap received" ? ["Opened from", how] : r);
    setErr({ text: text, rows: rows });
  }
  async function finish(addr, link, how) {
    if (running.current) return;
    running.current = true; setErr(null); setBusy("signin");
    try { await completePastedLink(addr, link); markUsed(link); }
    catch (er) { fail("Sign-in didn't work", er, link, how); }
    finally { setBusy(""); running.current = false; }
  }
  // A3: the email's link opened the app (or started it)
  useEffect(() => listenAppLinks(function(url) {
    const link = appLinkFor(url, DEV_HOSTS); if (!link || usedCodes.has(codeOf(link))) return;
    const addr = savedLinkEmail();
    if (!addr) { setPending(link); setView("other"); setErr(null); return; }
    setEmail(addr); finish(addr, link, "the email link");
  }), []);   // eslint-disable-line react-hooks/exhaustive-deps -- registered once; finish() reads only its arguments and refs

  async function send(e) {
    if (e) e.preventDefault();
    const addr = email.trim();
    if (!addr) { setErr({ text: "Enter your email address first.", rows: [["Error code", "empty-email"]] }); return; }
    setErr(null); setBusy("send");
    try { await sendNativeEmailLink(addr); setView((v) => v === "ask" ? "sent" : v); setLeft(leftOf(linkSent())); }
    catch (er) { fail("Couldn't send the link", er); }
    setBusy("");
  }
  function pasteNow(via) {
    clearTimeout(tapTimer.current);
    const pasted = (pasteRef.current && pasteRef.current.value) || "";
    setTap("Tap received (" + via + ", " + new Date().toLocaleTimeString() + ")");
    finish(email.trim(), pasted, null);
  }

  return (<div className="boot" data-testid="sign-in">
    <section data-testid="native-sign-in" aria-labelledby="native-sign-in-h" style={{ width: "100%", maxWidth: 360, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "0 16px", boxSizing: "border-box" }}>
      <img src={import.meta.env.BASE_URL + "brand/app-logo-640.webp"} alt="Lifecare Companion" width="160" height="160" />
      <h1 id="native-sign-in-h" style={{ fontSize: 22, lineHeight: 1.25, color: navy, margin: "4px 0 4px", textAlign: "center" }}>Sign in or create your account</h1>
      {/* v2.125.0 (H4, Architect 11 Dec 23:15): while there is only the household account, say which email to use */}
      {!accountsOn() && <p data-testid="household-email-hint" style={{ margin: 0, fontSize: 15, color: "#334155", textAlign: "center" }}>{HOUSEHOLD_EMAIL_HINT}</p>}

      {view === "ask" && <form onSubmit={send} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
        <label htmlFor="native-email" style={{ fontSize: 15, fontWeight: 600, color: "#334155" }}>Enter your email address</label>
        <input id="native-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} style={field} />
        <Button variant="primary" type="submit" disabled={busy === "send"} style={primary}>{busy === "send" ? "Sending…" : "Email me a sign-in link"}</Button>
      </form>}

      {view === "sent" && <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
        <p data-testid="native-sent" role="status" style={{ margin: 0, padding: 14, borderRadius: 12, background: "#ecfdf5", border: "1px solid #86efac", color: "#14532d", fontSize: 16, lineHeight: 1.45 }}>
          ✉️ Check your email: we've sent a link to <b>{email.trim()}</b>. Tap it on this phone to sign in.
        </p>
        <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>Only the newest email's link works. Not there? Check spam or junk.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="primary" type="button" disabled={left > 0 || busy === "send"} onClick={() => send()} style={{ ...secondary, flex: 1, opacity: left > 0 ? 0.6 : 1 }}>{busy === "send" ? "Sending…" : left > 0 ? "Resend in " + left + " s" : "Resend"}</Button>
          <Button variant="secondary" type="button" onClick={() => { setEmail(""); setView("ask"); setErr(null); }} style={{ ...secondary, flex: 1 }}>Use a different email</Button>
        </div>
        {busy === "signin" && <p role="status" style={{ margin: 0, fontWeight: 700, color: navy }}>Signing you in…</p>}
      </div>}

      {view === "other" && <form data-testid="native-other-device" onSubmit={(e) => { e.preventDefault(); finish(other.trim(), pending, "the email link (another phone)"); }} style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
        <p role="status" data-box="info" style={box("info", { margin: 0, padding: 14, borderRadius: 12, background: "#fff7ed", border: "1px solid #fdba74", color: "#7c2d12", fontSize: 15, lineHeight: 1.45 })}>Open this link on the phone where you asked for it. Or, to sign in here, type the email address you used:</p>
        <label htmlFor="native-other-email" style={{ fontSize: 15, fontWeight: 600, color: "#334155" }}>The email address you used</label>
        <input id="native-other-email" type="email" inputMode="email" autoCapitalize="none" value={other} onChange={(e) => setOther(e.target.value)} style={field} />
        <Button variant="primary" type="submit" disabled={busy === "signin"} style={primary}>{busy === "signin" ? "Signing in…" : "Sign in"}</Button>
      </form>}

      {view === "paste" && <div data-testid="native-email-link" style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
        <p style={{ margin: 0, fontSize: 14, color: "#334155" }}>In the email, <b>press and hold</b> the sign-in link, choose <b>Copy link</b>, then paste it here.</p>
        {!email.trim() && <><label htmlFor="native-paste-email" style={{ fontSize: 14, fontWeight: 600 }}>Enter your email address</label>
          <input id="native-paste-email" type="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} style={field} /></>}
        <form onSubmit={(e) => { e.preventDefault(); pasteNow("enter"); }} style={{ display: "flex", gap: 6 }}>
          <input ref={pasteRef} aria-label="Paste the sign-in link" placeholder="Paste the link here" defaultValue="" style={{ ...field, flex: 1, minWidth: 0 }} />
          <Button variant="primary" type="button" data-testid="native-link-signin" aria-busy={busy === "signin"} onPointerDown={() => { setTap("Tap received…"); clearTimeout(tapTimer.current); tapTimer.current = setTimeout(() => pasteNow("touch"), 900); }} onClick={() => pasteNow("click")} style={{ ...primary, width: "auto" }}>{busy === "signin" ? "Signing in…" : "Sign in"}</Button>
        </form>
        {tap && <p data-testid="native-link-tap" role="status" style={{ fontSize: 11, color: "#475569", margin: 0 }}>{tap}</p>}
        <Button variant="secondary" type="button" onClick={() => { setView(linkSent() ? "sent" : "ask"); setErr(null); }} style={{ ...textBtn, alignSelf: "flex-start" }}>Back</Button>
      </div>}

      {err && <div ref={errRef} style={{ width: "100%" }}>
        <p data-testid="native-link-error" role="alert" style={{ color: "#b91c1c", fontSize: 14, fontWeight: 600, margin: 0 }}>{err.text}</p>
        <details data-testid="native-link-details" style={{ fontSize: 12, color: "#334155", marginTop: 6 }}>
          <summary style={{ cursor: "pointer", fontWeight: 700, minHeight: 32 }}>Details</summary>
          <dl style={{ margin: "6px 0", display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 8, rowGap: 4 }}>
            {err.rows.map(function(r) { return [<dt key={r[0] + "t"} style={{ fontWeight: 700 }}>{r[0]}</dt>, <dd key={r[0] + "d"} data-testid={"link-detail-" + r[0].toLowerCase().replace(/[^a-z0-9]+/g, "-")} style={{ margin: 0, wordBreak: "break-all" }}>{r[1]}</dd>]; })}
          </dl>
        </details>
      </div>}

      {view !== "paste" && <Button variant="secondary" type="button" onClick={() => { setView("paste"); setErr(null); }} style={{ ...textBtn, fontSize: 13, color: "#475569", minHeight: 36 }}>Paste link instead</Button>}
      <Button variant="primary" type="button" onClick={onLookAround} style={{ ...secondary, width: "100%", marginTop: 4 }}>👀 Look around first</Button>
      <p data-testid="native-version" style={{ margin: "12px 0 0", fontSize: 12, color: "#64748b" }}>{version}</p>
    </section>
  </div>);
}
