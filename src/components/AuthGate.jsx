import { useEffect, useRef, useState } from "react";
import firebase, { auth, DATA_ROOT } from "../lib/firebase.js";
import LoadingScreen from "./LoadingScreen.jsx";
import AppLockGate from "./AppLockGate.jsx";
import { isNative, nativeGoogleSignIn, nativeSignIn, nativeSignOut, signInDetails } from "../lib/native.js";
import LookAroundBar from "./LookAroundBar.jsx";
import { maskEmail } from "../lib/tracker.js";
import { lookAroundAvailable, startLookAround, stopLookAround } from "../lib/lookAround.js";
import { accountsOn, prepareAccount, sendEmailLink, completeEmailLink, appleSignIn, nativeEmailLinkOn, sendNativeEmailLink, completePastedLink, savedLinkEmail, linkSent, linkFacts } from "../lib/accounts.js";

// v2.6.0: nothing reads or writes the database until a Google account is signed in and has access.
const btn = { marginTop: 16, padding: "12px 20px", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer", background: "#1e3a5f", color: "#fff" };
const isDenied = (e) => /permission[_ ]denied/i.test(String((e && (e.code || e.message)) || e));

export function signOut() { nativeSignOut(); return auth.signOut(); }

export default function AuthGate({ children }) {
  const [s, setS] = useState({ phase: "checking" }); // checking | signedOut | ok | denied | error
  const [msg, setMsg] = useState("");
  const [details, setDetails] = useState(null);   // v2.103.1 (P1 [16]): the native sign-in Details

  useEffect(() => {   // v2.75.0: the header's "Sign in / Sign up" (Look around) does what the bar's button does
    const on = () => { stopLookAround(); setS({ phase: "signedOut" }); };
    window.addEventListener("lc-lookaround-signin", on);
    return () => window.removeEventListener("lc-lookaround-signin", on);
  }, []);

  useEffect(() => {
    auth.getRedirectResult().catch((e) => setMsg("Sign-in didn't work: " + (e.message || e)));
    /* v2.25.0: coming back from an email sign-in link */
    if (accountsOn()) completeEmailLink(async () => window.prompt("Which email address did you use?")).catch((e) => setMsg("That sign-in link didn't work: " + (e.message || e)));
    return auth.onAuthStateChanged(async (user) => {
      if (!user) { setS({ phase: "signedOut" }); return; }
      setS({ phase: "checking" });
      var acc = { individual: false };
      try { acc = await prepareAccount(user); } catch (e) { /* stays on the shared data rules */ }
      try {
        await firebase.database().ref(DATA_ROOT).limitToFirst(1).once("value"); // access probe
        setS({ phase: "ok", user, individual: acc.individual });
      } catch (e) {
        setS(isDenied(e) ? { phase: "denied", user, individual: acc.individual } : { phase: "error", user, error: String(e.message || e) });
      }
    });
  }, []);

  const signIn = async (style) => {
    setMsg(""); setDetails(null);
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      if (nativeSignIn()) {   // v2.21.0: Android app — native Google account picker
        try { await nativeGoogleSignIn(firebase, auth, style); }
        catch (ne) { setMsg("Sign-in didn't work: " + (ne.message || ne)); setDetails(await signInDetails(ne)); }
        return;
      }
      await auth.signInWithPopup(provider);
    } catch (e) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment", "auth/web-storage-unsupported"].includes(e.code)) {
        await auth.signInWithRedirect(provider); // fallback for installed apps that block popups
      } else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") {
        setMsg("Sign-in didn't work: " + (e.message || e));
      }
    }
  };

  if (s.phase === "ok") return <AppLockGate user={s.user}>{children}</AppLockGate>;
  if (s.phase === "look") return (<>{children}<div style={{ height: 56 }} aria-hidden="true" /><LookAroundBar onSignIn={function() { stopLookAround(); setS({ phase: "signedOut" }); }} /></>);   // v2.74.0 (D)   // v2.33.0: app lock (flag useAppLock)
  if (s.phase === "checking") return <LoadingScreen />;
  const logo = <img src={import.meta.env.BASE_URL + "brand/app-logo-640.webp"} alt="Lifecare Companion" width="220" height="220" />;
  if (s.phase === "signedOut") return (
    <div className="boot" data-testid="sign-in">
      {logo}
      <p>Sign in to use Lifecare Companion™</p>
      <button style={btn} onClick={function() { signIn(); }}>{accountsOn() ? "Continue with Google" : "Sign in with Google"}</button>
      {accountsOn() && <MoreSignIn setMsg={setMsg} />}
      {lookAroundAvailable() && <button type="button" data-testid="look-around" style={{ ...btn, background: "#fff", color: "#1e3a5f", border: "1px solid #1e3a5f", marginTop: 10 }} onClick={function() { startLookAround(); setS({ phase: "look" }); }}>👀 Look around first</button>}
      {msg && <p role="alert" style={{ color: "#b91c1c" }}>{msg}</p>}
      {details && <SignInDetails rows={details} onTryOther={function() { signIn("bottom"); }} />}
      {nativeEmailLinkOn() && <NativeEmailLink />}
    </div>
  );
  return (
    <div className="boot" data-testid={s.phase === "denied" ? "access-denied" : "access-error"}>
      {logo}
      {/* v2.80.2 (F2): never a dead end — say which account is signed in (masked) and go straight back to the account
          picker. Personal accounts aren't switched on, so only the household's Google account opens the household data. */}
      <p role="alert" style={{ color: "#b91c1c", fontWeight: 700 }}>
        {s.phase === "denied" ? "This account isn't your household account." : "Couldn't reach your data: " + s.error}
      </p>
      {s.phase === "denied" && <p data-testid="denied-account" style={{ fontSize: 13, color: "#334155", margin: "0 0 4px" }}>Signed in as <strong>{maskEmail(s.user && s.user.email) || "another account"}</strong></p>}
      {s.phase === "denied" && <p style={{ fontSize: 12, color: "#475569", margin: "0 0 10px" }}>{s.individual ? "Personal accounts aren't switched on yet. " : ""}Sign in with the Google account your household uses for Lifecare.</p>}
      {s.phase === "error" && <button style={btn} onClick={() => window.location.reload()}>Try again</button>}
      {s.phase === "denied" ? <button data-testid="denied-switch" style={btn} onClick={signOut}>Use a different account</button>
        : <button style={{ ...btn, background: "#64748b" }} onClick={signOut}>Sign out</button>}
    </div>
  );
}

