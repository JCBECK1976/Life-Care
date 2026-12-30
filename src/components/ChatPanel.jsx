import { GRAD_PRIMARY } from "../constants/tokens.js";
import Button from "./Button.jsx";
import { useDialog } from "../lib/a11y.js";
import { btnClose } from "../constants/styles.js";
import LoadingDots from "./LoadingDots.jsx";
import ChatThread from "./ChatThread.jsx";
import { qaToMessages } from "../lib/memory.js";

// Moved verbatim from Dashboard in App.jsx. It receives the Dashboard values it uses
// (state, setters, handlers) as one `ctx` prop; state management is unchanged.
import { planAllows, usePlan } from "../lib/myPlan.js";
import { GatePrompt } from "./PlanGate.jsx";
import { HELP_FIRST } from "../lib/supportChat.js";
import { consentBlocks, NOTE } from "../lib/accountConsent.js";
import { readImageForAI } from "../lib/image.js";
import { btnCloseX } from "../constants/styles.js";   // Z9-22: one size for icon-only close buttons

export default function ChatPanel({ ctx }) {
  const {
    accentBorder, accentChatUser, activeTab, askQuestion, qaHistory, qaLoading, qaMsg, qaOpen,
    setQaOpen, setShowQaHistory, showQaHistory, support, setSupport, supportHist, supportShot, setSupportShot
  } = ctx;
  const close = () => { setQaOpen(false); setSupport(null); };   /* v2.128.0 (H2): closing leaves help mode (its thread is kept) */
  const helpThread = (supportHist || []).map((e) => e.shot ? Object.assign({}, e, { q: e.q + " (screenshot added)" }) : e);
  const shotOff = support ? consentBlocks("snap") : null;
  usePlan();   /* v2.22.0: re-render when the plan changes */
  const dlgRef = useDialog(!!(qaOpen), close);   /* v2.20.0: Esc closes, focus kept inside */

  return (<>
{qaOpen && <div style={{ position: "fixed", bottom: 0, right: 0, left: 0, top: 0, zIndex: 1001 }}>
        <div onClick={close} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.3)" }} />
        <div ref={dlgRef} role="dialog" aria-modal="true" aria-label="Chat with your Companion" style={{ position: "absolute", bottom: 0, left: 0, right: 0, maxHeight: "75vh", background: "#fff", borderRadius: "16px 16px 0 0", boxShadow: "0 -4px 24px rgba(0,0,0,0.15)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "14px 16px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>Chat with your Companion{support && <span data-testid="help-mode"> · Connections help</span>}</div>
            <Button variant="close" aria-label="Close chat" onClick={close} style={btnCloseX}>✕</Button>
          </div>
          {planAllows("chat") ? (
          <div style={{ padding: "8px 16px 8px", borderBottom: "1px solid #f1f5f9" }}>   {/* v2.20.0: input at the top, above the newest message */}
            {qaMsg && <div role="status" aria-live="polite" style={{ marginBottom: 6, padding: 8, borderRadius: 6, background: qaMsg.startsWith("Error") ? "#fee2e2" : "#dbeafe", color: qaMsg.startsWith("Error") ? "#991b1b" : "#1e40af", fontSize: 11, fontWeight: 600 }}>{qaMsg}</div>}
            <div style={{ display: "flex", gap: 6 }}>
              <textarea id={"qa-input-" + activeTab} key={support ? "help" : "chat"} defaultValue={support && !(supportHist || []).length ? HELP_FIRST : undefined} disabled={qaLoading} placeholder={qaHistory[activeTab] && qaHistory[activeTab].length > 0 ? "Continue the conversation..." : "e.g. Am I eating enough protein? What should I focus on next?"} style={{ flex: 1, padding: "8px 10px", border: "1px solid #e2e8f0", borderRadius: 8, fontSize: 12, resize: "vertical", minHeight: 40, boxSizing: "border-box", fontFamily: "inherit", opacity: qaLoading ? 0.6 : 1 }} />
              <Button variant="primary" onClick={askQuestion} disabled={qaLoading} style={{ padding: "8px 14px", background: qaLoading ? "#94a3b8" : GRAD_PRIMARY, color: "#fff", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: qaLoading ? "not-allowed" : "pointer", whiteSpace: "nowrap" }}>{qaLoading ? <LoadingDots /> : "Send"}</Button>
            </div>
            {support && (shotOff ? <div data-testid="help-shot-off" style={{ fontSize: 10, color: "#475569", marginTop: 6 }}>{NOTE[shotOff]}</div>
              : supportShot ? <div data-testid="help-shot-added" style={{ fontSize: 11, color: "#15803d", marginTop: 6 }}>Screenshot added ✓ <Button variant="keep" keep="link" type="button" onClick={() => setSupportShot(null)} style={{ fontSize: 11, background: "none", border: "none", color: "#475569", textDecoration: "underline", cursor: "pointer", minHeight: 32 }}>Remove</Button></div>
              : <label data-testid="help-shot" style={{ display: "inline-flex", alignItems: "center", marginTop: 6, minHeight: 36, padding: "4px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 11, color: "#0f172a", cursor: "pointer" }}>Add a screenshot<input type="file" accept="image/*" style={{ display: "none" }} onChange={async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) setSupportShot(await readImageForAI(f)); }} /></label>)}
          </div>
          ) : <div style={{ padding: "8px 16px" }}><GatePrompt feature="chat" /></div>}   {/* v2.22.0: past chats stay readable */}
          <div style={{ padding: "8px 16px 10px", overflowY: "auto", flex: 1 }}>
            {support ? <div data-testid="help-intro" style={{ fontSize: 11, color: "#475569", marginBottom: 10 }}>Your Companion helps you get your steps into Lifecare, one step at a time. It can see your Connections details (no health readings, just today's step total); your other health data isn't shared in this chat. <Button variant="keep" keep="link" type="button" onClick={() => setSupport(null)} style={{ fontSize: 11, background: "none", border: "none", color: "var(--lc-open-text, #2563eb)", textDecoration: "underline", cursor: "pointer", padding: 0 }}>Back to the normal chat</Button></div>
            : <div style={{ fontSize: 11, color: "#475569", marginBottom: 10 }}>Ask anything about your health, training, nutrition, or progress. Your full data history is used to answer.</div>}
            {support ? (helpThread.length > 0 && <ChatThread messages={qaToMessages(helpThread)} userBg={accentChatUser} userBorder={accentBorder} testid="help-thread" />)
            : qaHistory[activeTab] && qaHistory[activeTab].length > 0 && (<div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#475569", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" }}>Conversation</div>
              <ChatThread messages={qaToMessages(showQaHistory ? qaHistory[activeTab] : qaHistory[activeTab].slice(-3))} userBg={accentChatUser} userBorder={accentBorder} testid="qa-thread" />   {/* v2.20.0: newest message first */}
              {qaHistory[activeTab].length > 3 && <Button variant="keep" keep="link" onClick={() => setShowQaHistory(!showQaHistory)} style={{ fontSize: 11, color: "#475569", background: "none", border: "none", cursor: "pointer", padding: "0 0 8px" }}>{showQaHistory ? "Hide" : "Show"} older messages ({qaHistory[activeTab].length - 3})</Button>}
            </div>)}
          </div>
        </div>
      </div>}
  </>);
}
