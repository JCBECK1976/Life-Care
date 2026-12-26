import { useEffect, useState } from "react";
import Button from "./Button.jsx";
import firebase, { auth, DATA_ROOT } from "../lib/firebase.js";
import LoadingScreen from "./LoadingScreen.jsx";
import AppLockGate from "./AppLockGate.jsx";
import { isNative, nativeGoogleSignIn, nativeSignIn, nativeSignOut, signInDetails } from "../lib/native.js";
import LookAroundBar from "./LookAroundBar.jsx";
import NativeSignIn from "./NativeSignIn.jsx";
import { maskEmail } from "../lib/tracker.js";
import { lookAroundAvailable, startLookAround, stopLookAround } from "../lib/lookAround.js";
import { openInAppLink } from "../lib/appLink.js";
import { accountsOn, HOUSEHOLD_EMAIL_HINT, prepareAccount, sendEmailLink, completeEmailLink, appleSignIn, nativeEmailLinkOn, setSignInMethod } from "../lib/accounts.js";

// v2.6.0: nothing reads or writes the database until a Google account is signed in and has access.
const btn = { marginTop: 16, padding: "12px 20px", border: "none", borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: "pointer", background: "#1e3a5f", color: "#fff" };
const isDenied = (e) => /permission[_ ]denied/i.test(String((e && (e.code || e.message)) || e));

export function signOut() { nativeSignOut(); setSignInMethod(""); return auth.signOut(); }

// v2.126.0 (H3): a sign-in link opened in a browser on an Android phone → "Open in the Lifecare app" (worked out once per load)
const OPEN_IN_APP = (function() { try { return isNative() ? null : openInAppLink(location.href, navigator.userAgent); } catch (e) { return null; } })();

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
    if (accountsOn() && !OPEN_IN_APP) completeEmailLink(async () => window.prompt("Which email address did you use?")).catch((e) => setMsg("That sign-in link didn't work: " + (e.message || e)));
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

  if (OPEN_IN_APP) return <OpenInApp href={OPEN_IN_APP} />;   // v2.126.0 (H3): never signs the website in from the phone's browser
  if (s.phase === "ok") return <AppLockGate user={s.user}>{children}</AppLockGate>;
  if (s.phase === "look") return (<>{children}<div style={{ height: 56 }} aria-hidden="true" /><LookAroundBar onSignIn={function() { stopLookAround(); setS({ phase: "signedOut" }); }} /></>);   // v2.74.0 (D)   // v2.33.0: app lock (flag useAppLock)
  if (s.phase === "checking") return <LoadingScreen />;
  const logo = <img src={import.meta.env.BASE_URL + "brand/app-logo-640.webp"} alt="Lifecare Companion" width="220" height="220" />;
  /* v2.109.0 (A1–A5, Architect 8 Dec 09:40): the phone app's own sign-in screen (email link, no Google) */
  if (s.phase === "signedOut" && nativeEmailLinkOn()) return <NativeSignIn onLookAround={function() { startLookAround(); setS({ phase: "look" }); }} />;
  if (s.phase === "signedOut") return (
    <div className="boot" data-testid="sign-in">
      {logo}
      <p>Sign in to use Lifecare Companion™</p>
      {!accountsOn() && <p data-testid="household-email-hint" style={{ margin: "14px 0 4px", fontSize: 14, color: "#334155", textAlign: "center" }}>{HOUSEHOLD_EMAIL_HINT}</p>}{/* v2.125.0 (H4); v2.151.1 (JC 21 Dec 07:12): a line space above, centred */}
      <Button variant="primary" style={btn} onClick={function() { signIn(); }}>{accountsOn() ? "Continue with Google" : "Sign in with Google"}</Button>
      {accountsOn() && <MoreSignIn setMsg={setMsg} />}
      {lookAroundAvailable() && <Button variant="primary" type="button" data-testid="look-around" style={{ ...btn, background: "#fff", color: "var(--lc-heading, #1e3a5f)", border: "1px solid var(--lc-outline, #1e3a5f)", marginTop: 10 }} onClick={function() { startLookAround(); setS({ phase: "look" }); }}>👀 Look around first</Button>}
      {msg && <p role="alert" style={{ color: "#b91c1c" }}>{msg}</p>}
      {details && <SignInDetails rows={details} onTryOther={function() { signIn("bottom"); }} />}
    </div>
  );
  return (
    <div className="boot" data-testid={s.phase === "denied" ? "access-denied" : "access-error"}>
      {logo}
      {/* v2.80.2 (F2): never a dead end — say which account is signed in (masked) and go straight back to the account
          picker. Personal accounts aren't switched on, so only the household's Google account opens the household data. */}
      <p role="alert" style={{ color: "#b91c1c", fontWeight: 700 }}>
        {s.phase === "denied" ? "This isn't the email your household uses for Lifecare." : "Couldn't reach your data: " + s.error}
      </p>
      {s.phase === "denied" && <p data-testid="denied-account" style={{ fontSize: 13, color: "#334155", margin: "0 0 4px" }}>Signed in as <strong>{maskEmail(s.user && s.user.email) || "another account"}</strong></p>}
      {/* v2.125.0 (H4, Architect 11 Dec 23:15): plain words, which email to use, ONE button to try again */}
      {s.phase === "denied" && <p style={{ fontSize: 14, color: "#334155", margin: "0 0 10px" }}>{s.individual ? "Personal accounts aren't switched on yet. " : ""}<span data-testid="household-email-hint">{HOUSEHOLD_EMAIL_HINT}</span></p>}
      {s.phase === "error" && <Button variant="secondary" style={btn} onClick={() => window.location.reload()}>Try again</Button>}
      {s.phase === "denied" ? <Button variant="secondary" data-testid="denied-switch" style={btn} onClick={signOut}>Try again</Button>
        : <Button variant="primary" style={{ ...btn, background: "#64748b" }} onClick={signOut}>Sign out</Button>}
    </div>
  );
}

