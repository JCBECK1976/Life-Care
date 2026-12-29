import { GRAD_PRIMARY } from "../constants/tokens.js";
import { formCard } from "../components/FormCard.jsx";
import Button from "../components/Button.jsx";
import MyComments from "../components/MyComments.jsx";
import FeedbackCard from "../components/FeedbackCard.jsx";
import { withMyComment, keepMyComment } from "../lib/myComments.js";
import { deleteExercise } from "../lib/recentlyDeleted.js";
import FloatingSave from "../components/FloatingSave.jsx";
import { DEFAULT_EXERCISES, EXERCISE_DATABASE, EXERCISE_TYPES } from "../constants/exercise.js";
import LoadingDots from "../components/LoadingDots.jsx";
import { calcWeek, fmtDate, fbIcon, sBg, sColor, sLabel, setPlainNote } from "../lib/utils.js";
import { buildExProfileInfo, getMoodContext } from "../lib/aiContext.js";
import { sSet } from "../lib/storage.js";
import { scrollOnMount, revealFeedback } from "../lib/scrollIntoView.js";
import { applyNextValue, displayCurrent, latestEntry, measureOf, parseProgressionValue, progressionNote, progressionRange, resolveTargetWeight, setWeekNote, showNotes, dropSetBy, tidyNotes } from "../lib/exercise.js";
import { attachCompanion, companionFromSession, sameExercise, setCompanionDecision, entrySets, findWeekIdx, previousEntry, fmtEntry, fmtReps, getExerciseType, getExerciseTypeConfig, logSetsFrom, parseReps, setsDiffer, setsToSave, syncAfterProgChange, weightLabel } from "../lib/exercise.js";
import React from "react";
import { displayStatus, whyLine, rangeLabel, skipEntry, skipCheckIn, weekFeedback, weekNote, isSkipped } from "../lib/exerciseWhy.js";
import { autoStatus, entryVolume } from "../lib/exercise.js";
import { PAST_PILLS, SKIPPED_PILL, PROGRESSION, pillOf, sessionPill } from "../lib/pills.js";
import { styleContext } from "../lib/trainingStyle.js";
import { fromGenerated, showMeasure, measureProse, isProse, cardioHeadline } from "../lib/exerciseGen.js";
var BLANK_TYPE = { hasSets: true, metric1: "none", metric2: "none", metric1Label: "", metric2Label: "" };   // v2.49.0: no type yet → no measures
import { companionProfileCtx } from "../lib/profileCtx.js";
import { isCardioEx, cardioHasForm, EFFORT, effortLabel } from "../lib/cardio.js";
import SetNextSession, { AcceptLabel } from "../components/SetNextSession.jsx";
import { weightStep } from "../lib/fbTarget.js";   // v2.121.0 (E6): the step the Companion rounds to   // v2.120.0 (E5): Accept shows what it saves
import { aiExerciseContext, autoDerivedTarget, isSkippedEntry, lastWeight, makeTarget, nextTarget, stampNext, prefillFrom, prefillSets, targetHeadline, userNoteTarget, userTargetPending } from "../lib/nextTarget.js";
import { lastLine, nextLine, notesForWeek, notLoggedLine, plannedLine, setLine, targetText, weekEntry } from "../lib/sessionLines.js";
import { PlanPanel, PlanAdd } from "../components/PlanAhead.jsx";   // v2.134.0 (L3)
import { addToPlan, futureTarget, planState, planText, plannedAdds, plannedTarget, removeFromPlan, setPlanTarget, undoPlan } from "../lib/weekPlan.js";
import WeekNav from "../components/WeekNav.jsx";   // v2.133.0 (L2)   // v2.80.3 (F8)
import OpenForm, { Field, inputStyle as openInput } from "../components/OpenForm.jsx";
import { btnAction, btnActionLg, btnDelete, btnEdit, btnFilledOn, btnLog, btnMuted, btnOpen, btnP, btnProgress, btnS, inputStyle, labelStyle, btnAdd } from "../constants/styles.js";
import { FullChart, chartNum } from "../components/charts.jsx";
import { TONE_RULES } from "../constants/tone.js";
import { handleApiError } from "../lib/api.js";
import PersonTabs, { peopleOf, personName } from "../components/PersonTabs.jsx";
import { SheetSelect } from "../components/BottomSheet.jsx";
import { StepsDay, StepsWeek, StepsReadAt, stepsShown } from "../components/StepsLine.jsx";
import ExerciseGenerator from "../components/ExerciseGenerator.jsx";   // v2.143.0 (X1–X5)
import { layer } from "../constants/layers.js";   // Z9: the shared container layers

// Moved verbatim from Dashboard in App.jsx. It receives the Dashboard values it uses
// (state, setters, handlers) as one `ctx` prop; state management is unchanged.
var _exLogOwnsPanel = null;   // Z9.2-2b: the exercise whose progress panel was opened by its row Log button (Cancel closes both)
/* Z9.4-3 (JC approved 29 Dec): the exercise row's Progress and Log buttons are the same width (the wider one) with an 8 px gap;
   their vertical padding is 3 px (19 px tall) so the column — and the card — stays exactly the same height. */
const EX_BTNS_CSS = "[data-ex-btns] > button { padding-top: 3px !important; padding-bottom: 3px !important; justify-content: center; }";