/* v2.25.0 (flag useAccounts): Email link and Apple, plus the desktop hint. */
function MoreSignIn({ setMsg }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const alt = { ...btn, background: "#fff", color: "#1e3a5f", border: "1px solid #1e3a5f", marginTop: 10 };
  if (sent) return <p data-testid="email-link-sent" role="status" style={{ maxWidth: 320 }}>Check your inbox: we sent a sign-in link to <b>{email}</b>. Open it on this device.</p>;
  return (<div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, maxWidth: 320, width: "100%" }}>
    <button style={alt} data-testid="apple-sign-in" onClick={() => appleSignIn().catch((e) => { if (!/cancel|closed/i.test(String(e.code || e.message))) setMsg("Apple sign-in didn't work: " + (e.message || e)); })}> Continue with Apple</button>
    {/* v2.29.0: an email sign-in link opens in the phone's browser, not in the app (no universal links without our own
        domain), so the app offers Google and Apple; the email link stays for the web app. */}
    {!isNative() && <form onSubmit={async (e) => { e.preventDefault(); setMsg(""); try { await sendEmailLink(email.trim()); setSent(true); } catch (er) { setMsg("Couldn't send the link: " + (er.message || er)); } }} style={{ display: "flex", gap: 6, width: "100%", marginTop: 10 }}>
      <input type="email" required aria-label="Your email address" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, minWidth: 0, padding: "10px 12px", fontSize: 15, borderRadius: 10, border: "1px solid #cbd5e1" }} />
      <button type="submit" data-testid="email-link-send" style={{ ...btn, marginTop: 0, padding: "10px 14px" }}>Email me a link</button>
    </form>}
    <p style={{ fontSize: 12, color: "#475569", marginTop: 8 }}>On a computer? If Google asks for your phone, choose <b>Try another way</b>.</p>
  </div>);
}