/* v2.126.0 (H3, Architect 11 Dec 23:15): the sign-in link was opened in the phone's browser: one big button that opens it in
   the Lifecare app (Android intent link to the app's package; Play's page if the app isn't installed). */
function OpenInApp({ href }) {
  return (<div className="boot" data-testid="open-in-app">
    <img src={import.meta.env.BASE_URL + "brand/app-logo-640.webp"} alt="Lifecare Companion" width="160" height="160" />
    <p style={{ fontSize: 17, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", margin: "8px 0 4px", textAlign: "center" }}>This sign-in link is for the Lifecare app</p>
    <a href={href} style={{ ...btn, display: "block", width: "100%", maxWidth: 320, boxSizing: "border-box", minHeight: 56, padding: "16px 20px", fontSize: 18, textAlign: "center", textDecoration: "none" }}>Open in the Lifecare app</a>
    <p style={{ fontSize: 13, color: "#475569", maxWidth: 320, textAlign: "center" }}>It opens the app on this phone and signs you in there.</p>
  </div>);
}

/* v2.25.0 (flag useAccounts): Email link and Apple, plus the desktop hint. */
function MoreSignIn({ setMsg }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const alt = { ...btn, background: "#fff", color: "var(--lc-heading, #1e3a5f)", border: "1px solid var(--lc-outline, #1e3a5f)", marginTop: 10 };
  if (sent) return <p data-testid="email-link-sent" role="status" style={{ maxWidth: 320 }}>Check your inbox: we sent a sign-in link to <b>{email}</b>. Open it on this device.</p>;
  return (<div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, maxWidth: 320, width: "100%" }}>
    <Button variant="primary" style={alt} data-testid="apple-sign-in" onClick={() => appleSignIn().catch((e) => { if (!/cancel|closed/i.test(String(e.code || e.message))) setMsg("Apple sign-in didn't work: " + (e.message || e)); })}> Continue with Apple</Button>
    {/* v2.29.0: an email sign-in link opens in the phone's browser, not in the app (no universal links without our own
        domain), so the app offers Google and Apple; the email link stays for the web app. */}
    {!isNative() && <form onSubmit={async (e) => { e.preventDefault(); setMsg(""); try { await sendEmailLink(email.trim()); setSent(true); } catch (er) { setMsg("Couldn't send the link: " + (er.message || er)); } }} style={{ display: "flex", gap: 6, width: "100%", marginTop: 10 }}>
      <input type="email" required aria-label="Your email address" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} style={{ flex: 1, minWidth: 0, padding: "10px 12px", fontSize: 15, borderRadius: 10, border: "1px solid #cbd5e1" }} />
      <Button variant="primary" type="submit" data-testid="email-link-send" style={{ ...btn, marginTop: 0, padding: "10px 14px" }}>Email me a link</Button>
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
    <Button variant="secondary" type="button" data-testid="signin-try-bottom" onClick={props.onTryOther} style={{ minHeight: 44, padding: "8px 12px", borderRadius: 8, border: "1px solid var(--lc-outline, #1e3a5f)", background: "#fff", color: "var(--lc-heading, #1e3a5f)", fontWeight: 700, cursor: "pointer" }}>Try the other Google sign-in</Button>
  </details>);
}