export default function ExerciseSection({ ctx }) {
  const {
    accent, accentBorder, accentLight, accentMid, activeTab, addExConfirm, addExLoading, addExOpen,
    addExSearch, btnST, coolDownOpen, customExercises, data, dayView, decisionsExpanded, editExercise,
    editPrev, exInfoOpen, exerciseDay, fbExpanded, getCrossSectionCtx, getOnboardingCtx, isJC, loadUserSettings,
    logComment, logSkipped, setLogSkipped, logEffort, setLogEffort, logEx, logFormRef, logFullRange, logGoodForm, logOverride, logSets, logWeek,
    newExName, openLogForm, p, prevComment, renderThread, saveData, saveLog, selectedEx,
    sessionFbLoading, sessionFeedback, sessionGuideLoading, setActiveTab, setAddExConfirm, setAddExLoading, setAddExOpen, setAddExSearch,
    setCoolDownOpen, setCustomExercises, setDayView, setDecisionsExpanded, setEditExercise, setEditPrev, setExInfoOpen, setExerciseDay,
    setFbExpanded, setFormMsg, setLogComment, setLogEx, setLogFullRange, setLogGoodForm, setLogOverride, setLogSets, logNeedChoice, setLogNeedChoice,
    setLogWeek, setNewExName, setNewSectionName, setSelectedEx, setSessionFbLoading, setSessionFeedback, setSessionGuideLoading, setShowNewExForm,
    setShowNewSection, setStoppedExOpen, setWarmUpOpen, stoppedExOpen, updateSessionFb, userMood, warmUpOpen, weekLabel, saveChatEntry
  } = ctx;
  /* v2.8.0 F1: a Progress week opens in the shared "Open" form (read-only → Edit → Save, or Delete inside the form) */
  React.useEffect(function() { window.dispatchEvent(new Event("lc-steps-refresh")); }, []);   // v2.114.0 (N3b): opening My Exercise re-reads steps (at most once a minute)
  const [exToast, setExToast] = React.useState(null);   // v2.20.2: { text, undo } — "✓ Next weight set: 70 kg" with Undo for ~5 s
  React.useEffect(function() { if (!exToast) return; var t = setTimeout(function() { setExToast(null); }, 5000); return function() { clearTimeout(t); }; }, [exToast]);
  const [planOpen, setPlanOpen] = React.useState(null);   // v2.134.0 (L3): the exercise whose plan panel is open (future weeks)
  const [exWkOff, setExWkOff] = React.useState(0);   // v2.133.0 (L2): the week being viewed, relative to this week (local: My Eating's week is not moved)
  const [openProg, setOpenProg] = React.useState(null); // { day, exIdx, progIdx, editing, draft, msg }

          const allExNames = [...DEFAULT_EXERCISES, ...customExercises].sort();
          const days = Object.keys(p.exercises);
          const dayLabels = { sunday: "Sunday", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", saturday: "Saturday" };
          const currentWeek = calcWeek(data.config.trainingStart);
          /* v2.133.0 (L2, Architect 14 Dec 13:05): week ‹ › — past weeks show what was logged + Edit, future weeks "Planned: …" (no Log) */
          const viewWk = Math.max(1, currentWeek + exWkOff), wkPast = viewWk < currentWeek, wkFuture = viewWk > currentWeek, WK_AHEAD = 8;
          const viewLabel = (function() { var a = new Date(2026, 6, 19); a.setDate(a.getDate() + (viewWk - 1) * 7); var b = new Date(a); b.setDate(a.getDate() + 6); return fmtDate(a) + " – " + fmtDate(b); })();
          const goWeek = function(d) { setLogEx(null); setSelectedEx(null); setPlanOpen(null); setEditPrev(false); window._lcEditWk = null; setExWkOff(function(o) { return Math.min(WK_AHEAD, Math.max(1 - currentWeek, o + d)); }); };
          const wkLine = function(ex, day) {
            if (wkFuture) { var ps = planState(p, viewWk, day, ex.name); return ps.removed ? "Removed from week " + ps.from + "'s plan" : plannedLine(ex, futureTarget(p, ex, viewWk, day, currentWeek)); }   /* v2.134.0 (L3) */
            var e = weekEntry(ex, viewWk);
            if (!e && ex.planOutWk != null && Number(ex.planOutWk) === viewWk) return viewWk === currentWeek ? "Not in this week's plan" : "Not in week " + viewWk + "'s plan";   /* L3: planned out "just this week" */
            if (wkPast && !e) return notLoggedLine(viewWk);
            if (e) return setLine(ex, personName(data, activeTab), true, e);   /* rule 2: Logged / Skipped only */
            return nextTarget(ex) ? setLine(ex, personName(data, activeTab), true, null) : lastLine(ex, latestEntry(ex.prog));   /* v2.135.0 rule 1/3: a target for this session, else the last session */
          };
          /* v2.134.0 (L3): plan ahead — changes go to p.weekPlans (lib/weekPlan.js); logs are never touched */
          const savePlan = async function(fn) { var nd = JSON.parse(JSON.stringify(data)); fn(nd[activeTab]); setPlanOpen(null); await saveData(nd); };
          const planInit = function(ex, day) { var t = futureTarget(p, ex, viewWk, day, currentWeek); if (t) return t; var le = latestEntry(ex.prog); if (!le) return null; var d1 = /\d+(?:[.,]\d+)?/.exec(String(le.w || "")), d2 = /\d+/.exec(String(le.r || "")); return { m1: d1 ? d1[0] : "", m2: d2 ? d2[0] : "" }; };   /* no target: the boxes start from the last session */
          const planPrompt = function(day) {   /* L3: the Companion is told the plan and says what it is */
            var txt = planText(p, currentWeek, day, function(name, t) { var e0 = (p.exercises[day] || []).find(function(x) { return sameExercise(x.name, name); }) || { name: name }; return targetText(e0, t); });
            return txt ? "\n\n10) THE PERSON'S PLAN FOR THE COMING WEEKS (they set it themselves in My Exercise):\n" + txt + "\nTake this plan into account in your feedback and next-session advice, and say what the plan is (for example \"Your plan for week " + (currentWeek + 1) + ": …\").\n\n" : "";
          };
          /* Edit on a past week: the Log form for THAT week — its entry (or Skipped) loaded, or empty to log it now */
          const editWeek = function(day, i) {
            var ex = p.exercises[day][i], e = weekEntry(ex, viewWk);
            setSelectedEx({ day: day, idx: i }); openLogForm(day, i); setLogWeek(String(viewWk));
            if (e && !isSkippedEntry(e)) { window._lcEditWk = viewWk; setLogSets(logSetsFrom(e, 3)); setLogComment(e.note || ""); setLogFullRange(e.fullRange || ""); setLogGoodForm(e.goodForm || ""); setLogSkipped(false); setEditPrev(true); }
            else { window._lcEditWk = null; setEditPrev(false); setLogSkipped(!!e); setLogComment(e ? e.note || "" : ""); setLogFullRange(""); setLogGoodForm(""); }
          };
          const addExerciseToDay = async (day, name) => {
            const nd = JSON.parse(JSON.stringify(data));
            if (!nd[activeTab].exercises) nd[activeTab].exercises = {}; if (!nd[activeTab].exercises[day]) nd[activeTab].exercises[day] = []; nd[activeTab].exercises[day].push({ name, current: "0kg", reps: "0×3", status: "building", prog: [] });
            await saveData(nd); setFormMsg("✓ " + name + " added"); setTimeout(() => setFormMsg(""), 3000);
          };
          const regenerateSessionGuides = async (targetTab, targetDay, updatedData) => {
            try {
              var pd = updatedData[targetTab];
              var dayExList = pd.exercises[targetDay] || [];
              if (dayExList.length === 0) {
                // No exercises left — clear guides
                if (pd.sessionGuides && pd.sessionGuides[targetDay]) {
                  var nd2 = JSON.parse(JSON.stringify(updatedData));
                  delete nd2[targetTab].sessionGuides[targetDay];
                  await saveData(nd2);
                }
                return;
              }
              // Only regenerate if guides already exist for this day
              if (!pd.sessionGuides || !pd.sessionGuides[targetDay]) return;
              setSessionGuideLoading(true);
              var prof = pd.profile || {};
              var profileInfo = buildExProfileInfo(prof);
              var healthCtx = "";
              if (pd.bloods && pd.bloods.length > 0) { var lb = pd.bloods[pd.bloods.length - 1]; healthCtx += " Bloods (" + lb.date + "): " + Object.keys(lb.tests).map(function(k){ return k + "=" + lb.tests[k]; }).join(", ") + "."; }
              if (pd.meds) { var activeMeds = pd.meds.filter(function(m){ return m.active; }); if (activeMeds.length > 0) healthCtx += " Medications: " + activeMeds.map(function(m){ return m.name + " " + m.dosage; }).join(", ") + "."; }
              if (pd.body) { ["weight","bodyFat","muscleMass"].forEach(function(bk){ if (pd.body[bk] && pd.body[bk].length > 0) { healthCtx += " " + bk + ": " + pd.body[bk][pd.body[bk].length - 1].v + "."; } }); }
              if (pd.measurements) { var measParts = []; Object.keys(pd.measurements).forEach(function(mk){ if (pd.measurements[mk] && pd.measurements[mk].length > 0) { measParts.push(mk + ": " + pd.measurements[mk][pd.measurements[mk].length - 1].v + "cm"); } }); if (measParts.length > 0) healthCtx += " Measurements: " + measParts.join(", ") + "."; }
              var exerciseList = dayExList.map(function(ex) { return ex.name + " (" + (ex.exType || "weights") + ", " + ex.current + " " + ex.reps + ")"; }).join(", ");
              var guidePrompt = "Generate a warm-up and cool-down for this training session.\n\nPerson: " + profileInfo + "." + healthCtx + "\n\nSession exercises: " + exerciseList + "\n\nRules:\n- Warm-up: 3 minutes max. 3-4 activities. Tailored to the specific exercises in this session and this person's health profile.\n- Cool-down: 3 minutes max. 3-4 stretches. Target the muscle groups worked in this session. Consider any injuries, conditions, or medications.\n- Each line should be one activity with brief instruction (e.g. '1. Arm circles — 20 seconds each direction, loosen shoulders').\n- Number each line. Keep each to one short sentence.\n- Write in direct 2nd person.\n- Do NOT include any JSON formatting or labels — just the plain text.\n\nReturn ONLY JSON: {\"warmup\":\"numbered lines for warm-up\",\"cooldown\":\"numbered lines for cool-down\"}";
              var guideResp = await fetch("https://api.anthropic.com/v1/messages", {method:"POST",headers:{ "x-lc-feature": "autoInfo","Content-Type":"application/json","x-api-key":await window.ensureApiKey(),"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:500,messages:[{role:"user",content:guidePrompt}]})});
              var guideResult = await guideResp.json();
              var guideTxt = ""; if(guideResult.content){for(var gi=0;gi<guideResult.content.length;gi++){if(guideResult.content[gi].text)guideTxt+=guideResult.content[gi].text;}}
              var guideData = JSON.parse(guideTxt.replace(/```json|```/g,"").trim());
              var nd3 = JSON.parse(JSON.stringify(updatedData));
              if (!nd3[targetTab].sessionGuides) nd3[targetTab].sessionGuides = {};
              nd3[targetTab].sessionGuides[targetDay] = { warmup: guideData.warmup || "", cooldown: guideData.cooldown || "" };
              await saveData(nd3);
              setSessionGuideLoading(false); return nd3;   /* v2.143.0 (X5): the caller can refresh the next day from this */
            } catch(rge) { console.error("Auto-regenerate guides failed:", rge); setFormMsg(window.isEnergyEmpty(rge) ? window.energyEmptyMsg : "✗ Could not regenerate warm-up — check API key"); setTimeout(function() { setFormMsg(""); }, 4000); }
            setSessionGuideLoading(false);
          };
          const renameExercise = async (day, idx, newName) => {
            const nd = JSON.parse(JSON.stringify(data));
            nd[activeTab].exercises[day][idx].name = newName;
            await saveData(nd); setEditExercise(null); setFormMsg("✓ Renamed"); setTimeout(() => setFormMsg(""), 3000);
            regenerateSessionGuides(activeTab, day, nd);
          };
          const removeExercise = async (day, idx) => {
            var exName = data[activeTab].exercises[day][idx] ? data[activeTab].exercises[day][idx].name : "this exercise";
            if (!confirm("Remove " + exName + " from " + day + "?")) return;
            const nd = JSON.parse(JSON.stringify(data));
            deleteExercise(nd[activeTab], day, idx);   /* v2.73.0 (A2-S): kept 30 days in Settings → Recently deleted */
            await saveData(nd); setFormMsg("✓ Removed"); setTimeout(() => setFormMsg(""), 3000);
            regenerateSessionGuides(activeTab, day, nd);
          };
          const addSection = async (name) => {
            const key = name.toLowerCase().replace(/[^a-z0-9]/g, "_");
            const nd = JSON.parse(JSON.stringify(data));
            if (!nd[activeTab].exercises[key]) { nd[activeTab].exercises[key] = []; await saveData(nd); }
            setShowNewSection(false); setNewSectionName(""); setFormMsg("✓ Section added"); setTimeout(() => setFormMsg(""), 3000);
          };
          const addCustomEx = async () => {
            if (!newExName.trim()) return;
            const updated = [...customExercises, newExName.trim()];
            setCustomExercises(updated); await sSet("custom_exercises", JSON.stringify(updated));
            setShowNewExForm(false); setNewExName(""); setFormMsg("✓ Added to database"); setTimeout(() => setFormMsg(""), 3000);
          };
          const updateProg = async (day, exIdx, progIdx, field, value) => {
            var nd = JSON.parse(JSON.stringify(data));
            nd[activeTab].exercises[day][exIdx].prog[progIdx][field] = value;
            if (field === "w" || field === "r") delete nd[activeTab].exercises[day][exIdx].prog[progIdx].sets; // D2: keep one source of truth
            // Sync Activity from latest prog entry
            var prog = nd[activeTab].exercises[day][exIdx].prog;
            if (prog.length > 0) {
              var latest = prog[prog.length - 1];
              nd[activeTab].exercises[day][exIdx].current = latest.w;
              nd[activeTab].exercises[day][exIdx].reps = latest.r;
            }
            await saveData(nd);
          };
          const openEntry = (day, exIdx, progIdx) => {
            var e = data[activeTab].exercises[day][exIdx].prog[progIdx];
            setOpenProg({ day: day, exIdx: exIdx, progIdx: progIdx, editing: false, msg: "", skipped: isSkippedEntry(e), draft: { wk: String(e.wk), sets: (function() { var _x = data[activeTab].exercises[day][exIdx], _c = getExerciseTypeConfig(_x.exType || getExerciseType(_x.name)); return isCardioEx(_x) && !_c.hasSets ? logSetsFrom(e, 1).slice(0, 1) : logSetsFrom(e, Math.max(1, (e.sets || []).length || parseReps(e.r).length || 3)); })(), effort: e.effort || "", fullRange: e.fullRange || "", goodForm: e.goodForm || "", note: e.note || "", companion: e.companion ? Object.assign({}, e.companion) : companionFromSession(sessionFeedback, activeTab, day, data[activeTab].exercises[day][exIdx].name, e.wk) /* F11b: older feedback */ } });
          };
          const setDraft = (patch) => setOpenProg(function(o) { return Object.assign({}, o, { draft: Object.assign({}, o.draft, patch), msg: "" }); });
          const saveEntry = async () => {
            var o = openProg; var d = o.draft;
            var _cur = data[activeTab].exercises[o.day][o.exIdx].prog[o.progIdx];
            if (isSkippedEntry(_cur)) { var ndS = JSON.parse(JSON.stringify(data)); ndS[activeTab].exercises[o.day][o.exIdx].prog[o.progIdx].note = (d.note || "").trim(); await saveData(ndS); setOpenProg(Object.assign({}, o, { editing: false, msg: "✓ Week " + _cur.wk + " saved" })); return; }   // v2.37.0: a skipped week keeps only its note
            var _oex = data[activeTab].exercises[o.day][o.exIdx], _oc = isCardioEx(_oex);   // v2.49.0 (P1d): cardio — How hard did it feel?
            if (_oc ? (!d.effort || (cardioHasForm(_oex) && !d.goodForm)) : (!d.fullRange || !d.goodForm)) { setOpenProg(Object.assign({}, o, { msg: _oc ? "Choose how hard it felt to save" : "Choose Form and Range to save" })); return; }
            var sets = setsToSave(d.sets.filter(function(x) { return String(x.w).trim() || String(x.r).trim(); }));
            if (!sets.length) { setOpenProg(Object.assign({}, o, { msg: "Enter at least one set" })); return; }
            var nd = JSON.parse(JSON.stringify(data));
            var ex2 = nd[activeTab].exercises[o.day][o.exIdx]; var e = ex2.prog[o.progIdx];
            var before = ex2.prog.filter(function(x) { return !x.skipped; }).sort(function(a, b) { return (a.wk || 0) - (b.wk || 0); }).pop(); before = Object.assign({}, before);
            e.wk = parseInt(d.wk) || e.wk; e.sets = sets; e.w = String(sets[0].w).replace(/kg$/, "") + "kg"; e.r = fmtReps(sets.map(function(x) { return parseInt(x.r) || 0; }));
            e.fullRange = d.fullRange; e.goodForm = d.goodForm; e.note = d.note.trim();
            if (_oc) { e.effort = d.effort; delete e.fullRange; if (!cardioHasForm(_oex)) delete e.goodForm; }
            if (d.companion && !e.companion) e.companion = { verdict: d.companion.verdict, recommendation: d.companion.recommendation, at: d.companion.at }; /* F11b: keep it once edited */
            if (d.companion && e.companion) { if (d.companion.decision) e.companion.decision = d.companion.decision; else delete e.companion.decision; e.companion.decisionNote = (d.companion.decisionNote || "").trim(); } // F11
            ex2.prog.sort(function(a, b) { return (a.wk || 0) - (b.wk || 0); });
            syncAfterProgChange(ex2, before);   // D20
            await saveData(nd);
            setOpenProg(Object.assign({}, o, { progIdx: ex2.prog.indexOf(e), editing: false, msg: "✓ Week " + e.wk + " saved" }));
          };
          /* v2.142.0 (X6, Architect 17 Dec 09:25): "+ Add Exercise" is a MANUAL form for everyone — the match (or the typed name)
             opens the form at once with its type and default sets; the person fills in the measures. No Companion call on this
             path (v2.55.0's generated plan is gone; Gold and up use "My Companion Generate Exercises"). */
          const startExGen = (spec) => {
            var tc = spec.type ? getExerciseTypeConfig(spec.type) : null;
            setAddExConfirm({ name: spec.name, type: spec.type || "", sets: tc ? tc.defaultSets : "", m1: "", m2: "", progression: "", notes: "", exerciseGuide: "", prePostGuide: "", isCustom: !!spec.isCustom, _spec: spec });
            setAddExOpen(false); setAddExLoading(false);
          };
          const renderEntryForm = (ex) => {
            var o = openProg; var d = o.draft; var ed = o.editing; var cfg = getExerciseTypeConfig(ex.exType || getExerciseType(ex.name));
            var l1 = cfg.metric1 !== "none" ? cfg.metric1Label : "Weight"; var l2 = cfg.metric2 !== "none" ? cfg.metric2Label : "Reps";
            var cardio = isCardioEx(ex), oneRow = cardio && !cfg.hasSets;   // v2.49.0 (P1d): the cardio layout, as in the Log form
            var unit = function(lbl) { var m = /\(([^)]+)\)/.exec(lbl || ""); return m ? " " + m[1] : ""; };
            var choice = function(field, label, opts) { var v = d[field], hit = opts.find(function(x) { return x[0] === v; });
              if (!ed) return <Field label={label} testid={"entry-" + field}>{hit ? <span data-testid={"entry-" + field + "-chip"} style={{ display: "inline-block", padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, color: "#fff", background: v === "hard" ? "#b45309" : "#166534" }}>{hit[1]}</span> : <span style={{ color: "#475569" }}>not recorded</span>}</Field>;
              return <Field label={label} testid={"entry-" + field}><div style={{ display: "flex", border: "1px solid " + (ed && !d[field] && o.msg ? "#dc2626" : "#cbd5e1"), borderRadius: 6, overflow: "hidden" }}>{opts.map(function(x) { return seg(field, x[0], x[1]); })}</div></Field>; };
            var seg = function(field, val, label) { var on = d[field] === val; return <Button variant="keep" keep="quality" key={val} type="button" aria-pressed={on} disabled={!ed} onClick={function() { setDraft({ [field]: val }); }} style={{ flex: 1, padding: "6px 4px", fontSize: 11, fontWeight: 600, border: "none", cursor: ed ? "pointer" : "default", background: on ? (val === "good" ? "#166534" : "#b45309") : "#fff", color: on ? "#fff" : "#475569" }}>{label}</Button>; };
            var group = function(field, label) { if (!ed) { var v = d[field]; /* D21: viewing shows the chosen value as one chip */ return <Field label={label} testid={"entry-" + field}>{v ? <span data-testid={"entry-" + field + "-chip"} style={{ display: "inline-block", padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, color: "#fff", background: v === "good" ? "#166534" : "#b45309" }}>{v === "good" ? "Good" : "Working towards"}</span> : <span style={{ color: "#475569" }}>not recorded</span>}</Field>; }
              return <Field label={label} testid={"entry-" + field}><div style={{ display: "flex", border: "1px solid " + (ed && !d[field] && o.msg ? "#dc2626" : "#cbd5e1"), borderRadius: 6, overflow: "hidden" }}>{seg(field, "working", "Working towards")}{seg(field, "good", "Good")}</div></Field>; };
            return (<OpenForm testid="prog-open-form" title={ex.name + " — week " + d.wk} subtitle={ed ? "Change anything, then Save." : "As logged. Edit to change it."} editing={ed} message={o.msg} busy={false}
              onEdit={function() { setOpenProg(Object.assign({}, o, { editing: true, msg: "" })); }}
              onCancelEdit={function() { openEntry(o.day, o.exIdx, o.progIdx); }}
              onClose={function() { setOpenProg(null); }}
              onSave={saveEntry}
              dangerKind="remove" onDanger={function() { deleteProg(o.day, o.exIdx, o.progIdx); }}>
              <Field label="Week">{ed ? <input aria-label="Week" value={d.wk} onChange={function(e) { setDraft({ wk: e.target.value }); }} style={Object.assign({}, openInput, { width: 70 })} /> : d.wk}</Field>
              {o.skipped && <Field label="This week" testid="entry-skipped"><span style={{ color: "#64748b", fontStyle: "italic" }}>Skipped — doesn't count towards progression</span></Field>}
              {!o.skipped && d.sets.map(function(st, si) { return (<Field key={si} label={oneRow ? (cfg.metric2 !== "none" ? "Log (" + l1.replace(/ \(.*\)/, "") + " / " + l2.replace(/ \(.*\)/, "") + ")" : l1) : "Set " + (si + 1)} testid={"entry-set-" + (si + 1)}>{ed ? <div style={{ display: "flex", gap: 6 }}>
                  <input aria-label={(oneRow ? "" : "Set " + (si + 1) + " ") + l1} placeholder={l1} value={st.w} onChange={function(e) { var ns = d.sets.slice(); ns[si] = Object.assign({}, st, { w: e.target.value }); setDraft({ sets: ns }); }} style={openInput} />
                  {(!oneRow || cfg.metric2 !== "none") && <input aria-label={(oneRow ? "" : "Set " + (si + 1) + " ") + l2} placeholder={l2} value={st.r} onChange={function(e) { var ns = d.sets.slice(); ns[si] = Object.assign({}, st, { r: e.target.value }); setDraft({ sets: ns }); }} style={openInput} />}
                </div> : cardio ? <span>{showMeasure(String(st.w).replace(/kg$/i, ""))}{unit(l1)}{cfg.metric2 !== "none" && String(st.r) !== "" && String(st.r) !== "0" ? " · " + showMeasure(st.r) + unit(l2) : ""}</span> : <span>{st.w}{/^[\d.]+$/.test(String(st.w)) ? "kg" : ""} × {st.r}</span>}</Field>); })}
              {ed && !o.skipped && !oneRow && <Button variant="add" type="button" onClick={function() { setDraft({ sets: d.sets.concat([{ w: (d.sets[d.sets.length - 1] || {}).w || "", r: "" }]) }); }} style={{...btnAdd, marginBottom: 6}}>+ Add set</Button>}
              {!o.skipped && cardio && choice("effort", "How hard did it feel?", EFFORT)}
              {!o.skipped && !cardio && group("fullRange", "Range")}
              {!o.skipped && (!cardio || cardioHasForm(ex)) && group("goodForm", "Form")}
              <Field label="My Notes" testid="entry-note">{ed ? <textarea aria-label="My Notes" value={d.note} onChange={function(e) { setDraft({ note: e.target.value }); }} style={Object.assign({}, openInput, { minHeight: 44 })} /> : (d.note || <span style={{ color: "#475569" }}>—</span>)}</Field>
              {d.companion && (function() { var c = d.companion; var setC = function(patch) { setDraft({ companion: Object.assign({}, c, patch) }); };
                var decLabel = c.decision === "accepted" ? "✓ Accepted" : c.decision === "rejected" ? "✕ Rejected" : "No decision yet";
                return (<div data-testid="entry-companion" data-layer="info" style={layer("info", { margin: "8px 0 4px", padding: 8, borderRadius: 8, background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)" })}>   {/* v2.40.0 (night batch P2): yellow */}
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#92400e", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Your Companion said (week {d.wk}){c.at ? <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, color: "#475569" }}> · {c.at}</span> : null}</div>
                  {c.verdict && <div data-testid="entry-companion-verdict" style={{ fontSize: 11, color: "#1e293b", lineHeight: 1.5 }}>{c.verdict}</div>}
                  {c.recommendation && <div style={{ fontSize: 11, color: "#9a3412", fontWeight: 600, marginTop: 3 }}>{c.recommendation}</div>}
                  {ed ? (<div style={{ marginTop: 6 }}>
                    <div role="group" aria-label="Your decision" style={{ display: "flex", border: "1px solid #cbd5e1", borderRadius: 6, overflow: "hidden" }}>
                      {[["accepted", "✓ Accept"], ["rejected", "✕ Reject"]].map(function(o) { var on = c.decision === o[0]; return <Button variant="keep" keep="decision" key={o[0]} type="button" aria-pressed={on} onClick={function() { setC({ decision: on ? "" : o[0] }); }} style={{ flex: 1, padding: "6px 4px", fontSize: 11, fontWeight: 600, border: "none", cursor: "pointer", background: on ? (o[0] === "accepted" ? "#166534" : "#475569") : "#fff", color: on ? "#fff" : "#334155" }}>{o[1]}</Button>; })}
                    </div>
                    <textarea aria-label="Note on the feedback" placeholder="Note on the feedback (optional)" value={c.decisionNote || ""} onChange={function(e) { setC({ decisionNote: e.target.value }); }} style={Object.assign({}, openInput, { minHeight: 36, marginTop: 6 })} />
                  </div>) : (<div data-testid="entry-companion-decision" style={{ fontSize: 11, marginTop: 4, color: "#334155" }}><b>Your decision:</b> {decLabel}{c.decisionNote ? " — " + c.decisionNote : ""}</div>)}
                  {weekNote(ex, d.wk) && <div data-testid="entry-progression-note" style={{ fontSize: 11, marginTop: 4, color: "#334155" }}><b>Progression:</b> {weekNote(ex, d.wk)}</div>}
                </div>); })()}
              {!d.companion && <div data-testid="entry-companion-none" style={{ margin: "8px 0 4px", fontSize: 11, color: "#475569" }}>No Companion feedback recorded this week.{weekNote(ex, d.wk) ? <div style={{ marginTop: 3, color: "#334155" }}><b>Progression:</b> {weekNote(ex, d.wk)}</div> : null}</div>}
            </OpenForm>);
          };
          const deleteProg = async (day, exIdx, progIdx) => {
            var ex2 = data[activeTab].exercises[day][exIdx];
            var entry = ex2.prog[progIdx];
            if (!confirm("Remove week " + (entry ? entry.wk : progIdx+1) + " from " + ex2.name + "?")) return;
            var nd = JSON.parse(JSON.stringify(data));
            var exN = nd[activeTab].exercises[day][exIdx];
            var before = exN.prog.filter(function(x) { return !x.skipped; }).sort(function(a, b) { return (a.wk || 0) - (b.wk || 0); }).pop();
            exN.prog.splice(progIdx, 1);
            syncAfterProgChange(exN, before);   // D20: only a change to the LATEST week touches the card / status pill
            await saveData(nd); setOpenProg(null);
            setFormMsg("✓ Week " + (entry ? entry.wk : "") + " entry removed");
            setTimeout(function() { setFormMsg(""); }, 3000);
            setSelectedEx(null);
          };
          return (<div key={"ex-"+activeTab}>
          {/* Week header — v2.133.0 (L2): ‹ › like My Eating */}
          {exToast && <div role="status" aria-live="polite" data-testid="ex-toast" style={{ position: "fixed", left: 12, right: 12, bottom: "calc(84px + env(safe-area-inset-bottom))", zIndex: 1200, maxWidth: 456, margin: "0 auto", display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", borderRadius: 10, background: "#166534", color: "#fff", fontSize: 13, fontWeight: 700, boxShadow: "0 6px 20px rgba(0,0,0,0.25)" }}>
            <span style={{ flex: 1, minWidth: 0 }}>{exToast.text}</span>
            {exToast.undo && <Button variant="secondary" type="button" onClick={function() { var u = exToast.undo; setExToast(null); if (u) u(); }} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #fff", background: "transparent", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Undo</Button>}
          </div>}
          <WeekNav wk={viewWk} label={viewLabel} headingId="ex-week-heading" onPrev={viewWk > 1 ? function() { goWeek(-1); } : null} onNext={viewWk < currentWeek + WK_AHEAD ? function() { goWeek(1); } : null} />
          
          
          
          {/* Day Cards */}
          {!wkPast && !wkFuture && <StepsWeek p={p} />}{/* v2.60.0: the week's steps (with the steps feature) */}
          

          <div style={{ display: "flex", gap: 0, background: accentMid, borderRadius: "8px 8px 0 0", padding: 2, marginBottom: 0 }}>
            {["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].map(function(d) { var dl = {sunday:"Sun",monday:"Mon",tuesday:"Tue",wednesday:"Wed",thursday:"Thu",friday:"Fri",saturday:"Sat"}; return (<Button variant="keep" keep="tabs" key={d} onClick={function(){setExerciseDay(d);setSelectedEx(null);setFbExpanded(false);setLogEx(null);}} style={{flex:1,padding:"6px 2px",border:"none",borderRadius:6,fontSize:10,fontWeight:600,cursor:"pointer",background:exerciseDay===d?"#fff":"transparent",color:exerciseDay===d?"#0f172a":"#e2e8f0",lineHeight:1.2}}>{dl[d]}</Button>);})}
          </div>
          {[exerciseDay].map(function(day) {
            var label = dayLabels[day] || day.charAt(0).toUpperCase() + day.slice(1);
            var exList = p.exercises[day] || [];
            var dv = dayView[day] || "activity";
            var setDv = function(v) { setDayView(function(prev) { var n = Object.assign({}, prev); n[day] = v; return n; }); };
            return (<div key={day} style={{ marginBottom: 16 }}>
                                          <div data-layer="L1" style={layer("L1", { background: "#fff", borderRadius: "0 0 10px 10px", border: "1px solid #e2e8f0", borderTop: "none", overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
                <div role="heading" aria-level={3} style={{ padding: "8px 12px 0", fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{label}</div>
                {(function() { var ws = new Date(); ws.setHours(12, 0, 0, 0); ws.setDate(ws.getDate() - ws.getDay() + exWkOff * 7); if (wkFuture) return null; var dt = new Date(ws); dt.setDate(ws.getDate() + ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].indexOf(day)); if (stepsShown()) return <StepsDay p={p} who={activeTab} date={dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0")} style={{ padding: "2px 12px 0" }} />;   /* v2.60.0: the steps line (— / connection hint) */ var key = dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0"); var a = p.dailyActivity && p.dailyActivity[key]; return a && a.steps != null ? <div data-testid="day-steps" style={{ padding: "2px 12px 0", fontSize: 11, color: "#334155" }}>👣 {Number(a.steps).toLocaleString("en-GB")} steps{a.source ? " (" + a.source + ")" : ""}<StepsReadAt who={activeTab} date={key} /></div> : null; })() /* v2.17.1: steps from Google/Apple Health on this day */}
                {/* ACTIVITY TAB */}
                {dv === "activity" && (<div>
                <div data-layer="L2" style={layer("L2", { background: accentLight, borderRadius: 8, padding: "4px 12px 12px", margin: 8, border: "1px solid " + accentBorder })}>
                  {/* Session Warm-Up */}
                  {p.sessionGuides && p.sessionGuides[day] && p.sessionGuides[day].warmup && (
                    <div style={{ padding: "8px 6px 10px", borderBottom: "1px solid #e2e8f0", marginBottom: 2 }}>
                      <div onClick={() => setWarmUpOpen(!warmUpOpen)} style={{ fontSize: 10, fontWeight: 700, color: "#9a3412", textTransform: "uppercase", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: 4, cursor: "pointer", userSelect: "none" }}>🔥 Warm-Up <span style={{ fontSize: 9, fontWeight: 400, color: "#475569", textTransform: "none", letterSpacing: 0 }}>~3 min</span> <span style={{ marginLeft: "auto", fontSize: 10, color: "#475569", transform: warmUpOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▼</span></div>
                      {warmUpOpen && <div style={{ fontSize: 11, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap", marginTop: 6 }}>{p.sessionGuides[day].warmup}</div>}
                    </div>
                  )}
                  {(function() { var _renderEx = function(ex, i) { return (<div key={i} id={"ex-" + day + "-" + i} data-testid="ex-row" data-layer="L3" style={layer("L3", { padding: "10px 10px", marginTop: 8, border: "1px solid #e2e8f0", position: "relative" })}>
                    {editExercise && editExercise.day === day && editExercise.idx === i ? (
                      <div data-testid="ex-rename-form" data-formcard="true" data-layer="form" style={formCard({ display: "flex", gap: 6, alignItems: "center", padding: 10 })}>{/* Z9.2-3: edit panels are Form (grey) */}
                        <SheetSelect label="Exercise" title="Choose an exercise" testId="ex-choice" value={ex.name} options={allExNames.map(function(n) { return { value: n, label: n }; })} onChange={function(v) { renameExercise(day, i, v); }} style={{ flex: 1 }} />
                        <Button variant="danger-soft" onClick={function() { removeExercise(day, i); }} style={btnDelete}>🗑 Remove</Button>
                        <Button variant="cancel" onClick={function() { setEditExercise(null); }} style={btnS}>Cancel</Button>
                      </div>
                    ) : (<>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13, cursor: "pointer", marginBottom: 3, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }} onClick={function() { var curType=ex.exType||getExerciseType(ex.name);var tc=getExerciseTypeConfig(curType);var curM2=(ex.reps||tc.defaultM2).replace(/x\d+$/,"");setSelectedEx({day:day,idx:i});setAddExConfirm({name:ex.name,type:curType,sets:ex.sets||3,m1:ex.current||tc.defaultM1,m2:curM2,progression:ex.progressionNotes||"Double progression: build reps to target then increase weight.",notes:ex.notes||"",exerciseGuide:ex.exerciseGuide||"",prePostGuide:ex.prePostGuide||"",isCustom:false,_editMode:true,_editDay:day,_editIdx:i});setAddExOpen(false); }}>{ex.name} <span style={{ fontSize: 9, color: "#475569" }}>✎</span></div>
                          <div style={{ color: "#475569", fontSize: 11, fontWeight: 500 }}><span data-testid="ex-headline">{wkLine(ex, day)}</span>{ex.exType && ex.exType !== "weights" && <span style={{fontSize:9,color:"#475569",marginLeft:6}}>{EXERCISE_TYPES[ex.exType] ? EXERCISE_TYPES[ex.exType].label : ""}</span>}</div>
                          {(function() { var _l2 = wkPast || wkFuture || weekEntry(ex, currentWeek) ? "" : nextTarget(ex) || (ex.planOutWk != null && Number(ex.planOutWk) === currentWeek) ? lastLine(ex, latestEntry(ex.prog)) : "";   /* v2.135.0 (L1b, rule 1–3): never "Next session" on a logged week */ return _l2 ? <div data-testid="ex-last" style={{ color: "#475569", fontSize: 11, fontWeight: 500, marginTop: 1 }}>{_l2}</div> : null; })()}{/* v2.132.1 (L1): a logged week → "Next session" */}{/* v2.80.3 (F8): BOTH lines, always */}
                          {wkPast && (function() { var _we = weekEntry(ex, viewWk), _c = _we && (_we.companion || companionFromSession(sessionFeedback, activeTab, day, ex.name, viewWk)); if (!_c || !(_c.verdict || _c.recommendation)) return null; /* v2.133.0 (L2): that week's Companion feedback */
                            return <div data-testid="ex-week-fb" data-layer="info" style={layer("info", { fontSize: 10, color: "var(--lc-heading, #1e3a5f)", background: "var(--lc-note-bg, #c9d6f8)", padding: "3px 6px", borderRadius: 4, marginTop: 4, lineHeight: 1.4 })}>💬 Companion (week {viewWk}): {[_c.verdict, _c.recommendation].filter(Boolean).join(" — ")}{_c.decision ? " (" + (_c.decision === "rejected" ? "declined" : _c.decision) + ")" : ""}</div>; })()}
                          {autoDerivedTarget(ex) && !ex.stopped && !wkPast && !wkFuture && <div data-testid="ex-set-next" style={{ fontSize: 10, color: "var(--lc-heading, #1e3a5f)", marginTop: 2 }}>→ Set my next session (in My Companion Session Feedback)</div>}   {/* v2.41.0 (night batch P4b): an app-worked-out target is ignored */}
                          {!ex.stopped && (function() { var _sp = sessionPill(ex, viewWk, currentWeek); if (!_sp) return null;   /* v2.140.0 (N5, JC's rule): ONE past-tense pill from the numbers; no forward pills */
                            if (_sp === "skipped") return (<div style={{ marginTop: 3 }}><span data-testid="ex-skipped-pill" style={{ fontSize: 9, fontWeight: 600, color: SKIPPED_PILL.color, background: SKIPPED_PILL.bg, padding: "2px 7px", borderRadius: 20, border: "1px solid #cbd5e1" }}>Skipped</span></div>);
                            var _pl = PAST_PILLS[_sp];
                            return (<div style={{ marginTop: 3 }}><span data-testid="ex-status" data-pill={_sp} style={{ fontSize: 9, fontWeight: 600, color: _pl.color, background: _pl.bg, padding: "2px 7px", borderRadius: 20, whiteSpace: "nowrap", border: "1px solid " + _pl.border }}>{_pl.label}</span></div>); })()}
                        </div>
                        <div data-ex-btns="" style={{display:"flex",flexDirection:"column",gap:8,flexShrink:0,alignItems:"stretch"}}><style>{EX_BTNS_CSS}</style>
                        <Button variant={(selectedEx&&selectedEx.day===day&&selectedEx.idx===i) ? "close" : "progress"} onClick={function(){if(selectedEx&&selectedEx.day===day&&selectedEx.idx===i){setSelectedEx(null);setLogEx(null);}else{setSelectedEx({day:day,idx:i});setLogEx(null);}}} aria-label={(selectedEx&&selectedEx.day===day&&selectedEx.idx===i?"Close ":"")+(ex.name||"exercise")+" progress"} aria-expanded={!!(selectedEx&&selectedEx.day===day&&selectedEx.idx===i)} style={selectedEx&&selectedEx.day===day&&selectedEx.idx===i?btnFilledOn:btnProgress}>{selectedEx&&selectedEx.day===day&&selectedEx.idx===i?"✕ Progress":"👁 Progress"}</Button>
                        {!ex.stopped && !wkPast && !wkFuture && !(ex.planOutWk != null && Number(ex.planOutWk) === currentWeek) && <Button variant="log" onClick={function(){_exLogOwnsPanel = (selectedEx&&selectedEx.day===day&&selectedEx.idx===i) ? null : day + "|" + i; setSelectedEx({day:day,idx:i});openLogForm(day,i);}} style={btnLog}>📋 Log</Button>}
                        {!ex.stopped && wkFuture && (function() { var ps = planState(p, viewWk, day, ex.name); return ps.removed   /* v2.134.0 (L3) */
                          ? <Button variant="secondary" aria-label={"Undo removing " + ex.name} onClick={function() { savePlan(function(q) { undoPlan(q, ps.from, day, ex.name); }); }} style={btnLog}>↩ Undo</Button>
                          : <Button variant="edit" aria-label={"Plan " + ex.name} aria-expanded={planOpen === ex.name} onClick={function() { setPlanOpen(planOpen === ex.name ? null : ex.name); }} style={btnLog}>✏️ Plan</Button>; })()}
                        {!ex.stopped && wkPast && <Button variant="edit" aria-label={"Edit week " + viewWk} onClick={function(){ editWeek(day, i); }} style={btnLog}>✏️ Edit</Button>}{/* v2.133.0 (L2) */}
                        </div>
                      </div>
                      {notesForWeek(ex, viewWk, currentWeek) && <div data-testid="ex-notes" style={{ fontSize: 10, color: "var(--lc-note-text, #0f2970)", background: "var(--lc-pill-bg, #edf1fd)", border: "1px solid var(--lc-note-bg, #c9d6f8)", padding: "2px 5px", borderRadius: 4, marginTop: 6 }}>📋 {showNotes(notesForWeek(ex, viewWk, currentWeek))}</div>}
                      {measureProse(ex) && <div data-testid="ex-plan-note" style={{ fontSize: 10, color: "var(--lc-note-text, #0f2970)", background: "var(--lc-pill-bg, #edf1fd)", border: "1px solid var(--lc-note-bg, #c9d6f8)", padding: "2px 5px", borderRadius: 4, marginTop: 4 }}>📋 Plan: {measureProse(ex)}</div>}   {/* v2.49.0 (P1c): words from an older plan, shown as a note */}
                    
                    {wkFuture && planOpen === ex.name && !ex.stopped && <PlanPanel ex={ex} wk={viewWk} init={planInit(ex, day)} onSave={function(m1, m2) { savePlan(function(q) { setPlanTarget(q, viewWk, day, ex.name, m1, m2); }); }} onRemove={function(after) { savePlan(function(q) { removeFromPlan(q, viewWk, day, ex.name, after); }); }} onClose={function() { setPlanOpen(null); }} />}
                    {selectedEx&&selectedEx.day===day&&selectedEx.idx===i&&(<div ref={scrollOnMount} data-testid="ex-progress-panel" data-layer="L3" style={layer("L3", { marginTop: 10, marginLeft: -6, marginRight: -6, padding: 12, borderRadius: 8, border: "1px solid #e2e8f0", width: "calc(100% + 12px)", boxSizing: "border-box" })}>
                      {(function() { var _nx = prefillFrom(ex, latestEntry(ex.prog)); var _mu = measureOf(ex).unit; return _nx && !(logEx && logEx.day === day && logEx.idx === i) ? <div data-testid="progress-next" style={{ fontSize: 11, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)", marginBottom: 8 }}>Next session: {targetHeadline(ex) || (_mu === "kg" ? _nx.w + " kg × " + _nx.r : _nx.r + " " + _mu)}</div> : null; })()}
                      {ex.stopped ? <div style={{fontSize:11,color:"#475569",background:"#f1f5f9",padding:"8px 10px",borderRadius:6,textAlign:"center"}}>⏸ Stopped — view only. Restart in Exercise Settings to log again.</div> : null}   {/* Z9.2-2b (JC 28 Dec): the big "Log <exercise>" toggle is gone — the row Log button opens the form, Cancel closes it */}
                      {logEx && logEx.day === day && logEx.idx === i && (() => {
            const ex = p.exercises[logEx.day] && p.exercises[logEx.day][logEx.idx]; if (!ex) return null;
            const prev = previousEntry(ex.prog, currentWeek); // D23: latest logged week before the current week
            return (<div ref={logFormRef} data-testid="log-form" data-layer="L3" style={layer("L3", { marginTop: 10, marginBottom: 14, marginLeft: -6, marginRight: -6, width: "calc(100% + 12px)", boxSizing: "border-box", borderRadius: 12, padding: 12, border: "1px solid #e2e8f0" })}>   {/* Z9.1-4 (JC 27 Dec 23:46): read-only boxes on an L3 card, the entry part in its own form card below (like Log Calf) */}
              {/* v2.66.0 (A3): this week already logged → an unmistakable "editing" line. v2.108.0 (X3, Architect 7 Dec 21:35): at the very top, a small gap, then "Logging for" */}
              {editPrev && window._lcEditWk != null ? <div data-testid="log-editing" role="status" data-layer="info" style={layer("info", { fontSize: 12, fontWeight: 800, color: "#92400e", background: "var(--lc-note-bg, #c9d6f8)", border: "2px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 6, padding: "6px 8px", marginBottom: 8 })}>{window._lcEditWk === currentWeek ? "✏️ Editing this week's log (week " + window._lcEditWk + ")" : "✏️ Editing the log for week " + window._lcEditWk}</div>
                : null}
              <div data-testid="log-for" style={{ fontSize: 11, fontWeight: 700, color: accent, marginBottom: 2 }}>Logging for {personName(data, activeTab)}</div>
              <div data-testid="log-title" style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Log: {ex.name}</div>
              {/* v2.80.3 (F8): the two lines, always — what is set for this session (and by whom), and the last session.
                  v2.106.0 (E3): in a yellow box styled like "Notes from last session", a small gap between the lines */}
              <div data-testid="log-target-box" data-layer="info" style={layer("info", { padding: 8, background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 8, marginBottom: 8, border: "1px solid var(--lc-banner-border, #bfdbfe)" })}>
                <div data-testid="log-set-line" style={{ fontSize: 12, fontWeight: 700, color: "var(--lc-banner-text2, #1e3a8a)", lineHeight: 1.4 }}>{editPrev && window._lcEditWk != null && weekEntry(ex, window._lcEditWk) ? setLine(ex, personName(data, activeTab), false, weekEntry(ex, window._lcEditWk)) : nextTarget(ex) && !(window._lcEditWk != null && window._lcEditWk !== currentWeek) ? setLine(ex, personName(data, activeTab), false, null) : lastLine(ex, prev)}</div>{/* v2.132.1 (L1): editing a logged week says what was logged */}
                {!(editPrev && window._lcEditWk != null && weekEntry(ex, window._lcEditWk)) && nextTarget(ex) && !(window._lcEditWk != null && window._lcEditWk !== currentWeek) && <div data-testid="log-last-line" style={{ fontSize: 11, fontWeight: 600, color: "var(--lc-banner-text2, #1e3a8a)", lineHeight: 1.4, marginTop: 4 }}>{lastLine(ex, prev)}</div>}{/* v2.135.0: a logged week shows only what was logged; no target → only the last session */}
              </div>
              {prevComment && (<div data-layer="info" style={layer("info", { padding: 8, background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 8, marginBottom: 8, border: "1px solid var(--lc-banner-border, #bfdbfe)" })}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "var(--lc-banner-text2, #1e3a8a)", marginBottom: 3 }}>📋 NOTES FROM LAST SESSION</div>
                <div style={{ fontSize: 11, color: "var(--lc-banner-text2, #1e3a8a)", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{dropSetBy(prevComment)}</div>
              </div>)}
              {/* v2.40.0 (night batch P2b): last week's Companion feedback for this exercise — yellow, hidden every time the form opens */}
              {(function() { var lc = prev && (prev.companion || companionFromSession(sessionFeedback, activeTab, logEx.day, ex.name, prev.wk)); if (!lc || !(lc.recommendation || lc.verdict)) return null;
                return (<details data-testid="log-fb" onToggle={function(e) { var t = e.currentTarget.querySelector("[data-fb-toggle]"); if (t) t.textContent = e.currentTarget.open ? "Hide" : "Show"; }} data-layer="info" style={layer("info", { padding: 8, background: "var(--lc-note-bg, #c9d6f8)", borderRadius: 8, marginBottom: 8, border: "1px solid var(--lc-banner-border, #bfdbfe)", color: "var(--lc-banner-text2, #1e3a8a)" })}>
                  <summary style={{ fontSize: 10, fontWeight: 700, cursor: "pointer", display: "flex", justifyContent: "space-between", listStyle: "none" }}><span>💬 COMPANION FEEDBACK (WEEK {prev.wk})</span><span data-fb-toggle="1" style={{ textDecoration: "underline" }}>Show</span></summary>
                  <div style={{ fontSize: 11, lineHeight: 1.5, marginTop: 4 }}>
                    {lc.recommendation && <div><b>Recommendation:</b> {lc.recommendation}</div>}
                    {lc.verdict && <div><b>Why:</b> {lc.verdict}</div>}
                    <div data-testid="log-fb-decision"><b>You:</b> {lc.decision === "accepted" ? "accepted it" : lc.decision === "rejected" || lc.decision === "declined" ? "didn't accept it" : "didn't decide"}{lc.decisionNote ? " — " + lc.decisionNote : ""}</div>
                  </div>
                </details>); })()}
              {/* v2.40.0 (night batch P2c): one small line — range + why */}
              {(function() { var st = displayStatus(ex, autoStatus), why = whyLine(ex, st), rl = rangeLabel(ex); return (why || rl) ? <div data-testid="log-why" style={{ fontSize: 10, color: "#475569", marginBottom: 6, lineHeight: 1.4 }}>{rl && <b style={{ color: "#334155" }}>{rl} · </b>}{why}</div> : null; })()}
              {prev && !wkPast && <Button variant={editPrev ? "cancel" : "secondary"} onClick={() => { setEditPrev(!editPrev); setLogSkipped(false); /* v2.129.1 (K5): the form shows the week it is on */ if (!editPrev) { window._lcEditWk = prev.wk; setLogSets(logSetsFrom(prev, 3)); setLogWeek(String(prev.wk)); setLogFullRange(prev.fullRange || ""); setLogGoodForm(prev.goodForm || ""); setLogComment(prev.note || ""); } else { setLogSets(logSetsFrom(prev, 3).map(function(x) { return { w: x.w, r: "" }; })); window._lcEditWk = null; setLogWeek(String(currentWeek)); setLogFullRange(""); setLogGoodForm(""); setLogComment(""); } }} style={editPrev ? Object.assign({}, btnLog, { background: "#f1f5f9", color: "#334155", border: "1px solid #cbd5e1", marginBottom: 8 }) : { ...btnST, marginBottom: 8, fontSize: 11, background: "#f1f5f9" }}>{editPrev ? "Cancel Edit — Log New Instead" : "Edit Previous Entry"}</Button>}   {/* v2.108.0 (X4): Cancel Edit = My Eating's grey Cancel/Re-check colours at the card's Log button size */}
              <div data-testid="log-entry-card" data-formcard="true" data-layer="form" style={formCard({ marginTop: 4 })}>
              <div style={{ marginBottom: 8 }}><label htmlFor="log-week" style={labelStyle}>Week</label><input id="log-week" type="number" inputMode="numeric" value={logWeek} onChange={e => setLogWeek(e.target.value)} style={{ ...inputStyle, width: 80 }} /></div>
              <div data-testid="log-sets" aria-disabled={logSkipped || undefined} style={{ opacity: logSkipped ? 0.45 : 1 }}>
              {(() => { var exTypeName = ex.exType || getExerciseType(ex.name); var etc = getExerciseTypeConfig(exTypeName); var numSets = ex.sets || 3; var showM1 = etc.metric1 !== "none"; var m1ph = etc.metric1Label ? etc.metric1Label.replace(/\s*\(.*\)/,"") : "value"; var m2ph = etc.metric2Label ? etc.metric2Label.replace(/\s*\(.*\)/,"") : "value"; var showM2 = etc.metric2 !== "none"; var setsLabel = etc.hasSets ? "Sets" : "Log"; return (<div><div style={{ fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 6 }}>{etc.hasSets ? setsLabel + " (" + (showM1 ? m1ph : "") + (showM1 && showM2 ? " × " : "") + (showM2 ? m2ph : "") + ")" : "Log (" + (showM1 ? m1ph : "") + (showM1 && showM2 ? " / " : "") + (showM2 ? m2ph : "") + ")"}</div>
              {logSets.slice(0, etc.hasSets ? numSets : 1).map((s, i) => (<div key={i} style={{ display: "flex", gap: 8, marginBottom: 6, alignItems: "center" }}>{etc.hasSets && <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", width: 20 }}>S{i + 1}</span>}{showM1 && <input type="number" disabled={logSkipped} placeholder={m1ph} value={s.w} onChange={e => { const n = [...logSets]; n[i] = { ...n[i], w: e.target.value }; setLogSets(n); }} style={{ ...inputStyle, width: 80 }} />}{showM1 && showM2 && <span style={{ color: "#475569" }}>×</span>}{showM2 && <input type="number" disabled={logSkipped} placeholder={m2ph} value={s.r} onChange={e => { const n = [...logSets]; n[i] = { ...n[i], r: e.target.value }; setLogSets(n); }} style={{ ...inputStyle, width: 80 }} />}</div>))}</div>); })()}
              </div>

              {/* v2.40.0 (night batch P2e): Skipped this session — between the sets and Session Quality */}
              <label data-testid="log-skipped" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6, fontSize: 12, fontWeight: 600, color: "#334155", cursor: "pointer" }}>
                <input type="checkbox" checked={!!logSkipped} onChange={function(e) { setLogSkipped(e.target.checked); setLogNeedChoice(""); }} style={{ width: 18, height: 18 }} /> Skipped this session
                <span style={{ fontWeight: 400, color: "#475569", fontSize: 11 }}>{logSkipped ? "— add why in My Notes if you like" : ""}</span>
              </label>
              {skipCheckIn(ex) && <div data-testid="log-skip-checkin" role="note" data-layer="info" style={layer("info", { fontSize: 11, color: "var(--lc-heading, #1e3a5f)", background: "var(--lc-note-bg, #c9d6f8)", border: "1px solid var(--lc-banner-border, #bfdbfe)", borderRadius: 6, padding: "4px 8px", marginTop: 4 })}>{skipCheckIn(ex)}</div>}
              {/* Quality toggles — Full Range / Completed in One + Good Form */}
              {isCardioEx(ex) ? (<>   {/* v2.47.0 (brief 24 Nov P2): cardio — How hard did it feel? (Form only where it makes sense, e.g. rowing) */}
              <div data-testid="session-quality" data-kind="cardio" data-layer="L2" style={layer("L2", { marginTop: 10, padding: 10, background: accentLight, borderRadius: 8, border: "1px solid " + accentBorder })}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#475569", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>Session Quality</div>
                {[["effort", "How hard did it feel?", logEffort, setLogEffort, EFFORT]].concat(cardioHasForm(ex) ? [["form", "Good Form", logGoodForm, setLogGoodForm, [["working", "Working towards"], ["good", "Good"]]]] : []).map(function(q) { var missing = !!logNeedChoice && !q[2]; return (
                  <div key={q[0]} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#334155", marginBottom: 4 }}>{q[1]}</div>
                    <div data-testid={"quality-" + q[0]} data-field="group" data-missing={missing ? "true" : "false"} style={{ display: "flex", borderRadius: 8, overflow: "hidden", background: "#fff", border: missing ? "2px solid #dc2626" : "1px solid #cbd5e1" }}>
                      {q[4].map(function(o, oi) { var sel = q[2] === o[0]; var on = o[0] === "hard" || o[0] === "working" ? "#b45309" : "#166534"; return (
                        <Button variant="keep" keep="quality" key={o[0]} type="button" aria-pressed={sel} onClick={function() { q[3](o[0]); }} style={{ flex: 1, padding: "9px 4px", border: "none", borderLeft: oi ? "1px solid #cbd5e1" : "none", fontSize: 12, fontWeight: sel ? 700 : 500, cursor: "pointer", background: sel ? on : "#fff", color: sel ? "#fff" : "#334155", minHeight: 24 }}>{o[1]}</Button>
                      ); })}
                    </div>
                  </div>
                ); })}
                <div style={{ fontSize: 9, color: "#475569", marginTop: 2, fontStyle: "italic" }}>Easy or About right lets the pill move up when you reach your target; Very hard keeps it at Consolidate.</div>
              </div>
              {logNeedChoice && (!logEffort || (cardioHasForm(ex) && !logGoodForm)) && <div role="alert" data-testid="log-need-choice" style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: "#b91c1c" }}>{logNeedChoice}</div>}
              </>) : (() => { var exTypeName2 = ex.exType || getExerciseType(ex.name); var isWeightType = ["weights","bodyweight","timed_hold","stretching"].indexOf(exTypeName2) >= 0; var toggle1Label = isWeightType ? "Full Range of Motion" : "Completed in One"; var toggle1Tip = isWeightType ? "Full controlled movement through the complete range" : "Completed without stopping and restarting";
              return (<>
              <div data-testid="session-quality" data-layer="L2" style={layer("L2", { marginTop: 10, padding: 10, background: accentLight, borderRadius: 8, border: "1px solid " + accentBorder })}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#475569", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.5px" }}>Session Quality</div>
                {[["range", toggle1Label, logFullRange, setLogFullRange], ["form", "Good Form", logGoodForm, setLogGoodForm]].map(function(q) { var missing = !!logNeedChoice && !q[2]; return (
                  <div key={q[0]} style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "#334155", marginBottom: 4 }}>{q[1]}</div>
                    <div data-testid={"quality-" + q[0]} data-field="group" data-missing={missing ? "true" : "false"} style={{ display: "flex", borderRadius: 8, overflow: "hidden", background: "#fff", border: missing ? "2px solid #dc2626" : "1px solid #cbd5e1" }}>
                      {[["working", "Working towards"], ["good", "Good"]].map(function(o, oi) { var sel = q[2] === o[0]; return (
                        <Button variant="keep" keep="quality" key={o[0]} aria-pressed={sel} onClick={function() { q[3](o[0]); }} style={{ flex: 1, padding: "9px 4px", border: "none", borderLeft: oi ? "1px solid #cbd5e1" : "none", fontSize: 12, fontWeight: sel ? 700 : 500, cursor: "pointer", background: sel ? (o[0] === "good" ? "#166534" : "#b45309") : "#fff", color: sel ? "#fff" : "#475569" }}>{o[1]}</Button>
                      ); })}
                    </div>
                  </div>
                ); })}
                <div style={{ fontSize: 9, color: "#475569", marginTop: 2, fontStyle: "italic" }}>{toggle1Tip}</div>
              </div>
              {logNeedChoice && (!logFullRange || !logGoodForm) && <div role="alert" data-testid="log-need-choice" style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: "#b91c1c" }}>{logNeedChoice}</div>}
              </>); })()}

              <div style={{ marginTop: 8 }}>
                <label htmlFor="log-progression-select" style={labelStyle}>Progression</label>
                <select id="log-progression-select" value={logOverride} onChange={function(e) { setLogOverride(e.target.value); }} style={{ width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12, marginBottom: 8, background: logOverride === "reduce" ? "#fee2e2" : logOverride === "maintain" ? "#fef3c7" : logOverride === "reduce" ? "#fee2e2" : "#fff" }}>
                  {PROGRESSION.map(function(o) { return <option key={o[0]} value={o[0]}>{o[1]}</option>; })}   {/* v2.42.0 (night batch P3): exactly these three */}
                </select>
              </div>
              <div style={{ marginTop: 4 }}><label htmlFor="log-notes" style={labelStyle}>My Notes (carried to next session)</label><textarea id="log-notes" value={logComment} onChange={e => setLogComment(e.target.value)} placeholder="Notes for next session..." style={{ ...inputStyle, minHeight: 50, resize: "vertical" }} /></div>
              <div style={{ marginTop: 8, marginBottom: 4 }}>
                <div style={{ display: "flex", background: accentMid, borderRadius: 6, padding: 2, marginBottom: 6 }}>
                  <PersonTabs testId="log-person-tabs" people={peopleOf(data)} activeKey={activeTab} rowStyle={{ gap: 0 }}
                    tabStyle={{ padding: "5px 10px", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                    activeStyle={{ background: "#fff", color: "#0f172a" }} inactiveStyle={{ background: "transparent", color: "rgba(255,255,255,0.9)" }}
                    onSelect={function(tab) {
                      // Save current form state before switching
                      if (!window._dualLogState) window._dualLogState = {};
                      // Save current form state — check if user actually changed values from what was loaded
                      var _origState = window._dualLogState[activeTab] && window._dualLogState[activeTab]._orig ? window._dualLogState[activeTab]._orig : null;
                      var _curSets = logSets.map(function(s) { return s.w + "x" + s.r; }).join(",");
                      var _wasEdited = true;
                      if (_origState) { _wasEdited = _origState.sets !== _curSets || _origState.comment !== logComment || !!_origState.skipped !== !!logSkipped; }   /* v2.129.1 (K5): ticking/unticking Skipped is an edit */
                      window._dualLogState[activeTab] = { sets: logSets.map(function(s) { return { w: s.w, r: s.r }; }), comment: logComment, override: logOverride, week: logWeek, fullRange: logFullRange, goodForm: logGoodForm, skipped: !!logSkipped, _edited: _wasEdited };   /* v2.129.1 (K5): each person's own Skipped box */
                      // Switch tab
                      setActiveTab(tab);
                      loadUserSettings(tab); /* the person being logged becomes the fully active person */
                      // Restore other tab state if exists
                      if (window._dualLogState[tab]) {
                        var st = window._dualLogState[tab];
                        setLogSets(st.sets.map(function(s) { return { w: s.w, r: s.r }; }));
                        setLogComment(st.comment || "");
                        setLogOverride(st.override || "standard");
                        setLogWeek(st.week || "");
                        setLogFullRange(st.fullRange || "");
                        setLogGoodForm(st.goodForm || "");
                        setLogSkipped(!!st.skipped);
                      } else {
                        setLogSkipped(false);
                        // Load from other person's exercise data — check current week first
                        var otherEx = data[tab] && data[tab].exercises && data[tab].exercises[logEx.day] ? data[tab].exercises[logEx.day][logEx.idx] : null;
                        if (otherEx) {
                          var otherCurWk = calcWeek(data.config.trainingStart);
                          var otherCurEntry = null;
                          var _oci = findWeekIdx(otherEx.prog, otherCurWk); if (_oci >= 0) otherCurEntry = otherEx.prog[_oci]; // D23
                          if (otherCurEntry) {
                            // Current week data exists — pre-fill from it
                            var ocReps = otherCurEntry.r ? parseReps(otherCurEntry.r) : [];
                            var ocSets = logSetsFrom(otherCurEntry, 3);
                            setLogSets(ocSets);
                            var ocComment = otherCurEntry.note || "";
                            setLogComment(ocComment);
                            setLogWeek(String(otherCurWk));
                            setLogOverride("standard");
                            var ocFR = otherCurEntry.fullRange || ""; var ocGF = otherCurEntry.goodForm || ""; var ocSk = !!otherCurEntry.skipped; setLogSkipped(ocSk);   /* v2.129.1 (K5) */
                            setLogFullRange(ocFR); setLogGoodForm(ocGF);
                            // Record original state for edit detection
                            if (!window._dualLogState) window._dualLogState = {};
                            window._dualLogState[tab] = { sets: ocSets, comment: ocComment, override: "standard", week: String(otherCurWk), fullRange: ocFR, goodForm: ocGF, _edited: false, skipped: ocSk, _orig: { skipped: ocSk, sets: ocSets.map(function(s){return s.w+"x"+s.r;}).join(","), comment: ocComment } };
                          } else {
                            // No current week data — load from last entry as before
                            var otherLast = previousEntry(otherEx.prog, otherCurWk); // D23
                            var oReps = otherLast && otherLast.r ? parseReps(otherLast.r) : [];
                            var oSets = prefillSets(otherEx, otherLast, 3) || (otherLast ? logSetsFrom(otherLast, 3) : [{ w: "", r: "" }, { w: "", r: "" }, { w: "", r: "" }]);   // v2.105.0 (E1): the other person's target too
                            setLogSets(oSets);
                            setLogComment("");
                            setLogOverride("standard"); setLogWeek(String(otherCurWk)); // D23: never inherit the other person's week
                            var olFR = ""; var olGF = ""; // D12: a new entry starts unselected
                            setLogFullRange(olFR); setLogGoodForm(olGF);
                            // Record original state for edit detection
                            if (!window._dualLogState) window._dualLogState = {};
                            window._dualLogState[tab] = { sets: oSets, comment: "", override: "standard", week: String(otherCurWk), fullRange: olFR, goodForm: olGF, _edited: false, _orig: { sets: oSets.map(function(s){return s.w+"x"+s.r;}).join(","), comment: "" } };
                          }
                        }
                      }
                    }} />
                </div>
              </div>
              <FloatingSave targetId="log-actions" onClick={saveLog} disabled={!logSkipped && !logSets[0].r} label={editPrev ? "Update" : "Save"} />{/* v2.20.0: Save stays reachable on the long log form */}
              <div id="log-actions" data-testid="log-actions" style={{ display: "flex", gap: 8, marginTop: 10 }}><Button variant="primary" onClick={saveLog} disabled={!logSkipped && !logSets[0].r} style={{ ...btnP(logSkipped || !!logSets[0].r), flex: 1 }}>{editPrev ? "Update" : "Save"}</Button><Button variant="cancel" onClick={() => { setLogEx(null); if (_exLogOwnsPanel === day + "|" + i) setSelectedEx(null); _exLogOwnsPanel = null; }} style={btnS}>Cancel</Button></div>
              </div>{/* Z9.1-4: end of the entry form card */}
              <p style={{ fontSize: 9, color: "#475569", textAlign: "center", margin: "8px 0 0", fontStyle: "italic", lineHeight: 1.3 }}>It's important to track accurate and honest information for your companion to give you the most appropriate feedback</p>
            </div>);
          })()}
                    
                      <div style={{marginTop:16}}>
                      <div style={{ padding: 12 }}>
                  {exList.filter(function(x,xi){return xi===i;}).map(function(ex) { var exIdx = i; return (<div key={exIdx} style={{ marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #e2e8f0" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{ex.name}</div>
                      {/* v2.140.0 (N5): no forward pill in the Progress panel */}
                    </div>
                    {ex.notes && <div style={{ fontSize: 10, color: "var(--lc-note-text, #0f2970)", background: "var(--lc-pill-bg, #edf1fd)", border: "1px solid var(--lc-note-bg, #c9d6f8)", padding: "3px 7px", borderRadius: 4, marginBottom: 6 }}>{showNotes(ex.notes)}</div>}
                    {(() => { var _etc = getExerciseTypeConfig(ex.exType || getExerciseType(ex.name)); var _h1 = _etc.metric1 !== "none" ? _etc.metric1Label.replace(/\s*\(.*\)/,"").toUpperCase() : ""; var _h2 = _etc.metric2 !== "none" ? _etc.metric2Label.replace(/\s*\(.*\)/,"").toUpperCase() : ""; return (<div style={{ display: "flex", gap: 6, padding: "3px 0", marginBottom: 2, fontSize: 9, color: "#475569", fontWeight: 600 }}>
                      <span style={{ width: 40 }}>WEEK</span>{_h1 && <span style={{ width: 55 }}>{_h1}</span>}{_h2 && <span style={{ width: 65 }}>{_h2}</span>}<span style={{ flex: 1 }}></span>
                    </div>); })()}
                    {ex.prog && ex.prog.slice().reverse().slice(0, selectedEx && selectedEx.showAll ? 999 : 4).map(function(pr, pi) { var realPi = ex.prog.length - 1 - pi; return (<div key={pi}><div style={{ display: "flex", gap: 4, alignItems: "center", padding: "3px 0", borderBottom: "1px solid #f1f5f9", fontSize: 11, overflow: "hidden" }}>
                      <span data-testid="prog-wk" style={{ width: 40, textAlign: "center", fontWeight: 600, color: "#334155" }}>{pr.wk}</span>
                      {isSkippedEntry(pr) ? <span data-testid="prog-skipped" style={{ width: 135, fontSize: 11, color: "#64748b", fontStyle: "italic" }}>Skipped{pr.note ? " — " + pr.note : ""}</span> : <>   {/* v2.37.0: a skipped week, greyed */}
                      <span data-testid="prog-weight" style={{ width: 70, fontSize: 11 }}>{weightLabel(pr) || pr.w}</span>
                      <span style={{ width: 65, fontSize: 11 }}>{pr.r}</span></>}
                      <span style={{ flex: 1, minWidth: 0 }}></span>
                      <Button variant="open" aria-label={"Open week " + pr.wk} onClick={function() { openEntry(day, exIdx, realPi); }} style={Object.assign({}, btnOpen, { flexShrink: 0 })}>Open</Button>
                    </div>{setsDiffer(pr) && <div data-testid="prog-sets" style={{ fontSize: 10, color: "#475569", padding: "0 0 4px 44px" }}>Sets: {fmtEntry(pr)}</div>}{/* v2.16.4: Form/Range shown only inside the Open card (JC: pills under rows looked cluttered) */}{openProg && openProg.day === day && openProg.exIdx === exIdx && openProg.progIdx === realPi && renderEntryForm(ex)}</div>); })}
                    {(!ex.prog || ex.prog.length === 0) && <div style={{ fontSize: 10, color: "#475569" }}>No progression data yet</div>}
                    {ex.prog && ex.prog.length > 4 && <Button variant="link" onClick={function(){setSelectedEx(Object.assign({},selectedEx,{showAll:!selectedEx.showAll}));}} style={{width:"100%",padding:6,background:"none",border:"1px solid #e2e8f0",borderRadius:6,fontSize:11,color:accent,cursor:"pointer",marginBottom:6}}>{selectedEx && selectedEx.showAll ? "▲ Show less" : "▼ View more (" + (ex.prog.length - 4) + " entries)"}</Button>}
                    <Button variant="add" onClick={async function() { var nd = JSON.parse(JSON.stringify(data)); var wk = calcWeek(nd.config.trainingStart); var existWk = -1; for (var awi = 0; awi < nd[activeTab].exercises[day][exIdx].prog.length; awi++) { if (nd[activeTab].exercises[day][exIdx].prog[awi].wk === wk) { existWk = awi; break; } }
                      if (existWk >= 0) { if (!confirm("Week " + wk + " already exists. OK = Update, Cancel = Go back")) return; nd[activeTab].exercises[day][exIdx].prog[existWk].w = ex.current || "0kg"; nd[activeTab].exercises[day][exIdx].prog[existWk].r = ex.reps || "0"; } else { nd[activeTab].exercises[day][exIdx].prog.push({ wk: wk, w: ex.current || "0kg", r: ex.reps || "0", note: "" }); } var latestNote = nd[activeTab].exercises[day][exIdx].prog[nd[activeTab].exercises[day][exIdx].prog.length-1].note || ""; nd[activeTab].exercises[day][exIdx].notes = latestNote; await saveData(nd); setFormMsg("✓ Week " + wk + " added"); setTimeout(function() { setFormMsg(""); }, 2000); }} style={{...btnAdd, marginTop: 4}}>+ Add Week</Button>

                    
                    {ex.prog && ex.prog.length >= 2 && (() => {
                      var _chartTC = getExerciseTypeConfig(ex.exType || getExerciseType(ex.name));
                      var repData = ex.prog.filter(function(pp) { return !isSkippedEntry(pp); }).map(function(pr) { return { wk: pr.wk, v: chartNum(pr.w) }; });
                      var chartSeries = [];
                      if (_chartTC.metric1 !== "none") {
                        chartSeries.push({ label: _chartTC.chartLabel1, color: accent, data: repData });
                      }
                      if (_chartTC.metric2 !== "none" && _chartTC.metric1 === "none") {
                        var m2Data = ex.prog.filter(function(pp) { return !isSkippedEntry(pp); }).map(function(pr) { return { wk: pr.wk, v: chartNum(pr.r) }; });
                        chartSeries.push({ label: _chartTC.chartLabel1, color: accent, data: m2Data });
                      }
                      if (_chartTC.chartLabel2 && _chartTC.metric1 !== "none" && _chartTC.metric2 !== "none" && !_chartTC.hasSets) {
                        var m2Data2 = ex.prog.filter(function(pp) { return !isSkippedEntry(pp); }).map(function(pr) { return { wk: pr.wk, v: chartNum(pr.r) }; });
                        chartSeries.push({ label: _chartTC.chartLabel2, color: "#b45309", data: m2Data2 });
                      }
                      if (chartSeries.length === 0) return null;
                      // v2.151.0 (Y13, Architect 20 Dec): the old second line (weight or reps × the planned sets) wasn't a real number.
                      // Volume = what was actually done each week (every set logged), in its own chart with its own scale.
                      var _vType = ex.exType || getExerciseType(ex.name);
                      var volLabel = { weights: "Volume (kg lifted)", bodyweight: "Total reps", timed_hold: "Total (sec)", stretching: "Total (sec)" }[_vType];
                      var volData = volLabel ? ex.prog.filter(function(pp) { return !isSkippedEntry(pp); }).map(function(pr) { var vv = entryVolume(pr, _vType); return { wk: pr.wk, v: vv > 0 ? vv : null }; }) : [];
                      var showVol = volData.some(function(d) { return d.v > 0; });
                      return (<div style={{ marginTop: 12 }}>
                        <FullChart start={data.config && data.config.trainingStart} title={ex.name + " Progress"} series={chartSeries} height={140} />
                        {showVol && <div data-testid="prog-volume-chart" style={{ marginTop: 10 }}><FullChart start={data.config && data.config.trainingStart} title={ex.name + " " + volLabel} series={[{ label: volLabel, color: "#b45309", data: volData }]} height={120} /></div>}
                      </div>);
                    })()}
                    {ex.prog && ex.prog.length < 2 && <div style={{ fontSize: 11, color: "#475569", textAlign: "center", padding: 12, marginTop: 8 }}>Need 2+ weeks of data to show chart</div>}
                    <div style={{marginTop:12}}>
                      <Button variant="keep" keep="accordion" onClick={function(){setExInfoOpen(!exInfoOpen);}} style={{background:"none",border:"1px solid #e2e8f0",borderRadius:6,padding:"6px 10px",fontSize:11,fontWeight:600,color:"#475569",cursor:"pointer",width:"100%",textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span>ℹ️ Exercise Information</span>
                        <span style={{fontSize:9,color:"#475569"}}>{exInfoOpen ? "▲" : "▼"}</span>
                      </Button>
                    </div>
                    {exInfoOpen && (<div>
                    {ex.exerciseGuide && (
                    <div style={{marginTop:12,padding:10,background:"#f0fdf4",borderRadius:8,border:"1px solid #bbf7d0"}}>
                      <div style={{fontSize:10,fontWeight:700,color:"#166534",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>📖 Exercise Guide</div>
                      <div style={{fontSize:11,color:"#15803d",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{ex.exerciseGuide}</div>
                    </div>
                    )}
                    {ex.prePostGuide && (
                    <div data-layer="info" style={layer("info", {marginTop:12,padding:10,background: "var(--lc-note-bg, #c9d6f8)",borderRadius:8,border:"1px solid var(--lc-banner-border, #bfdbfe)"})}>
                      <div style={{fontSize:10,fontWeight:700,color: "var(--lc-banner-text, #1e40af)",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>🧘 Pre & Post Exercise</div>
                      <div style={{fontSize:11,color: "var(--lc-link, #1d4ed8)",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{ex.prePostGuide}</div>
                    </div>
                    )}
<div style={{marginTop:12}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#0f172a",marginBottom:4}}>Progression Rules</div>
                      <textarea value={ex.progressionNotes || "Progression: build reps to target then increase weight. User defines increment method and ranges."} onChange={async function(e) { var nd=JSON.parse(JSON.stringify(data)); var exs=nd[activeTab].exercises[day]; if(exs&&exs[i]) { exs[i].progressionNotes=e.target.value; await saveData(nd); }}} style={{width:"100%",padding:8,border: "1px solid #cbd5e1",borderRadius: 8,fontSize:11,color:"#475569",background:"#fff",minHeight:60,resize:"vertical",lineHeight:1.4,boxSizing:"border-box"}} />
                    </div>
                    </div>)}
                    <div style={{marginTop:12,paddingTop:8,borderTop:"1px solid #e2e8f0"}}>
                      <div style={{fontSize:11,fontWeight:700,color:"#0f172a",marginBottom:6}}>Exercise Settings</div>
                      <div style={{display:"flex",gap:6}}>
                        <Button variant="edit" onClick={function(){
                          var curType = ex.exType || getExerciseType(ex.name);
                          var tc = getExerciseTypeConfig(curType);
                          var curM1 = ex.current || tc.defaultM1;
                          var curM2 = (ex.reps || tc.defaultM2).replace(/x\d+$/,"");
                          setSelectedEx({day:day,idx:i});
                          setAddExConfirm({name:ex.name,type:curType,sets:ex.sets||3,m1:curM1,m2:curM2,progression:ex.progressionNotes||"Double progression: build reps to target then increase weight.",notes:ex.notes||"",exerciseGuide:ex.exerciseGuide||"",prePostGuide:ex.prePostGuide||"",isCustom:false,_editMode:true,_editDay:day,_editIdx:i});
                          setAddExOpen(false);
                        }} style={{...btnEdit,flex:1}}>✎ Edit</Button>
                        <Button variant="danger" onClick={async function(){if(confirm("Delete "+ex.name+"?\n\nThis removes this exercise and its progress history. You can Undo straight after, or restore it from Settings → Recently deleted for 30 days.")){var nd=JSON.parse(JSON.stringify(data));var exs=nd[activeTab].exercises[day];if(exs){deleteExercise(nd[activeTab],day,i);await saveData(nd);setSelectedEx(null);setLogEx(null);}}}} style={{...btnDelete,flex:1}}>🗑 Delete</Button>
                      </div>
                      <Button variant="danger-soft" onClick={async function(){
                        var stopping = !ex.stopped;
                        if (stopping && !confirm("Stop " + ex.name + "?\n\nIt will move to Stopped Exercises with all its progress kept. You can restart it any time from Exercise Settings.")) return;
                        var nd = JSON.parse(JSON.stringify(data)); var t = nd[activeTab].exercises[day][i];
                        if (stopping) { t.stopped = true; t.stoppedAt = new Date().toISOString(); } else { delete t.stopped; delete t.stoppedAt; }
                        await saveData(nd); setSelectedEx(null); setLogEx(null);
                        setFormMsg(stopping ? "⏸ Stopped " + ex.name : "▶ Restarted " + ex.name); setTimeout(function(){ setFormMsg(""); }, 3000);
                      }} style={{...(ex.stopped ? btnAction : btnMuted), width:"100%", marginTop:6, padding:"8px 10px", fontSize:11, fontWeight:600}}>{ex.stopped ? "▶ Restart Exercise" : "⏸ Stop Exercise"}</Button>
                    </div>
                    {/* Inline edit form when editing this exercise */}
                    {addExConfirm && addExConfirm._editMode && addExConfirm._editDay===day && addExConfirm._editIdx===i && (
                    <div data-formcard="true" data-layer="form" style={formCard({ marginTop: 12, padding: 10 })}>
                      <div style={{fontSize:11,fontWeight:700,color:accent,marginBottom:2}}>{(p.profile && p.profile.name) || activeTab}</div>
                      <div style={{fontSize:14,fontWeight:700,marginBottom:8}}>Edit: {addExConfirm.name}</div>
                      {addExConfirm._generating && <div role="status" data-testid="ex-generating" data-layer="info" style={layer("info", {fontSize:12,fontWeight:600,color: "var(--lc-heading, #1e3a5f)",marginBottom:8,padding:8,background: "var(--lc-note-bg, #c9d6f8)",borderRadius:8,display:"flex",alignItems:"center",gap:6})}><span aria-hidden="true" style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⟳</span> Your Companion is looking for recommendations…</div>}{addExConfirm._failed && addExConfirm._offer && <div role="status" data-testid="ex-gen-failed" data-layer="info" style={layer("info", {fontSize:12,color:"#92400e",background:"var(--lc-note-bg, #c9d6f8)",border:"1px solid var(--lc-banner-border, #bfdbfe)",borderRadius:8,padding:8,marginBottom:8})}>Your Companion couldn't prepare a plan just now.<div style={{display:"flex",gap:6,marginTop:6}}><Button variant="secondary" type="button" data-testid="ex-gen-retry" onClick={function(){ startExGen(addExConfirm._spec || { name: addExConfirm.name, type: addExConfirm.type }); }} style={{...btnS,flex:1}}>Try again</Button><Button variant="primary" type="button" data-testid="ex-gen-self" onClick={function(){ setAddExConfirm(Object.assign({}, addExConfirm, { _offer: false })); }} style={{...btnS,flex:1}}>Fill in myself</Button></div></div>}{!addExConfirm._editMode && !addExConfirm._offer && !addExConfirm.type && <div role="status" data-testid="ex-gen-type-first" style={{fontSize:11,color:"#92400e",marginBottom:8}}>Choose the type first, then fill in the rest.</div>}
                      {addExLoading && !addExConfirm._generating && <div style={{fontSize:11,color:"#475569",marginBottom:8,display:"flex",alignItems:"center",gap:6}}><span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⟳</span> Your Companion is looking for recommendations…</div>}
                      <fieldset disabled={!!addExConfirm._generating} data-testid="ex-add-fields" style={{border:0,padding:0,margin:0,minWidth:0}}>
                      <div style={{display:"flex",gap:8,marginBottom:8}}>
                        <div style={{flex:1}}>
                          <label style={labelStyle}>Type</label>
                          <SheetSelect label="Exercise type" title="Choose the exercise type" testId="ex-type" value={addExConfirm.type} options={Object.keys(EXERCISE_TYPES).map(function(t){return { value: t, label: EXERCISE_TYPES[t].label };})} onChange={function(v){var tc=getExerciseTypeConfig(v);var blank=!addExConfirm.type;setAddExConfirm(Object.assign({},addExConfirm,{type:v,sets:blank?"":tc.defaultSets,m1:blank?"":tc.defaultM1,m2:blank?"":tc.defaultM2}));}} style={{width:"100%"}} />
                        </div>
                        <div style={{width:70}}>
                          <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).hasSets ? "Sets" : "Sessions"}</label>
                          <input type="number" aria-label={(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).hasSets ? "Sets" : "Sessions"} value={addExConfirm.sets} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{sets:parseInt(e.target.value)||1}));}} style={{...inputStyle,width:"100%",minHeight:44,boxSizing:"border-box"}} min="1" max="10" />
                        </div>
                      </div>
                      <div style={{display:"flex",gap:8,marginBottom:8}}>
                        {(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric1 !== "none" && (
                          <div style={{flex:1}}>
                            <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric1Label}</label>
                            <input value={addExConfirm.m1} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{m1:e.target.value}));}} style={{...inputStyle,width:"100%"}} />
                          </div>
                        )}
                        {(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric2 !== "none" && (
                          <div style={{flex:1}}>
                            <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric2Label}</label>
                            <input value={addExConfirm.m2} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{m2:e.target.value}));}} style={{...inputStyle,width:"100%"}} />
                          </div>
                        )}
                      </div>
                      <div style={{marginBottom:8}}>
                        <label style={labelStyle}>Progression Rules</label>
                        <textarea value={addExConfirm.progression} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{progression:e.target.value}));}} style={{...inputStyle,width:"100%",minHeight:60,resize:"vertical",boxSizing:"border-box"}} />
                      </div>
                      <div style={{marginBottom:10}}>
                        <label style={labelStyle}>My Notes (equipment / form)</label>
                        <textarea value={addExConfirm.notes||""} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{notes:e.target.value}));}} placeholder="Optional notes..." style={{...inputStyle,width:"100%",minHeight:40,resize:"vertical",boxSizing:"border-box"}} />
                      </div>
                      </fieldset>
                      <div style={{marginBottom:10}}>
                        <Button variant="ai" onClick={async function(){
                          setAddExLoading(true);
                          try {
                            var prof3 = (data[activeTab] || (activeTab === "jc" ? data.jc : data.becks)).profile || {};
                            var profileInfo3 = buildExProfileInfo(prof3);
                            var typeCfg3 = getExerciseTypeConfig(addExConfirm.type);
                            var prompt3 = "Exercise: " + addExConfirm.name + " (type: " + typeCfg3.label + "). Person: " + profileInfo3 + ".\nReturn ONLY JSON: {\"exerciseGuide\":\"A concise how-to guide for performing this exercise correctly. Cover: starting position, movement execution with emphasis on full range of motion, breathing pattern, tempo recommendation (e.g. 3-second eccentric), and the most common mistakes to avoid. Write in direct 2nd person. 3-5 short sentences.\",\"prePostGuide\":\"Recommended warm-up stretches and preparation BEFORE this specific exercise, and cool-down stretches AFTER it. Customise to the muscle groups this exercise targets and this person's profile. Format as: PRE: 2-3 specific stretches/movements with brief instruction. POST: 2-3 specific stretches with brief instruction. Write in direct 2nd person. Keep each stretch to one sentence.\"}";
                            var resp3 = await fetch("https://api.anthropic.com/v1/messages", {method:"POST",headers:{ "x-lc-feature": "autoInfo","Content-Type":"application/json","x-api-key":await window.ensureApiKey(),"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:600,messages:[{role:"user",content:prompt3}]})});
                            var result3 = await resp3.json();
                            var txt3 = ""; if(result3.content){for(var ri3=0;ri3<result3.content.length;ri3++){if(result3.content[ri3].text)txt3+=result3.content[ri3].text;}}
                            var info3 = JSON.parse(txt3.replace(/```json|```/g,"").trim());
                            setAddExConfirm(function(prev){if(!prev)return prev;return Object.assign({},prev,{exerciseGuide:info3.exerciseGuide||prev.exerciseGuide||"",prePostGuide:info3.prePostGuide||prev.prePostGuide||""});});
                          } catch(ae3) { console.error("Guide update failed:", ae3); }
                          setAddExLoading(false);
                        }} disabled={addExLoading} style={{width:"100%",fontSize:11,padding:"8px 0",color:"#fff",border:"none",borderRadius:6,fontWeight:600,cursor:addExLoading?"not-allowed":"pointer",opacity:addExLoading?0.7:1,background:addExLoading?"#94a3b8":GRAD_PRIMARY,textAlign:"center",display:"flex",justifyContent:"center",alignItems:"center",gap:4}}>
                          {addExLoading ? <span>Generating <LoadingDots /></span> : "🔄 Generate / Update Guides"}
                        </Button>
                        {!addExConfirm.exerciseGuide && !addExConfirm.prePostGuide && <div style={{fontSize:9,color:"#475569",textAlign:"center",marginTop:4,fontStyle:"italic"}}>This exercise was added before guides were available — tap above to generate them</div>}
                      </div>
                      {addExConfirm.exerciseGuide && (
                      <div style={{marginBottom:10,padding:10,background:"#f0fdf4",borderRadius:8,border:"1px solid #bbf7d0"}}>
                        <div style={{fontSize:10,fontWeight:700,color:"#166534",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>📖 Exercise Guide</div>
                        <div style={{fontSize:11,color:"#15803d",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{addExConfirm.exerciseGuide}</div>
                        <div style={{fontSize:9,color:"#86efac",marginTop:4,fontStyle:"italic"}}>Prepared by your Companion — please check it</div>
                      </div>
                      )}
                      {addExConfirm.prePostGuide && (
                      <div data-layer="info" style={layer("info", {marginBottom:10,padding:10,background: "var(--lc-note-bg, #c9d6f8)",borderRadius:8,border:"1px solid var(--lc-banner-border, #bfdbfe)"})}>
                        <div style={{fontSize:10,fontWeight:700,color: "var(--lc-banner-text, #1e40af)",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>🧘 Pre & Post Exercise</div>
                        <div style={{fontSize:11,color: "var(--lc-link, #1d4ed8)",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{addExConfirm.prePostGuide}</div>
                        <div style={{fontSize:9,color:"#93c5fd",marginTop:4,fontStyle:"italic"}}>Prepared by your Companion — please check it</div>
                      </div>
                      )}
                      <div style={{display:"flex",gap:8}}>
                        <Button variant="primary" onClick={async function(){
                          var c = addExConfirm; var tc = getExerciseTypeConfig(c.type);
                          var nd = JSON.parse(JSON.stringify(data));
                          var m1Val = tc.metric1 === "none" ? (tc.label === "Bodyweight" || tc.label === "Timed Hold" || tc.label === "Stretching/Mobility" ? "BW" : "") : c.m1;
                          var repsStr = c.sets > 1 ? c.m2 + "x" + c.sets : c.m2;
                          var editDay = c._editDay; var editIdx = c._editIdx;
                          var existingEx = nd[activeTab].exercises[editDay][editIdx];
                          existingEx.name = c.name; existingEx.exType = c.type; existingEx.current = m1Val; existingEx.reps = repsStr; existingEx.progressionNotes = c.progression; existingEx.notes = tidyNotes(c.notes || ""); (function() { var _lw = latestEntry(existingEx.prog), _cv = parseProgressionValue(m1Val); delete existingEx.target; if (_cv && _lw && _cv > (parseProgressionValue(_lw.w) || 0)) existingEx.progressionValue = _cv; else delete existingEx.progressionValue; })();   /* v2.20.2: ✎ changes the target weight */ existingEx.sets = c.sets; if (c.exerciseGuide) existingEx.exerciseGuide = c.exerciseGuide; if (c.prePostGuide) existingEx.prePostGuide = c.prePostGuide;
                          await saveData(nd);
                          setFormMsg("✓ " + c.name + " updated"); setTimeout(function(){setFormMsg("");},3000);
                          setAddExConfirm(null); setAddExOpen(false); setAddExSearch("");
                        }} style={{...btnP(true),flex:1}}>Save Changes</Button>
                        <Button variant="cancel" onClick={function(){setAddExConfirm(null);setAddExOpen(false);setAddExSearch("");}} style={btnS}>Cancel</Button>
                      </div>
                    </div>
                    )}
                  </div>); })}
                </div>
                      </div>
                    </div>)}
                    </>)}
                  </div>); };
                  var _nStopped = exList.filter(function(e) { return e.stopped; }).length;
                  var _out = exList.map(function(ex, i) { return ex.stopped ? null : _renderEx(ex, i); });
                  if (_nStopped > 0) {
                    _out.push(<Button variant="outline" key="stopped-toggle" onClick={function(){ setStoppedExOpen(!stoppedExOpen); }} style={{width:"100%",padding:6,background:"none",border:"1px solid #e2e8f0",borderRadius:6,fontSize:11,color:"#475569",cursor:"pointer",marginTop:8}}>{stoppedExOpen ? "▲ Hide Stopped Exercises (" + _nStopped + ")" : "▼ Stopped Exercises (" + _nStopped + ")"}</Button>);
                    if (stoppedExOpen) { exList.forEach(function(ex, i) { if (ex.stopped) _out.push(<div key={"stopped-" + i} data-layer="L3" style={layer("L3", { opacity: 0.8, background: "#f8fafc", borderRadius: 6, marginTop: 6 })}><div style={{ fontSize: 9, fontWeight: 700, color: "#475569", padding: "6px 6px 0", textTransform: "uppercase", letterSpacing: "0.5px" }}>⏸ Stopped</div>{_renderEx(ex, i)}</div>); }); }
                  }
                  return _out; })()}
                  {wkFuture && (function() { var adds = plannedAdds(p, viewWk, day, exList.filter(function(e) { return !e.stopped; }), currentWeek);   /* v2.134.0 (L3): exercises added to this future week's plan, and + Add */
                    return (<>
                      {adds.map(function(a) { var stub = { name: a.name, sets: 3, prog: [] }; return (<div key={a.name} data-testid="plan-added" style={{ padding: "10px 3px", borderTop: "1px solid #cbd5e1" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{a.name}</div>
                            <div style={{ color: "#475569", fontSize: 11, fontWeight: 500 }}><span data-testid="ex-headline">{plannedLine(stub, plannedTarget(p, viewWk, day, a.name))}</span></div>
                            <div style={{ marginTop: 3 }}><span style={{ fontSize: 9, fontWeight: 600, color: "var(--lc-heading, #1e3a5f)", background: "var(--lc-banner-bg, #eff6ff)", padding: "2px 7px", borderRadius: 20, border: "1px solid var(--lc-banner-border, #bfdbfe)" }}>{a.after ? "Added from week " + a.from : "Added to week " + a.from + " only"}</span></div>
                          </div>
                          <Button variant="edit" aria-label={"Plan " + a.name} aria-expanded={planOpen === a.name} onClick={function() { setPlanOpen(planOpen === a.name ? null : a.name); }} style={btnLog}>✏️ Plan</Button>
                        </div>
                        {planOpen === a.name && <PlanPanel ex={stub} wk={viewWk} init={plannedTarget(p, viewWk, day, a.name)} onSave={function(m1, m2) { savePlan(function(q) { setPlanTarget(q, viewWk, day, a.name, m1, m2); }); }} onRemove={function(after) { savePlan(function(q) { removeFromPlan(q, viewWk, day, a.name, after); }); }} onClose={function() { setPlanOpen(null); }} />}
                      </div>); })}
                      <div style={{ padding: "8px 0", borderTop: "1px solid #e2e8f0" }}><PlanAdd wk={viewWk} names={allExNames.filter(function(n) { return !exList.some(function(e) { return !e.stopped && sameExercise(e.name, n); }) && !adds.some(function(a) { return sameExercise(a.name, n); }); })} onAdd={function(name, after) { savePlan(function(q) { addToPlan(q, viewWk, day, name, after); }); }} /></div>
                    </>); })()}
                  

                
                {/* Session Cool-Down */}
                  {p.sessionGuides && p.sessionGuides[day] && p.sessionGuides[day].cooldown && (
                    <div style={{ padding: "10px 6px 8px", borderTop: "1px solid #e2e8f0", marginTop: 2 }}>
                      <div onClick={() => setCoolDownOpen(!coolDownOpen)} style={{ fontSize: 10, fontWeight: 700, color: "#334155" /* Z6 review 10: a plain header like Warm-Up, not link blue */, textTransform: "uppercase", letterSpacing: "0.5px", display: "flex", alignItems: "center", gap: 4, cursor: "pointer", userSelect: "none" }}>🧊 Cool-Down <span style={{ fontSize: 9, fontWeight: 400, color: "#475569", textTransform: "none", letterSpacing: 0 }}>~3 min</span> <span style={{ marginLeft: "auto", fontSize: 10, color: "#475569", transform: coolDownOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▼</span></div>
                      {coolDownOpen && <div style={{ fontSize: 11, color: "#475569", lineHeight: 1.6, whiteSpace: "pre-wrap", marginTop: 6 }}>{p.sessionGuides[day].cooldown}</div>}
                    </div>
                  )}
                {!wkPast && !wkFuture && <>{/* v2.133.0 (L2): adding exercises and session feedback belong to this week */}
                <div style={{padding:"8px 0",borderTop:"1px solid #e2e8f0"}}>
                  {!addExOpen && (!addExConfirm || addExConfirm._editMode) ? (
                    <Button variant="add" onClick={function(){setAddExOpen(true);setAddExSearch("");setAddExConfirm(null);}} style={{...btnAdd,width:"100%",justifyContent:"center",padding:"6px 0"}}>+ Add Exercise</Button>
                  ) : addExConfirm && !addExConfirm._editMode ? (
                    /* ---- CONFIRMATION FORM ---- */
                    <div data-formcard="true" data-layer="form" style={formCard({ padding: 10 })}>
                      <div style={{fontSize:11,fontWeight:700,color:accent,marginBottom:2}}>{(p.profile && p.profile.name) || activeTab}</div>
                      <div style={{fontSize:14,fontWeight:700,marginBottom:8}}>Confirm: {addExConfirm.name}</div>
                      {addExConfirm._generating && <div role="status" data-testid="ex-generating" data-layer="info" style={layer("info", {fontSize:12,fontWeight:600,color: "var(--lc-heading, #1e3a5f)",marginBottom:8,padding:8,background: "var(--lc-note-bg, #c9d6f8)",borderRadius:8,display:"flex",alignItems:"center",gap:6})}><span aria-hidden="true" style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⟳</span> Your Companion is looking for recommendations…</div>}{addExConfirm._failed && addExConfirm._offer && <div role="status" data-testid="ex-gen-failed" data-layer="info" style={layer("info", {fontSize:12,color:"#92400e",background:"var(--lc-note-bg, #c9d6f8)",border:"1px solid var(--lc-banner-border, #bfdbfe)",borderRadius:8,padding:8,marginBottom:8})}>Your Companion couldn't prepare a plan just now.<div style={{display:"flex",gap:6,marginTop:6}}><Button variant="secondary" type="button" data-testid="ex-gen-retry" onClick={function(){ startExGen(addExConfirm._spec || { name: addExConfirm.name, type: addExConfirm.type }); }} style={{...btnS,flex:1}}>Try again</Button><Button variant="primary" type="button" data-testid="ex-gen-self" onClick={function(){ setAddExConfirm(Object.assign({}, addExConfirm, { _offer: false })); }} style={{...btnS,flex:1}}>Fill in myself</Button></div></div>}{!addExConfirm._editMode && !addExConfirm._offer && !addExConfirm.type && <div role="status" data-testid="ex-gen-type-first" style={{fontSize:11,color:"#92400e",marginBottom:8}}>Choose the type first, then fill in the rest.</div>}
                      {addExLoading && !addExConfirm._generating && <div style={{fontSize:11,color:"#475569",marginBottom:8,display:"flex",alignItems:"center",gap:6}}><span style={{animation:"spin 1s linear infinite",display:"inline-block"}}>⟳</span> Your Companion is looking for recommendations…</div>}
                      <fieldset disabled={!!addExConfirm._generating} data-testid="ex-add-fields" style={{border:0,padding:0,margin:0,minWidth:0}}>
                      <div style={{display:"flex",gap:8,marginBottom:8}}>
                        <div style={{flex:1}}>
                          <label style={labelStyle}>Type</label>
                          <SheetSelect label="Exercise type" title="Choose the exercise type" testId="ex-type" value={addExConfirm.type} options={Object.keys(EXERCISE_TYPES).map(function(t){return { value: t, label: EXERCISE_TYPES[t].label };})} onChange={function(v){var tc=getExerciseTypeConfig(v);var blank=!addExConfirm.type;setAddExConfirm(Object.assign({},addExConfirm,{type:v,sets:blank?"":tc.defaultSets,m1:blank?"":tc.defaultM1,m2:blank?"":tc.defaultM2}));}} style={{width:"100%"}} />
                        </div>
                        <div style={{width:70}}>
                          <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).hasSets ? "Sets" : "Sessions"}</label>
                          <input type="number" aria-label={(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).hasSets ? "Sets" : "Sessions"} value={addExConfirm.sets} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{sets:parseInt(e.target.value)||1}));}} style={{...inputStyle,width:"100%",minHeight:44,boxSizing:"border-box"}} min="1" max="10" />
                        </div>
                      </div>
                      <div style={{display:"flex",gap:8,marginBottom:8}}>
                        {(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric1 !== "none" && (
                          <div style={{flex:1}}>
                            <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric1Label}</label>
                            <input value={addExConfirm.m1} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{m1:e.target.value}));}} style={{...inputStyle,width:"100%"}} />
                          </div>
                        )}
                        {(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric2 !== "none" && (
                          <div style={{flex:1}}>
                            <label style={labelStyle}>{(EXERCISE_TYPES[addExConfirm.type] || BLANK_TYPE).metric2Label}</label>
                            <input value={addExConfirm.m2} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{m2:e.target.value}));}} style={{...inputStyle,width:"100%"}} />
                          </div>
                        )}
                      </div>
                      <div style={{marginBottom:8}}>
                        <label style={labelStyle}>Progression Rules</label>
                        <textarea value={addExConfirm.progression} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{progression:e.target.value}));}} style={{...inputStyle,width:"100%",minHeight:60,resize:"vertical",boxSizing:"border-box"}} />
                      </div>
                      <div style={{marginBottom:10}}>
                        <label style={labelStyle}>My Notes (equipment / form)</label>
                        <textarea value={addExConfirm.notes||""} onChange={function(e){setAddExConfirm(Object.assign({},addExConfirm,{notes:e.target.value}));}} placeholder="Optional notes..." style={{...inputStyle,width:"100%",minHeight:40,resize:"vertical",boxSizing:"border-box"}} />
                      </div>
                      </fieldset>
                      {/* Update Guides button — regenerate AI guides */}
                      {addExConfirm._editMode && (
                      <div style={{marginBottom:10}}>
                        <Button variant="ai" onClick={async function(){
                          setAddExLoading(true);
                          try {
                            var prof3 = (data[activeTab] || (activeTab === "jc" ? data.jc : data.becks)).profile || {};
                            var profileInfo3 = buildExProfileInfo(prof3);
                            var typeCfg3 = getExerciseTypeConfig(addExConfirm.type);
                            var prompt3 = "Exercise: " + addExConfirm.name + " (type: " + typeCfg3.label + "). Person: " + profileInfo3 + ".\nReturn ONLY JSON: {\"exerciseGuide\":\"A concise how-to guide for performing this exercise correctly. Cover: starting position, movement execution with emphasis on full range of motion, breathing pattern, tempo recommendation (e.g. 3-second eccentric), and the most common mistakes to avoid. Write in direct 2nd person. 3-5 short sentences.\",\"prePostGuide\":\"Recommended warm-up stretches and preparation BEFORE this specific exercise, and cool-down stretches AFTER it. Customise to the muscle groups this exercise targets and this person's profile. Format as: PRE: 2-3 specific stretches/movements with brief instruction. POST: 2-3 specific stretches with brief instruction. Write in direct 2nd person. Keep each stretch to one sentence.\"}";
                            var resp3 = await fetch("https://api.anthropic.com/v1/messages", {method:"POST",headers:{ "x-lc-feature": "autoInfo","Content-Type":"application/json","x-api-key":await window.ensureApiKey(),"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:600,messages:[{role:"user",content:prompt3}]})});
                            var result3 = await resp3.json();
                            var txt3 = ""; if(result3.content){for(var ri3=0;ri3<result3.content.length;ri3++){if(result3.content[ri3].text)txt3+=result3.content[ri3].text;}}
                            var info3 = JSON.parse(txt3.replace(/```json|```/g,"").trim());
                            setAddExConfirm(function(prev){if(!prev)return prev;return Object.assign({},prev,{exerciseGuide:info3.exerciseGuide||prev.exerciseGuide||"",prePostGuide:info3.prePostGuide||prev.prePostGuide||""});});
                          } catch(ae3) { console.error("Guide update failed:", ae3); }
                          setAddExLoading(false);
                        }} disabled={addExLoading} style={{width:"100%",fontSize:11,padding:"8px 0",color:"#fff",border:"none",borderRadius:6,fontWeight:600,cursor:addExLoading?"not-allowed":"pointer",opacity:addExLoading?0.7:1,background:addExLoading?"#94a3b8":GRAD_PRIMARY,textAlign:"center",display:"flex",justifyContent:"center",alignItems:"center",gap:4}}>
                          {addExLoading ? <span>Generating <LoadingDots /></span> : "🔄 Generate / Update Guides"}
                        </Button>
                        {!addExConfirm.exerciseGuide && !addExConfirm.prePostGuide && <div style={{fontSize:9,color:"#475569",textAlign:"center",marginTop:4,fontStyle:"italic"}}>This exercise was added before guides were available — tap above to generate them</div>}
                      </div>
                      )}
                      {addExConfirm.exerciseGuide && (
                      <div style={{marginBottom:10,padding:10,background:"#f0fdf4",borderRadius:8,border:"1px solid #bbf7d0"}}>
                        <div style={{fontSize:10,fontWeight:700,color:"#166534",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>📖 Exercise Guide</div>
                        <div style={{fontSize:11,color:"#15803d",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{addExConfirm.exerciseGuide}</div>
                        <div style={{fontSize:9,color:"#86efac",marginTop:4,fontStyle:"italic"}}>Prepared by your Companion — please check it</div>
                      </div>
                      )}
                      {addExConfirm.prePostGuide && (
                      <div data-layer="info" style={layer("info", {marginBottom:10,padding:10,background: "var(--lc-note-bg, #c9d6f8)",borderRadius:8,border:"1px solid var(--lc-banner-border, #bfdbfe)"})}>
                        <div style={{fontSize:10,fontWeight:700,color: "var(--lc-banner-text, #1e40af)",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.5px"}}>🧘 Pre & Post Exercise</div>
                        <div style={{fontSize:11,color: "var(--lc-link, #1d4ed8)",lineHeight:1.5,whiteSpace:"pre-wrap"}}>{addExConfirm.prePostGuide}</div>
                        <div style={{fontSize:9,color:"#93c5fd",marginTop:4,fontStyle:"italic"}}>Prepared by your Companion — please check it</div>
                      </div>
                      )}
                      <div style={{display:"flex",gap:8}}>
                        <Button variant="primary" onClick={async function(){
                          var c = addExConfirm; var tc = getExerciseTypeConfig(c.type);
                          var nd = JSON.parse(JSON.stringify(data));
                          var m1Val = tc.metric1 === "none" ? (tc.label === "Bodyweight" || tc.label === "Timed Hold" || tc.label === "Stretching/Mobility" ? "BW" : "") : c.m1;
                          var repsStr = c.sets > 1 ? c.m2 + "x" + c.sets : c.m2;
                          if (c._editMode) {
                            // Edit existing exercise — preserve prog data
                            var editDay = c._editDay; var editIdx = c._editIdx;
                            var existingEx = nd[activeTab].exercises[editDay][editIdx];
                            existingEx.name = c.name; existingEx.exType = c.type; existingEx.current = m1Val; existingEx.reps = repsStr; existingEx.progressionNotes = c.progression; existingEx.notes = tidyNotes(c.notes || ""); (function() { var _lw = latestEntry(existingEx.prog), _cv = parseProgressionValue(m1Val); delete existingEx.target; if (_cv && _lw && _cv > (parseProgressionValue(_lw.w) || 0)) existingEx.progressionValue = _cv; else delete existingEx.progressionValue; })();   /* v2.20.2: ✎ changes the target weight */ existingEx.sets = c.sets; if (c.exerciseGuide) existingEx.exerciseGuide = c.exerciseGuide; if (c.prePostGuide) existingEx.prePostGuide = c.prePostGuide;
                            await saveData(nd);
                            setFormMsg("✓ " + c.name + " updated"); setTimeout(function(){setFormMsg("");},3000);
                          } else {
                            // Add new exercise
                            if(!nd[activeTab].exercises) nd[activeTab].exercises={};
                            if(!nd[activeTab].exercises[day]) nd[activeTab].exercises[day]=[];
                            var _newEx = {name:c.name, exType:c.type, current:m1Val, reps:repsStr, status:"building", prog:[], progressionNotes:c.progression, notes:c.notes||"", sets:c.sets, exerciseGuide:c.exerciseGuide||"", prePostGuide:c.prePostGuide||""};
                            if (String(c.m1 || "") !== "" || String(c.m2 || "") !== "") _newEx.next = Object.assign(makeTarget(c.m1, c.m2, "Companion"), { forWk: currentWeek });   /* v2.151.2 (Architect 21 Dec 07:15): the starting values are the first target for this week, as a generator Add (addToDays) */
                            nd[activeTab].exercises[day].push(_newEx);
                            if(c.isCustom){var updated=[].concat(customExercises,[c.name]);setCustomExercises(updated);await sSet("custom_exercises",JSON.stringify(updated));}
                            await saveData(nd);
                            var newIdx = nd[activeTab].exercises[day].length - 1;
                            setSelectedEx({day:day,idx:newIdx});
                            setFormMsg("✓ " + c.name + " added"); setTimeout(function(){setFormMsg("");},3000);
                          }
                          var triggerDay = c._editMode ? c._editDay : day;
                          regenerateSessionGuides(activeTab, triggerDay, nd);
                          setAddExConfirm(null); setAddExOpen(false); setAddExSearch("");
                        }} disabled={!!(addExConfirm && (addExConfirm._generating || !addExConfirm.type))} style={Object.assign({},btnP(true),{flex:1},addExConfirm && (addExConfirm._generating || !addExConfirm.type) ? {opacity:0.5,cursor:"not-allowed"} : {})}>{addExConfirm && addExConfirm._editMode ? "Save Changes" : "Add Exercise"}</Button>
                        {!addExConfirm._editMode && <Button variant="secondary" onClick={function(){setAddExConfirm(null);setAddExOpen(true);}} style={btnS}>Back</Button>}
                        <Button variant="cancel" onClick={function(){setAddExConfirm(null);setAddExOpen(false);setAddExSearch("");}} style={btnS}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    /* ---- SEARCH/SELECT LIST ---- */
                    <div data-layer="L2" style={layer("L2", {padding:8,background:accentLight,borderRadius:8,border:"1px solid "+accentBorder})}>
                      <div style={{fontSize:11,fontWeight:700,marginBottom:6}}>Add Exercise</div>
                      <input value={addExSearch} onChange={function(e){setAddExSearch(e.target.value);}} placeholder="Search exercises or type new name..." style={{width:"100%",padding:"6px 8px",border: "1px solid #cbd5e1",borderRadius: 8,fontSize:11,marginBottom:6,boxSizing:"border-box"}} autoFocus />
                      {addExSearch && (() => {
                        var term = addExSearch.toLowerCase();
                        var dbMatches = EXERCISE_DATABASE.filter(function(e){return e.name.toLowerCase().indexOf(term)>=0;});
                        var customMatches = customExercises.filter(function(n){return n.toLowerCase().indexOf(term)>=0 && !dbMatches.find(function(d){return d.name===n;});});
                        var allMatches = dbMatches.map(function(e){return {name:e.name,type:e.type,cat:e.category,isCustom:false};}).concat(customMatches.map(function(n){return {name:n,type:"weights",cat:"Custom",isCustom:true};}));
                        var openConfirmForm = function(match) { startExGen({ name: match.name, type: match.type, isCustom: match.isCustom }); };   /* v2.55.0 */
                        return (<div style={{maxHeight:260,overflowY:"auto",paddingTop:6}}>
                          {allMatches.slice(0,8).map(function(m){ var tl = EXERCISE_TYPES[m.type] ? EXERCISE_TYPES[m.type].label : m.type; return (<Button variant="primary" type="button" key={m.name} data-testid="ex-match" onClick={function(){openConfirmForm(m);}} style={{display:"flex",width:"100%",justifyContent:"center",alignItems:"center",minHeight:44,margin:"0 0 6px",padding:"10px 12px",border:"none",borderRadius:10,background:GRAD_PRIMARY,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>{m.name + " · " + tl}</Button>);})}   {/* v2.55.0: the match is the main action, one label */}
                          {allMatches.length === 0 && addExSearch.trim() && (
                            <div style={{padding:"8px",fontSize:11,color:"#475569",textAlign:"center"}}>No matches found</div>
                          )}
                        </div>);
                      })()}
                      {addExSearch.trim() && (<Button variant="add" type="button" data-testid="ex-add-custom" onClick={function(){ startExGen({ name: addExSearch.trim(), type: "", isCustom: true }); }} style={{width:"100%",minHeight:40,padding:8,background:"#fff",color: "var(--lc-heading, #1e3a5f)",border:"1px solid var(--lc-outline, #1e3a5f)",borderRadius:8,fontSize:12,fontWeight:600,cursor:"pointer",marginTop:4}}>Add custom: {addExSearch}</Button>)}   {/* v2.55.0: secondary */}
                      <Button variant="cancel" onClick={function(){setAddExOpen(false);setAddExSearch("");}} style={{width:"100%",padding:6,background:"none",border:"1px solid #e2e8f0",borderRadius:6,fontSize:10,color:"#475569",cursor:"pointer",marginTop:4}}>Cancel</Button>
                    </div>
                  )}
                  {/* v2.143.0 (X1–X5): Gold and up (v2.144.0 Y7; other plans: gate prompt on tap) — the generator; it records this day; on Exit, one warm-up refresh per day that got an exercise */}
                  {!addExOpen && !addExConfirm && <ExerciseGenerator key={activeTab + "-" + day} p={p} tab={activeTab} day={day} data={data} saveData={saveData} currentWeek={currentWeek}
                    getOnboardingCtx={getOnboardingCtx} getCrossSectionCtx={getCrossSectionCtx} saveChatEntry={saveChatEntry}
                    onExit={async function(days, nd) { var cur = nd || window._lcData || data; for (var gi = 0; gi < days.length; gi++) { cur = (await regenerateSessionGuides(activeTab, days[gi], cur)) || cur; } }} />}
                  {/* Generate / Regenerate Warm-Up & Cool-Down */}
                  {exList.length > 0 && (
                    <div style={{ padding: "8px 0 4px", borderTop: p.sessionGuides && p.sessionGuides[day] ? "none" : "1px solid #e2e8f0" }}>   {/* Z9-21: the same full width as Generate Exercises */}
                      <Button variant="ai" onClick={async function() {
                        setSessionGuideLoading(true);
                        try {
                          var prof = p.profile || {};
                          var profileInfo = buildExProfileInfo(prof);
                          var healthCtx = "";
                          if (p.bloods && p.bloods.length > 0) { var lb = p.bloods[p.bloods.length - 1]; healthCtx += " Bloods (" + lb.date + "): " + Object.keys(lb.tests).map(function(k){ return k + "=" + lb.tests[k]; }).join(", ") + "."; }
                          if (p.meds) { var activeMeds = p.meds.filter(function(m){ return m.active; }); if (activeMeds.length > 0) healthCtx += " Medications: " + activeMeds.map(function(m){ return m.name + " " + m.dosage; }).join(", ") + "."; }
                          if (p.body) { var bodyKeys = ["weight","bodyFat","muscleMass"]; bodyKeys.forEach(function(bk){ if (p.body[bk] && p.body[bk].length > 0) { var latest = p.body[bk][p.body[bk].length - 1]; healthCtx += " " + bk + ": " + latest.v + "."; } }); }
                          if (p.measurements) { var measParts = []; Object.keys(p.measurements).forEach(function(mk){ if (p.measurements[mk] && p.measurements[mk].length > 0) { measParts.push(mk + ": " + p.measurements[mk][p.measurements[mk].length - 1].v + "cm"); } }); if (measParts.length > 0) healthCtx += " Measurements: " + measParts.join(", ") + "."; }
                          var exerciseList = exList.map(function(ex) { return ex.name + " (" + (ex.exType || "weights") + ", " + ex.current + " " + ex.reps + ")"; }).join(", ");
                          var guidePrompt = "Generate a warm-up and cool-down for this training session.\n\nPerson: " + profileInfo + "." + healthCtx + "\n\nSession exercises: " + exerciseList + "\n\nRules:\n- Warm-up: 3 minutes max. 3-4 activities. Tailored to the specific exercises in this session and this person's health profile.\n- Cool-down: 3 minutes max. 3-4 stretches. Target the muscle groups worked in this session. Consider any injuries, conditions, or medications.\n- Each line should be one activity with brief instruction (e.g. '1. Arm circles — 20 seconds each direction, loosen shoulders').\n- Number each line. Keep each to one short sentence.\n- Write in direct 2nd person.\n- Do NOT include any JSON formatting or labels — just the plain text.\n\nReturn ONLY JSON: {\"warmup\":\"numbered lines for warm-up\",\"cooldown\":\"numbered lines for cool-down\"}";
                          guidePrompt += "\n\n" + companionProfileCtx(p);   /* v2.48.0 (brief 24 Nov P3): goal + training style */
                          var guideResp = await fetch("https://api.anthropic.com/v1/messages", {method:"POST",headers:{ "x-lc-feature": "aiPlans","Content-Type":"application/json","x-api-key":await window.ensureApiKey(),"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:500,messages:[{role:"user",content:guidePrompt}]})});
                          var guideResult = await guideResp.json();
                          var guideTxt = ""; if(guideResult.content){for(var gi=0;gi<guideResult.content.length;gi++){if(guideResult.content[gi].text)guideTxt+=guideResult.content[gi].text;}}
                          var guideData = JSON.parse(guideTxt.replace(/```json|```/g,"").trim());
                          var nd = JSON.parse(JSON.stringify(data));
                          if (!nd[activeTab].sessionGuides) nd[activeTab].sessionGuides = {};
                          nd[activeTab].sessionGuides[day] = { warmup: guideData.warmup || "", cooldown: guideData.cooldown || "" };
                          await saveData(nd);
                        } catch(ge) { console.error("Session guide generation failed:", ge); setFormMsg(window.isEnergyEmpty(ge) ? window.energyEmptyMsg : "✗ Could not generate — check API key in Admin"); setTimeout(function() { setFormMsg(""); }, 4000); }
                        setSessionGuideLoading(false);
                      }} disabled={sessionGuideLoading} style={{ width: "100%", padding: "6px 0", background: sessionGuideLoading ? "#94a3b8" : GRAD_PRIMARY, border: "none", borderRadius: 6, fontSize: 10, fontWeight: 600, color: "#fff", cursor: sessionGuideLoading ? "not-allowed" : "pointer", opacity: sessionGuideLoading ? 0.7 : 1, display: "flex", justifyContent: "center", alignItems: "center", gap: 4 }}>
                        {sessionGuideLoading ? <span>Analysing, please wait <LoadingDots /></span> : (p.sessionGuides && p.sessionGuides[day] ? "🔄 Regenerate Warm-Up & Cool-Down" : "🔥 Generate Warm-Up & Cool-Down")}
                      </Button>
                    </div>
                  )}
                </div>

                </>}
                </div>
                {!wkPast && !wkFuture && <FeedbackCard id="session" testid="ex-session-feedback-card" margin="20px 8px 8px">   {/* v2.153.0 (Z2): the shared card (Z1 v2.152.0 put it below the session card) */}
                  <MyComments id="session" />
                  <Button variant="ai" onClick={async function() {
                    setSessionFbLoading(true); setFbExpanded(true); var clearKey = activeTab + "_" + day; var clearFb = Object.assign({}, sessionFeedback); delete clearFb[clearKey]; setSessionFeedback(clearFb);
                    try {
                      var prof = p.profile || {};
                      var daySummary = exList.filter(function(ex) { return !ex.stopped; }).map(function(ex) { var latest = ex.prog && ex.prog.length > 0 ? ex.prog[ex.prog.length - 1] : null; var prev = ex.prog && ex.prog.length > 1 ? ex.prog[ex.prog.length - 2] : null; var progNote = latest && latest.note ? latest.note : ""; var allNotes = [ex.notes, progNote].filter(Boolean).join("; "); var progRules = ex.progressionNotes || "Progression: build reps to target then increase weight. User defines increment method and ranges."; var eqInfo = ex.equipment ? " [EQUIPMENT: " + (ex.equipment.type || "") + ", increments: " + (ex.equipment.increments || "standard") + (ex.equipment.formNotes ? ", form: " + ex.equipment.formNotes : "") + "]" : ""; var histLines = ex.prog ? ex.prog.slice(-4).map(function(p){var ql=""; if(p.fullRange||p.goodForm){ql=" [FR:"+(p.fullRange==="good"?"Good":"WT")+",GF:"+(p.goodForm==="good"?"Good":"WT")+"]";} if (p.skipped) return "Wk"+p.wk+": SKIPPED"+(p.note?" (why: "+p.note+")":""); return "Wk"+p.wk+": "+fmtEntry(p)+ql+(p.note?" ("+p.note+")":"");}).join(", ") : "no data";
                        // Cross-day context: pull data from other sessions of the same exercise (parent/child model)
                        var crossDayCtx = "";
                        var otherDays = ["sunday", "monday", "friday"].filter(function(cd) { return cd !== day; });
                        var crossDayLines = [];
                        otherDays.forEach(function(cd) { var cdExList = p.exercises[cd] || []; for (var cdi = 0; cdi < cdExList.length; cdi++) { if (cdExList[cdi].name === ex.name && cdExList[cdi].prog && cdExList[cdi].prog.length > 0) { crossDayLines.push(cd + ": " + cdExList[cdi].prog.slice(-3).map(function(cp) { return "Wk" + cp.wk + ": " + cp.w + " " + cp.r + (cp.note ? " (" + cp.note + ")" : ""); }).join(", ")); } } });
                        if (crossDayLines.length > 0) { crossDayCtx = " [OTHER SESSIONS: " + crossDayLines.join("; ") + "]"; }
                        var qualityCtx = ""; if (latest && latest.effort) { qualityCtx = " [QUALITY (cardio): How hard it felt=" + effortLabel(latest.effort) + (latest.goodForm ? ", Good Form=" + (latest.goodForm === "good" ? "Good" : "Working Towards") : "") + "]"; } else if (latest) { var frLabel = (function(){ var et = ex.exType || "weights"; return ["weights","bodyweight","timed_hold","stretching"].indexOf(et) >= 0 ? "Full Range" : "Completed in One"; })(); qualityCtx = " [QUALITY: " + frLabel + "=" + (latest.fullRange === "good" ? "Good" : "Working Towards") + ", Good Form=" + (latest.goodForm === "good" ? "Good" : "Working Towards") + "]"; } var guideCtx = ex.exerciseGuide ? " [EXERCISE GUIDE: " + ex.exerciseGuide.substring(0, 200) + "]" : ""; var _real = latestEntry(ex.prog); void histLines; /* v2.41.0 (night batch P4c): logged history and the target, labelled apart; this session day only */ return ex.name + " (" + day + " session): LATEST LOGGED=" + (_real ? _real.w + " " + _real.r : "none") + " (" + ex.status + ")" + qualityCtx + " [" + aiExerciseContext(ex, 8) + "]" + styleContext(ex, p) + (allNotes ? " [NOTES: " + allNotes + "]" : "") + " [PROGRESSION RULES: " + progRules + "]" + eqInfo + (measureOf(ex).unit === "kg" ? " [STEP: " + weightStep(ex) + " kg]" : "") + guideCtx + crossDayCtx; }).join("; ");
                      var jsonFormat = '{"exercises":[{"name":"...","verdict":"max 25 words honest assessment","icon":"check|triangle|arrow|warning|circle|star","newStatus":"ready to progress|consolidate|reduce","recommendation":"ONE primary recommendation in technical ranges (e.g. add 2.5–5%, reps back to the bottom of the range)","alternative":"optional: at most ONE close alternative and its trade-off, else empty","targetWeight":"a technical step only, e.g. +2.5–5% or same load — NEVER an exact equipment weight","targetReps":"recommended reps for next session e.g. 12x3 or 15x3","loadChange":"increase|decrease|same","next":{"weight":27.5,"plate":null,"reps":8,"seconds":null,"minutes":null,"km":null},"altNext":"the same shape as next for the alternative, or null"}],"summary":"2-3 sentences honest overall assessment — speak like a mate who trains with them","nextSession":"one sentence — specific focus for next session, warm and direct"}';
                      // Build previous session feedback context including accept/decline decisions
                      var prevSfbKey = activeTab + "_" + day;
                      var prevSfb = sessionFeedback ? sessionFeedback[prevSfbKey] : null;
                      var prevSfbCtx = "";
                      if (prevSfb && prevSfb._generatedAt && prevSfb.exercises) {
                        // Check if this is a re-run on same week (data was corrected)
                        var isReRun = false;
                        if (prevSfb.exercises && prevSfb.exercises.length > 0) {
                          for (var rri = 0; rri < prevSfb.exercises.length; rri++) {
                            var pfbEx = prevSfb.exercises[rri];
                            var matchEx = exList.find(function(e) { return e.name === pfbEx.name; });
                            if (matchEx) {
                              var matchLatest = matchEx.prog && matchEx.prog.length > 0 ? matchEx.prog[matchEx.prog.length - 1] : null;
                              // Compare current data vs what feedback was based on — if different, data was corrected
                              if (matchLatest && pfbEx.verdict) {
                                var curDataStr = matchLatest.w + " " + matchLatest.r;
                                // Check if the previous feedback's verdict references different numbers
                                if (pfbEx._prevData && pfbEx._prevData !== curDataStr) { isReRun = true; break; }
                              }
                            }
                          }
                        }
                        // Also detect re-run by comparing previous week data — if the last feedback was generated this same week
                        var prevFbWeek = null;
                        if (exList[0] && exList[0].prog && exList[0].prog.length > 0) {
                          var latestProg = exList[0].prog[exList[0].prog.length - 1];
                          prevFbWeek = latestProg.wk;
                        }
                        if (prevSfb._feedbackWeek && prevSfb._feedbackWeek === prevFbWeek) { isReRun = true; }

                        if (isReRun) {
                          // Data was corrected — tell the AI to ignore previous feedback and use current data only
                          prevSfbCtx = "\nIMPORTANT: This is a RE-RUN of feedback because the user corrected their logged data. Previous feedback was based on INCORRECT data and should be IGNORED. Base your feedback ONLY on the current exercise data shown above. Compare the current week's data against the PREVIOUS WEEK only (the second-to-last entry in each exercise history). Do not reference or repeat anything from the previous feedback.";
                          // Still include user decisions that may still be relevant
                          var decisionLines = prevSfb.exercises.filter(function(pex) { return pex._decision; }).map(function(pex) {
                            return pex.name + ": " + pex._decision + (pex._userNote ? " — reason: " + pex._userNote : "");
                          });
                          if (decisionLines.length > 0) {
                            prevSfbCtx += "\nHowever, these user decisions on progression preferences are still valid: " + decisionLines.join("; ");
                          }
                        } else {
                          var decisionLines = prevSfb.exercises.filter(function(pex) { return pex._decision; }).map(function(pex) {
                            return pex.name + ": " + pex._decision + (pex._userNote ? " — reason: " + pex._userNote : "") + (pex.recommendation ? " (recommendation was: " + pex.recommendation + ")" : "");
                          });
                          var prevSfbThread = "";
                          if (prevSfb._thread && prevSfb._thread.length > 0) {
                            prevSfbThread = "\nConversation on that feedback:\n" + prevSfb._thread.map(function(m) { return (m.role === "user" ? "User" : "Companion") + ": " + m.text; }).join("\n") + "\nRespect what they pushed back on, build on what they agreed with.";
                          } else if (prevSfb._comment) {
                            prevSfbThread = "\nUser responded: \"" + prevSfb._comment + "\"";
                          }
                          prevSfbCtx = "\nPrevious session feedback (" + prevSfb._generatedAt + "): Summary: " + (prevSfb.summary || "") + ". Next session focus: " + (prevSfb.nextSession || "") + "." + (decisionLines.length > 0 ? "\nUser decisions on recommendations: " + decisionLines.join("; ") + ".\nRESPECT DECLINED DECISIONS: If the user declined a recommendation, do NOT repeat the same suggestion. Consider their reason and adapt your advice accordingly. If they declined a weight increase, they may have a good reason — acknowledge it." : "") + prevSfbThread + "\nBuild on what changed since.";
                        }
                      }
                      var prompt = "You are the user's Lifecare Companion — a trusted, knowledgeable friend reviewing " + day + "'s session for " + (prof.name || "user") + " (" + (prof.bodyType || "") + "). Week " + currentWeek + " of their programme.\nIMPORTANT: This feedback is ONLY for " + (prof.name || activeTab.toUpperCase()) + ". Do NOT reference or include data, notes, or exercises from any other user. Address ONLY " + (prof.name || activeTab.toUpperCase()) + " throughout.\n\n" +
                        "COMMUNICATION STYLE: Imagine you're on a video call with your friend, specifically about this training session. You're a knowledgeable mate who knows a lot about strength training — not a PT writing a session report. Be pragmatic, warm, non-judgemental and direct. Give your honest opinions based on experience. NEVER be preachy or lecture them about consistency. If they had a rough session, assume there was a good reason. Instead of criticising, show how a small adjustment would help next time. Frame every improvement as a choice they can make, not a standard they failed. If someone is holding weight deliberately, respect that — they know their body.\n\n" +
                        TONE_RULES + getMoodContext(userMood) + "\n\n" +
                        "Exercises: " + daySummary + "\n" +
                        (function(){ var hp = p.healthProfile; var mn = ""; if (p.meds && p.meds.length > 0) mn = "Meds: " + p.meds.filter(function(m){return m.active;}).map(function(m){return m.name+" "+(m.dose||m.dosage||"");}).join(", ") + ". "; var bl = ""; if (p.bloods && p.bloods.length > 0) { var lb = p.bloods[p.bloods.length-1]; bl = "Latest bloods(" + lb.date + "): " + Object.entries(lb.tests).map(function(e){return e[0]+"="+e[1];}).join(", ") + ". "; } return (hp ? "Health: " + hp + ". " : "") + mn + bl; })() +
                        (function(){ var bc = ""; if (p.body) { var bk = Object.keys(p.body); bk.forEach(function(k) { var arr = p.body[k]; if (arr && arr.length > 0) bc += k + ":" + arr[arr.length-1].v + " "; }); if (bc) bc = "Body comp: " + bc + ". "; } return bc; })() +
                        (function(){ var mc = ""; if (p.measurements && p.measurements.length > 0) { var lm = p.measurements[p.measurements.length-1]; mc = "Measurements: " + Object.entries(lm).filter(function(e){return e[0]!=="date"&&e[0]!=="week";}).map(function(e){return e[0]+"="+e[1];}).join(", ") + ". "; } return mc; })() +
                        (function(){ var ac = ""; if (p.activity && p.activity.length > 0) { ac = "Recent activity: " + p.activity.slice(-3).map(function(a){return a.date+": "+(a.steps||"")+"steps "+(a.activity||"");}).join(", ") + ". "; } return ac; })() +
                        getOnboardingCtx(activeTab) + prevSfbCtx + getCrossSectionCtx(activeTab, "session") + "\n\n" +
                        "DATA & PROGRESSION RULES:\n" +
                        "- Weeks marked SKIPPED were skipped on purpose: they don't count towards progression and are not a failure. Read the person's reason if given. If an exercise was skipped 3 weeks in a row, gently check in or suggest an easier alternative — never criticise.\n" +
                        "1) USE THE LATEST LOGGED DATA AND HISTORY for each exercise — this is the actual recorded data. Do NOT use card display values which may reflect targets, not actuals. If notes mention holding, injury, pain, protection, concern, or any reason for caution, respect that decision and do NOT recommend increasing weight. A deliberate hold means MAINTAINING status, not building. If a hold has lasted several weeks and notes suggest recovery, you MAY gently suggest a cautious attempt, but acknowledge the concern.\n" +
                        "2) If current autoStatus seems wrong based on data and notes, set newStatus to what it SHOULD be and explain why in the verdict.\n" +
                        "3) Be genuinely honest — if someone is sandbagging, say so warmly. If they should push harder, encourage it like a mate would.\n" +
                        "4) PROGRESSION: Each exercise has [PROGRESSION RULES] and a [STYLE] (rep range and step size). Follow them. Only recommend more load when range and form are both Good and the next target was met (or the top of the [STYLE] rep range on every set).\n" +
                        "5) STATUS (only three): ready to progress = range AND form both Good and the logged sets met the next target (or the top of the rep range on every set when no target); reduce = the person chose Reduce or there is a clear reason to drop the load; consolidate = everything else. newStatus must be exactly one of: ready to progress, consolidate, reduce.\n" +
                        "6) Max 25 words per verdict. Be specific not generic.\n" +
                        "7) QUALITY TRACKING: Each exercise has [QUALITY] data — Full Range (or Completed in One for cardio) and Good Form toggles. 'Working Towards' means they are still developing that aspect. CRITICAL: If Full Range is 'Working Towards', do NOT recommend increasing weight — prioritise full range of motion with controlled 3-second eccentric tempo first. If Good Form is 'Working Towards', acknowledge their honesty and encourage form focus. Only recommend weight increases when BOTH quality indicators are 'Good' AND rep targets are met. Praise honesty when someone marks Working Towards — it shows self-awareness.\n\n" +
                        "8) STYLE-AWARE PROGRESSION: use the 4-week [PATTERN] (an observation, never a verdict — you may mention it), the [STYLE], their goal, form/range and notes. Give ONE primary recommendation and at most ONE close alternative (in alternative) with its trade-off. TECHNICAL RANGES ONLY in the words of recommendation and alternative (e.g. add 2.5–5%, one small step, reps back to the bottom of the range) — NEVER an exact equipment weight or stack step in the words. Separately, give the exact numbers for the next session in next (and altNext for the alternative) and say which way the load goes in loadChange. The numbers MUST match the words: increase = heavier than the LATEST LOGGED weight (latest + 2.5–5%, rounded UP to their [STEP], never the same weight); decrease = lighter; same = the same weight. Reps = the bottom of the range you suggest. next uses the exercise's own measures (the rest null): weights → weight (kg) + reps; a stack counted by plate → plate + reps; bodyweight → reps; timed holds and stretches → seconds; cardio and walking → minutes + km; sports → minutes. If something is marked [UNSOUND], or they want a jump over 10%, more load while form or range is Working towards, or they keep failing sets, do not simply agree: say so kindly and give the sounder option. The app puts next into Set my next session; they can change it before they Accept.\n9) CARDIO (exercises with a [CARDIO STYLE]): change ONE variable at a time — time first, then speed or level, in line with their cardio focus (Endurance and Fat burn: more time first; Fitness-speed: same time, faster or a higher level; Intervals: the balance of work and recovery); keep weekly increases to 10% or less; technical ranges only (e.g. add 5–10% time); [QUALITY (cardio)] is how hard it felt: suggest progressing only after Easy or About right; ONE primary recommendation + at most ONE alternative; kindly flag unsafe jumps.\n" +
                        planPrompt(day) + "Return ONLY valid JSON: " + jsonFormat;
                      var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "aiFeedback", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 2500, messages: [{ role: "user", content: withMyComment(prompt, "session") }] }) });
                      var result = await resp.json(); var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
                      if (result.stop_reason === "max_tokens") throw new Error("Feedback was cut off before it finished — please press the button again");
                      var txt = ""; if (result.content) { for (var ci = 0; ci < result.content.length; ci++) { if (result.content[ci].text) txt += result.content[ci].text; } }
                      if (!txt) throw new Error("No feedback came back — please press the button again");
                      if (txt) { var fb = JSON.parse(txt.replace(/```json|```/g, "").trim()); fb._generatedAt = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); keepMyComment(fb, "session");
                        // Store current week and data snapshot for re-run detection
                        var fbWeekNum = exList[0] && exList[0].prog && exList[0].prog.length > 0 ? exList[0].prog[exList[0].prog.length - 1].wk : null;
                        fb._feedbackWeek = fbWeekNum;
                        fb._feedbackFor = activeTab;
                        if (fb.exercises) { fb.exercises.forEach(function(fbEx) { var srcEx = exList.find(function(e) { return e.name === fbEx.name; }); if (srcEx) { var srcLatest = srcEx.prog && srcEx.prog.length > 0 ? srcEx.prog[srcEx.prog.length - 1] : null; if (srcLatest) fbEx._prevData = srcLatest.w + " " + srcLatest.r; } }); }
                        if (fb.exercises && fb.exercises.length) { var ndF = JSON.parse(JSON.stringify(data)); var nF = 0; fb.exercises.forEach(function(fbEx) { var tgt = (ndF[activeTab].exercises[day] || []).find(function(e) { return sameExercise(e.name, fbEx.name); }); if (attachCompanion(tgt, fbEx, fb._generatedAt)) nF++; }); if (nF) await saveData(ndF); } // F11: keep it with the logged week
                        setSessionFeedback(Object.assign({}, sessionFeedback || {}, { [activeTab + "_" + day]: fb })); var sfUpdate = Object.assign({}, sessionFeedback || {}, { [activeTab + "_" + day]: fb }); await sSet("session_feedback_all", JSON.stringify(sfUpdate));
                        // Recommendations shown to user - they accept/decline individually
                        }
                    } catch(e) { setSessionFeedback(Object.assign({}, sessionFeedback || {}, { [activeTab + "_" + day]: { exercises: [], summary: window.isEnergyEmpty(e) ? window.energyEmptyMsg : "Error: " + String(e).substring(0, 100), nextSession: "" } })); }
                    setSessionFbLoading(false); setFbExpanded(true); revealFeedback("session");   /* v2.137.0 (N2): open + scroll to the new feedback */
                  }} disabled={sessionFbLoading} style={{ width: "100%", padding: 12, color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: sessionFbLoading ? "not-allowed" : "pointer", opacity: sessionFbLoading ? 0.7 : 1, background: sessionFbLoading ? "#94a3b8" : GRAD_PRIMARY }}>{sessionFbLoading ? <span>Generating <LoadingDots /></span> : "My Companion Session Feedback"}</Button>
                  <Button variant="link" onClick={function(){setFbExpanded(!fbExpanded);}} style={{width:"100%",padding:6,background:"none",border:"1px solid #e2e8f0",borderRadius:6,fontSize:11,color:"#475569",cursor:"pointer",marginTop:4}}>{fbExpanded ? "▲ Hide Feedback" : "▼ Show Feedback"}</Button>
                  {fbExpanded && sessionFeedback && sessionFeedback[activeTab + "_" + day] && (<div data-fb-new="session" style={{ marginTop: 10 }}>
                    <div data-layer="L1" style={layer("L1", { background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden", marginBottom: 8, boxShadow: "0 1px 2px rgba(15,23,42,.06), 0 2px 8px rgba(15,23,42,.06)" })}>
                    {sessionFeedback[activeTab + "_" + day]._generatedAt && <div style={{ padding: "6px 14px", background: "#f8fafc", fontSize: 10, color: "#475569", borderBottom: "1px solid #e2e8f0" }}>Generated {sessionFeedback[activeTab + "_" + day]._generatedAt} for {isJC ? "JC" : "Becks"}</div>}
                    <div style={{ padding: "8px 14px", borderBottom: "1px solid #e2e8f0" }}><div style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ fontSize: 14 }}>🏋️</span><span style={{ fontSize: 11, fontWeight: 700, color: "var(--lc-heading, #1e3a5f)" }}>Session Companion Check-in</span></div></div>
                    {sessionFeedback[activeTab + "_" + day].summary && (<div style={{ padding: "12px 14px", borderBottom: sessionFeedback[activeTab + "_" + day].nextSession ? "1px solid #e2e8f0" : "none" }}><div style={{ fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{sessionFeedback[activeTab + "_" + day].summary}</div></div>)}
                    {sessionFeedback[activeTab + "_" + day].nextSession && <div style={{ padding: "12px 14px" }}><div style={{ fontSize: 12, fontWeight: 700, color: "var(--lc-banner-text, #1e40af)" }}>Next session</div><div style={{ fontSize: 12, color: "#334155", marginTop: 4 }}>★ {sessionFeedback[activeTab + "_" + day].nextSession}</div></div>}
                    </div>
                    {sessionFeedback[activeTab + "_" + day].exercises && (function() { var decKey2 = activeTab + "_" + day; var totalRecs2 = sessionFeedback[decKey2].exercises.filter(function(ex){return ex.newStatus||ex.recommendation;}).length; var decidedCount2 = sessionFeedback[decKey2].exercises.filter(function(ex){return ex._decision;}).length; var pendingCount2 = totalRecs2 - decidedCount2; return (<div><Button variant="keep" keep="accordion" onClick={function(){setDecisionsExpanded(function(prev){return Object.assign({},prev,{[decKey2]:!prev[decKey2]});});}} style={{width:"100%",padding:"8px 12px",background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,fontSize:11,fontWeight:600,color:"#475569",cursor:"pointer",marginTop:8,marginBottom:decisionsExpanded[decKey2]?6:0,textAlign:"left",display:"flex",justifyContent:"space-between",alignItems:"center"}}><span>{decisionsExpanded[decKey2]?"▲":"▼"} Exercise Feedback{totalRecs2>0?" & Recommendations":""}</span>{totalRecs2>0&&pendingCount2>0?<span style={{fontSize:9,background:"#fff7ed",color:"#9a3412",padding:"2px 8px",borderRadius:10,fontWeight:700}}>{pendingCount2} pending</span>:decidedCount2>0?<span style={{fontSize:9,background:"#e0f2fe",color:"#0c4a6e",padding:"2px 8px",borderRadius:10,fontWeight:700}}>All reviewed</span>:null}</Button></div>); })()}
                    {decisionsExpanded[activeTab + "_" + day] && sessionFeedback[activeTab + "_" + day].exercises && sessionFeedback[activeTab + "_" + day].exercises.map(function(ex, ei) { return (<div key={ei + ":" + (ex._decision || "open") + ":" + (ex._undone || 0)} style={{ display: "flex", gap: 8, padding: "8px 0", borderBottom: "1px solid #f8fafc", alignItems: "center" }}><span style={{ fontSize: 16, width: 24, textAlign: "center" }}>{fbIcon(ex.icon)}</span><div><div style={{ fontSize: 12, fontWeight: 700 }}>{ex.name}</div><div style={{ fontSize: 11, color: "#475569" }}>{ex.verdict}</div>{(ex.newStatus || ex.recommendation) && (<div id={"rec-" + ei + "-" + day} style={{ marginTop: 4, padding: 8, background: ex._decision === "accepted" ? "#e0f2fe" : ex._decision === "declined" ? "#f1f5f9" : "#fff7ed", borderRadius: 6, border: "1px solid " + (ex._decision === "accepted" ? "#86efac" : ex._decision === "declined" ? "#e2e8f0" : "#fed7aa") }}>
                      {ex._decision ? (<div style={{ fontSize: 11, fontWeight: 600, color: ex._decision === "accepted" ? "#0c4a6e" : "#475569", padding: 4 }}>{ex._decision === "accepted" ? "Accepted — " + ex.name + " updated" + (ex._userNote ? " — " + ex._userNote : "") : "Declined — no changes made" + (ex._userNote ? " — " + ex._userNote : "")}</div>) : (<div><div style={{ fontSize: 10, color: "#9a3412", fontWeight: 600, marginBottom: 4 }}>{ex.recommendation || ("Recommendation: " + ex.newStatus)}</div>{ex.alternative && <div data-testid="fb-alternative" style={{ fontSize: 10, color: "#475569", marginBottom: 4 }}>Alternative: {ex.alternative}</div>}<SetNextSession name={ex.name} idx={ei} day={day} data={data} activeTab={activeTab} saveData={saveData} currentWeek={currentWeek} noteId={"user-note-" + ei + "-" + day} recWeight={ex.targetWeight} recReps={ex.targetReps} rec={ex} />
                      <div style={{marginTop:6,marginBottom:6}}><input id={"user-note-"+ei+"-"+day} placeholder="Add a note (optional)..." style={{width:"100%",padding:6,border: "1px solid #cbd5e1",borderRadius: 8,fontSize:10,boxSizing:"border-box"}} /></div><div style={{ display: "flex", gap: 6 }}>
                        <Button variant="primary" onClick={async function() {
                          var _bfr = (data[activeTab].exercises[day] || []).find(function(e) { return sameExercise(e.name, ex.name); }); ex._before = _bfr ? JSON.parse(JSON.stringify(_bfr)) : null;   /* v2.61.0 (A2b): for Undo */ var _ne0 = document.getElementById("user-note-"+ei+"-"+day); var userNote = _ne0 ? _ne0.value.trim() : "";   /* v2.41.0 bug fix: the note was read after the loop that uses it, so numbers typed before Accept were ignored */
                          var nd3 = JSON.parse(JSON.stringify(data));
                          var dayExs3 = nd3[activeTab].exercises[day] || [];
                          for (var di3 = 0; di3 < dayExs3.length; di3++) {
                            if (dayExs3[di3].name === ex.name) {
                              var latestProg3 = dayExs3[di3].prog && dayExs3[di3].prog.length > 0 ? dayExs3[di3].prog[dayExs3[di3].prog.length - 1] : null;
                              var origW = latestProg3 ? latestProg3.w : (dayExs3[di3].current || "");
                              var origR = latestProg3 ? latestProg3.r : (dayExs3[di3].reps || "");
                              dayExs3[di3]._from = origW + " " + origR;
                              dayExs3[di3].status = pillOf(ex.newStatus); dayExs3[di3].statusSource = "Companion";   /* v2.42.0: precedence — accepted feedback refines the save-time pill */
                              var _rw = measureOf(dayExs3[di3]).unit === "kg" ? resolveTargetWeight(ex.targetWeight, origW, dayExs3[di3]) : null;   /* v2.20.0: a number, never prose / the previous weight */
                              var newW = _rw ? _rw + "kg" : (measureOf(dayExs3[di3]).unit === "kg" ? origW : (ex.targetWeight || origW));
                              var newR = ex.targetReps || origR;
                              var isUserOverride = false;
                              if (userNote) {
                                var wM = userNote.match(/(\d+)\s*kg/i);
                                var rM = userNote.match(/(\d+)\s*(?:reps|x)/i);
                                if (wM || rM) {
                                  newW = wM ? wM[1] + "kg" : newW;
                                  newR = rM ? rM[1] + "x3" : newR;
                                  isUserOverride = true;
                                }
                                var _pv = parseProgressionValue(userNote); if (_pv) { dayExs3[di3].progressionValue = _pv; dayExs3[di3].progressionSetWk = currentWeek; }   /* v2.20.0: the person's exact next value */
                                dayExs3[di3].notes = setWeekNote(dayExs3[di3].notes, currentWeek, _pv ? progressionNote(dayExs3[di3], currentWeek, _pv, "set by you") : "Wk" + currentWeek + " accepted: " + userNote);   /* v2.20.2: one line per week, replaced */
                              }
                              dayExs3[di3].target = newW + " x " + newR;
                              /* v2.41.0 (night batch P4a): the one next target — the person's numbers, else the Companion's explicit ones */
                              var _u3 = measureOf(dayExs3[di3]).unit, _w3 = _u3 === "kg" || _u3 === "plate";
                              var _m1 = _w3 ? (isUserOverride && wM ? wM[1] : (_rw || "")) : "";
                              var _m2 = isUserOverride && rM ? rM[1] : (ex.targetReps ? String(parseInt(ex.targetReps, 10) || "") : "");
                              var _cur3 = nextTarget(dayExs3[di3]), _keep3 = !isUserOverride && _cur3 && userTargetPending(dayExs3[di3], _cur3);   /* v2.105.0 (E1): the person's own target wins */
                              /* v2.108.0 (X1, Architect 7 Dec 21:35): Accept saves what is in the "Set my next session" box (it starts on the
                                 Companion's numbers, or the person's own pending target). Cleared → no target ("Nothing set" → last session). */
                              var _bx1 = document.getElementById("set-next-m1-" + ei + "-" + day), _bx2 = document.getElementById("set-next-m2-" + ei + "-" + day);
                              if ((_bx1 || _bx2) && !isUserOverride) {
                                var _b1 = _bx1 ? _bx1.value.trim() : "", _b2 = _bx2 ? _bx2.value.trim() : "";
                                if (!_b1 && !_b2) { delete dayExs3[di3].next; delete dayExs3[di3].progressionValue; delete dayExs3[di3].progressionSetWk; isUserOverride = false;
                                  if (userNoteTarget(dayExs3[di3])) dayExs3[di3].notes = setWeekNote(dayExs3[di3].notes, currentWeek, "Wk" + currentWeek + " accepted: no target set"); }
                                else if (_keep3 && String(_cur3.m1 || "") === _b1 && String(_cur3.m2 || "") === _b2) { if (_cur3.fromNote) { dayExs3[di3].next = makeTarget(_cur3.m1, _cur3.m2, "set by you"); dayExs3[di3].next.setWk = _cur3.setWk; } }
                                else dayExs3[di3].next = makeTarget(_w3 && !_b1 && _b2 ? lastWeight(dayExs3[di3]) : _b1, _b2, "Companion");   /* v2.129.3 (K2): never reps-only for a weights exercise */
                              }
                              else if (_keep3) { if (_cur3.fromNote) { dayExs3[di3].next = makeTarget(_cur3.m1, _cur3.m2, "set by you"); dayExs3[di3].next.setWk = _cur3.setWk; } }
                              else if (_m1 || _m2) { dayExs3[di3].next = makeTarget(_w3 && !_m1 && _m2 ? lastWeight(dayExs3[di3]) : _m1, _m2, isUserOverride ? "set by you" : "Companion"); if (isUserOverride) dayExs3[di3].next.setWk = currentWeek; }
                              stampNext(dayExs3[di3]);   // v2.135.0: the accepted target is for the next session only
                              dayExs3[di3].current = newW;
                              dayExs3[di3].reps = newR;
                              dayExs3[di3]._userOverride = isUserOverride;
                              break;
                            }
                          }
                          (function() { var ne = document.getElementById("user-note-"+ei+"-"+day); setCompanionDecision(dayExs3.find(function(e) { return sameExercise(e.name, ex.name); }), "accepted", ne ? ne.value : "", ex); })(); // F11
                          await saveData(nd3);
                          var el = document.getElementById("rec-" + ei + "-" + day);
                          var noteEl = document.getElementById("user-note-"+ei+"-"+day); var userNote = noteEl ? noteEl.value.trim() : ""; ex._decision = "accepted"; ex._userNote = userNote;  /* v2.20.2: the note is written once above (this used to append it a second time) */ var sfbKey = activeTab + "_" + day; var curFb = sessionFeedback[sfbKey]; if (curFb && curFb.exercises) { curFb.exercises[ei]._decision = "accepted"; setSessionFeedback(Object.assign({}, sessionFeedback)); sSet("session_feedback_all", JSON.stringify(Object.assign({}, sessionFeedback))); } if (el) { el.style.background = "#e0f2fe"; el.style.borderColor = "#86efac"; setPlainNote(el, "\u2705 Accepted — " + ex.name + " updated to " + ex.newStatus + ". Activity updated.", { fontSize: "11px", color: "#0c4a6e", fontWeight: "600", padding: "4px" }); }
                        }} data-testid="rec-accept" style={{ padding: "5px 14px", background: "#15803d", color: "#fff", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" }}><AcceptLabel k={ei + "-" + day} /></Button>
                        <Button variant="cancel" onClick={function() {
                          var el = document.getElementById("rec-" + ei + "-" + day);
                          var _bfr = (data[activeTab].exercises[day] || []).find(function(e) { return sameExercise(e.name, ex.name); }); ex._before = _bfr ? JSON.parse(JSON.stringify(_bfr)) : null;   /* v2.61.0 (A2b): for Undo */ var noteEl2 = document.getElementById("user-note-"+ei+"-"+day); var userNote2 = noteEl2 ? noteEl2.value.trim() : ""; ex._decision = "declined"; ex._userNote = userNote2;
                          var nd4 = JSON.parse(JSON.stringify(data));
                          var dayExs4 = nd4[activeTab].exercises[day] || [];
                          for (var di4 = 0; di4 < dayExs4.length; di4++) {
                            if (dayExs4[di4].name === ex.name) {
                              var latestProg4 = dayExs4[di4].prog && dayExs4[di4].prog.length > 0 ? dayExs4[di4].prog[dayExs4[di4].prog.length - 1] : null;
                              var origW4 = latestProg4 ? latestProg4.w : (dayExs4[di4].current || "");
                              var origR4 = latestProg4 ? latestProg4.r : (dayExs4[di4].reps || "");
                              dayExs4[di4]._from = origW4 + " " + origR4;
                              var isUserOverride4 = false;
                              if (userNote2) {
                                var wM2 = userNote2.match(/(\d+)\s*kg/i);
                                var rM2 = userNote2.match(/(\d+)\s*(?:reps|x)/i);
                                if (wM2 || rM2) {
                                  var nW2 = wM2 ? wM2[1] + "kg" : origW4;
                                  var nR2 = rM2 ? rM2[1] + "x3" : origR4;
                                  dayExs4[di4].target = nW2 + " x " + nR2;
                                  dayExs4[di4].next = makeTarget(wM2 ? wM2[1] : ((function(u) { return u === "kg" || u === "plate"; })(measureOf(dayExs4[di4]).unit) && rM2 ? lastWeight(dayExs4[di4]) : ""), rM2 ? rM2[1] : "", "set by you");   /* v2.129.3 (K2) */ dayExs4[di4].next.setWk = currentWeek;   // v2.41.0: their own numbers
                                  stampNext(dayExs4[di4]);
                                  dayExs4[di4].current = nW2;
                                  dayExs4[di4].reps = nR2;
                                  isUserOverride4 = true;
                                }
                                dayExs4[di4].notes = setWeekNote(dayExs4[di4].notes, currentWeek, "Wk" + currentWeek + " declined: " + userNote2);
                              } else {
                                dayExs4[di4].current = origW4;
                                dayExs4[di4].reps = origR4;
                                delete dayExs4[di4].target;
                              }
                              dayExs4[di4]._userOverride = isUserOverride4;
                              break;
                            }
                          }
                          setCompanionDecision(dayExs4.find(function(e) { return sameExercise(e.name, ex.name); }), "rejected", userNote2, ex); // F11
                          saveData(nd4);
                          var sfbKey2 = activeTab + "_" + day; var curFb2 = sessionFeedback[sfbKey2]; if (curFb2 && curFb2.exercises) { curFb2.exercises[ei]._decision = "declined"; setSessionFeedback(Object.assign({}, sessionFeedback)); sSet("session_feedback_all", JSON.stringify(Object.assign({}, sessionFeedback))); } if (el) { el.style.background = "#f1f5f9"; el.style.borderColor = "#e2e8f0"; setPlainNote(el, "\u21a9 Declined — no changes made to Activity.", { fontSize: "11px", color: "#475569", padding: "4px" }); }
                        }} style={{ padding: "5px 14px", background: "#e2e8f0", color: "#475569", border: "none", borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Decline</Button>
                      </div></div>)}
                    </div>)}
                    {/* v2.61.0 (Architect 30 Nov A2b): "Remove" used to DELETE the exercise. Now "Undo" puts the recommendation back to undecided
     (Accept / Decline, Set my next session and the note again) and restores the exercise as it was before the decision. Never deletes. */}
                    {ex._decision && <div style={{textAlign:"right",marginTop:4}}><Button variant="secondary" type="button" data-testid="rec-undo" onClick={async function(){
                      var nd=JSON.parse(JSON.stringify(data)); var list=(nd[activeTab].exercises[day]||[]); var k=list.findIndex(function(e){return sameExercise(e.name, ex.name);});
                      if (ex._before && k>=0) { list[k]=JSON.parse(JSON.stringify(ex._before)); await saveData(nd); }
                      delete ex._decision; delete ex._userNote; delete ex._before; ex._undone = (ex._undone || 0) + 1;   /* a new key → React rebuilds the box (Accept wrote into it directly) */
                      var key=activeTab+"_"+day, fb=sessionFeedback[key]; if (fb && fb.exercises && fb.exercises[ei]) { delete fb.exercises[ei]._decision; delete fb.exercises[ei]._userNote; delete fb.exercises[ei]._before; }
                      setSessionFeedback(Object.assign({}, sessionFeedback)); sSet("session_feedback_all", JSON.stringify(Object.assign({}, sessionFeedback)));
                      setFormMsg("↩ " + ex.name + ": back to undecided"); setTimeout(function(){setFormMsg("");},3000);
                    }} style={{...btnS,fontSize:11,minHeight:32}}>↩ Undo</Button></div>}</div></div>); })}
                    {renderThread(sessionFeedback[activeTab + "_" + day], "session", activeTab + "-" + day, function(updatedFb) { updateSessionFb(updatedFb, activeTab + "_" + day); }, activeTab + "_" + day)}
                  </div>)}
                </FeedbackCard>}

                </div>)}
                {/* FEEDBACK TAB */}
                
                
                
                {/* SETTINGS TAB */}
                
              </div>
            </div>);
          })}
          
          
        </div>); }