/* v2.103.1 (P1 [16] "Account reauth failed", Architect 3 Dec 22:50): after a native sign-in failure, a "Details" expander
   with what Google checks — the running app's package and signing SHA-1, the web client ID this build uses (masked), the
   flow tried and the error — so JC can screenshot it. Step 4: a button tries the plugin's other Google flow (the bottom
   sheet), with the account options explicit. Public identifiers only. */
function SignInDetails(props) {
  return (<details data-testid="signin-details" style={{ maxWidth: 340, width: "100%", textAlign: "left", fontSize: 12, color: "#334155", marginTop: 8 }}>
    <summary style={{ cursor: "pointer", fontWeight: 700, minHeight: 32 }}>Details</summary>
    <dl style={{ margin: "6px 0", display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 8, rowGap: 4 }}>
      {props.rows.map(function(r) { return [<dt key={r[0] + "t"} style={{ fontWeight: 700 }}>{r[0]}</dt>, <dd key={r[0] + "d"} data-testid={"signin-detail-" + r[0].toLowerCase().replace(/[^a-z0-9]+/g, "-")} style={{ margin: 0, wordBreak: "break-all" }}>{r[1]}</dd>]; })}
    </dl>
    <button type="button" data-testid="signin-try-bottom" onClick={props.onTryOther} style={{ minHeight: 44, padding: "8px 12px", borderRadius: 8, border: "1px solid #1e3a5f", background: "#fff", color: "#1e3a5f", fontWeight: 700, cursor: "pointer" }}>Try the other Google sign-in</button>
  </details>);
}

/* v2.108.1 (P1, Architect 7 Dec 22:50): every failure shows here, under the button, with Details; a sign-in with no answer
   times out; the paste step survives an app restart. */
/* v2.104.0 (S2, Architect 7 Dec 14:50): in the phone app, sign in with an emailed link when Google sign-in can't work
   there. Step 1: email address → "Email me a sign-in link". Step 2: copy the link from the email (press and hold it →
   Copy link) and paste it here → Sign in. The same address as the Google account opens the same account. */
function NativeEmailLink() {
  const [email, setEmail] = useState(savedLinkEmail());
  const [sent, setSent] = useState(!!linkSent());   // v2.108.1 (P1): survives Android restarting the app while in the mail app
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState("");             // "" | "send" | "signin"
  const [err, setErr] = useState(null);             // v2.108.1 (P1): { text, rows } — shown right under the button, never silent
  const [done, setDone] = useState(false);
  const errRef = useRef(null);
  const linkRef = useRef(null);
  const tapTimer = useRef(null);
  const running = useRef(false);
  const [tap, setTap] = useState("");               // v2.108.2 (P1): "Tap received" — proof the tap reached the code
  async function signInNow(via) {
    clearTimeout(tapTimer.current);
    if (running.current) return;
    running.current = true;
    const pasted = (linkRef.current && linkRef.current.value) || link;   // the box itself, not only the app's copy
    setTap("Tap received (" + via + ", " + new Date().toLocaleTimeString() + ")");
    setErr(null); setBusy("signin");
    try { await completePastedLink(email.trim(), pasted); setDone(true); }
    catch (er) { fail("Sign-in didn't work", er, pasted); }
    finally { setBusy(""); running.current = false; }
  }
  useEffect(() => { if (err && errRef.current && errRef.current.scrollIntoView) errRef.current.scrollIntoView({ block: "center" }); }, [err]);
  const box = { flex: 1, minWidth: 0, padding: "10px 12px", fontSize: 16, borderRadius: 10, border: "1px solid #cbd5e1" };
  const go = { ...btn, marginTop: 0, padding: "10px 14px" };
  const fail = (what, er, pasted) => {
    const code = String((er && er.code) || "");
    const text = code === "auth/invalid-action-code" || code === "auth/expired-action-code"
      ? "Sign-in didn't work: this link has already been used or is out of date. Use the link in the newest email (or tap Send again and use that one)."
      : code === "not-a-sign-in-link" || code === "empty" ? er.message
      : what + ": " + ((er && er.message) || er);
    let rows; try { rows = linkFacts(email.trim(), pasted != null ? pasted : link, er); } catch (fe) { rows = [["Error code", String((er && er.code) || "—")], ["Error", String((er && er.message) || er)], ["Details error", String(fe && fe.message || fe)]]; }
    setErr({ text: text, rows: rows });
  };
  return (<section data-testid="native-email-link" aria-label="Sign in with an email link" style={{ maxWidth: 340, width: "100%", marginTop: 16, paddingTop: 12, borderTop: "1px solid #cbd5e1", textAlign: "left" }}>
    <b style={{ display: "block", fontSize: 14, color: "#0f172a", marginBottom: 6 }}>Can't use Google here? Sign in with an email link</b>
    <form onSubmit={async (e) => { e.preventDefault(); setErr(null); setBusy("send"); try { await sendNativeEmailLink(email.trim()); setSent(true); setLink(""); if (linkRef.current) linkRef.current.value = ""; } catch (er) { fail("Couldn't send the link", er); } setBusy(""); }} style={{ display: "flex", gap: 6 }}>
      <input type="email" required aria-label="Your email address" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} style={box} />
      <button type="submit" data-testid="native-link-send" disabled={!!busy} style={go}>{busy === "send" ? "Sending…" : sent ? "Send again" : "Email me a link"}</button>
    </form>
    {sent && <div data-testid="native-link-step2" style={{ marginTop: 10 }}>
      <p role="status" style={{ fontSize: 13, color: "#334155", margin: "0 0 6px" }}>We sent a link to <b>{email.trim()}</b>. In the email, <b>press and hold</b> the sign-in link, choose <b>Copy link</b>, then paste it here. (Tapping it opens the website instead.) Each new email makes the earlier links stop working, so use only the newest one.</p>
      {/* v2.108.2 (P1, Architect 8 Dec 08:55): the button is never disabled before a tap (a paste the app didn't register
          left it disabled and the tap did nothing); the box is uncontrolled (a re-render can't wipe a paste the app didn't
          register) and its text is read at the tap; every tap shows "Tap received". */}
      <form onSubmit={(e) => { e.preventDefault(); signInNow("enter"); }} style={{ display: "flex", gap: 6 }}>
        <input ref={linkRef} aria-label="Paste the sign-in link" placeholder="Paste the link here" defaultValue="" onChange={(e) => setLink(e.target.value)} style={box} />
        <button type="button" data-testid="native-link-signin" aria-busy={busy === "signin"} onPointerDown={() => { setTap("Tap received…"); clearTimeout(tapTimer.current); tapTimer.current = setTimeout(() => signInNow("touch"), 900); }} onClick={() => { clearTimeout(tapTimer.current); signInNow("click"); }} style={go}>{busy === "signin" ? "Signing in…" : "Sign in"}</button>
      </form>
      {tap && <p data-testid="native-link-tap" role="status" style={{ fontSize: 11, color: "#475569", margin: "4px 0 0" }}>{tap}</p>}
    </div>}
    {done && !err && <p data-testid="native-link-ok" role="status" style={{ fontSize: 13, color: "#166534", fontWeight: 700, margin: "8px 0 0" }}>Signed in. Opening your data…</p>}
    {err && <div ref={errRef} style={{ marginTop: 8 }}>
      <p data-testid="native-link-error" role="alert" style={{ color: "#b91c1c", fontSize: 13, fontWeight: 600, margin: 0 }}>{err.text}</p>
      <details data-testid="native-link-details" style={{ fontSize: 12, color: "#334155", marginTop: 6 }}>
        <summary style={{ cursor: "pointer", fontWeight: 700, minHeight: 32 }}>Details</summary>
        <dl style={{ margin: "6px 0", display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 8, rowGap: 4 }}>
          {err.rows.map(function(r) { return [<dt key={r[0] + "t"} style={{ fontWeight: 700 }}>{r[0]}</dt>, <dd key={r[0] + "d"} data-testid={"link-detail-" + r[0].toLowerCase().replace(/[^a-z0-9]+/g, "-")} style={{ margin: 0, wordBreak: "break-all" }}>{r[1]}</dd>]; })}
        </dl>
      </details>
    </div>}
  </section>);
}
