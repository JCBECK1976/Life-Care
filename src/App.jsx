// Lifted verbatim from the legacy single-file index.html (v1.374.2).
// Only changes: these imports replace CDN globals, and `export default`
// replaces the ReactDOM render call (now in main.jsx).
import { GRAD_PRIMARY } from "./constants/tokens.js";
import Button from "./components/Button.jsx";
import { freshFeedback, revealFeedback } from "./lib/scrollIntoView.js";
import { withMyComment, withFinalNote, keepMyComment } from "./lib/myComments.js";
import { takePending, noteSave, offerUndo, undoLabel } from "./lib/undo.js";
import { addFields } from "./lib/additives.js";   // v2.81.0 (F6)
import { readWeight, withKg, aiBody, unitOf, fmtWeight, weighInEntry } from "./lib/weight.js";
import { markTyped } from "./lib/weighIns.js";   // v2.141.0 (N6)
import { faqEntries, helpIndex, helpSections } from "./lib/faq.js";
import React from "react";
import { linkSessionFeedback, skipEntry } from "./lib/exerciseWhy.js";
import { applyWeekPlans } from "./lib/weekPlan.js";   // v2.134.0 (L3)
import { bodyNotesCtx } from "./lib/bodyNotes.js";
import { allowedBy, consentActive, loadConsent, loadChoices, needsConsent } from "./lib/consent.js";
import ConsentScreen from "./components/ConsentScreen.jsx";
import GoalSetup from "./components/GoalSetup.jsx";
import SetupGuide from "./components/SetupGuide.jsx";
import { setupComplete, goalCtx, kcalTargetText, dayTable, aimText, personalLimits } from "./lib/goals.js";
import LegalViewer from "./components/LegalViewer.jsx";
import { auditLog } from "./lib/audit.js";
import { removeOldGoogleTokens, stripOldCalorieSettings } from "./lib/cleanup.js";
import { refreshRatingsOnce } from "./lib/refreshRatings.js";
import { offProduct, offToItem, portionLabel, migrateList } from "./lib/portion.js";
import { searchOffRaw } from "./lib/off.js";
import { apiTurns, chatSummary, dated, historyBlock, qaToMessages, recencyRule, sharedContext } from "./lib/memory.js";
import LoadingDots from "./components/LoadingDots.jsx";
import firebase, { DATA_ROOT } from "./lib/firebase.js";
import ChatThread from "./components/ChatThread.jsx";
import { TONE_RULES, WELLBEING_RULES } from "./constants/tone.js";
import { MOOD_COLORS, MOOD_EMOJIS, MOOD_LABELS } from "./constants/mood.js";
import { COLOUR_THEMES, DEFAULT_THEME, applyThemeVars } from "./constants/themes.js";
import { DEFAULT_DATA, newAccountData } from "./constants/defaultData.js";
import { BREAKFASTS, DAY_MAP, DEFAULT_BREAKFASTS, DEFAULT_DINNERS_GB, DEFAULT_LUNCHES, DINNERS, LUNCHES, MEAL_DAYS, POTATO_SIDES, SNACKS, VEG_SIDES } from "./constants/food.js";
import { DEFAULT_EXERCISES, EXERCISE_DATABASE, EXERCISE_TYPES, PIN_WEIGHTS } from "./constants/exercise.js";
import { BLOOD_TESTS, DEFAULT_MEDS, DEFAULT_SUPPS, IDEALS } from "./constants/health.js";
import { btnAction, btnActionLg, btnClear, btnClose, btnDelete, btnEdit, btnMuted, btnP, btnPortion, btnS, btnStop, inputStyle, labelStyle } from "./constants/styles.js";
import { accentVariant, hexToHsl, hslToHex } from "./lib/colour.js";
import { buildExProfileInfo, getJournalWellbeingCtx, getMoodContext } from "./lib/aiContext.js";
import { autoStatus, entrySets, fmtEntry, fmtReps, getExerciseType, getExerciseTypeConfig, findWeekIdx, logSetsFrom, parseReps, previousEntry, setsToSave } from "./lib/exercise.js";
import { prefillFrom, prefillSets, aiExerciseContext, nextTarget, targetForWeek } from "./lib/nextTarget.js";
import { pillAfterLog } from "./lib/pills.js";
import { calcWeek, countStatus, fbIcon, fmtDate, getWeekDates, mealKey, sBg, sColor, sLabel } from "./lib/utils.js";
import { sGet, sSet, sScan } from "./lib/storage.js";
import { handleApiError } from "./lib/api.js";
import { askSupport } from "./lib/supportChat.js";
import { planAllows } from "./lib/myPlan.js";
import { useStepsSync } from "./lib/steps.js";
import { BodyCard, FullChart } from "./components/charts.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
const DataSection = React.lazy(function() { return import("./sections/Data.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
const SettingsSection = React.lazy(function() { return import("./sections/Settings.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
const HealthSection = React.lazy(function() { return import("./sections/Health.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
const ShopSection = React.lazy(function() { return import("./sections/Shop.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
const BodySection = React.lazy(function() { return import("./sections/Body.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
import HomeSection from "./sections/Home.jsx";
const ExerciseSection = React.lazy(function() { return import("./sections/Exercise.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
const EatingSection = React.lazy(function() { return import("./sections/Eating.jsx"); });   // v2.155.0 (night run 2 item 10, re-tested night run 4): loaded on first open
import ReviewItemOverlay from "./components/ReviewItemOverlay.jsx";
import ChatPanel from "./components/ChatPanel.jsx";
import HelpPanel from "./components/HelpPanel.jsx";
import PrivacyPolicy from "./components/PrivacyPolicy.jsx";
import FeedbackForm from "./components/FeedbackForm.jsx";
import { APP_VERSION } from "./constants/version.js";
import HeaderAccount from "./components/HeaderAccount.jsx";
import { loadDebugMode, redact, summariseReply } from "./lib/debugLog.js";
import AppSkeleton from "./components/Skeleton.jsx";
import PersonTabs, { peopleOf, personName, hiddenTabs } from "./components/PersonTabs.jsx";
import { ALLOW_ADD_PERSON } from "./constants/features.js";
import { PHASE_LABEL, dayPhase, readFeedback, weekPhase } from "./lib/eatPhase.js";
import SharePicker from "./components/SharePicker.jsx";
import { listItemFrom, withShopLine } from "./lib/foodCheck.js";
import { isCardioEx, cardioHasForm } from "./lib/cardio.js";
import { trainingStyleCtx, companionProfileCtx } from "./lib/profileCtx.js";
import { startNativeShare } from "./lib/nativeShare.js";
import { stripMeasurementPhotos, stripPhotoFragments } from "./lib/bodyBalance.js";
import { childItems, currentWeekStart, dateOf, emptyDoc, loadParentLookup, loadWeekDoc, makeChild, reconcile, recalcChild, saveWeekDoc, viewFromDoc, weekKey, ymd } from "./lib/children.js";
import { gramsLine as snapGrams } from "./lib/snap.js";
import { stepsCtx } from "./lib/stepsView.js";
import { stepsShown } from "./components/StepsLine.jsx";
import { INFO_BOX } from "./components/FormCard.jsx";   // Z6 review 7
import { startBubbleLift } from "./lib/bubbleLift.js";   // Z6 review 8

const { useState, useEffect, useCallback, useRef } = React;
function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("jc");
  // v2.5.1: who is selected RIGHT NOW. Person-specific loads finish later; each result checks this
  // and is dropped if another person has been selected meanwhile (no stale cross-person state).
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const [section, setSection] = useState("overview"); // always starts on Home
  /* v2.22.0: "See plans" (a gating prompt) opens Settings → My Plan */
  useEffect(function() { var on = function() { if (!document.querySelector("[data-testid=my-plan]")) window._lcOpenMyPlan = true; setQaOpen(false); setHelpOpen(false); setSection("admin"); };   /* v2.22.2: close Chat / Help so My Plan is visible */ window.addEventListener("lc-open-plans", on); var onP = function() { if (!document.querySelector("[data-testid=account-consent]")) window._lcOpenPrivacy = true; setQaOpen(false); setHelpOpen(false); setSection("admin"); }; window.addEventListener("lc-open-privacy", onP); return function() { window.removeEventListener("lc-open-plans", on); window.removeEventListener("lc-open-privacy", onP); }; }, []);
  useEffect(() => { window._lcSection = section; }, [section]);
  useEffect(() => { window._lcGo = function(s) { setSection(s); }; }, []);
  useEffect(() => { startNativeShare(); }, []);   // v2.44.0 (night batch P6b): Android Share → the app   // v2.38.0: the set-up guide moves between sections   // v2.14.0 item 9: AI usage per feature
  const [weekOff, setWeekOff] = useState(function() { var diff = Math.floor((new Date() - new Date(2026, 6, 19)) / (7*24*60*60*1000)); return diff; });
  const [meals, setMeals] = useState({});
  const [mealLoading, setMealLoading] = useState(true);
  const [editDay, setEditDay] = useState(null);
  const [saving, setSaving] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState("");
  const [showHist, setShowHist] = useState(false);
  const [logEx, setLogEx] = useState(null);
  const [logSets, setLogSets] = useState([{ w: "", r: "" }, { w: "", r: "" }, { w: "", r: "" }]);
  const [logComment, setLogComment] = useState("");
  const [logSkipped, setLogSkipped] = useState(false);   // v2.40.0 (night batch P2e): "Skipped this session" in the Log form
  const [logOverride, setLogOverride] = useState("standard");
  const [logWeek, setLogWeek] = useState("");
  const [logFullRange, setLogFullRange] = useState("working");
  const [logGoodForm, setLogGoodForm] = useState("working");
  const [logEffort, setLogEffort] = useState("");   // v2.47.0 (brief 24 Nov P2): cardio — How hard did it feel?
  const [logNeedChoice, setLogNeedChoice] = useState(""); // D12: inline "Choose Form and Range" prompt
  const [logStatus, setLogStatus] = useState("");
  const [editPrev, setEditPrev] = useState(false);
  const [showMeasForm, setShowMeasForm] = useState(false);
  const [measInputs, setMeasInputs] = useState({ bicep: "", forearm: "", calf: "", quad: "", chest: "", waist: "", shoulders: "", week: "", comment: "" });
  const [showBodyForm, setShowBodyForm] = useState(false);
  const [bodyInputs, setBodyInputs] = useState({ weight: "", bodyFat: "", muscleMass: "", muscleRate: "", skeletalMuscle: "", visceralFat: "", subcutFat: "", bmr: "", bodyWater: "", boneMass: "", bodyAge: "", bmi: "", week: "" });
  const [customMeals, setCustomMeals] = useState([]);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customInputs, setCustomInputs] = useState({ name: "", jcKcal: "", beckKcal: "", jcProt: "", beckProt: "", jcFat: "", beckFat: "", freq: "Weekly", time: "20" });
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackResults, setFeedbackResults] = useState({ jc: null, becks: null });
  const [feedbackHistory, setFeedbackHistory] = useState({ jc: [], becks: [] });
  const [showFbHistory, setShowFbHistory] = useState(false);
  const [eatFbLoading, setEatFbLoading] = useState(false);
  const [eatFbResults, setEatFbResults] = useState({});
  const [eatFbHistory, setEatFbHistory] = useState({});   // Z6 A7: { person: [earlier eating feedback, newest first, max 10] }, the same shape as feedback_history; each item keeps _key (a date or "week")
  const [eatFbExpanded, setEatFbExpanded] = useState(false);
  const [qaLoading, setQaLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState({ jc: [], becks: [] });
  const [showQaHistory, setShowQaHistory] = useState(false);
  const [qaOpen, setQaOpen] = useState(false);
  useEffect(() => { window._lcChatOpen = qaOpen; }, [qaOpen]);   // v2.14.0 item 9: AI usage per feature
  const [helpOpen, setHelpOpen] = useState(false);
  const [support, setSupport] = useState(null);   // v2.128.0 (H2): the chat's Connections help mode ({ details }); its own thread, kept until the app reloads
  const [supportHist, setSupportHist] = useState([]);
  const [supportShot, setSupportShot] = useState(null);
  useEffect(function() { var on = function(e) { setSupport({ details: (e.detail && e.detail.details) || "" }); setHelpOpen(false); setQaOpen(true); }; window.addEventListener("lc-support-chat", on); return function() { window.removeEventListener("lc-support-chat", on); }; }, []);
  const [helpLoading, setHelpLoading] = useState(false);
  const [helpMsg, setHelpMsg] = useState("");
  const [helpHistory, setHelpHistory] = useState({});
  const [showHelpHistory, setShowHelpHistory] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState("bug");
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  /* v2.18.0: mandatory goal setup — shown until complete ("Later" hides it until the next visit); also opened from My Profile */
  const [goalSetupOpen, setGoalSetupOpen] = useState(false);
  const [goalLater, setGoalLater] = useState({});
  const [goalHold, setGoalHold] = useState({});   // v2.38.0: "explore" waits for a goal feature before the goal setup
  const openGoalSetup = function() { setGoalSetupOpen(true); };
  /* v2.16.7 P9: consent for the person being used (only acts while the pilotConsent flag is on) */
  const [consentRec, setConsentRec] = useState(undefined);
  useEffect(function() { var live = true; setConsentRec(undefined); loadConsent(activeTab).then(function(c) { if (!live) return; window._lcConsent = c; setConsentRec(c); }); return function() { live = false; }; }, [activeTab]);
  /* v2.119.0 (G4): this person's AI / photo switches (Settings → Privacy & your data); gated screens re-render on load */
  useEffect(function() { var live = true; window._lcChoices = null; window._lcChoicesFor = activeTab; loadChoices(activeTab).then(function(c) { if (!live) return; window._lcChoices = c; window.dispatchEvent(new CustomEvent("lc-consent-changed")); }); return function() { live = false; }; }, [activeTab]);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [userColour, setUserColour] = useState(null); // per-user colour key, null = default
  const [showBloodForm, setShowBloodForm] = useState(false);
  const [bloodInputs, setBloodInputs] = useState({ date: "" });
  const [showBloodResults, setShowBloodResults] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileInputs, setProfileInputs] = useState({});
  const [healthComment, setHealthComment] = useState("");
  const [healthView, setHealthView] = useState("general");
  const [vitalsInput, setVitalsInput] = useState({ date: "", time: "", systolic: "", diastolic: "", hr: "", spo2: "" });
  const [healthFb, setHealthFb] = useState(null);
  const [healthFbAll, setHealthFbAll] = useState({});
  const [healthFbLoading, setHealthFbLoading] = useState(false);
  const [showMedForm, setShowMedForm] = useState(false);
  const [editMedIdx, setEditMedIdx] = useState(null);
  const [medInputs, setMedInputs] = useState({ name: "", type: "medication", dosage: "", timing: "", frequency: "Daily", notes: "" });
  const [customMedNames, setCustomMedNames] = useState([]);
  const [customBloodTests, setCustomBloodTests] = useState([]);
  const [showAddBloodTest, setShowAddBloodTest] = useState(false);
  const [newBloodTest, setNewBloodTest] = useState({ key: "", name: "", unit: "", lo: "", hi: "" });
  const [customExercises, setCustomExercises] = useState([]);
  const [customSnacks, setCustomSnacks] = useState([]);
  const [customDrinks, setCustomDrinks] = useState([]);
  const [customDesserts, setCustomDesserts] = useState([]);
  const [offSearchTerm, setOffSearchTerm] = useState("");
  const [offResults, setOffResults] = useState([]);
  const [offLoading, setOffLoading] = useState(false);
  const [showNewExForm, setShowNewExForm] = useState(false);
  const [newExName, setNewExName] = useState("");
  const [exNotesLoading, setExNotesLoading] = useState(false);
  const [exNotes, setExNotes] = useState(null);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [generatedTargets, setGeneratedTargets] = useState(null);
  const [supermarket, setSupermarket] = useState("Aldi");
  const [shopLoading, setShopLoading] = useState(false);
  const [generatedShop, setGeneratedShop] = useState(null);
  const [shopDefaults, setShopDefaults] = useState([]);
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [setupDirty, setSetupDirty] = useState(false);
  const [setupTab, setSetupTab] = useState("profile");
  function calcAge(dob) { if (!dob) return null; var d = new Date(dob); if (isNaN(d.getTime())) return null; var t = new Date(); var a = t.getFullYear() - d.getFullYear(); var m = t.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--; return a; }
  const [onboardInputs, setOnboardInputs] = useState({ conditions: "", medications: "", neurodiversity: "", bloods: "", goals: "", activity: "", equipment: "", dietary: "", allergies: "" });
  const [genPlanLoading, setGenPlanLoading] = useState(false);
  const [genMealsLoading, setGenMealsLoading] = useState(false);
  const [sessionFeedback, setSessionFeedback] = useState(null);
  const [sessionFbLoading, setSessionFbLoading] = useState(false);
  const [sessionGuideLoading, setSessionGuideLoading] = useState(false);
  const [warmUpOpen, setWarmUpOpen] = useState(false);
  const [coolDownOpen, setCoolDownOpen] = useState(false);
  const [decisionsExpanded, setDecisionsExpanded] = useState({});
  const [exView, setExView] = useState("exercises");
  const [dayView, setDayView] = useState({});
  const [exerciseDay, setExerciseDay] = useState(function() { var ds = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]; return ds[new Date().getDay()]; });
  const [selectedEx, setSelectedEx] = useState(null);
  const [exInfoOpen, setExInfoOpen] = useState(false);
  const [fbExpanded, setFbExpanded] = useState(false);
  const [stoppedExOpen, setStoppedExOpen] = useState(false);
  const [homeFbExpanded, setHomeFbExpanded] = useState(false);
  const [healthFbExpanded, setHealthFbExpanded] = useState(false);
  const [manageListsOpen, setManageListsOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [addExOpen, setAddExOpen] = useState(false);
  const [addExLoading, setAddExLoading] = useState(false);
  const [addExSearch, setAddExSearch] = useState("");
  const [addExConfirm, setAddExConfirm] = useState(null); // {name, type, sets, m1, m2, progression, notes, isCustom}
  const [foodCheckerPreview, setFoodCheckerPreview] = useState(null);
  const [foodCheckerLoading, setFoodCheckerLoading] = useState(false);
  const [foodCheckerCategory, setFoodCheckerCategory] = useState("");
  const [foodCheckerText, setFoodCheckerText] = useState("");
  const [userMood, setUserMood] = useState(null);
  const [companionEnergy, setCompanionEnergy] = useState(null);
  window._setCompanionEnergy = function(e) { window._companionEnergyPct = e ? e.pct : 100; window._companionEnergyStatus = e ? (e.keyStatus || "active") : "active"; setCompanionEnergy(e); };
  const [energyLoading, setEnergyLoading] = useState(false);
  const [showMyDay, setShowMyDay] = useState(true);
  const [journalEntries, setJournalEntries] = useState([]);
  const [journalText, setJournalText] = useState("");
  const [dailyMood, setDailyMood] = useState(null); // {date, mood} — uncommitted mood face
  const [showRecentJournal, setShowRecentJournal] = useState(false);
  const [showFullJournal, setShowFullJournal] = useState(false);
  const [wellbeingFlags, setWellbeingFlags] = useState({});
  const [helpEatCat, setHelpEatCat] = useState("");
  const [helpEatText, setHelpEatText] = useState("");
  const [helpEatLoading, setHelpEatLoading] = useState(false);
  const [helpEatResult, setHelpEatResult] = useState(null);
  const [copyDayOpen, setCopyDayOpen] = useState(false);
  const [copyDayTargets, setCopyDayTargets] = useState({});
  const [copyWeekOpen, setCopyWeekOpen] = useState(false);
  const [copyWeekTargets, setCopyWeekTargets] = useState({});
  const [mealTracking, setMealTracking] = useState({});
  const [portionSlot, setPortionSlot] = useState("");
  const [portionLoading, setPortionLoading] = useState(false);
  const [portionResult, setPortionResult] = useState(null);
  const [portionPlanned, setPortionPlanned] = useState(null);
  const [portionOverrides, setPortionOverrides] = useState({});
  const [eatDayEyeOpen, setEatDayEyeOpen] = useState(false);
  const [eatDayChartOpen, setEatDayChartOpen] = useState(false);
  const [eatWeekEyeOpen, setEatWeekEyeOpen] = useState(false);
  const [dataExpandEx, setDataExpandEx] = useState(null);
  const [cameraPreview, setCameraPreview] = useState(null);
  const [reviewCategories, setReviewCategories] = useState([]);
  const [reviewSideType, setReviewSideType] = useState("");
  const [bulkReviewItems, setBulkReviewItems] = useState(null);
  const [bodyView, setBodyView] = useState("data");
  const [measView, setMeasView] = useState("data");
  const [eatDay, setEatDay] = useState(function() { var ds = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]; return ds[new Date().getDay()]; });
  const eatWeekResetRef = React.useRef(weekOff);
  React.useEffect(function() { if (eatWeekResetRef.current !== weekOff) { setEatDay("week"); eatWeekResetRef.current = weekOff; } }, [weekOff]);
  const [quickPrepMins, setQuickPrepMins] = useState(20);
  const [showDefaults, setShowDefaults] = useState(true);
  const [addingNew, setAddingNew] = useState(false);
  const [addingSource, setAddingSource] = useState("defaults");
  const [addingSlotKey, setAddingSlotKey] = useState(null);
  const [addingSlotDay, setAddingSlotDay] = useState(null);
  /* ── RAG calculator (NHS traffic light thresholds per 100g) ── */
  const calcRAG = function(n) {
    var score = 0;
    var sf = n.satFat || 0; var su = n.sugar || 0; var sa = n.salt || 0;
    var pr = n.protein || 0; var fi = n.fibre || 0;
    if (sf > 5) score += 2; else if (sf > 1.5) score += 1;
    if (su > 22.5) score += 2; else if (su > 5) score += 1;
    if (sa > 1.5) score += 2; else if (sa > 0.3) score += 1;
    if (pr > 10) score -= 1;
    if (fi > 3) score -= 1;
    return score >= 3 ? "RED" : score >= 1 ? "AMBER" : "GREAT";
  };

  /* ── Open Food Facts search (debounced) ── */
  const offSearchTimeout = React.useRef(null);
  const searchOFF = function(term) {
    setOffSearchTerm(term);
    if (offSearchTimeout.current) clearTimeout(offSearchTimeout.current);
    if (!term || term.length < 2) { setOffResults([]); return; }
    offSearchTimeout.current = setTimeout(async function() {
      setOffLoading(true);
      try {
        var data = { products: await searchOffRaw(term) };   /* v2.19.2: shared OFF search — retries, timeout, cache */
        /* v2.19.0: OFF values are per 100 g — kept as per100; the item's values are PER PORTION (serving size, else 100 g, editable) */
        var products = (data.products || []).filter(function(p) { return p.product_name && p.nutriments && p.nutriments["energy-kcal_100g"] != null; }).map(function(p) {
          var it = offToItem(offProduct(p));
          return Object.assign({}, it, { servingSize: portionLabel(it), categories: (p.categories_tags_en || p.categories_tags || []).slice(0, 5), image: p.image_front_small_url || "" });
        });
        setOffResults(products);
      } catch(e) { setOffResults([]); }
      setOffLoading(false);
    }, 400);
  };

  const openAddForm = function(cat, source, prefillText, slotKey, slotDay) { var scrollY = window.scrollY; setAddingNew(true); setAddingCategory(cat); setAddingSource(source || "defaults"); setAddingSlotKey(slotKey || null); setAddingSlotDay(slotDay || null); if (prefillText) { setNewItemName(prefillText); searchOFF(prefillText); } if(source === "manage"){ setTimeout(function(){var el=document.getElementById("add-item-form-manage");if(el)el.scrollIntoView({behavior:"smooth",block:"center"});},150); } else { requestAnimationFrame(function(){ window.scrollTo(0, scrollY); }); } };
  const [addingCategory, setAddingCategory] = useState("other");
  const [newItemName, setNewItemName] = useState("");
  const [newItemLoading, setNewItemLoading] = useState(false);
  /* v2.98.0 (K3, Architect 3 Dec 10:45): leaving My Eating resets its panels. Their open/closed state lives here (it outlives
     the section), so another tab — however it is reached — closes Update Eating Lists, the Day / Week Full Breakdown
     (Nutrition Overview), Copy Day / Week and a Snap result; the picker is the section's own and closes with it. */
  useEffect(function() {
    if (section === "meals") return;
    setManageListsOpen(false); setEatDayEyeOpen(false); setEatDayChartOpen(false); setEatWeekEyeOpen(false);
    setCopyDayOpen(false); setCopyWeekOpen(false); setPortionSlot(""); setPortionResult(null);
  }, [section]);
  const [customMeasTypes, setCustomMeasTypes] = useState([]);
  const [bodyFbLoading, setBodyFbLoading] = useState(false);
  const [bodyFeedback, setBodyFeedback] = useState(null);
  const [bodyFbAll, setBodyFbAll] = useState({});
  const [measFbLoading, setMeasFbLoading] = useState(false);
  const [measFeedback, setMeasFeedback] = useState(null);
  const [measFbAll, setMeasFbAll] = useState({});
  const [bodyFbExpanded, setBodyFbExpanded] = useState(false);
  const [measFbExpanded2, setMeasFbExpanded2] = useState(false);
  const [bodyMetricOpen, setBodyMetricOpen] = useState(null);
  const [bodyMetricShowAll, setBodyMetricShowAll] = useState(false);
  const [measMetricOpen, setMeasMetricOpen] = useState(null);
  const [measMetricShowAll, setMeasMetricShowAll] = useState(false);
  const [measLogKey, setMeasLogKey] = useState(null);
  const [measLogInputs, setMeasLogInputs] = useState({ week: "", value: "", note: "" });
  const [addMeasOpen, setAddMeasOpen] = useState(false);
  const [addMeasName, setAddMeasName] = useState("");
  const [editMeasKey, setEditMeasKey] = useState(null);
  const [editMeasName, setEditMeasName] = useState("");
  const [assessment, setAssessment] = useState(null);
  const [assessmentExpanded, setAssessmentExpanded] = useState(false);
  const [ragRecalcLoading, setRagRecalcLoading] = useState(false);
  const [ragRecalcMsg, setRagRecalcMsg] = useState("");
  const [healthDataHash, setHealthDataHash] = useState("");

  // Build person health context for dynamic RAG evaluation
  var buildPersonHealthCtx = function(personData) {
    if (!personData) return "";
    var prof = personData.profile || {};
    var parts = [];
    parts.push((prof.name || "User") + ", " + (prof.sex || "") + ", age " + (calcAge(prof.dob) || prof.age || "unknown"));
    parts.push("Height: " + (prof.height || "unknown") + ", Body type: " + (prof.bodyType || "unknown"));
    if (prof.notes) parts.push("Notes: " + prof.notes);
    // Calorie/macro targets
    if (prof.dailyKcal || prof.kcalTarget) parts.push("Kcal target: " + (prof.dailyKcal || prof.kcalTarget));
    // Blood results
    if (personData.bloods && personData.bloods.length > 0) {
      var latest = personData.bloods[personData.bloods.length - 1];
      parts.push("Latest bloods (" + latest.date + "): " + Object.entries(latest.tests).map(function(e) { return e[0] + "=" + e[1]; }).join(", "));
    }
    // Medications
    if (personData.meds && personData.meds.length > 0) {
      parts.push("Medications: " + personData.meds.filter(function(m) { return m.active; }).map(function(m) { return m.name + " " + (m.dosage || "") + " (" + (m.timing || "") + ")"; }).join(", "));
    }
    // Health profile
    if (personData.healthProfile) parts.push("Health profile: " + personData.healthProfile);
    // Health log recent
    if (Array.isArray(personData.healthLog) && personData.healthLog.length > 0) {
      parts.push("Recent health: " + personData.healthLog.slice(-3).map(function(h) { return h.date + ": " + h.note; }).join("; "));
    }
    // Body data — latest weight, body fat
    if (personData.body) {
      if (personData.body.weight && personData.body.weight.length > 0) {
        var lw = personData.body.weight[personData.body.weight.length - 1];
        parts.push("Current weight: " + (readWeight(lw) ? readWeight(lw).label + " (" + (Math.round(readWeight(lw).kg * 10) / 10).toFixed(1) + " kg)" : lw.v));   /* v2.32.2: was the raw code labelled kg */
      }
      if (personData.body.bodyFat && personData.body.bodyFat.length > 0) {
        var lbf = personData.body.bodyFat[personData.body.bodyFat.length - 1];
        parts.push("Body fat: " + lbf.v + "%");
      }
    }
    // Exercise data summary
    if (personData.exercises && personData.exercises.length > 0) {
      parts.push("Exercise: " + personData.exercises.length + " exercises programmed, training " + (personData.exercises.filter(function(e2) { return e2.session; }).length > 0 ? "active" : "not yet started"));
    }
    // Vitals
    if (personData.vitals && personData.vitals.length > 0) {
      var lv = personData.vitals[personData.vitals.length - 1];
      parts.push("Vitals(" + lv.date + "): " + (lv.bp ? "BP:" + lv.bp : "") + (lv.hr ? " HR:" + lv.hr : ""));
    }
    return parts.join(". ") + ".";
  };

  // Hash health-relevant data to detect changes
  var computeHealthHash = function(personData) {
    if (!personData) return "";
    var parts = [];
    if (personData.bloods) parts.push(JSON.stringify(personData.bloods));
    if (personData.meds) parts.push(JSON.stringify(personData.meds.filter(function(m) { return m.active; })));
    if (personData.healthProfile) parts.push(personData.healthProfile);
    if (personData.body && personData.body.weight && personData.body.weight.length > 0) parts.push(String(personData.body.weight[personData.body.weight.length - 1].v));
    if (personData.body && personData.body.bodyFat && personData.body.bodyFat.length > 0) parts.push(String(personData.body.bodyFat[personData.body.bodyFat.length - 1].v));
    // Simple string hash
    var str = parts.join("|");
    var hash = 0;
    for (var i = 0; i < str.length; i++) { hash = ((hash << 5) - hash) + str.charCodeAt(i); hash |= 0; }
    return String(hash);
  };

  // Dynamic RAG recalculation — batch evaluate items against guidelines + health profile
  var recalculateRagForList = async function(items, category, personCtx, personKey) {
    if (!items || items.length === 0) return { updated: [], changes: 0 };
    // Build item list for AI evaluation
    var itemList = items.map(function(it) {
      return it.id + ":" + it.name + " [current:" + (it.rating || "GREAT") + "] (kcal:" + (it.jcKcal || it.kcal || 0) + ",prot:" + (it.protein || it.jcProt || 0) + "g,fat:" + (it.fat || it.jcFat || 0) + "g,satFat:" + (it.satFat || 0) + "g,carbs:" + (it.carbs || 0) + "g,fibre:" + (it.fibre || 0) + "g,salt:" + (it.salt || 0) + "g)";
    }).join("; ");
    var prompt = "You are a clinical dietitian evaluating food items for a RAG (Red/Amber/Green) traffic light system.\n\n" +
      "PATIENT PROFILE: " + personCtx + "\n\n" +
      "EVALUATION FRAMEWORK — use recognised dietary guidelines (NHS Eatwell, BDA, NICE, WHO) as baseline, then personalise based on the patient's specific conditions:\n" +
      "- GREEN/GREAT: Safe for daily consumption given this person's health profile. Meets nutritional guidelines. Low risk.\n" +
      "- AMBER: Limit to once per week. Moderate concerns for this person — could be sat fat, sugar, sodium, calorie density, or specific contraindication with their conditions/medications.\n" +
      "- RED: Limit to once per month. Significant concerns — high sat fat (especially critical if high cholesterol/FH), very high calories, high sodium with hypertension, high sugar with prediabetes/diabetes, or direct conflict with medications.\n\n" +
      "CONDITION-SPECIFIC ADJUSTMENTS:\n" +
      "- High cholesterol/FH: Stricter sat fat limits (<6g per meal ideal), penalise high-cholesterol foods more heavily\n" +
      "- Prediabetes/HbA1c elevated: Penalise high GI, high added sugar items more heavily\n" +
      "- Thyroid issues: Consider iodine, goitrogen content where relevant\n" +
      "- Statin use: Note grapefruit interaction, liver-loading foods\n" +
      "- Perimenopausal: Consider calcium, vitamin D, phytoestrogen value\n" +
      "- Kidney function (low eGFR): Consider protein load, potassium, phosphorus\n\n" +
      "CATEGORY: " + category + "\n" +
      "ITEMS TO EVALUATE:\n" + itemList + "\n\n" +
      "Return ONLY a JSON array of objects: [{\"id\":\"item_id\",\"rating\":\"GREAT or AMBER or RED\",\"reason\":\"one-line clinical rationale\"}]\n" +
      "Evaluate EVERY item. Use the patient's specific health data to adjust ratings from baseline guidelines. Be evidence-based.";
    try {
      var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "foodRatings", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 2000, messages: [{ role: "user", content: prompt }] }) });
      var result = await resp.json();
      var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
      var txt = ""; if (result.content) { for (var ri = 0; ri < result.content.length; ri++) { if (result.content[ri].text) txt += result.content[ri].text; } }
      var jsonStr = txt.replace(/```json|```/g, "").trim();
      var jsonMatch = jsonStr.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("No JSON array found");
      var ratings = JSON.parse(jsonMatch[0]);
      // Apply ratings to items
      var changes = 0;
      var updated = items.map(function(it) {
        var match = ratings.find(function(r) { return r.id === it.id; });
        if (match && match.rating && match.rating !== it.rating) {
          changes++;
          return Object.assign({}, it, { prevRating: it.rating, rating: match.rating, ragReason: match.reason || "", _ragChanged: true, _ragChangedSeen: false });
        }
        return it;
      });
      return { updated: updated, changes: changes };
    } catch(e) {
      console.error("RAG recalc error for " + category + ":", e);
      return { updated: items, changes: 0 };
    }
  };

  const [showNewSection, setShowNewSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState("");
  const [editExercise, setEditExercise] = useState(null);
  const [showAddSnack, setShowAddSnack] = useState(false);
  const [newSnackInputs, setNewSnackInputs] = useState({ name: "", kcal: "", rating: "GREAT", freq: "Weekly" });
  const [customBreakfasts, setCustomBreakfasts] = useState([]);
  const [customLunches, setCustomLunches] = useState([]);
  const [showAddMealType, setShowAddMealType] = useState(null);
  const [newMealTypeInputs, setNewMealTypeInputs] = useState({ name: "", jcKcal: "", beckKcal: "", rating: "GREAT" });
  const [mealDefaults, setMealDefaults] = useState({ jc: {}, becks: {} });
  const [defScopes, setDefScopes] = useState({});
  const [generating, setGenerating] = useState(false);
  const [formMsg, setFormMsg] = useState("");
  const [debugMode, setDebugMode] = useState(loadDebugMode);   /* v2.15.0: remembered on this device */
  const [debugLog, setDebugLog] = useState([]);
  const fileRef = useRef(null);
  const logFormRef = useRef(null);
  const [scrollTarget, setScrollTarget] = useState(null);
  const [imgParsing, setImgParsing] = useState(false);

  // Scroll to log form when opened
  useEffect(() => { if (logEx && logFormRef.current) logFormRef.current.scrollIntoView({ behavior: "smooth", block: "start" }); }, [logEx]);
  /* v2.37.0 (brief P2 d): stored session feedback that isn't linked to its week + exercise yet is linked once (additive:
     an entry's own feedback is never overwritten). The counts per person are kept in window._lcLinkedFeedback. */
  const linkedFbRef = useRef(false);
  useEffect(() => {
    if (linkedFbRef.current || !data || !sessionFeedback) return;
    linkedFbRef.current = true;
    var nd = JSON.parse(JSON.stringify(data)), counts = linkSessionFeedback(nd, sessionFeedback);
    if (Object.keys(counts).length) saveData(nd).then(function() { window._lcLinkedFeedback = counts; }); else window._lcLinkedFeedback = counts;
  }, [data, sessionFeedback]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* v2.134.0 (L3): a week planned ahead in My Exercise becomes that week's session when it arrives (once; logs never changed) */
  const plansWkRef = useRef(0), plansBusyRef = useRef(false);
  useEffect(() => {   // re-checked on each data change until the stored data shows it applied (another save may have raced it)
    if (!data || !data.config || plansBusyRef.current) return; var wk = calcWeek(data.config.trainingStart); if (plansWkRef.current === wk) return;
    var nd = JSON.parse(JSON.stringify(data)), n = 0;
    Object.keys(nd).forEach(function(k) { var q = nd[k]; if (q && typeof q === "object" && q.exercises) n += applyWeekPlans(q, wk, function(name) { return { name: name, current: "0kg", reps: "0×3", status: "building", prog: [] }; }); });
    if (!n) { plansWkRef.current = wk; return; }
    plansBusyRef.current = true; Promise.resolve(saveData(nd)).finally(function() { plansBusyRef.current = false; });
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Scroll back to exercise after save
  useEffect(() => {
    if (scrollTarget) {
      const el = document.getElementById(scrollTarget);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      setScrollTarget(null);
    }
  }, [scrollTarget]);

  // Load dashboard data
  useEffect(() => {
    (async () => {
      const raw = await sGet("dashboard:data");
      if (raw) {
        const d = JSON.parse(raw);
        // Migrate: ensure fullBody measurement exists for all users
        var migrated = false;
        Object.keys(d).forEach(function(uk) { if (uk !== "config" && d[uk].measurements && !d[uk].measurements.fullBody) { d[uk].measurements = Object.assign({ fullBody: [] }, d[uk].measurements); migrated = true; } });
        if (stripPhotoFragments(d)) migrated = true;   // v2.12.1: remove old base64 fragments from Body Type Photos
        if (stripMeasurementPhotos(d)) migrated = true; // v2.13.1: remove old photos stored in measurement entries
        if (stripOldCalorieSettings(d)) migrated = true; // v2.17.2: remove the old kcal deficit + R6 admin switch
        if (migrated) await sSet("dashboard:data", JSON.stringify(d));
        try { await refreshRatingsOnce(d); } catch (e) { /* v2.18.3: one-off refresh of current/future weeks' stored ratings */ }
        /* v2.25.0: an individual store holds one person, under their own key (a migrated Becks stays "becks") */
        if (!d.jc) { var _first = Object.keys(d).find(function(k) { return k !== "config"; }); if (_first) setActiveTab(_first); }
        setData(d);
      } else {
        /* v2.25.0: a new individual account starts empty — never with the household data */
        var _start = window._lcIndividual ? newAccountData(window._lcIndividual.name) : DEFAULT_DATA;
        setData(_start);
        await sSet("dashboard:data", JSON.stringify(_start));
      }
      setLoading(false);
    })();
  }, []);

  // Load custom meals
  useEffect(() => { (async () => { const r = await sGet("custom_meals"); if (r) { var m = migrateList(JSON.parse(r)); if (m.changed) await sSet("custom_meals", JSON.stringify(m.list)); setCustomMeals(m.list); } })(); }, []);   /* v2.19.0: per-portion migration */

  // Load saved feedback + history
  useEffect(() => { (async () => {
    const who = activeTab; const stillSelected = () => activeTabRef.current === who; // v2.5.1
    // v2.14.0 Step 1b item 2: all of these are read IN PARALLEL (one round trip instead of 31 one after another),
    // then applied in the same order as before, with the same stillSelected() guards.
    const [r, bfAll, hfAll, mfAll, h, efb, ce, cs, cdr, cde, mt, po, cb, cl, md, cmn, cbt, sm, sd, cmt, sfAll, ak, gt, qa, hh, savedMood, savedJournal, savedDailyMood, savedColour, savedWbFlags, cen, efh] = await Promise.all([
      sGet("feedback_results"),
      sGet("body_feedback"),
      sGet("health_feedback"),
      sGet("meas_feedback"),
      sGet("feedback_history"),
      sGet("eat_feedback"),
      sGet("custom_exercises"),
      sGet("custom_snacks"),
      sGet("custom_drinks"),
      sGet("custom_desserts"),
      sGet("meal_tracking:" + activeTab),
      sGet("portion_overrides:" + activeTab),
      sGet("custom_breakfasts"),
      sGet("custom_lunches"),
      sGet("meal_defaults"),
      sGet("custom_med_names"),
      sGet("custom_blood_tests"),
      sGet("supermarket_pref"),
      sGet("shop_defaults"),
      sGet("custom_meas_types"),
      sGet("session_feedback_all"),
      sGet("anthropic_api_key"),
      Promise.resolve(null), /* v2.16.2: Google token no longer read from the database (device only) */
      sGet("qa_history"),
      sGet("help_history"),
      sGet("user_mood_" + activeTab),
      sGet("journal_" + activeTab),
      sGet("daily_mood_" + activeTab),
      sGet("user_colour_" + activeTab),
      sGet("wellbeing_flags_" + activeTab),
      sGet("companion_energy"),
      sGet("eat_feedback_history")   // Z6 A7
    ]);
    if (r) setFeedbackResults(JSON.parse(r));
    if (bfAll) { var bfObj = JSON.parse(bfAll); setBodyFbAll(bfObj); setBodyFeedback(bfObj[activeTabRef.current] || null); }
    if (hfAll) { var hfObj = JSON.parse(hfAll); setHealthFbAll(hfObj); setHealthFb(hfObj[activeTabRef.current] || null); }
    if (mfAll) { var mfObj = JSON.parse(mfAll); setMeasFbAll(mfObj); setMeasFeedback(mfObj[activeTabRef.current] || null); }
    if (h) setFeedbackHistory(JSON.parse(h));
    if (efb) setEatFbResults(JSON.parse(efb));
    setEatFbHistory(efh ? JSON.parse(efh) : {});   // Z6 A7
    if (ce) setCustomExercises(JSON.parse(ce));
    /* v2.19.0: one-off, idempotent per-portion migration of the lists (nothing deleted) */
    var _mig = function(key, raw) { if (!raw) return null; var l = JSON.parse(raw); var m = migrateList(l); if (m.changed) sSet(key, JSON.stringify(m.list)); return m.list; };
    if (cs) setCustomSnacks(_mig("custom_snacks", cs));
    if (cdr) setCustomDrinks(_mig("custom_drinks", cdr));
    if (cde) setCustomDesserts(_mig("custom_desserts", cde));
    if (mt && stillSelected()) setMealTracking(JSON.parse(mt));
    if (po && stillSelected()) setPortionOverrides(JSON.parse(po));
    if (cb) setCustomBreakfasts(_mig("custom_breakfasts", cb));
    if (cl) setCustomLunches(_mig("custom_lunches", cl));
    if (md) setMealDefaults(JSON.parse(md));
    if (cmn) setCustomMedNames(JSON.parse(cmn));
    if (cbt) setCustomBloodTests(JSON.parse(cbt));
    if (sm) setSupermarket(sm);
    if (sd) setShopDefaults(JSON.parse(sd));
    if (cmt) setCustomMeasTypes(JSON.parse(cmt));
    if (sfAll) { setSessionFeedback(JSON.parse(sfAll)); }
    if (ak) window._anthropicKey = ak;
    void gt; removeOldGoogleTokens(); /* v2.16.5: one-off cleanup */
    if (qa) setQaHistory(JSON.parse(qa));
    if (hh) setHelpHistory(JSON.parse(hh));
    if (savedMood && stillSelected()) setUserMood(JSON.parse(savedMood));
    if (savedJournal && stillSelected()) setJournalEntries(JSON.parse(savedJournal));
    if (savedDailyMood && stillSelected()) { var dm = JSON.parse(savedDailyMood); var todayStr = new Date().toISOString().split("T")[0]; if (dm && dm.date === todayStr) setDailyMood(dm); else setDailyMood(null); }
    if (stillSelected()) { if (savedColour) setUserColour(savedColour); else setUserColour(null); }
    if (savedWbFlags && stillSelected()) setWellbeingFlags(JSON.parse(savedWbFlags));
    if (cen) setCompanionEnergy(JSON.parse(cen));
  })(); }, []);

  // Check for health data changes and prompt RAG recalculation
  useEffect(function() {
    if (!data || !data[activeTab]) return;
    var newHash = computeHealthHash(data[activeTab]);
    if (newHash && healthDataHash && newHash !== healthDataHash) {
      // Health data has changed — check if RAG recalc needed
      var hasCustomItems = customBreakfasts.length > 0 || customLunches.length > 0 || customMeals.length > 0 || customSnacks.length > 0 || customDrinks.length > 0 || customDesserts.length > 0;
      if (hasCustomItems) {
        setRagRecalcMsg("Health data updated — dietary ratings may need recalculating");
      }
    }
    if (newHash) setHealthDataHash(newHash);
  }, [data, activeTab]);

  // Full RAG recalculation across all custom lists
  var recalculateAllRag = async function() {
    if (!data || !data[activeTab]) return;
    setRagRecalcLoading(true);
    setRagRecalcMsg("Recalculating dietary ratings...");
    try {
      var personData = data[activeTab];
      var personCtx = buildPersonHealthCtx(personData);
      var isJC = activeTab === "jc";
      // Add known targets from project context
      if (isJC) { personCtx += " Targets: " + kcalTargetText(personData) + ", 110-130g protein, under 20g sat fat, under 25g added sugar, 30-35g fibre."   /* v2.88.0 (F11): health values come from the record (buildPersonHealthCtx above) */; }
      else { personCtx += " Targets: " + kcalTargetText(personData) + ", 90-110g protein, under 20g sat fat (critical), under 25g added sugar, 25-30g fibre."; }
      var totalChanges = 0;
      // Recalculate each category
      if (customBreakfasts.length > 0) {
        setRagRecalcMsg("Evaluating breakfasts (" + customBreakfasts.length + " items)...");
        var bfResult = await recalculateRagForList(customBreakfasts, "breakfast", personCtx, activeTab);
        if (bfResult.changes > 0) { setCustomBreakfasts(bfResult.updated); await sSet("custom_breakfasts", JSON.stringify(bfResult.updated)); totalChanges += bfResult.changes; }
      }
      if (customLunches.length > 0) {
        setRagRecalcMsg("Evaluating lunches (" + customLunches.length + " items)...");
        var luResult = await recalculateRagForList(customLunches, "lunch", personCtx, activeTab);
        if (luResult.changes > 0) { setCustomLunches(luResult.updated); await sSet("custom_lunches", JSON.stringify(luResult.updated)); totalChanges += luResult.changes; }
      }
      if (customMeals.length > 0) {
        setRagRecalcMsg("Evaluating dinners (" + customMeals.length + " items)...");
        var dinResult = await recalculateRagForList(customMeals, "dinner", personCtx, activeTab);
        if (dinResult.changes > 0) { setCustomMeals(dinResult.updated); await sSet("custom_meals", JSON.stringify(dinResult.updated)); totalChanges += dinResult.changes; }
      }
      if (customSnacks.length > 0) {
        setRagRecalcMsg("Evaluating snacks (" + customSnacks.length + " items)...");
        var snResult = await recalculateRagForList(customSnacks, "snack", personCtx, activeTab);
        if (snResult.changes > 0) { setCustomSnacks(snResult.updated); await sSet("custom_snacks", JSON.stringify(snResult.updated)); totalChanges += snResult.changes; }
      }
      if (customDrinks.length > 0) {
        setRagRecalcMsg("Evaluating drinks (" + customDrinks.length + " items)...");
        var drResult = await recalculateRagForList(customDrinks, "drink", personCtx, activeTab);
        if (drResult.changes > 0) { setCustomDrinks(drResult.updated); await sSet("custom_drinks", JSON.stringify(drResult.updated)); totalChanges += drResult.changes; }
      }
      if (customDesserts.length > 0) {
        setRagRecalcMsg("Evaluating desserts (" + customDesserts.length + " items)...");
        var deResult = await recalculateRagForList(customDesserts, "dessert", personCtx, activeTab);
        if (deResult.changes > 0) { setCustomDesserts(deResult.updated); await sSet("custom_desserts", JSON.stringify(deResult.updated)); totalChanges += deResult.changes; }
      }
      // Save health hash so we don't re-prompt
      setHealthDataHash(computeHealthHash(personData));
      await sSet("rag_health_hash_" + activeTab, computeHealthHash(personData));
      if (totalChanges > 0) {
        setRagRecalcMsg("✅ " + totalChanges + " item" + (totalChanges !== 1 ? "s" : "") + " updated based on your health profile");
      } else {
        setRagRecalcMsg("✅ All ratings confirmed — no changes needed");
      }
      setTimeout(function() { setRagRecalcMsg(""); }, 5000);
    } catch(e) {
      setRagRecalcMsg("Error: " + String(e).substring(0, 100));
      setTimeout(function() { setRagRecalcMsg(""); }, 6000);
    }
    setRagRecalcLoading(false);
  };

  // Load saved health hash on startup
  useEffect(function() {
    (async function() {
      var savedHash = await sGet("rag_health_hash_" + activeTab);
      if (savedHash) setHealthDataHash(savedHash);
    })();
  }, [activeTab]);

  // Meal data
  const baseStart = new Date(2026, 6, 19); // Training start - Sun-Sat weeks
  const weekStart = new Date(baseStart); weekStart.setDate(weekStart.getDate() + (weekOff * 7));
  const weekDates = getWeekDates(weekStart);
  const sk = mealKey(weekStart) + ":" + activeTab;
  const weekLabel = fmtDate(weekDates[0]) + " – " + fmtDate(weekDates[6]);
  const FIRST_KEY = "mealplan:2026-08-23";
  const FIRST_DEF = { sun: "spag_bol", mon: "sweet_chilli_mash", tue: "chicken_risotto", wed: "fish_chips", thu: "pesto_pasta", _notes: { wed: "JC at parents — Fish & Chips for Beck + boys", thu: "JC: work lunch + McFlurry with Evan. Session 3 moved to Thu." } };

  const [pastWeeksMeals, setPastWeeksMeals] = useState([]);   // v2.6.5: past 4 weeks' children docs (frequency rules)
  /* v2.6.5 eating data = parent list items + child selections (HANDOVER 10 Nov 14:35). `meals` stays the weekday
     view the screens use; the CHILDREN in weekChildren are the data. */
  const [weekChildren, setWeekChildrenState] = useState(emptyDoc());
  const weekChildrenRef = React.useRef(emptyDoc());
  const setWeekChildren = function(doc) { weekChildrenRef.current = doc; setWeekChildrenState(doc); };
  const skRef = React.useRef(sk); skRef.current = sk;
  const isCurrentWeek = ymd(weekStart) === ymd(currentWeekStart(baseStart));
  useEffect(() => {
    setMealLoading(true);
    const mySk = sk; const who = activeTab; const ws = new Date(weekStart);
    (async () => {
      const lookup = await loadParentLookup();
      const doc = await loadWeekDoc(who, ws, { write: true, current: isCurrentWeek, lookup: lookup });   // migrates an old plan once
      if (skRef.current !== mySk) return;
      setWeekChildren(doc); setMeals(viewFromDoc(doc));
      /* Past 4 weeks for the frequency rules (children; old plans converted in memory only) */
      var past = await Promise.all([1, 2, 3, 4].map(function(pw) {   // v2.14.0: read-only, in parallel (same order)
        var pws = new Date(ws); pws.setDate(pws.getDate() - (pw * 7));
        return loadWeekDoc(who, pws, { write: false, lookup: lookup });
      }));
      if (skRef.current !== mySk) return;
      setPastWeeksMeals(past);
      setMealLoading(false);
    })();
  }, [sk]);

  const parentLookupNow = function(extra) {
    var l = {};
    [].concat(BREAKFASTS, DEFAULT_BREAKFASTS, DEFAULT_DINNERS_GB, DEFAULT_LUNCHES, DINNERS, LUNCHES, POTATO_SIDES, SNACKS, VEG_SIDES, customBreakfasts, customLunches, customMeals, customSnacks, customDrinks, customDesserts).forEach(function(it) { if (it && it.id) l[it.id] = it; });
    return Object.assign(l, extra || {});
  };
  /* v2.18.2 (F23): selections are rated against the person's goal and personal limits (null → UK reference) */
  const limitsForActive = function() { return personalLimits(data && data[activeTab]); };
  /* Screens edit the weekday view; saving turns it into children (parent picks become new children). */
  const saveMeals = async (d, source, extraLookup) => {
    setSaving(true);
    const doc = reconcile(weekChildrenRef.current, d, parentLookupNow(extraLookup), { weekStart: weekStart, isJC: activeTab === "jc", source: source || "manual", limitsFor: limitsForActive });
    setWeekChildren(doc); setMeals(viewFromDoc(doc));
    await saveWeekDoc(activeTab, weekStart, doc);
    setSaving(false);
  };
  /* v2.50.0 (P2d): the quantity confirmed in the picker → that slot's child (portion factor), read from the live doc */
  const setFactorNow = async (weekday, slot, factor) => {
    const c = (weekChildrenRef.current.children || {})["c_" + dateOf(weekStart, weekday) + "_" + slot]; if (!c) return;
    await setChildAt(weekday, slot, Object.assign({}, c, { portion: Object.assign({}, c.portion || {}, { factor: factor }) }));
  };
  /* v2.96.0 (K2): change several of this week's children in ONE save, read from the live doc. list = [{ weekday, slot, patch(child) → child }];
     a slot without a child is skipped. Used for a meal's own additives count and for the portion a default meal carries. */
  const patchChildrenNow = async (list) => {
    const doc = JSON.parse(JSON.stringify(weekChildrenRef.current)); let n = 0;
    (list || []).forEach(function(x) { const id = "c_" + dateOf(weekStart, x.weekday) + "_" + x.slot; const c = doc.children && doc.children[id]; if (!c) return; doc.children[id] = recalcChild(x.patch(c), limitsForActive()); n++; });
    if (!n) return 0;
    setWeekChildren(doc); setMeals(viewFromDoc(doc));
    await saveWeekDoc(activeTab, weekStart, doc);
    return n;
  };
  /* Write one child directly (Snap). child = null removes it. Returns the previous child (for Undo). */
  const setChildAt = async (weekday, slot, child) => {
    const doc = JSON.parse(JSON.stringify(weekChildrenRef.current)); const id = "c_" + dateOf(weekStart, weekday) + "_" + slot;
    const prev = doc.children[id] || null;
    if (child) { doc.children[id] = recalcChild(Object.assign({}, child, { id: id, date: dateOf(weekStart, weekday), weekday: weekday, slot: slot }), limitsForActive()); doc.empty = (doc.empty || []).filter(function(k) { return k !== weekday + ":" + slot; }); }
    else delete doc.children[id];
    setWeekChildren(doc); setMeals(viewFromDoc(doc));
    await saveWeekDoc(activeTab, weekStart, doc);
    return prev;
  };
  /* v2.59.0 (brief 26 Nov P4): Home's Snap tile → the checked food as a NEW row (after the last filled one) in TODAY's
     chosen category for the chosen person, as "this meal only" (adhoc, the photo values). Returns an Undo. The photo is
     never stored. The person's current week is used live when it is the one on screen; otherwise it is loaded and saved. */
  const addSnapToToday = async (who, cat, info, desc) => {
    var now = new Date(), ws = currentWeekStart(baseStart, now);   // v2.80.1 (F1): calendar days, not ms (summer/winter time)
    var weekday = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][now.getDay()];
    var live = who === activeTab && ymd(ws) === ymd(weekStart);
    var doc = live ? JSON.parse(JSON.stringify(weekChildrenRef.current)) : await loadWeekDoc(who, ws, { write: false, lookup: await loadParentLookup() });
    doc.children = doc.children || {};
    var view = viewFromDoc(doc)[weekday] || {};
    var numbered = cat === "o" || cat === "ds" || cat === "dr", max = cat === "o" ? 20 : numbered ? 5 : 10;
    var key = function(i) { return numbered ? cat + i : (i === 1 ? cat : cat + i); };
    var last = 0; for (var i = 1; i <= max; i++) { var v = view[key(i)]; if (v && v !== "__empty__") last = i; }
    if (last >= max) throw new Error("That meal is full for today");
    var slot = key(last + 1), date = dateOf(ws, weekday);
    var vals = { kcal: info.kcal || 0, protein: info.protein || 0, fat: info.fat || 0, satFat: info.satFat || 0, addedSugar: info.addedSugar || 0, carbs: info.carbs || 0, fibre: info.fibre || 0, salt: info.salt || 0 };
    var portion = { source: "photo", values: vals, assumed: snapGrams(info) || info.assumed || "", grams: parseFloat(info.totalGrams) || null, check: info._deep ? "deep dive" : "first check" };
    var child = makeChild(Object.assign({ name: info.name || "Food", jcKcal: vals.kcal, beckKcal: vals.kcal }, vals, addFields(info)), {   /* v2.81.0 (F6): + additives */ date: date, weekday: weekday, slot: slot, source: "adhoc", isJC: who === "jc", parentId: null, portion: portion, notes: desc || "", limits: personalLimits(data && data[who]) });
    doc.children[child.id] = child; doc.empty = (doc.empty || []).filter(function(k) { return k !== weekday + ":" + slot; });
    if (live) { setWeekChildren(doc); setMeals(viewFromDoc(doc)); }
    await saveWeekDoc(who, ws, doc);
    return { who: who, slot: slot, id: child.id, name: child.snapshot.name, undo: async function() {
      var d2 = who === activeTab && ymd(ws) === ymd(weekStart) ? JSON.parse(JSON.stringify(weekChildrenRef.current)) : await loadWeekDoc(who, ws, { write: false, lookup: await loadParentLookup() });
      delete (d2.children || {})[child.id];
      if (who === activeTab && ymd(ws) === ymd(weekStart)) { setWeekChildren(d2); setMeals(viewFromDoc(d2)); }
      await saveWeekDoc(who, ws, d2);
    } };
  };
  const childItemsList = childItems(weekChildren, parentLookupNow(), limitsForActive);
  const pickMeal = (dk, id) => { const n = { ...meals, [dk]: id }; setMeals(n); saveMeals(n); setEditDay(null); };
  const clearMeal = dk => { const n = { ...meals }; delete n[dk]; setMeals(n); saveMeals(n); };
  const saveData = async (nd) => {
    if (window._lcLookAround) { window.dispatchEvent(new CustomEvent("lc-lookaround-blocked")); return; }   // v2.74.0 (D): Look around is read-only
    /* v2.30.1: after an accepted Delete/Remove/Stop confirmation, offer Undo (restores the records as they were) */
    const armed = takePending(), prev = data; noteSave();
    setData(nd); await sSet("dashboard:data", JSON.stringify(nd));
    if (armed && prev) offerUndo(undoLabel(armed), () => saveData(prev));
  };
  window._lcData = data; window._lcSaveData = saveData;   /* v2.23.0: the steps sync uses the latest */
  useStepsSync(data, saveData);   /* v2.23.0 N6: daily steps from Health Connect on open / resume (connected phones only) */

  // ─── WEIGHT LOGGING ───
  const [prevComment, setPrevComment] = useState("");
  const [editingHealthLog, setEditingHealthLog] = useState(null);
  const [editHealthText, setEditHealthText] = useState("");
  React.useEffect(function() {
    if (!logEx) return;
    var ex = data[activeTab] && data[activeTab].exercises && data[activeTab].exercises[logEx.day] ? data[activeTab].exercises[logEx.day][logEx.idx] : null;
    if (!ex) return;
    setPrevComment("");
    var last = ex.prog && ex.prog.length > 0 ? ex.prog[ex.prog.length - 1] : null;
    if (last) {
      sGet("comment:" + activeTab + ":" + ex.name + ":" + last.wk).then(function(val) { if (val) setPrevComment(val); });
    }
    if (ex.notes) setPrevComment(function(prev) { return prev ? prev + "\n" + ex.notes : ex.notes; });
    if (last && last.note) setPrevComment(function(prev) { return prev ? prev + "\nPrev session: " + last.note : last.note; });
  }, [activeTab]);

  // Auto-refresh companion energy on app load
  // v2.14.0 Step 1b item 8: on app open the energy ping runs at most ONCE A DAY (after a successful check today the
  // stored level is used). ↻ Refresh (Home) always pings.
  const checkCompanionEnergy = useCallback(async function(opts) {
    setEnergyLoading(true);
    var today = new Date().toISOString().split("T")[0];
    var stamp = function(o) { o.lastCheck = today; return o; };
    try {
      if (opts && opts.daily === true) {
        var already = await sGet("companion_energy"); var ap = null; try { ap = already ? JSON.parse(already) : null; } catch (pe) {}
        if (ap && ap.lastCheck === today && ap.keyStatus === "active") { window._setCompanionEnergy(ap); setEnergyLoading(false); return; }
      }
      if (!planAllows("aiFeedback")) { setEnergyLoading(false); return; }   /* v2.22.0: no key check (an AI call) on a plan without AI */
      var ak = await window.ensureApiKey();
      if (!ak) { window._setCompanionEnergy({ balance: 0, pct: 0, keyStatus: "no_key", initial: 5, spent: 0 }); setEnergyLoading(false); return; }
      var pingResp = await window._origFetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": ak, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1, messages: [{ role: "user", content: "hi" }] }) });
      var stored = await sGet("companion_energy");
      if (pingResp.ok) {
        if (stored) {
          var parsed = JSON.parse(stored);
          parsed.keyStatus = "active";
          /* A working ping means credit exists. If the estimate says empty, it is out of date
             (topped up, or spend elsewhere) — ask the user to set the real balance, don't guess. */
          parsed.depleted = false;
          parsed.needsCalibration = (parsed.pct <= 0 || parsed.balance <= 0);
          window._setCompanionEnergy(parsed);
          await sSet("companion_energy", JSON.stringify(stamp(parsed)));
        } else {
          var fresh = { balance: 5.00, initial: 5.00, pct: 100, keyStatus: "active", spent: 0 };
          window._setCompanionEnergy(fresh);
          await sSet("companion_energy", JSON.stringify(stamp(fresh)));
        }
      } else {
        var errData = null; try { errData = await pingResp.json(); } catch(e2) {}
        var errType = errData && errData.error ? errData.error.type : "unknown";
        var status = handleApiError(errData) === "ENERGY_EMPTY" ? "empty" : errType === "authentication_error" ? "invalid_key" : errType === "rate_limit_error" ? "rate_limited" : pingResp.status === 400 ? "active" : "error";
        if (stored) {
          var parsed2 = JSON.parse(stored);
          parsed2.keyStatus = status;
          if (status === "invalid_key") { parsed2.balance = 0; parsed2.pct = 0; }
          else if (status === "empty") { parsed2.balance = 0; parsed2.pct = 0; parsed2.depleted = true; parsed2.needsCalibration = false; parsed2.keyStatus = "active"; }
          else if (status === "active") { parsed2.depleted = false; parsed2.needsCalibration = (parsed2.pct <= 0 || parsed2.balance <= 0); }
          window._setCompanionEnergy(parsed2);
          await sSet("companion_energy", JSON.stringify(stamp(parsed2)));
        } else {
          var bal2 = status === "invalid_key" ? 0 : 5;
          var en = { balance: bal2, initial: 5, pct: status === "invalid_key" ? 0 : 100, keyStatus: status, spent: 0 };
          window._setCompanionEnergy(en);
          await sSet("companion_energy", JSON.stringify(stamp(en)));
        }
      }
    } catch(e) {
      /* If error is ENERGY_EMPTY (shouldn't happen now with _origFetch bypass), try loading stored data */
      if (window.isEnergyEmpty && window.isEnergyEmpty(e)) {
        var storedFallback = await sGet("companion_energy");
        if (storedFallback) { var pf = JSON.parse(storedFallback); pf.keyStatus = "active"; window._setCompanionEnergy(pf); }
        else { window._setCompanionEnergy({ balance: 0, pct: 0, keyStatus: "error", initial: 5, spent: 0 }); }
      } else {
        window._setCompanionEnergy({ balance: 0, pct: 0, keyStatus: "error", initial: 5, spent: 0 });
      }
    }
    setEnergyLoading(false);
  }, []);
  useEffect(() => { checkCompanionEnergy({ daily: true }); }, []);

  const openLogForm = (day, idx) => {
    window._dualLogState = null;

    const ex = data[activeTab].exercises[day][idx];
    const last = previousEntry(ex.prog, calcWeek(data.config.trainingStart)); // D23: latest week BEFORE the current one
    setLogEx({ day, idx, who: activeTab }); setLogNeedChoice(""); setLogSkipped(false); setLogOverride("standard"); setLogEffort(""); // D1: the form belongs to this person
    /* v2.41.0 (night batch P4a): the ONE next target (nextTarget) — the same object the card headline, the pill check
       and the AI read; reps-only targets pre-fill too; app-worked-out stack weights are never used */
    var _tg = prefillFrom(ex, last);
    var targetW = _tg ? _tg.w : "";
    var targetR = _tg ? _tg.r : "";
    var useW = targetW || (last ? last.w.replace("kg", "") : "");
    var lastReps = last && last.r ? parseReps(last.r) : [];
    var r1 = targetR || (lastReps[0] ? String(lastReps[0]) : "");
    var r2 = targetR || (lastReps[1] ? String(lastReps[1]) : (lastReps[0] ? String(lastReps[0]) : ""));
    var r3 = targetR || (lastReps[2] ? String(lastReps[2]) : (lastReps[0] ? String(lastReps[0]) : ""));
    var lastSets = last ? entrySets(last) : [];
    var wFor = function(i) { return targetW || (lastSets[i] ? lastSets[i].w : useW); }; // D2: last session's per-set weights
    if (last && Array.isArray(last.sets) && last.sets.length) setLogSets(logSetsFrom(last, 3)); // each set from the previous entry
    else setLogSets([{ w: wFor(0), r: r1 }, { w: wFor(1), r: r2 }, { w: wFor(2), r: r3 }]);
    var _ps = prefillSets(ex, last, 3); if (_ps) setLogSets(_ps);   // v2.105.0 (E1): target measures; per-set last values for the rest
    // D23: the Week always defaults to the CURRENT training week (the header week)
    var currentCalcWk2 = calcWeek(data.config.trainingStart);
    setLogWeek(String(currentCalcWk2));
    // If the current week is already logged, the form opens that entry for editing (never a new log over it)
    var _cwi = findWeekIdx(ex.prog, currentCalcWk2);
    var currentWkEntry = _cwi >= 0 && !ex.prog[_cwi].skipped ? ex.prog[_cwi] : null;   // v2.37.0: a skipped week is logged as new (the log replaces the skip)
    window._lcEditWk = currentWkEntry ? currentCalcWk2 : null;
    if (currentWkEntry) {
      setLogSets(logSetsFrom(currentWkEntry, 3)); // D2: per-set
      setLogWeek(String(currentCalcWk2));
      setLogComment(currentWkEntry.note || "");
      setLogFullRange(currentWkEntry.fullRange || "");
      setLogGoodForm(currentWkEntry.goodForm || "");
      setEditPrev(true);
    } else {
      var _cwSkip = _cwi >= 0 && ex.prog[_cwi].skipped ? ex.prog[_cwi] : null;   // v2.129.1 (K5): a skipped week opens ticked, with its reason
      setLogComment(_cwSkip ? (_cwSkip.note || "") : ""); setEditPrev(false); setLogSkipped(!!_cwSkip);
      setLogFullRange(""); setLogGoodForm(""); // D12: always start unselected
    }
    setLogStatus("");
    setPrevComment("");
    // Load previous week's comment
    if (last) {
      sGet("comment:" + activeTab + ":" + ex.name + ":" + last.wk).then(function(val) {
        if (val) setPrevComment(val);
      });
    }
    // Also check for exercise notes and latest prog entry note
    if (ex.notes) setPrevComment(function(prev) { return prev ? prev + "\n" + ex.notes : ex.notes; });
    if (last && last.note) setPrevComment(function(prev) { return prev ? prev + "\nPrev session: " + last.note : last.note; });
  };
  /* v2.129.1 (K5): the other people edited on the Log form's person tabs — moved out of saveLog so a Skipped save uses it too.
     A person whose Skipped box was ticked gets a skipped week (no Form/Range needed); unticked clears a skip. */
  const saveOthers = function(nd, day, idx, _savedFor, _notSaved) {
    var otherTabs = Object.keys(window._dualLogState).filter(function(t) { return t !== activeTab; });
    for (var oti = 0; oti < otherTabs.length; oti++) {
      var ot = otherTabs[oti];
      var otState = window._dualLogState[ot];
      if (otState && otState.skipped && otState._edited) { var skEx = nd[ot] && nd[ot].exercises && nd[ot].exercises[day] ? nd[ot].exercises[day][idx] : null; if (skEx && !skEx.stopped) { var skW = parseInt(otState.week || logWeek) || calcWeek(data.config.trainingStart); skEx.prog = (skEx.prog || []).filter(function(e) { return (parseInt(e.wk, 10) || 0) !== skW; }).concat([skipEntry(skEx, skW, otState.comment)]); _savedFor.push(personName(nd, ot)); } continue; }
      var _hasEntry = otState && otState._edited && otState.sets && otState.sets[0] && otState.sets[0].w && otState.sets[0].r;
      if (_hasEntry && !(otState.goodForm && otState.fullRange)) { _notSaved.push(personName(nd, ot)); continue; }
      if (_hasEntry) {
        var otEx = nd[ot] && nd[ot].exercises && nd[ot].exercises[day] ? nd[ot].exercises[day][idx] : null;
        if (otEx && !otEx.stopped) {
          _savedFor.push(personName(nd, ot));
          var otW = otState.sets[0].w + "kg";
          var otReps = fmtReps(otState.sets.map(function(s) { return parseInt(s.r) || 0; }));
          var otWk = parseInt(otState.week || logWeek) || calcWeek(data.config.trainingStart);
          var otExistIdx = findWeekIdx(otEx.prog, otWk); // D23
          if (otExistIdx >= 0) {
            otEx.prog[otExistIdx].w = otW;
            otEx.prog[otExistIdx].r = otReps;
            otEx.prog[otExistIdx].sets = setsToSave(otState.sets);
            otEx.prog[otExistIdx].note = otState.comment || "";
            otEx.prog[otExistIdx].fullRange = otState.fullRange; otEx.prog[otExistIdx].goodForm = otState.goodForm; delete otEx.prog[otExistIdx].skipped;   // v2.129.1 (K5)
          } else {
            var _otTg = nextTarget(otEx);   // v2.129.2 (K1): the target the other person's session was logged against
            otEx.prog.push({ wk: otWk, w: otW, r: otReps, sets: setsToSave(otState.sets), note: otState.comment || "", fullRange: otState.fullRange, goodForm: otState.goodForm });
            if (_otTg) otEx.prog[otEx.prog.length - 1].tg = { m1: String(_otTg.m1 == null ? "" : _otTg.m1), m2: String(_otTg.m2 == null ? "" : _otTg.m2) };
          }
          otEx.current = otW; otEx.reps = otReps;
          otEx.notes = otState.comment || "";
          var otOverride = otState.override || "standard";
          // Status and target deferred to AI feedback
          otEx.status = "";
          delete otEx.target;
          // Sync parent-level context (notes) for other person — each day keeps its own session data
          ["sunday", "monday", "friday"].filter(function(od2) { return od2 !== day; }).forEach(function(od2) {
            var odExs2 = nd[ot].exercises[od2] || [];
            for (var si2 = 0; si2 < odExs2.length; si2++) {
              if (odExs2[si2].name === otEx.name) {
                odExs2[si2].notes = otEx.notes || "";
                if (otEx.progressionNotes) odExs2[si2].progressionNotes = otEx.progressionNotes;
                break;
              }
            }
          });
        }
      }
    }
  };
  const saveLog = async () => {
    if (!logEx || !data) return;
    const { day, idx } = logEx;
    const nd = JSON.parse(JSON.stringify(data));
    const ex = nd[activeTab].exercises[day][idx];
    var _planBefore = ex ? { w: ex.current, r: ex.reps } : null;   // v2.47.0: cardio with no target — the planned time/distance
    var _tgBefore = ex ? targetForWeek(ex, parseInt(logWeek, 10) || calcWeek(data.config.trainingStart)) : null;   // v2.135.0: the target for the week being logged (an edit keeps the one it was logged against)   // v2.42.0 (night batch P3): the pill checks the logged sets against the ONE target
    if (ex && ex.stopped) { setFormMsg("⏸ " + ex.name + " is stopped — restart it in Exercise Settings to log"); setTimeout(() => setFormMsg(""), 4000); return; }
    /* v2.40.0 (night batch P2e): "Skipped this session" — zeros marked skipped, the reason from My Notes; Form/Range not
       needed; never changes the pill or the target (status, current, reps, target untouched) */
    if (logSkipped) {
      var skWk = parseInt(logWeek) || calcWeek(data.config.trainingStart);
      var had = findWeekIdx(ex.prog, skWk);
      if (had >= 0 && !ex.prog[had].skipped && !confirm("Week " + skWk + " already has an entry for " + ex.name + ". Replace it with Skipped?")) return;
      ex.prog = (ex.prog || []).filter(function(e) { return (parseInt(e.wk, 10) || 0) !== skWk; }).concat([skipEntry(ex, skWk, logComment)]);
      setLogNeedChoice(""); setLogSkipped(false);
      var skY = window.scrollY; setLogEx(null); setSelectedEx(null); requestAnimationFrame(function() { window.scrollTo(0, skY); });
      var _skFor = [], _skNot = [];   // v2.129.1 (K5): the other person on the person tabs is saved too, exactly as their form showed
      if (window._dualLogState) { saveOthers(nd, day, idx, _skFor, _skNot); window._dualLogState = {}; }
      await saveData(nd);
      setFormMsg("✓ " + ex.name + ": skipped this session — that's fine" + (_skFor.length ? " · saved for " + _skFor.join(" and ") : "") + (_skNot.length ? " · " + _skNot.join(", ") + " not saved (Form and Range not chosen)" : "")); setTimeout(function() { setFormMsg(""); }, 4000);
      return;
    }
    // D12: Form and Range must be chosen (for everyone being saved from this form)
    var _cardio = isCardioEx(ex);   // v2.47.0: cardio asks "How hard did it feel?" instead of Range/Form (Form only where it makes sense)
    if (_cardio ? (!logEffort || (cardioHasForm(ex) && !logGoodForm)) : (!logGoodForm || !logFullRange)) { setLogNeedChoice(_cardio ? "Choose how hard it felt to save" : "Choose Form and Range to save"); return; }
    var _cardioMark = function(e) { if (!_cardio || !e) return; e.effort = logEffort; delete e.fullRange; if (!cardioHasForm(ex)) delete e.goodForm; };
    setLogNeedChoice("");
    var _sets = setsToSave(logSets); // D2: weight and reps per set
    var _editIdx = editPrev ? findWeekIdx(ex.prog, window._lcEditWk) : -1; // D23: edit the entry that was opened, not the last array item
    if (editPrev && _editIdx < 0 && ex.prog.length > 0) _editIdx = ex.prog.length - 1;
    if (editPrev && _editIdx >= 0) {
      // Edit previous entry
      const prev = ex.prog[_editIdx];
      prev.w = (logSets[0].w || prev.w.replace("kg", "")) + "kg";
      prev.r = fmtReps(logSets.map(s => parseInt(s.r) || 0));
      prev.wk = parseInt(logWeek) || prev.wk;
      prev.note = logComment.trim() || prev.note || "";
      prev.fullRange = logFullRange; prev.goodForm = logGoodForm; prev.sets = _sets; _cardioMark(prev);
      delete prev.skipped;   // v2.129.1 (K5): the box was unticked, so the week is logged, not skipped
      ex.current = prev.w; ex.reps = prev.r;
      // Status and target deferred to AI feedback
      ex.status = pillAfterLog(logOverride, logSets, { range: logFullRange, form: logGoodForm, effort: logEffort, plan: _planBefore }, _tgBefore, ex); ex.statusSource = "rules";   // v2.42.0: worked out on every save
      delete ex.target;
    } else {
      // New entry - check for duplicates
      var logWk = parseInt(logWeek) || calcWeek(data.config.trainingStart);
      ex.prog = (ex.prog || []).filter(function(e) { return !(e.skipped && (parseInt(e.wk, 10) || 0) === logWk); });   // v2.37.0: logging a skipped week replaces the skip
      var existingIdx = findWeekIdx(ex.prog, logWk); // D23: same week source as the Log form
      if (existingIdx >= 0) {
        var action = confirm("Week " + logWk + " already has an entry for " + ex.name + " (" + ex.prog[existingIdx].w + " " + ex.prog[existingIdx].r + ").\n\nOK = Update existing entry\nCancel = Go back");
        if (!action) return;
        // Update existing entry instead of adding new
        ex.prog[existingIdx].w = (logSets[0].w || String(parseInt(ex.current) || 0)) + "kg";
        ex.prog[existingIdx].r = fmtReps(logSets.map(s => parseInt(s.r) || 0));
        ex.prog[existingIdx].note = logComment.trim() || ex.prog[existingIdx].note || "";
        ex.prog[existingIdx].fullRange = logFullRange; ex.prog[existingIdx].goodForm = logGoodForm; ex.prog[existingIdx].sets = _sets; _cardioMark(ex.prog[existingIdx]);
        ex.current = ex.prog[existingIdx].w;
        ex.reps = ex.prog[existingIdx].r;
        ex.notes = logComment.trim() || "";
        // Status and target deferred to AI feedback
        ex.status = pillAfterLog(logOverride, logSets, { range: logFullRange, form: logGoodForm, effort: logEffort, plan: _planBefore }, _tgBefore, ex); ex.statusSource = "rules";   // v2.42.0: worked out on every save
        delete ex.target;
        nd.config.lastUpdate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
        if (logComment.trim()) await sSet("comment:" + activeTab + ":" + ex.name + ":" + logWk, logComment.trim());
        // Don't save yet or return — flow through to dual-log section below
      } else {
      const w = logSets[0].w || String(parseInt(ex.current) || 0);
      const repsStr = fmtReps(logSets.map(s => parseInt(s.r) || 0));
      const wStr = w + "kg";
      const wk = parseInt(logWeek) || calcWeek(data.config.trainingStart);
      ex.prog.push({ wk, w: wStr, r: repsStr, sets: _sets, note: logComment.trim() || "", fullRange: logFullRange, goodForm: logGoodForm }); _cardioMark(ex.prog[ex.prog.length - 1]);
      if (_tgBefore) ex.prog[ex.prog.length - 1].tg = { m1: String(_tgBefore.m1 == null ? "" : _tgBefore.m1), m2: String(_tgBefore.m2 == null ? "" : _tgBefore.m2) };   // v2.129.2 (K1): the target this session was logged against
      ex.current = wStr; ex.reps = repsStr;
      // Status and target deferred to AI feedback
      ex.status = pillAfterLog(logOverride, logSets, { range: logFullRange, form: logGoodForm, effort: logEffort, plan: _planBefore }, _tgBefore, ex); ex.statusSource = "rules";   // v2.42.0: worked out on every save
      delete ex.target;
      nd.config.week = Math.max(nd.config.week, wk);
    }
    }
    // Sync parent-level context (notes) across other days — each day keeps its own prog/current/reps/status/target
    ["sunday", "monday", "friday"].filter(function(d) { return d !== day; }).forEach(function(od) {
        var oi = -1;
        var odExs = nd[activeTab].exercises[od] || [];
        for (var si = 0; si < odExs.length; si++) { if (odExs[si].name === ex.name) { oi = si; break; } }
        if (oi >= 0) { var oe = nd[activeTab].exercises[od][oi]; oe.notes = ex.notes || ""; if (ex.progressionNotes) oe.progressionNotes = ex.progressionNotes; }
      });
    nd.config.week = calcWeek(nd.config.trainingStart); nd.config.lastUpdate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    ex.notes = logComment.trim() || ""; // Carry forward to next session
    if (logComment.trim()) await sSet("comment:" + activeTab + ":" + ex.name + ":" + logWeek, logComment.trim());
    const target = "ex-" + day + "-" + idx;
    var scrollY = window.scrollY; setLogEx(null); setSelectedEx(null); requestAnimationFrame(function() { window.scrollTo(0, scrollY); });
    await saveData(nd);
    // Save other person's data if they were edited via dual tabs.
    // JC's rule (v2.6.1): another person is saved ONLY if their Form and Range are both chosen;
    // otherwise their entry is treated as untouched and not saved (no block). Confirmation names both.
    var _savedFor = [personName(nd, activeTab)], _notSaved = [];
    if (window._dualLogState) {
      saveOthers(nd, day, idx, _savedFor, _notSaved);
      window._dualLogState = {};
      await saveData(nd);
    }
    setFormMsg("✓ " + ex.name + ": saved for " + _savedFor.join(" and ") + (_notSaved.length ? " · " + _notSaved.join(", ") + " not saved (Form and Range not chosen)" : "")); setTimeout(() => setFormMsg(""), 6000);
    setScrollTarget(target);
  };

  // ─── MEASUREMENT FORM ───
  const saveMeasurements = async () => { if (!data) return; const wk = parseInt(measInputs.week); if (!wk) return; const nd = JSON.parse(JSON.stringify(data)); const p = nd[activeTab]; ["bicep","forearm","calf","quad","chest","waist","shoulders"].forEach(f => { const v = parseFloat(measInputs[f]); if (!isNaN(v)) { if (!p.measurements[f]) p.measurements[f] = []; const ei = p.measurements[f].findIndex(e => e.wk === wk); if (ei >= 0) p.measurements[f][ei].v = v; else p.measurements[f].push({ wk, v }); p.measurements[f].sort((a, b) => a.wk - b.wk); } }); nd.config.week = calcWeek(nd.config.trainingStart); nd.config.lastUpdate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); if (measInputs.comment.trim()) await sSet("meas_comment:" + activeTab + ":" + wk, measInputs.comment.trim()); await saveData(nd); setShowMeasForm(false); setFormMsg("✓ Measurements saved"); setTimeout(() => setFormMsg(""), 3000); };

  // ─── BODY COMP FORM ───
  const saveBodyComp = async () => { if (!data) return; const wk = parseInt(bodyInputs.week); if (!wk) return; const nd = JSON.parse(JSON.stringify(data)); const p = nd[activeTab]; ["bodyFat","muscleRate","skeletalMuscle","visceralFat","subcutFat","bmr","bodyWater","bodyAge","bmi"].forEach(f => { const v = parseFloat(bodyInputs[f]); if (!isNaN(v)) { if (!p.body[f]) p.body[f] = []; const ei = p.body[f].findIndex(e => e.wk === wk); if (ei >= 0) p.body[f][ei].v = v; else p.body[f].push({ wk, v }); p.body[f].sort((a, b) => a.wk - b.wk); } }); ["muscleMass","boneMass"].forEach(f => { if (bodyInputs[f]?.trim()) { if (!p.body[f]) p.body[f] = []; const ei = p.body[f].findIndex(e => e.wk === wk); if (ei >= 0) p.body[f][ei].v = bodyInputs[f].trim(); else p.body[f].push({ wk, v: bodyInputs[f].trim() }); p.body[f].sort((a, b) => a.wk - b.wk); } }); if (bodyInputs.weightKg > 0) { const p2 = p.body.weight = p.body.weight || []; const ei2 = p2.findIndex(e => e.wk === wk); const ent = weighInEntry(wk, bodyInputs.weightKg); if (ei2 >= 0) Object.assign(p2[ei2], ent); else p2.push(ent); p2.sort((a, b) => a.wk - b.wk); } if (bodyInputs.weightKg > 0) markTyped(p.body.weight.find(e => e.wk === wk)); if (!isNaN(parseFloat(bodyInputs.bodyFat))) markTyped(p.body.bodyFat.find(e => e.wk === wk));   /* v2.141.0 (N6): typed now */   /* v2.32.3: st/lb or kg boxes → kg + the legacy string */
      else if (bodyInputs.weight?.trim()) { 
        var rawWt = bodyInputs.weight.trim();
        var wv;
        if (rawWt.indexOf(":") >= 0) {
          var parts = rawWt.split(":");
          wv = parseInt(parts[0]) + parseFloat(parts[1]) / 14;
        } else if (rawWt.indexOf("st") >= 0) {
          var stParts = rawWt.replace(/[a-z]/gi, " ").trim().split(/\s+/);
          wv = parseInt(stParts[0]) + (parseFloat(stParts[1] || 0) / 14);
        } else {
          wv = parseFloat(rawWt);
        }
        if (!isNaN(wv)) { if (!p.body.weight) p.body.weight = []; const ei = p.body.weight.findIndex(e => e.wk === wk); const kgEntry = withKg({ wk, v: wv }, /[:a-z]/i.test(rawWt) ? null : rawWt); /* v2.32.2: + canonical kg (from the text as typed, zeros kept) */ if (ei >= 0) { p.body.weight[ei].v = wv; if (kgEntry.kg) p.body.weight[ei].kg = kgEntry.kg; else delete p.body.weight[ei].kg; } else p.body.weight.push(kgEntry); p.body.weight.sort((a, b) => a.wk - b.wk); } } /* v2.17.1: the weigh-in's My Notes go on every value logged that week */ if (bodyInputs.note && bodyInputs.note.trim()) { Object.keys(p.body || {}).forEach(function(f) { (p.body[f] || []).forEach(function(e) { if (e && e.wk === wk) e.note = bodyInputs.note.trim(); }); }); } nd.config.week = calcWeek(nd.config.trainingStart); nd.config.lastUpdate = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); await saveData(nd); setShowBodyForm(false); setFormMsg("✓ Body comp saved"); setTimeout(() => setFormMsg(""), 3000); };

  // ─── CUSTOM MEAL ───
  const saveCustomMeal = async () => { if (!customInputs.name.trim()) return; const id = "custom_" + Date.now(); const jf = parseFloat(customInputs.jcFat) || 0; const bf = parseFloat(customInputs.beckFat) || 0; const rating = (jf > 20 || bf > 20) ? "RED" : (jf > 14 || bf > 14) ? "AMBER" : "GREAT"; const meal = { id, name: customInputs.name.trim(), rating, jcKcal: parseInt(customInputs.jcKcal) || 0, beckKcal: parseInt(customInputs.beckKcal) || 0, jcProt: parseInt(customInputs.jcProt) || 0, beckProt: parseInt(customInputs.beckProt) || 0, jcFat: jf, beckFat: bf, freq: customInputs.freq, time: parseInt(customInputs.time) || 20, shop: [] }; const updated = [...customMeals, meal]; setCustomMeals(updated); await sSet("custom_meals", JSON.stringify(updated)); setShowCustomForm(false); setCustomInputs({ name: "", jcKcal: "", beckKcal: "", jcProt: "", beckProt: "", jcFat: "", beckFat: "", freq: "Weekly", time: "20" }); setFormMsg("✓ " + meal.name + " added"); setTimeout(() => setFormMsg(""), 3000); };

  // ─── FEEDBACK ───
  const generateFeedback = async () => {
    if (!data) return;
    setHomeFbExpanded(true); setFeedbackLoading(true);
    const tab = activeTab;
    try {
      const isJ = tab === "jc";
      const p = data[tab] || (isJ ? data.jc : data.becks);   /* v2.27.3: any person key (family members) */
      const prof = p.profile || {};
      const who = prof.name + " (" + (prof.sex || "") + ", " + (calcAge(prof.dob) || prof.age || "") + ", " + (prof.height || "") + ", ideal " + (prof.idealWeight || "") + ", " + (prof.bodyType || "") + ". " + (prof.notes || "") + ")";
      // Health log
      let healthContext = ""; if (p.vitals && p.vitals.length > 0) { var lv = p.vitals[p.vitals.length-1]; healthContext += "\nVitals(" + lv.date + "): " + (lv.bp ? "BP:" + lv.bp + " " : "") + (lv.hr ? "HR:" + lv.hr + " " : "") + (lv.spo2 ? "SpO2:" + lv.spo2 + "% " : ""); } if (p.healthProfile) healthContext += "\nHealth profile: " + p.healthProfile;
      if (Array.isArray(p.healthLog) && p.healthLog.length > 0) {
        healthContext = "\nRecent health updates: " + p.healthLog.slice(-5).map(h => h.date + ": " + h.note).join("; ") + ".";
      }
      // Blood results
      let bloodContext = "";
      if (p.bloods && p.bloods.length > 0) {
        const latest = p.bloods[p.bloods.length - 1];
        bloodContext = "\nLatest bloods (" + latest.date + "): " + Object.entries(latest.tests).map(function([k, v]) { return k + "=" + v; }).join(", ") + ".";
        if (p.bloods.length > 1) { const prev = p.bloods[p.bloods.length - 2]; bloodContext += " Previous (" + prev.date + "): " + Object.entries(prev.tests).map(function([k, v]) { return k + "=" + v; }).join(", ") + "."; }
      }
      // Medications
      let medsContext = "";
      if (p.meds && p.meds.length > 0) {
        medsContext = "\nCurrent medications/supplements: " + p.meds.filter(m => m.active).map(m => m.name + " " + (m.dosage || "") + " (" + m.timing + ", " + m.frequency + ")").join(", ") + ".";
      }
      // Meds change history
      let medsHistCtx = "";
      if (p.medsHistory && p.medsHistory.length > 0) medsHistCtx = "\nMeds changes: " + p.medsHistory.slice(-5).map(h => h.date + ": " + h.snapshot).join("; ") + ".";
      // Measurement comments
      let measCommCtx = "";
      try { const mck = await sScan("meas_comment_" + activeTab + "_", "meas_comment_" + activeTab + "_\uf8ff").then(function(v) { return { keys: Object.keys(v) }; })   /* v2.28.0: area-aware */; if (mck && mck.keys && mck.keys.length > 0) { const mcs = []; for (const k of mck.keys.slice(-5)) { try { const v = await sGet(k).then(function(v) { return v != null ? { value: v } : null; }); if (v && v.value) mcs.push(k.split(":")[2] + ": " + v.value); } catch {} } if (mcs.length > 0) measCommCtx = "\nMeasurement notes: " + mcs.join("; ") + "."; } } catch {}
      // Q&A history context
      let qaCtx = "";
      if (qaHistory[activeTab] && qaHistory[activeTab].length > 0) qaCtx = "\nRecent Q&A: " + qaHistory[activeTab].slice(-3).map(qa => "Q: " + qa.q.slice(0, 60) + " A: " + qa.a.slice(0, 100)).join(" | ") + ".";
      // Attachments extracted data
      let attachCtx = "";
      if (p.attachments && p.attachments.length > 0) {
        var attParts = [];
        for (var ati = 0; ati < p.attachments.length; ati++) { if (p.attachments[ati].extracted) attParts.push(p.attachments[ati].name + ": " + p.attachments[ati].extracted.substring(0, 300)); }
        if (attParts.length > 0) attachCtx = "\nAttached documents: " + attParts.join(" | ");
      }
      // Photo analysis data
      let photoCtx = "";
      if (p.bodyAnalysis) photoCtx += "\nBody type assessment: " + JSON.stringify(p.bodyAnalysis);
      if (p.progressPhotos && p.progressPhotos.length > 0) {
        var recent = p.progressPhotos.slice(-3);
        var pDescs = [];
        for (var pi = 0; pi < recent.length; pi++) { if (recent[pi].analysis) pDescs.push("Wk" + recent[pi].week + " " + recent[pi].date + ": " + recent[pi].analysis); }
        if (pDescs.length > 0) photoCtx += "\nProgress photo observations: " + pDescs.join("; ");
      }
      // Activity data (steps, walks, swims)
      let activityCtx = "";
      if (p.activity && p.activity.length > 0) {
        var recentAct = p.activity.slice(-7);
        var actParts = [];
        for (var aci = 0; aci < recentAct.length; aci++) { var a = recentAct[aci]; actParts.push(a.date + ": " + (a.steps ? a.steps + " steps" : "") + (a.activity ? " " + a.activity + " " + (a.duration || "") + "min" : "")); }
        activityCtx = "\nRecent activity (7 days): " + actParts.join(", ");
      }
      // Gather meal plan
      let mealSummary = "";
      try { const mr = true; if (mr) { const mp = viewFromDoc(weekChildrenRef.current); /* v2.6.5: children */ const dayInfo = MEAL_DAYS.map(d => { const entry = mp[DAY_MAP[d.key] || d.key]; const isO = entry && typeof entry === "object"; const din = isO ? entry.d : entry; const ml = childItemsList.find(m => m.id === din) || allDinners.find(m => m.id === din); const note = isO ? entry._note : ""; return d.label + ": " + (ml ? ml.name : "unplanned") + (note ? " (" + note + ")" : ""); }).join(", "); mealSummary = "\nThis week's meals: " + dayInfo + "."; } } catch {}
      // Gather exercise comments \u2014 separated by current vs previous weeks
      let exComments = "";
      try {
        const keys = await sScan("comment_" + tab + "_", "comment_" + tab + "_\uf8ff").then(function(v) { return { keys: Object.keys(v) }; })   /* v2.28.0: area-aware */;
        if (keys && keys.keys && keys.keys.length > 0) {
          const currentWkComments = [];
          const prevWkComments = [];
          var currentWeekStr = String(data.config.week);
          for (const k of keys.keys.slice(-10)) {
            try { const v = await sGet(k).then(function(v) { return v != null ? { value: v } : null; }); if (v && v.value) { const parts = k.split(":"); var commentWk = parts[3]; var formatted = "Wk" + commentWk + " " + parts[2] + ": " + v.value; if (commentWk === currentWeekStr) { currentWkComments.push(formatted); } else { prevWkComments.push(formatted); } } } catch {}
          }
          if (currentWkComments.length > 0 || prevWkComments.length > 0) {
            exComments = "";
            if (currentWkComments.length > 0) exComments += "\nCurrent week (Wk" + currentWeekStr + ") session notes: " + currentWkComments.join(". ") + ".";
            if (prevWkComments.length > 0) exComments += "\nPrevious weeks session notes (HISTORICAL CONTEXT ONLY \u2014 do not treat as current): " + prevWkComments.join(". ") + ".";
            if (currentWkComments.length === 0) exComments += "\nNote: No session notes logged yet for current week (Wk" + currentWeekStr + "). Previous notes above are historical context only \u2014 do not present them as this week.";
          }
        }
      } catch {}
      // Previous feedback context
      const prev = feedbackResults[tab];
      var prevThreadCtx = "";
      if (prev && prev._thread && prev._thread.length > 0) {
        prevThreadCtx = "\nConversation on that feedback:\n" + prev._thread.map(function(m) { return (m.role === "user" ? "User" : "Companion") + " (" + (m.when || "") + "): " + m.text; }).join("\n") + "\nTake this conversation into account — respect what they pushed back on, build on what they agreed with.";
      } else if (prev && prev._comment) {
        prevThreadCtx = "\nUser's response to that feedback: \"" + prev._comment + "\"" + (prev._commentWhen ? " (" + prev._commentWhen + ")" : "") + "\nTake their response into account — acknowledge what they acted on, address any concerns they raised, and adjust recommendations accordingly.";
      }
      var prevSummary = "";
      if (prev && prev._when !== "failed") {
        if (prev.chat) { prevSummary = prev.chat.substring(0, 400); }
        else { prevSummary = "Good: " + (prev.good || []).join("; ") + ". Opportunities: " + (prev.opportunities || []).join("; ") + ". Focus: " + (Array.isArray(prev.focus) ? prev.focus.join("; ") : prev.focus); }
      }
      const prevContext = prev && prev._when !== "failed" ? "\n\nPrevious catch-up (generated " + prev._when + "): " + prevSummary + "." + prevThreadCtx + "\nBuild on this — note what has changed since your last catch-up." : "\nThis is your FIRST catch-up since the programme started. Chat about the full journey from Week 1 to now.";
      // Compress exercise data - just current state, not full progression
      var exSummary = {};
      var days = Object.keys(p.exercises);
      for (var di = 0; di < days.length; di++) {
        var dayExs = p.exercises[days[di]];
        exSummary[days[di]] = dayExs.map(function(ex) {
          var latest = ex.prog && ex.prog.length > 0 ? ex.prog[ex.prog.length - 1] : null;
          var prev = ex.prog && ex.prog.length > 1 ? ex.prog[ex.prog.length - 2] : null;
          var qualInfo = ""; if (latest) { var et = ex.exType || "weights"; var frLbl = ["weights","bodyweight","timed_hold","stretching"].indexOf(et) >= 0 ? "FullRange" : "CompletedInOne"; qualInfo = frLbl + "=" + (latest.fullRange === "good" ? "Good" : "Working") + ",GoodForm=" + (latest.goodForm === "good" ? "Good" : "Working"); }
          return { name: ex.name, current: ex.current, reps: ex.reps, status: ex.status, session: days[di], history: aiExerciseContext(ex, 8),   /* v2.41.0 (night batch P4c): logged weeks and the next target, labelled apart */ notes: ex.notes || "", prev: prev ? fmtEntry(prev) + " Wk" + prev.wk : "", weeksTracked: ex.prog ? ex.prog.length : 0, quality: qualInfo };
        });
      }
      const prompt = "You are " + (prof.name || "the user") + "'s Lifecare Companion — a trusted, knowledgeable friend checking in on their progress in Week " + data.config.week + ". You know " + (prof.name || "them") + " well: " + who + ".\n\nSCENE: You're giving your honest take on how things are going across their exercise, eating, body, health, medications, and life in general. You have access to ALL their data and you weave it together naturally like a friend who's been following their journey.\n\nCOMMUNICATION STYLE: Start with 'Hi " + (prof.name || "") + ",' then get straight into your observations. Speak directly using 'you' and 'your' — NEVER third person. Do NOT ask them questions about themselves (unless you genuinely need a specific piece of information to make a recommendation). Do NOT suggest doing things together — you're an AI companion, not a real person. Do NOT use fake-casual openers like 'grab a coffee' or 'good to see you'. Write as flowing, natural paragraphs. No bullet points, no headers, no structured sections.\n\n" + TONE_RULES + getMoodContext(userMood) + getJournalWellbeingCtx(journalEntries, wellbeingFlags) + "\n\nDATA TO WEAVE INTO YOUR CHAT:\nExercises: " + JSON.stringify(exSummary) + "\nBody: " + JSON.stringify(aiBody(p.body)) + "\nMeasurements: " + JSON.stringify(p.measurements) + mealSummary + exComments + healthContext + bloodContext + medsContext + medsHistCtx + measCommCtx + qaCtx + attachCtx + photoCtx + activityCtx + getOnboardingCtx(tab) + prevContext + getCrossSectionCtx(tab, "home") + (function() { if (!journalEntries || journalEntries.length === 0) return ""; var todayStr = new Date().toISOString().split("T")[0]; var todayEntries = journalEntries.filter(function(e) { return e.date === todayStr; }); var recentEntries = journalEntries.slice(0, 10); var moodCounts = {}; recentEntries.forEach(function(e) { if (e.mood !== null && e.mood !== undefined) { var label = MOOD_LABELS[e.mood]; moodCounts[label] = (moodCounts[label] || 0) + 1; } }); return "\n\nJOURNAL ENTRIES (read these carefully — the user is sharing what's on their mind):\nToday's entries: " + (todayEntries.length > 0 ? todayEntries.map(function(e) { return (e.mood !== null && e.mood !== undefined ? "[" + MOOD_LABELS[e.mood] + "] " : "") + e.text; }).join(" | ") : "None yet") + "\nRecent entries (last 10): " + JSON.stringify(recentEntries.map(function(e) { return { date: e.date, mood: e.mood !== null && e.mood !== undefined ? MOOD_LABELS[e.mood] : null, text: e.text }; })) + "\nMood distribution (recent): " + JSON.stringify(moodCounts) + "\nTotal journal entries: " + journalEntries.length; })() + "\n\nRULES:\n- Write 3-4 short paragraphs of natural conversation — like actual speech, not a report.\n- Reference SPECIFIC numbers from the data (weights, reps, calories, blood results, measurements).\n- Cover the full picture: what's going well, what could be better, and one thing to focus on — but woven together naturally, not in labelled sections.\n- MEDICATION: Note interactions between active meds AND with diet/exercise. Label [OFFICIAL] vs [ANECDOTAL]. Never recommend stopping medication.\n- Keep total length under 200 words. Quality over quantity.\n- Return ONLY a JSON object: {\"chat\":\"your conversational paragraphs here\", \"wellbeingFlags\":{}} where wellbeingFlags is OPTIONAL — only include it if you are flagging a wellbeing concern at Tier 2+. Format: {\"concern_key\":{\"tier\":2,\"concern\":\"recurring headaches\",\"signposted\":\"GP\",\"date\":\"" + new Date().toISOString().split("T")[0] + "\"}}. Use snake_case keys like 'headaches', 'low_mood', 'work_stress'. Omit wellbeingFlags entirely if no concerns at Tier 2+.\n- Use \\n\\n between paragraphs in the chat value.";
      const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "aiFeedback", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1200, messages: [{ role: "user", content: withMyComment(prompt, "home") }] }) });
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "Feedback API", status: response.status, statusText: response.statusText }].concat(prev).slice(0, 20); });
      const result = await response.json();
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "Feedback Response", data: summariseReply(result) }].concat(prev).slice(0, 20); });
      var apiErr = handleApiError(result);
      if (apiErr) throw new Error(apiErr);
      var text = (result.content || []).map(function(blk) { return blk.text || ""; }).join("");
      if (!text && result.error) throw new Error(result.error.message || JSON.stringify(result.error));
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      const newFb = { chat: parsed.chat || "", good: parsed.good || [], opportunities: parsed.opportunities || [], focus: parsed.focus || [], _when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
      keepMyComment(newFb, "home");   // v2.107.0 (E4): store the comment with this feedback, clear the box
      /* Save wellbeing flags if companion flagged concerns */
      if (parsed.wellbeingFlags && typeof parsed.wellbeingFlags === "object" && Object.keys(parsed.wellbeingFlags).length > 0) {
        var mergedFlags = Object.assign({}, wellbeingFlags, parsed.wellbeingFlags);
        setWellbeingFlags(mergedFlags);
        await sSet("wellbeing_flags_" + tab, JSON.stringify(mergedFlags));
      }
      // Archive previous to history
      if (prev && prev._when && prev._when !== "failed") {
        const hist = Object.assign({}, feedbackHistory);
        if (!hist[tab]) hist[tab] = [];
        hist[tab] = [prev, ...hist[tab]].slice(0, 10);
        setFeedbackHistory(hist);
        await sSet("feedback_history", JSON.stringify(hist));
      }
      const updated = Object.assign({}, feedbackResults); updated[tab] = newFb;
      setFeedbackResults(updated);
      await sSet("feedback_results", JSON.stringify(updated));
    } catch(fbErr) {
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "Feedback Error", data: redact(fbErr) }].concat(prev).slice(0, 20); });
      const updated = Object.assign({}, feedbackResults); updated[tab] = { good: [window.isEnergyEmpty(fbErr) ? window.energyEmptyMsg : "Error: " + String(fbErr).substring(0, 150)], opportunities: [], focus: window.isEnergyEmpty(fbErr) ? [] : ["Check debug log for details"], _when: "failed" };
      setFeedbackResults(updated);
    }
    setFeedbackLoading(false); setHomeFbExpanded(true); revealFeedback("home");   /* v2.137.0 (N2): open + scroll to the new feedback */
  };

  // Z6 A7 (Architect 26 Dec 11:30): before a new eating feedback replaces one, keep the old one in the history
  // (same rule as Home's feedback_history: only real feedback, never a failed one; newest first; at most 10 per person).
  const archiveEatFb = async (tab, key) => {
    var prev = eatFbResults[tab] && eatFbResults[tab][key];
    if (!prev || !prev._when || prev._when === "failed") return;
    var hist = Object.assign({}, eatFbHistory);
    hist[tab] = [Object.assign({}, prev, { _key: key })].concat(hist[tab] || []).slice(0, 10);
    setEatFbHistory(hist);
    try { await sSet("eat_feedback_history", JSON.stringify(hist)); } catch (se) { /* kept in memory */ }
  };

  useEffect(function() { return startBubbleLift(); }, []);   // Z6 review 8: the chat bubble lifts off right-edge buttons

  // ─── EATING DAY FEEDBACK ───
  const generateEatFeedback = async (dayKey) => {
    if (!data) return;
    setEatFbLoading(true); setEatFbExpanded(true);
    const tab = activeTab;
    const fbStoreKey = "eat_feedback";
    try {
      const isJ = tab === "jc";
      const p = data[tab] || (isJ ? data.jc : data.becks);   /* v2.27.3: any person key (family members) */
      const prof = p.profile || {};
      const who = prof.name + " (" + (prof.sex || "") + ", " + (calcAge(prof.dob) || prof.age || "") + ", " + (prof.height || "") + ", " + (prof.bodyType || "") + ")";
      const kf = isJ ? "jcKcal" : "beckKcal";
      const pf = isJ ? "jcProt" : "beckProt";
      const ff = isJ ? "jcFat" : "beckFat";
      const allBf = [...BREAKFASTS, ...customBreakfasts];
      const allLu = [...LUNCHES, ...customLunches];
      const allDin = [...DINNERS, ...customMeals];
      const allSn = [...SNACKS, ...customSnacks];
      const allDr = [...customDrinks];
      const allDe = [...customDesserts];
      const allFood = [].concat(childItemsList, allBf, allLu, allDin, allSn, allDr, allDe); /* v2.6.5: children first */
      const dayMeals = meals[dayKey] || {};
      const tracking = {}; /* v2.6.5: status lives on the child (item._status) */
      // Build planned vs consumed for this day
      var planned = []; var consumed = []; var skipped = [];
      var slots = [
        { prefix: "b", cat: "Breakfast", items: allBf, multi: true },
        { prefix: "l", cat: "Lunch", items: allLu, multi: true },
        { prefix: "d", cat: "Dinner", items: allDin, multi: true },
        { prefix: "ds", cat: "Dessert", items: allDe, multi: true },
        { prefix: "dr", cat: "Drink", items: allDr, multi: true },
        { prefix: "o", cat: "Snack", items: allSn, multi: true }
      ];
      slots.forEach(function(sl) {
        var keys = sl.multi ? [] : [sl.prefix];        if (sl.multi) { if (sl.prefix === "o") { for (var i = 1; i <= 20; i++) { if (dayMeals["o" + i]) keys.push("o" + i); } } else { keys.push(sl.prefix); for (var j = 2; j <= 10; j++) { if (dayMeals[sl.prefix + j]) keys.push(sl.prefix + j); } } }
        keys.forEach(function(k) {
          var id = dayMeals[k]; if (!id || id === "__empty__") return;
          var item = allFood.find(function(x) { return x.id === id; });
          if (!item) return;
          var trackKey = dayKey + ":" + k;
          var status = item._status || tracking[trackKey] || "planned";
          var entry = { slot: sl.cat, name: item.name, kcal: item[kf] || 0, prot: item[pf] || item.jcProt || 0, fat: item[ff] || item.jcFat || 0, rating: item.rating || "GREAT", freq: item.freq || "" };
          planned.push(entry);
          if (status === "skipped") skipped.push(entry);
          else consumed.push(entry); // v2.9.0: what is logged counts (eaten for past days, the plan for today onwards)
        });
      });
      // Calorie & macro targets
      var _gt = dayTable(p, dateOf(weekStart, dayKey), null); var limKcal = _gt.ready ? _gt.goal.actual + " (their goal: " + aimText(_gt.aim) + ")" : "not set (goal setup incomplete)"; /* v2.18.0: one goal everywhere */ var limProt = isJ ? 130 : 110; var limSfat = 20;
      var limCarbs = isJ ? 300 : 260; var limFib = isJ ? 35 : 30; var limSalt = 6;
      var totPlanned = planned.reduce(function(s,x){return s+x.kcal;},0);
      var totConsumed = consumed.reduce(function(s,x){return s+x.kcal;},0);
      var protConsumed = consumed.reduce(function(s,x){return s+(x.prot||0);},0);
      var fatConsumed = consumed.reduce(function(s,x){return s+(x.fat||0);},0);
      // RAG frequency summary
      var ragSummary = "";
      var redItems = consumed.filter(function(x){return x.rating==="RED";});
      var amberItems = consumed.filter(function(x){return x.rating==="AMBER";});
      if (redItems.length > 0) ragSummary += "RED items (target monthly): " + redItems.map(function(x){return x.name;}).join(", ") + ". ";
      if (amberItems.length > 0) ragSummary += "AMBER items (target weekly): " + amberItems.map(function(x){return x.name;}).join(", ") + ". ";
      // Day notes
      var dayNote = dayMeals._note || "";
      // Health context
      let healthCtx = ""; if (p.healthProfile) healthCtx += "Health: " + p.healthProfile + ". ";
      if (p.bloods && p.bloods.length > 0) { var lb = p.bloods[p.bloods.length-1]; healthCtx += "Latest bloods(" + lb.date + "): " + Object.entries(lb.tests).map(function([k,v]){return k+"="+v;}).join(", ") + ". "; }
      if (p.meds && p.meds.length > 0) healthCtx += "Meds: " + p.meds.filter(function(m){return m.active;}).map(function(m){return m.name+" "+m.dosage;}).join(", ") + ". ";
      // Body comp
      let bodyCtx = "";
      if (p.body) { var bk = Object.keys(p.body); bk.forEach(function(k) { var arr = p.body[k]; if (arr && arr.length > 0) bodyCtx += k + ":" + arr[arr.length-1].v + " "; }); }
      // Measurements
      let measCtx = "";
      if (p.measurements && p.measurements.length > 0) { var lm = p.measurements[p.measurements.length-1]; measCtx = Object.entries(lm).filter(function(e){return e[0]!=="date"&&e[0]!=="week";}).map(function(e){return e[0]+"="+e[1];}).join(", "); }
      // Exercise context
      let exCtx = "";
      if (p.exercises) { var exDays = Object.keys(p.exercises); exCtx = exDays.map(function(d) { return d + ": " + p.exercises[d].map(function(e){ var lat = e.prog && e.prog.length > 0 ? e.prog[e.prog.length-1] : null; var ql = ""; if (lat) { var et = e.exType || "weights"; var fl = ["weights","bodyweight","timed_hold","stretching"].indexOf(et) >= 0 ? "FR" : "CIO"; ql = " [" + fl + ":" + (lat.fullRange === "good" ? "Good" : "WT") + ",GF:" + (lat.goodForm === "good" ? "Good" : "WT") + "]"; } return e.name + " " + e.current + ql;}).join(", "); }).join("; "); }
      // Activity
      let actCtx = "";
      if (p.activity && p.activity.length > 0) { actCtx = p.activity.slice(-3).map(function(a){return a.date+": "+(a.steps||"")+"steps "+(a.activity||"");}).join(", "); }
      // Previous eating feedback for this day
      var prevEat = (eatFbResults[tab] || {})[dayKey];
      var prevEatThread = "";
      if (prevEat && prevEat._thread && prevEat._thread.length > 0) {
        prevEatThread = "\nConversation on that feedback:\n" + prevEat._thread.map(function(m) { return (m.role === "user" ? "User" : "Companion") + ": " + m.text; }).join("\n") + "\nRespect what they pushed back on, build on what they agreed with.";
      } else if (prevEat && prevEat._comment) {
        prevEatThread = "\nUser responded: \"" + prevEat._comment + "\"";
      }
      var prevCtx = prevEat && prevEat._when ? "\nPrevious feedback for this day (" + prevEat._when + "): Wins: " + (prevEat.wins || []).join("; ") + ". Tweaks: " + (prevEat.tweaks || []).join("; ") + ". Outlook: " + (prevEat.outlook || "") + "." + prevEatThread + "\nBuild on what changed since." : "";
      // Previous activity feedback
      var prevActFb = feedbackResults[tab];
      var prevActCtx = prevActFb && prevActFb._when !== "failed" ? "\nLast activity feedback (" + prevActFb._when + "): Good: " + (prevActFb.good || []).join("; ") + ". Opportunities: " + (prevActFb.opportunities || []).join("; ") + "." : "";
      // Week context - what other days look like
      var weekCtx = "";
      try {
        var DAYS7 = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]; /* C1: chronological */
        var dayParts = [];
        DAYS7.forEach(function(dk) {
          if (dk === dayKey) return;
          var dm = meals[dk]; if (!dm) return;
          var dayItems = [];
          ["b","l","d"].forEach(function(s) { if (dm[s]) { var it = allFood.find(function(x){return x.id===dm[s];}); if (it) dayItems.push(it.name + "(" + (it[kf]||0) + "kcal)"); } });
          for (var oi=1;oi<=5;oi++) { if (dm["o"+oi]) { var oit = allFood.find(function(x){return x.id===dm["o"+oi];}); if (oit) dayItems.push(oit.name+"("+((oit[kf])||0)+"kcal)"); } }
          if (dayItems.length > 0) dayParts.push(dk.slice(0,3) + ": " + dayItems.join(", "));
        });
        if (dayParts.length > 0) weekCtx = "\nOther days this week: " + dayParts.join("; ") + ".";
      } catch(e) {}

      /* v2.9.0 F6: days before today are what they ATE; today onwards is their PLAN */
      var _phase = dayPhase(dateOf(weekStart, dayKey), ymd(new Date()));
      var _dayName = dayKey.charAt(0).toUpperCase() + dayKey.slice(1);
      var phaseBlock = _phase === "eaten"
        ? "THIS IS A PAST DAY — WHAT THEY ATE on " + _dayName + " " + dateOf(weekStart, dayKey) + " (from their logged meals): " + consumed.map(function(x){return x.slot+": "+x.name+" ("+x.kcal+"kcal, "+x.prot+"g prot, "+x.fat+"g fat, "+x.rating+")";}).join("; ") + "\n" + (skipped.length > 0 ? "SKIPPED: " + skipped.map(function(x){return x.name;}).join(", ") + "\n" : "") + "Day total eaten: " + totConsumed + "/" + limKcal + " kcal, " + protConsumed + "/" + limProt + "g protein, " + fatConsumed + "/" + limSfat + "g sat fat.\nTalk about it as eaten (past tense: 'you had…').\n"
        : "THIS IS " + (dateOf(weekStart, dayKey) === ymd(new Date()) ? "TODAY" : "A FUTURE DAY") + " — THEIR PLAN for " + _dayName + " " + dateOf(weekStart, dayKey) + " (not eaten yet): " + planned.map(function(x){return x.slot+": "+x.name+" ("+x.kcal+"kcal, "+x.prot+"g prot, "+x.fat+"g fat, "+x.rating+")";}).join("; ") + "\nPlanned day total: " + totConsumed + "/" + limKcal + " kcal, " + protConsumed + "/" + limProt + "g protein, " + fatConsumed + "/" + limSfat + "g sat fat.\nTalk about it as a plan ('your plan has…', 'you could swap…'); never praise it as if it had been eaten.\n";
      const prompt = "You are the user's Lifecare Companion — a trusted, knowledgeable friend reviewing " + dayKey.charAt(0).toUpperCase() + dayKey.slice(1) + "'s eating for " + who + ". Week " + (data.config.week || calcWeek(data.config.trainingStart)) + " of their programme.\n\n" +
        "COMMUNICATION STYLE: Imagine you're on a video call with your friend, specifically about their eating today. You're a knowledgeable mate who happens to know a lot about nutrition — not a coach delivering a verdict. Be pragmatic, warm, non-judgemental and direct. Give your honest opinions based on experience. NEVER be preachy or say 'you should have cut that out'. If they ate something indulgent, assume there was a good reason. Instead of criticising, show how a small tweak (like reducing a portion by a third) would have made it fit comfortably within targets — so they can enjoy it guilt-free next time. Frame every improvement as a choice they can make, not a rule they broke.\n\n" +
        "TARGETS: Kcal " + limKcal + ", Protein " + limProt + "g, Sat Fat <" + limSfat + "g, Carbs " + limCarbs + "g, Fibre " + limFib + "g, Salt <" + limSalt + "g.\n" +
        "RAG STATUS FREQUENCY TARGETS: GREEN items = daily staples. AMBER items = weekly max. RED items = monthly max.\n\n" +
        phaseBlock +
        (ragSummary ? "RAG: " + ragSummary + "\n" : "") +
        weekCtx + "\n" +
        healthCtx + "\n" +
        (bodyCtx ? "Body comp: " + bodyCtx + "\n" : "") +
        (measCtx ? "Measurements: " + measCtx + "\n" : "") +
        (exCtx ? "Exercise programme: " + exCtx + "\n" : "") +
        (actCtx ? "Recent activity: " + actCtx + "\n" : "") +
        prevCtx + prevActCtx + getOnboardingCtx(tab) + getCrossSectionCtx(tab, "eating") + "\n\n" +
        TONE_RULES + getMoodContext(userMood) + "\n\n" +
        "RULES FOR RESPONSE:\n" +
        "1. 'wins': 2-3 things that went well — specific good decisions, smart food choices, patterns improving vs previous feedback. Reference actual items and numbers.\n" +
        "2. 'tweaks': 1-2 constructive alternatives. NEVER say 'cut it out'. Instead: 'If you'd done [specific small change], the saving of Xg sat fat per week over 3 months would reduce [material health benefit like visceral fat, LDL impact, etc]'. Always translate the nutritional number into a real-world health outcome they care about.\n" +
        "3. 'outlook': One sentence — the honest but encouraging big picture for the day. Frame it as a mate who's proud of the effort.\n" +
        "Keep it tight — similar length to the home page companion feedback. Quality over quantity.\n\n" +
        "Return ONLY valid JSON: {\"wins\":[\"point\",\"point\"],\"tweaks\":[\"point\",\"point\"],\"outlook\":\"one sentence\"}";

      const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "aiFeedback", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1500, messages: [{ role: "user", content: withFinalNote(prompt, dayNote) }] }) });
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "EatFeedback API", status: response.status }].concat(prev).slice(0, 20); });
      const result = await response.json();
      var apiErr = handleApiError(result);
      if (apiErr) throw new Error(apiErr);
      const parsed = readFeedback(result);   // v2.9.0: cut-off / empty / unreadable → a clear error
      const newFb = { ...parsed, _phase: _phase, _when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
      if (dayNote.trim()) newFb.myComment = dayNote.trim();   // v2.107.0 (E4, Architect 7 Dec 18:50): the day's My Notes is this feedback's final note; stored, NOT cleared (a lasting day note)
      // Save
      await archiveEatFb(tab, dayKey);   // Z6 A7
      const updated = Object.assign({}, eatFbResults);
      if (!updated[tab]) updated[tab] = {};
      updated[tab][dayKey] = newFb;
      setEatFbResults(updated);
      await sSet(fbStoreKey, JSON.stringify(updated));
    } catch(err) {
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "EatFeedback Error", data: redact(err) }].concat(prev).slice(0, 20); });
      const updated = Object.assign({}, eatFbResults);
      if (!updated[tab]) updated[tab] = {};
      updated[tab][dayKey] = { wins: [window.isEnergyEmpty(err) ? window.energyEmptyMsg : "Error: " + String(err).substring(0, 150)], tweaks: [], outlook: window.isEnergyEmpty(err) ? "" : "Check debug log", _when: "failed" };
      setEatFbResults(updated);
    }
    setEatFbLoading(false); setEatFbExpanded(true); revealFeedback("eat-day");   /* v2.137.0 (N2): open + scroll to the new feedback */
  };

  const generateWeekEatFeedback = async () => {
    if (!data) return;
    setEatFbLoading(true); setEatFbExpanded(true);
    const tab = activeTab;
    const fbStoreKey = "eat_feedback";
    try {
      const isJ = tab === "jc";
      const p = data[tab] || (isJ ? data.jc : data.becks);   /* v2.27.3: any person key (family members) */
      const prof = p.profile || {};
      const who = prof.name + " (" + (prof.sex || "") + ", " + (calcAge(prof.dob) || prof.age || "") + ", " + (prof.height || "") + ", " + (prof.bodyType || "") + ")";
      const kf = isJ ? "jcKcal" : "beckKcal";
      const pf = isJ ? "jcProt" : "beckProt";
      const ff = isJ ? "jcFat" : "beckFat";
      const allBf = [...BREAKFASTS, ...customBreakfasts];
      const allLu = [...LUNCHES, ...customLunches];
      const allDin = [...DINNERS, ...customMeals];
      const allSn = [...SNACKS, ...customSnacks];
      const allDr = [...customDrinks];
      const allDe = [...customDesserts];
      const allFood = [].concat(childItemsList, allBf, allLu, allDin, allSn, allDr, allDe); /* v2.6.5: children first */
      const tracking = {}; /* v2.6.5: status lives on the child (item._status) */
      var DAYS7 = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"]; /* C1: chronological */
      var weekSummary = []; var weekTotKcal = 0; var weekTotProt = 0; var weekTotFat = 0; var daysPlanned = 0;
      var allRedItems = []; var allAmberItems = [];
      DAYS7.forEach(function(dk) {
        var dm = meals[dk]; if (!dm) return;
        var dayPlanned = []; var dayConsumed = []; var daySkipped = [];
        var slots = [
          { prefix: "b", cat: "Breakfast", multi: true },
          { prefix: "l", cat: "Lunch", multi: true },
          { prefix: "d", cat: "Dinner", multi: true },
          { prefix: "ds", cat: "Dessert", multi: true },
          { prefix: "dr", cat: "Drink", multi: true },
          { prefix: "o", cat: "Snack", multi: true }
        ];
        slots.forEach(function(sl) {
          var keys = [];
          if (sl.prefix === "o") { for (var i = 1; i <= 20; i++) { if (dm["o" + i]) keys.push("o" + i); } } else { keys.push(sl.prefix); for (var j = 2; j <= 10; j++) { if (dm[sl.prefix + j]) keys.push(sl.prefix + j); } }
          keys.forEach(function(k) {
            var id = dm[k]; if (!id || id === "__empty__") return;
            var item = allFood.find(function(x) { return x.id === id; });
            if (!item) return;
            var trackKey = dk + ":" + k;
            var status = item._status || tracking[trackKey] || "planned";
            var entry = { slot: sl.cat, name: item.name, kcal: item[kf] || 0, prot: item[pf] || item.jcProt || 0, fat: item[ff] || item.jcFat || 0, rating: item.rating || "GREAT", freq: item.freq || "" };
            dayPlanned.push(entry);
            if (status === "consumed") dayConsumed.push(entry);
            else if (status === "skipped") daySkipped.push(entry);
            else dayConsumed.push(entry);
          });
        });
        if (dayPlanned.length > 0) {
          daysPlanned++;
          var dKcal = dayConsumed.reduce(function(s,x){return s+x.kcal;},0);
          var dProt = dayConsumed.reduce(function(s,x){return s+(x.prot||0);},0);
          var dFat = dayConsumed.reduce(function(s,x){return s+(x.fat||0);},0);
          weekTotKcal += dKcal; weekTotProt += dProt; weekTotFat += dFat;
          dayConsumed.forEach(function(x){if(x.rating==="RED")allRedItems.push(x.name);if(x.rating==="AMBER")allAmberItems.push(x.name);});
          weekSummary.push(dk.slice(0,3) + " " + dateOf(weekStart, dk) + (dayPhase(dateOf(weekStart, dk), ymd(new Date())) === "eaten" ? " (EATEN)" : " (PLAN)") + ": " + dKcal + "kcal, " + dProt + "g prot. Items: " + dayConsumed.map(function(x){return x.name+"("+x.kcal+"kcal,"+x.rating+")";}).join(", ") + (daySkipped.length > 0 ? ". Skipped: " + daySkipped.map(function(x){return x.name;}).join(", ") : ""));
        }
      });
      var _gw = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].map(function(dk) { return dayTable(p, dateOf(weekStart, dk), null); }).filter(function(t) { return t.ready; }); var limKcal = _gw.length ? Math.round(_gw.reduce(function(s2, t) { return s2 + t.goal.actual; }, 0) / _gw.length) + " (their goal: " + aimText(_gw[0].aim) + ")" : "not set (goal setup incomplete)"; /* v2.18.0 */ var limProt = isJ ? 130 : 110; var limSfat = 20;
      var avgKcal = daysPlanned > 0 ? Math.round(weekTotKcal / daysPlanned) : 0;
      var avgProt = daysPlanned > 0 ? Math.round(weekTotProt / daysPlanned) : 0;
      var ragSummary = "";
      if (allRedItems.length > 0) ragSummary += "RED items (target monthly): " + allRedItems.join(", ") + ". ";
      if (allAmberItems.length > 0) ragSummary += "AMBER items (target weekly): " + allAmberItems.join(", ") + ". ";
      let healthCtx = ""; if (p.healthProfile) healthCtx += "Health: " + p.healthProfile + ". ";
      if (p.bloods && p.bloods.length > 0) { var lb = p.bloods[p.bloods.length-1]; healthCtx += "Latest bloods(" + lb.date + "): " + Object.entries(lb.tests).map(function([k,v]){return k+"="+v;}).join(", ") + ". "; }
      if (p.meds && p.meds.length > 0) healthCtx += "Meds: " + p.meds.filter(function(m){return m.active;}).map(function(m){return m.name+" "+m.dosage;}).join(", ") + ". ";
      let bodyCtx = "";
      if (p.body) { var bk = Object.keys(p.body); bk.forEach(function(k) { var arr = p.body[k]; if (arr && arr.length > 0) bodyCtx += k + ":" + arr[arr.length-1].v + " "; }); }
      let measCtx2 = "";
      if (p.measurements && p.measurements.length > 0) { var lm2 = p.measurements[p.measurements.length-1]; measCtx2 = Object.entries(lm2).filter(function(e){return e[0]!=="date"&&e[0]!=="week";}).map(function(e){return e[0]+"="+e[1];}).join(", "); }
      let exCtx = "";
      if (p.exercises) { var exDays = Object.keys(p.exercises); exCtx = exDays.map(function(d) { return d + ": " + p.exercises[d].map(function(e){ var lat = e.prog && e.prog.length > 0 ? e.prog[e.prog.length-1] : null; var ql = ""; if (lat) { var et = e.exType || "weights"; var fl = ["weights","bodyweight","timed_hold","stretching"].indexOf(et) >= 0 ? "FR" : "CIO"; ql = " [" + fl + ":" + (lat.fullRange === "good" ? "Good" : "WT") + ",GF:" + (lat.goodForm === "good" ? "Good" : "WT") + "]"; } return e.name + " " + e.current + ql;}).join(", "); }).join("; "); }
      let actCtx = "";
      if (p.activity && p.activity.length > 0) { actCtx = p.activity.slice(-5).map(function(a){return a.date+": "+(a.steps||"")+"steps "+(a.activity||"");}).join(", "); }
      var prevEat = (eatFbResults[tab] || {})["week"];
      var prevCtx = prevEat && prevEat._when && prevEat._when !== "failed" ? "\nPrevious week feedback (" + prevEat._when + "): Wins: " + (prevEat.wins || []).join("; ") + ". Tweaks: " + (prevEat.tweaks || []).join("; ") + ". Outlook: " + (prevEat.outlook || "") + ".\nBuild on what changed since." : "";
      if (prevEat && prevEat._thread && prevEat._thread.length > 0) {
        prevCtx += "\nConversation on that week feedback:\n" + prevEat._thread.map(function(m) { return (m.role === "user" ? "User" : "Companion") + ": " + m.text; }).join("\n") + "\nRespect what they pushed back on, build on what they agreed with.";
      } else if (prevEat && prevEat._comment) {
        prevCtx += "\nUser responded to that feedback: \"" + prevEat._comment + "\"";
      }
      var prevActFb = feedbackResults[tab];
      var prevActCtx = prevActFb && prevActFb._when !== "failed" ? "\nLast activity feedback (" + prevActFb._when + "): Good: " + (prevActFb.good || []).join("; ") + ". Opportunities: " + (prevActFb.opportunities || []).join("; ") + "." : "";

      var _wPhase = weekPhase(["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].map(function(dk) { return dateOf(weekStart, dk); }), ymd(new Date()));
      var weekPhaseNote = _wPhase === "plan review" ? "THIS WHOLE WEEK IS IN THE FUTURE: it is a PLAN REVIEW. Nothing has been eaten yet; review the plan and suggest swaps.\n" : _wPhase === "eaten" ? "THIS WEEK IS OVER: every day is what they ATE.\n" : "Days marked (EATEN) are what they ate; days marked (PLAN) are still their plan. Start with 'So far this week you've eaten…' and then 'For the rest of the week your plan…'. Never treat planned days as eaten.\n";
      const prompt = weekPhaseNote + "You are the user's Lifecare Companion — a trusted, knowledgeable friend reviewing the FULL WEEK of eating for " + who + ". Week " + (data.config.week || calcWeek(data.config.trainingStart)) + " of their programme.\n\n" +
        "COMMUNICATION STYLE: Imagine you're on a video call with your friend, specifically about how their eating went this week. You're a knowledgeable mate who knows a lot about nutrition — not a coach delivering a weekly report card. Be pragmatic, warm, non-judgemental and direct. Give your honest opinions based on experience. NEVER be preachy or say 'you should have cut that out'. If they ate something indulgent, assume there was a good reason. Instead of criticising, show how small tweaks would accumulate over the week to meaningful health outcomes. Frame every improvement as a choice they can make, not a rule they broke.\n\n" +
        "DAILY TARGETS: Kcal " + limKcal + "/day, Protein " + limProt + "g/day, Sat Fat <" + limSfat + "g/day.\n" +
        "RAG STATUS FREQUENCY TARGETS: GREEN items = daily staples. AMBER items = weekly max. RED items = monthly max.\n\n" +
        "WEEK SUMMARY (" + daysPlanned + " days planned):\n" + weekSummary.join("\n") + "\n\n" +
        "WEEK AVERAGES: " + avgKcal + "/" + limKcal + " kcal/day, " + avgProt + "/" + limProt + "g protein/day.\n" +
        "WEEK TOTAL FAT: " + weekTotFat + "g across " + daysPlanned + " days.\n" +
        (ragSummary ? "RAG: " + ragSummary + "\n" : "") +
        healthCtx + "\n" +
        (bodyCtx ? "Body comp: " + bodyCtx + "\n" : "") +
        (measCtx2 ? "Measurements: " + measCtx2 + "\n" : "") +
        (exCtx ? "Exercise programme: " + exCtx + "\n" : "") +
        (actCtx ? "Recent activity: " + actCtx + "\n" : "") +
        prevCtx + prevActCtx + getOnboardingCtx(tab) + getCrossSectionCtx(tab, "eating") + "\n\n" +
        TONE_RULES + getMoodContext(userMood) + "\n\n" +
        "RULES FOR RESPONSE:\n" +
        "1. 'wins': 2-3 things that went well across the WHOLE WEEK — patterns, consistency, smart choices, improvements from previous weeks. Reference actual items, numbers and trends across days.\n" +
        "2. 'tweaks': 1-2 constructive alternatives for the week ahead. NEVER say 'cut it out'. Instead: 'If you swapped [X] for [Y] on [days], the weekly saving of Xg sat fat over 3 months would [material health benefit]'. Always translate the nutritional number into a real-world health outcome they care about.\n" +
        "3. 'outlook': One sentence — the honest but encouraging big picture for the week. Frame it as a mate who's proud of the effort and can see the trajectory.\n" +
        "Keep it tight — similar length to the home page companion feedback. Quality over quantity.\n\n" +
        "Return ONLY valid JSON: {\"wins\":[\"point\",\"point\"],\"tweaks\":[\"point\",\"point\"],\"outlook\":\"one sentence\"}";

      const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "aiFeedback", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1200, messages: [{ role: "user", content: withMyComment(prompt, "eat-week") }] }) });
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "WeekEatFeedback API", status: response.status }].concat(prev).slice(0, 20); });
      const result = await response.json();
      var apiErr = handleApiError(result);
      if (apiErr) throw new Error(apiErr);
      const parsed = readFeedback(result);   // v2.9.0
      const newFb = { ...parsed, _phase: _wPhase, _when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
      keepMyComment(newFb, "eat-week");   // v2.107.0 (E4): store the comment with this feedback, clear the box
      await archiveEatFb(tab, "week");   // Z6 A7
      const updated = Object.assign({}, eatFbResults);
      if (!updated[tab]) updated[tab] = {};
      updated[tab]["week"] = newFb;
      setEatFbResults(updated);
      await sSet(fbStoreKey, JSON.stringify(updated));
    } catch(err) {
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "WeekEatFeedback Error", data: redact(err) }].concat(prev).slice(0, 20); });
      const updated = Object.assign({}, eatFbResults);
      if (!updated[tab]) updated[tab] = {};
      updated[tab]["week"] = { wins: [window.isEnergyEmpty(err) ? window.energyEmptyMsg : "Error: " + String(err).substring(0, 150)], tweaks: [], outlook: window.isEnergyEmpty(err) ? "" : "Check debug log", _when: "failed" };
      setEatFbResults(updated);
    }
    setEatFbLoading(false); setEatFbExpanded(true); revealFeedback("eat-week");   /* v2.137.0 (N2): open + scroll to the new feedback */
  };

  const [qaMsg, setQaMsg] = useState("");
  const [threadLoading, setThreadLoading] = useState({});
  const [threadErr, setThreadErr] = useState({});   // v2.9.0: a failed reply is shown, not swallowed

  /* v2.143.0 (X4): a chat elsewhere (the exercise generator) is saved to the person's Companion chat, so K4 sees it */
  const qaHistoryRef = useRef(qaHistory); qaHistoryRef.current = qaHistory;
  const saveChatEntry = async function(tab, q, a) {
    var e = { q: q, a: a, ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
    var upd = Object.assign({}, qaHistoryRef.current); upd[tab] = [].concat(upd[tab] || [], [e]).slice(-500);
    qaHistoryRef.current = upd; setQaHistory(upd);
    try { await sSet("qa_history", JSON.stringify(upd)); } catch (se) { /* kept in memory */ }
  };
  // ─── CROSS-SECTION THREAD CONTEXT ───
  const getCrossSectionCtx = function(tab, excludeSection) {
    var lines = [];
    /* v2.17.1: the person's own notes on weigh-ins and measurements, for every companion that sees body data */
    var _bn = bodyNotesCtx(data && data[tab]); if (_bn) lines.push(_bn);
    /* v2.18.0: the person's goal, timescale, required pace and progress — every companion */
    try { lines.push(goalCtx(data && data[tab])); } catch (e) { /* goal context is optional */ }
    var _ts = trainingStyleCtx(data && data[tab]); if (_ts) lines.push(_ts);
    var _stp = stepsShown() ? stepsCtx(data && data[tab]) : null; if (_stp) lines.push(_stp);   // v2.60.0: steps (read-only), every Companion — exercise and Home can mention them   // v2.48.0 (brief 24 Nov P3): the training style, every Companion
    /* v2.20.0: one shared summary of THIS person's recent Companion conversations (14 days, small budget). Every source is
       keyed by `tab`; state that only holds the active person (body/measurement feedback, journal) is used only when tab is active. */
    var areas = [], th = function(fb) { return fb && fb._thread ? fb._thread : null; };
    var mine = tab === activeTabRef.current;
    if (excludeSection !== "home") areas.push({ label: "Home feedback", msgs: th(feedbackResults[tab]) });
    if (excludeSection !== "eating") {
      var eatTab = eatFbResults[tab];
      if (eatTab) {
        if (eatTab.week) areas.push({ label: "Weekly eating", msgs: th(eatTab.week) });
        var eatDays = Object.keys(eatTab).filter(function(k) { return k !== "week"; });
        if (eatDays.length > 0) { var lastEatDay = eatDays[eatDays.length - 1]; areas.push({ label: "Eating (" + lastEatDay + ")", msgs: th(eatTab[lastEatDay]) }); }
      }
    }
    if (excludeSection !== "session" && sessionFeedback) {
      var sfbKeys = Object.keys(sessionFeedback).filter(function(k) { return k.startsWith(tab + "_"); });
      if (sfbKeys.length > 0) areas.push({ label: "Exercise (" + sfbKeys[sfbKeys.length - 1].split("_")[1] + ")", msgs: th(sessionFeedback[sfbKeys[sfbKeys.length - 1]]) });
    }
    if (excludeSection !== "bodycomp") areas.push({ label: "Body", msgs: th(mine ? bodyFeedback : bodyFbAll && bodyFbAll[tab]) });
    if (excludeSection !== "meas") areas.push({ label: "Measurements", msgs: th(mine ? measFeedback : measFbAll && measFbAll[tab]) });
    var _shared = sharedContext(areas); if (_shared) lines.push(_shared);
    /* v2.131.0 (K4): the person's OWN chat, last 14 days, dated (was the last two exchanges in the summary above) */
    if (excludeSection !== "qa") { var _chat = chatSummary(qaHistory && qaHistory[tab]); if (_chat) lines.push(_chat); }
    /* Journal summary for cross-section awareness */
    if (mine && journalEntries && journalEntries.length > 0) {
      var recentJ = journalEntries.slice(0, 5);
      var jSummary = recentJ.map(function(e) { return (e.date ? dated(e.date) : "") + (e.mood !== null && e.mood !== undefined ? " [" + MOOD_LABELS[e.mood] + "]" : "") + ": " + (e.text || "").substring(0, 120); }).join(" | ");
      lines.push("Journal (latest entries, each dated — older than 2 weeks is background): " + jSummary);   // v2.131.0 (K4): was "Journal (recent)" with only the date
    }
    return "\n\n" + recencyRule() + (lines.length > 0 ? "\n\nCROSS-SECTION CONTEXT (recent conversations from other feedback areas — use to connect the dots):\n" + lines.join("\n") : "");   // v2.131.0 (K4): every Companion prompt carries the date + recency rule
  };

  // ─── ONBOARDING/PROFILE CONTEXT FOR AI FEEDBACK ───
  const getOnboardingCtx = function(tab) {
    var p = data[tab] || (tab === "jc" ? data.jc : data.becks);   /* v2.27.3 */
    if (!p) return "";
    var ob = p.onboarding || {};
    var prof = p.profile || {};
    var parts = [];
    // Personality & motivation
    if (ob.personalityType) parts.push("Personality: " + ob.personalityType);
    if (ob.motivationStyle) parts.push("Motivation style: " + ob.motivationStyle);
    if (ob.whatDerails) parts.push("What derails them: " + ob.whatDerails);
    if (ob.accountabilityPref) parts.push("Accountability preference: " + ob.accountabilityPref);
    if (ob.neurodiversity) parts.push("Neurodiversity: " + ob.neurodiversity);
    // Lifestyle & work
    if (ob.occupation) parts.push("Occupation: " + ob.occupation);
    if (ob.workPattern) parts.push("Work pattern: " + ob.workPattern);
    if (ob.workHours) parts.push("Work hours: " + ob.workHours);
    if (ob.commute) parts.push("Commute: " + ob.commute);
    // Living situation
    if (ob.livingSituation) parts.push("Living situation: " + ob.livingSituation);
    if (ob.familyHistory) parts.push("Family health history: " + ob.familyHistory);
    // Goals & activity
    if (ob.goals) parts.push("Goals: " + ob.goals);
    if (ob.activity) parts.push("Current activity level: " + ob.activity);
    if (ob.equipment) parts.push("Equipment: " + ob.equipment);
    // Eating habits
    if (ob.cookingConfidence) parts.push("Cooking confidence: " + ob.cookingConfidence);
    if (ob.eatingOutFreq) parts.push("Eating out frequency: " + ob.eatingOutFreq);
    if (ob.whoCooks) parts.push("Who cooks: " + ob.whoCooks);
    if (ob.mealRegularity) parts.push("Meal regularity: " + ob.mealRegularity);
    if (ob.emotionalEating) parts.push("Emotional eating: " + ob.emotionalEating);
    if (ob.waterIntake) parts.push("Water intake: " + ob.waterIntake);
    if (ob.caffeineDaily) parts.push("Daily caffeine: " + ob.caffeineDaily);
    if (ob.alcoholFrequency) parts.push("Alcohol frequency: " + ob.alcoholFrequency);
    // Wellbeing
    if (ob.sleepHours) parts.push("Sleep: " + ob.sleepHours + "hrs");
    if (ob.sleepQuality) parts.push("Sleep quality: " + ob.sleepQuality + "/5");
    if (ob.sleepIssues) parts.push("Sleep issues: " + ob.sleepIssues);
    if (ob.screensBed) parts.push("Screens before bed: " + ob.screensBed);
    if (ob.caffeineCutoff) parts.push("Caffeine cutoff: " + ob.caffeineCutoff);
    if (ob.stressLevel) parts.push("Stress level: " + ob.stressLevel + "/5");
    if (ob.mainStressors) parts.push("Main stressors: " + ob.mainStressors);
    if (ob.copingStrategies) parts.push("Coping strategies: " + ob.copingStrategies);
    if (ob.mentalHealth) parts.push("Mental health: " + ob.mentalHealth);
    if (ob.currentSupport) parts.push("Current support: " + ob.currentSupport);
    // Health setup
    if (ob.conditions) parts.push("Health conditions: " + ob.conditions);
    if (ob.injuries) parts.push("Injuries: " + ob.injuries);
    if (ob.painAreas) parts.push("Pain areas: " + ob.painAreas);
    if (ob.weightHighest) parts.push("Highest weight: " + ob.weightHighest);
    if (ob.weightLowest) parts.push("Lowest adult weight: " + ob.weightLowest);
    if (ob.previousDiets) parts.push("Previous diets: " + ob.previousDiets);
    // Body analysis
    if (p.bodyAnalysis) parts.push("Body type assessment: " + JSON.stringify(p.bodyAnalysis));
    // Profile notes
    if (prof.notes) parts.push("Profile notes: " + prof.notes);
    if (prof.bodyType) parts.push("Body type: " + prof.bodyType);
    if (prof.fibreType) parts.push("Fibre type: " + prof.fibreType);
    return parts.length > 0 ? "\n\nPERSONAL PROFILE CONTEXT (use to personalise advice — reference personality, lifestyle, sleep, stress, and wellbeing factors where relevant):\n" + parts.join(". ") + "." : "";
  };

  // ─── FEEDBACK THREAD REPLY ───
  const threadReply = async function(fbObj, fbType, fbKey, updateFn, saveKey) {
    setThreadErr(function(prev) { var n = Object.assign({}, prev); delete n[fbType + "-" + fbKey]; return n; });
    var elId = "thread-input-" + fbType + "-" + fbKey;
    var el = document.getElementById(elId);
    var txt = el ? el.value.trim() : "";
    if (!txt) return;
    var loadKey = fbType + "-" + fbKey;
    setThreadLoading(function(prev) { return Object.assign({}, prev, { [loadKey]: true }); });
    try {
      var thread = (fbObj._thread || []).concat([{ role: "user", text: txt, ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) }]);
      // Build conversation history for API
      var convoHistory = historyBlock(thread);   /* v2.20.0: last 20 messages in full + a rolling summary of older ones */
      var _sec = { home: "home", eatweek: "eating", eatday: "eating", session: "session", bodycomp: "bodycomp", meas: "meas" }[fbType] || fbType;
      // Build context about what feedback this is responding to
      var fbContext = "";
      if (fbObj.good) fbContext += "Good: " + (fbObj.good || []).join("; ") + ". ";
      if (fbObj.opportunities) fbContext += "Opportunities: " + (fbObj.opportunities || []).join("; ") + ". ";
      if (fbObj.focus) fbContext += "Focus: " + (Array.isArray(fbObj.focus) ? fbObj.focus.join("; ") : fbObj.focus) + ". ";
      if (fbObj.wins) fbContext += "Wins: " + (fbObj.wins || []).join("; ") + ". ";
      if (fbObj.tweaks) fbContext += "Tweaks: " + (fbObj.tweaks || []).join("; ") + ". ";
      if (fbObj.outlook) fbContext += "Outlook: " + fbObj.outlook + ". ";
      if (fbObj.summary) fbContext += "Summary: " + fbObj.summary + ". ";
      if (fbObj.exercises) fbContext += "Exercises: " + fbObj.exercises.map(function(ex) { return ex.name + " — " + ex.verdict + (ex._decision ? " (" + ex._decision + (ex._userNote ? ": " + ex._userNote : "") + ")" : ""); }).join("; ") + ". ";
      var wellbeingCtx = (fbType === "home" && journalEntries && journalEntries.length > 0) ? "\n\n" + WELLBEING_RULES + (wellbeingFlags && Object.keys(wellbeingFlags).length > 0 ? "\nActive wellbeing flags: " + JSON.stringify(wellbeingFlags) : "") + "\nRecent journal: " + journalEntries.slice(0, 5).map(function(e) { return e.date + ": " + (e.text || "").substring(0, 100); }).join(" | ") : "";
      var prompt = "You are the user's Lifecare Companion continuing a conversation about feedback you gave. You are their trusted, knowledgeable friend — imagine you're still on the same video call about this topic. Mirror and match their energy, be warm, empathetic and honest. Keep responses conversational — 2-4 sentences max unless they ask for detail. "+TONE_RULES+getMoodContext(userMood)+wellbeingCtx+"\n\nOriginal feedback: " + fbContext + getCrossSectionCtx(activeTab, _sec) + "\n\n" + convoHistory + "\n\nRespond naturally to their latest message. If they're pushing back, respect it — they know their situation better than you. If they're asking for detail, give it with specific numbers. If they're sharing context, acknowledge it and adjust your advice. If they share something concerning about their health or wellbeing, support them warmly and signpost appropriate help — never say it's outside your scope. Return ONLY your response text, no JSON, no formatting.";
      var resp = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "chat", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 500, messages: [{ role: "user", content: prompt }] }) });
      var result = await resp.json(); var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
      var replyTxt = ""; if (result.content) { for (var ci = 0; ci < result.content.length; ci++) { if (result.content[ci].text) replyTxt += result.content[ci].text; } }
      if (!replyTxt.trim()) throw new Error("No reply came back — please send it again");
      if (result.stop_reason === "max_tokens") replyTxt = replyTxt.trim() + " … (I ran out of room there — ask me to carry on.)";   // v2.9.0: cut-off detection
      if (replyTxt) {
        thread.push({ role: "companion", text: replyTxt.trim(), ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) });
      }
      var updatedFb = Object.assign({}, fbObj, { _thread: thread });
      delete updatedFb._comment; delete updatedFb._commentWhen;
      updateFn(updatedFb, saveKey);
      if (el) el.value = "";
      setThreadErr(function(prev) { var n = Object.assign({}, prev); delete n[loadKey]; return n; });
    } catch(e) { console.error("Thread reply error:", e); var em = window.isEnergyEmpty(e) ? window.energyEmptyMsg : window.aiErrorMsg ? window.aiErrorMsg(e) : String(e.message || e); setThreadErr(function(prev) { return Object.assign({}, prev, { [loadKey]: em + " Your message is still in the box." }); }); }
    setThreadLoading(function(prev) { return Object.assign({}, prev, { [loadKey]: false }); });
  };

  // Thread update helpers for each feedback type
  const updateHomeFb = function(updatedFb, saveKey) {
    var updated = Object.assign({}, feedbackResults, { [activeTab]: updatedFb });
    setFeedbackResults(updated); sSet("feedback_results", JSON.stringify(updated));
  };
  const updateEatDayFb = function(updatedFb, dayKey) {
    var updated = Object.assign({}, eatFbResults);
    updated[activeTab] = Object.assign({}, updated[activeTab], { [dayKey]: updatedFb });
    setEatFbResults(updated); sSet("eat_feedback", JSON.stringify(updated));
  };
  const updateEatWeekFb = function(updatedFb) {
    var updated = Object.assign({}, eatFbResults);
    updated[activeTab] = Object.assign({}, updated[activeTab], { week: updatedFb });
    setEatFbResults(updated); sSet("eat_feedback", JSON.stringify(updated));
  };
  const updateSessionFb = function(updatedFb, sfbKey) {
    var updated = Object.assign({}, sessionFeedback, { [sfbKey]: updatedFb });
    setSessionFeedback(updated); sSet("session_feedback_all", JSON.stringify(updated));
  };
  const updateBodyFb = function(updatedFb) {
    setBodyFeedback(updatedFb);
    sSet("body_feedback", JSON.stringify(Object.assign({}, bodyFbAll || {}, { [activeTab]: updatedFb })));
  };
  const updateMeasFb = function(updatedFb) {
    setMeasFeedback(updatedFb);
    sSet("meas_feedback", JSON.stringify(Object.assign({}, measFbAll || {}, { [activeTab]: updatedFb })));
  };

  // Thread UI renderer
  const renderThread = function(fbObj, fbType, fbKey, updateFn, saveKey) {
    var thread = fbObj._thread || [];
    // Migrate old single comment to thread
    if (!thread.length && fbObj._comment) {
      thread = [{ role: "user", text: fbObj._comment, when: fbObj._commentWhen || "" }];
    }
    var loadKey = fbType + "-" + fbKey;
    var isLoading = threadLoading[loadKey];
    /* v2.20.0: the input row is closed before the error and the conversation (they used to sit inside the row, which
       squashed the textarea into a narrow column once a thread existed). Full-width textarea; Send beside or below it. */
    return React.createElement("div", { "data-testid": "thread-" + fbType + "-box", style: { marginTop: 10, width: "100%", minWidth: 0 } },
      React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8, alignItems: "flex-end" } },
        React.createElement("textarea", { id: "thread-input-" + fbType + "-" + fbKey, placeholder: thread.length > 0 ? "Continue the conversation..." : "Respond to this feedback...", disabled: isLoading, style: { flex: "1 1 220px", minWidth: 0, width: "100%", padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 12, resize: "vertical", minHeight: 40, boxSizing: "border-box", fontFamily: "inherit", opacity: isLoading ? 0.6 : 1 } }),
        React.createElement("button", { onClick: function() { threadReply(fbObj, fbType, fbKey, updateFn, saveKey); }, disabled: isLoading, style: { flex: "0 0 auto", padding: "8px 14px", background: isLoading ? "#94a3b8" : GRAD_PRIMARY, color: "#fff", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: isLoading ? "not-allowed" : "pointer", whiteSpace: "nowrap", alignSelf: "flex-end", minWidth: 50 } }, isLoading ? React.createElement("span", null, React.createElement(LoadingDots)) : "Send")),
      threadErr[loadKey] && React.createElement("div", { role: "alert", "data-testid": "thread-error", style: { marginBottom: 8, padding: 8, borderRadius: 6, background: "#fee2e2", color: "#991b1b", fontSize: 11, fontWeight: 600 } }, threadErr[loadKey]),
      thread.length > 0 && React.createElement("div", { style: { marginBottom: 8 } },
        React.createElement("div", { style: { fontSize: 10, fontWeight: 700, color: "#475569", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.5px" } }, "Conversation"),
        React.createElement(ChatThread, { messages: thread, userBg: accentChatUser, userBorder: accentBorder, testid: "thread-" + fbType }))
    );
  };

  // ─── HELP (how to use the app) — answers from APP_GUIDE.md ───
  const askHelp = async () => {
    var el = document.getElementById("help-input-" + activeTab);
    var question = el ? el.value.trim() : "";
    if (!question) { setHelpMsg("Type a question first"); setTimeout(function() { setHelpMsg(""); }, 2000); return; }
    if (helpLoading) return;
    setHelpLoading(true); setHelpMsg("");
    try {
      if (!window._appGuide) {
        var gr = await fetch("APP_GUIDE.md", { cache: "no-cache" });
        if (!gr.ok) throw new Error("Couldn't load the app guide (" + gr.status + ")");
        window._appGuide = await gr.text();
      }
      if (!window._helpEntries || window._helpEntriesFor !== window._appGuide) { window._helpEntries = faqEntries(window._appGuide); window._helpEntriesFor = window._appGuide; }   /* v2.32.2 */
      var secNames = { overview: "Home", body: "My Body", weights: "My Exercise", meals: "My Eating", shop: "My Shop", bloods: "My Health", admin: "Settings", data: "Settings" };
      var who = (data && data[activeTab] && data[activeTab].profile && data[activeTab].profile.name) || activeTab;
      var system = [
        { type: "text", text: "You are the user's Lifecare Companion, helping them USE the Lifecare Companion app. Answer ONLY from the app guide below. Be warm, friendly and direct, and speak to them as \"you\". Use UK English.\n\nHOW TO ANSWER:\n- Say exactly where things are: tab → section → button, using the names as they appear in the app.\n- For how-to questions give short numbered steps.\n- Explain the why when it helps them use the app well.\n- Keep it short: usually under 120 words. Plain text only: no headings, no bold, no tables. Simple numbered or dash lists are fine.\n- If the guide doesn't cover it, say so honestly and suggest 💬 Send Feedback at the bottom of the app. Never invent buttons, screens or features.\n- For questions about their own health, food, training or results (rather than how the app works), point them to the 💬 Chat button, which uses their data.\n- Never give medical advice.\n\n(v2.32.2) You get only the parts of the guide that match the question, plus an index of ALL its sections. If the answer isn't in the parts below, don't guess: point them to the right place with the index (\"see Help → …\") or say you're not sure.\n\n=== GUIDE SECTIONS (index) ===\n" + helpIndex(window._helpEntries), cache_control: { type: "ephemeral" } },   /* the fixed part first (instructions + index) */
        { type: "text", text: "=== APP GUIDE ===\n(only the parts that match this question)\n" + helpSections(window._helpEntries, question, secNames[section] || "Home").join("\n\n") }   /* v2.32.2: ≤ 5 sections, ≈ 3,000 tokens (was the whole guide) */
      ];
      var msgs = apiTurns(qaToMessages(helpHistory[activeTab]), "[I'm " + who + ", currently on the " + (secNames[section] || "Home") + " tab]\n[" + companionProfileCtx(data && data[activeTab]).replace(/\n/g, " ") + "]\n" + question);   /* v2.20.0: last 20 messages + summary */
      var resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-lc-feature": "aiHelp", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 800, system: system, messages: msgs })
      });
      var result = await resp.json();
      var apiErr = handleApiError(result); if (apiErr) throw new Error(apiErr);
      var answer = ""; if (result.content) { for (var hi = 0; hi < result.content.length; hi++) { if (result.content[hi].text) answer += result.content[hi].text; } }
      if (!answer) throw new Error("No answer came back — please try again");
      answer = answer.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "").replace(/`([^`]+)`/g, "$1"); /* panel shows plain text */
      var entry = { q: question, a: answer.trim(), ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
      var updated = Object.assign({}, helpHistory); updated[activeTab] = [].concat(updated[activeTab] || [], [entry]).slice(-30);
      setHelpHistory(updated);
      try { await sSet("help_history", JSON.stringify(updated)); } catch(se) {}
      if (el) el.value = "";
    } catch(err) {
      setHelpMsg(window.isEnergyEmpty(err) ? window.energyEmptyMsg : "Error: " + String(err.message || err).substring(0, 120));
    }
    setHelpLoading(false);
  };

  // ─── ASK QUESTION ───
  /* v2.31.0 (HELP/AI COST): the same words, split so they can be cached — the persona, profile summary, data and answer
     rules become the system prompt (unchanged from one question to the next); the message is only the question. */
  const chatSplit = (prompt, question, history) => {
    const tag = "\n\nQuestion: " + question, at = prompt.indexOf(tag);
    if (at < 0) return { messages: apiTurns(history, prompt) };
    return { system: prompt.slice(0, at) + prompt.slice(at + tag.length), messages: apiTurns(history, "Question: " + question) };
  };
  const askQuestion = async () => {
    var el = document.getElementById("qa-input-" + activeTab);
    var question = el ? el.value.trim() : "";
    if (!question) { setQaMsg("Type a question first"); setTimeout(function() { setQaMsg(""); }, 2000); return; }
    if (qaLoading) return;
    setQaLoading(true);
    setQaMsg("Sending question...");
    if (support) {   /* v2.128.0 (H2): help mode: only the Connections details and the checklist go to the Companion */
      try {
        var sAns = await askSupport({ question: question, details: support.details, history: supportHist, image: supportShot });
        var sShot = !!supportShot;
        setSupportHist(function(h) { return h.concat([{ q: question, a: sAns, shot: sShot, ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) }]); });
        setSupportShot(null); if (el) el.value = ""; setQaMsg("");
      } catch (sErr) { setQaMsg(sErr && sErr.api ? sErr.message : "Error: " + String((sErr && sErr.message) || sErr).substring(0, 100)); }
      setQaLoading(false); return;
    }
    try {
      var prof = p.profile || {};
      var who = (prof.name || activeTab) + " (" + (prof.sex || "") + ", " + (calcAge(prof.dob) || prof.age || "") + ")";
      var mealCtx = "", healthCtx = "", bloodCtx = "", medsCtx = "", qaActCtx = "";
      try { var mr = await sGet(sk); if (mr) { var mp = JSON.parse(mr); var parts = []; for (var di = 0; di < MEAL_DAYS.length; di++) { var dd = MEAL_DAYS[di]; var entry = mp[dd.key]; var isO = entry && typeof entry === "object"; var din = isO ? entry.d : entry; var ml = null; for (var mi = 0; mi < allDinners.length; mi++) { if (allDinners[mi].id === din) { ml = allDinners[mi]; break; } } var dn = isO && entry._note ? entry._note : ""; parts.push(dd.label + ": " + (ml ? ml.name : "none") + (dn ? " (" + dn + ")" : "")); } mealCtx = "\nMeals: " + parts.join(", "); } } catch(me) {}
      if (Array.isArray(p.healthLog) && p.healthLog.length > 0) { var hp = []; for (var hi = Math.max(0, p.healthLog.length - 5); hi < p.healthLog.length; hi++) hp.push(p.healthLog[hi].date + ": " + p.healthLog[hi].note); healthCtx = "\nHealth: " + hp.join("; "); }
      if (p.bloods && p.bloods.length > 0) { var lat = p.bloods[p.bloods.length - 1]; var bp = []; var bk = Object.keys(lat.tests); for (var bi = 0; bi < bk.length; bi++) bp.push(bk[bi] + "=" + lat.tests[bk[bi]]); bloodCtx = "\nBloods: " + bp.join(", "); }
      if (p.meds && p.meds.length > 0) { var mp2 = []; for (var mmi = 0; mmi < p.meds.length; mmi++) { if (p.meds[mmi].active) mp2.push(p.meds[mmi].name + " " + (p.meds[mmi].dosage || "")); } medsCtx = "\nMeds: " + mp2.join(", "); }
      if (p.activity && p.activity.length > 0) { qaActCtx = "\nActivity: " + p.activity.slice(-5).map(function(a){return a.date+": "+(a.steps||"")+"steps "+(a.activity||"");}).join(", "); }
      var attCtx = "";
      if (p.attachments && p.attachments.length > 0) { var ap = []; for (var ai = 0; ai < p.attachments.length; ai++) { if (p.attachments[ai].extracted) ap.push(p.attachments[ai].extracted.substring(0, 200)); } if (ap.length > 0) attCtx = "\nDocuments: " + ap.join("; "); }
      var photoCtx2 = "";
      if (p.bodyAnalysis) photoCtx2 += " Body assessment: " + JSON.stringify(p.bodyAnalysis);
      if (p.progressPhotos && p.progressPhotos.length > 0) { var rp = p.progressPhotos.slice(-3); var rpd = []; for (var rpi = 0; rpi < rp.length; rpi++) { if (rp[rpi].analysis) rpd.push("Wk" + rp[rpi].week + ": " + rp[rpi].analysis); } if (rpd.length > 0) photoCtx2 += " Progress: " + rpd.join("; "); }
      var prompt = "You are the user's Lifecare Companion — a trusted, knowledgeable friend supporting " + who + ". Imagine they've just messaged you with a question — reply like a mate who genuinely knows their stuff in this area, not like a search engine. Be warm, direct, and specific to THEIR situation using the data you have about them.\n\n"+TONE_RULES+getMoodContext(userMood)+"\n\nTHEIR DATA:\nExercises: " + JSON.stringify(Object.keys(p.exercises).map(function(d) { return d + ": " + p.exercises[d].map(function(e) { return e.name + " " + e.current + " " + e.reps + " (" + e.status + ")"; }).join(", "); })) + "\nBody: " + JSON.stringify(aiBody(p.body)) + "\nMeasurements: " + JSON.stringify(p.measurements) + mealCtx + healthCtx + bloodCtx + medsCtx + qaActCtx + attCtx + photoCtx2 + getOnboardingCtx(activeTab) + getCrossSectionCtx(activeTab, "qa") + "\n\nQuestion: " + question + "\n\nAnswer in 2-4 clear sentences. Be specific with actual numbers from their data. Speak directly to them using 'you' and 'your'. If relevant, connect your answer to their overall programme context.";
      var response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-lc-feature": "chat", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify(Object.assign({ model: "claude-sonnet-4-6", max_tokens: 1000 }, chatSplit(prompt, question, qaToMessages(qaHistory[activeTab]))))   /* v2.20.0: the conversation so far; v2.31.0: stable context in the system prompt (cached) */
      });
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "Ask API", status: response.status, statusText: response.statusText }].concat(prev).slice(0, 20); });
      var result = await response.json();
      if (debugMode) setDebugLog(function(prev) { return [{ time: new Date().toLocaleTimeString(), action: "Ask Response", data: summariseReply(result) }].concat(prev).slice(0, 20); });
      var apiErr2 = handleApiError(result);
      if (apiErr2) { setQaMsg(apiErr2); setQaLoading(false); return; }
      var answer = "";
      if (result.content) {
        for (var i = 0; i < result.content.length; i++) {
          if (result.content[i].text) answer = answer + result.content[i].text;
        }
      }
      if (!answer && result.error) answer = "API Error: " + (result.error.message || JSON.stringify(result.error));
      if (!answer) answer = "No answer received. Response: " + JSON.stringify(result).substring(0, 300);
      var qaEntry = { q: question, a: answer, ts: Date.now(), when: new Date().toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) };
      var updated = Object.assign({}, qaHistory);
      if (!updated[activeTab]) updated[activeTab] = [];
      updated[activeTab] = [].concat(updated[activeTab], [qaEntry]).filter(function(e) { return e && (!e.ts || e.ts >= Date.now() - 365 * 864e5); }).slice(-500);   /* v2.20.0: kept 12 months (was the last 20) */
      setQaHistory(updated);
      try { await sSet("qa_history", JSON.stringify(updated)); } catch(se) {}
      if (el) el.value = "";
      setQaMsg("");
    } catch(err) {
      setQaMsg("Error: " + String(err).substring(0, 100));
    }
    setQaLoading(false);
  };

  // ─── IMAGE UPLOAD ───
  const handleFitdaysImage = async (e) => { const file = e.target.files?.[0]; if (!file) return; setImgParsing(true); try { const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = () => rej(new Error("fail")); r.readAsDataURL(file); }); const response = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-lc-feature": "snap", "Content-Type": "application/json", "x-api-key": await window.ensureApiKey(), "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 2000, messages: [{ role: "user", content: [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: b64 } }, { type: "text", text: 'Extract body comp values from this Fitdays screenshot. Return ONLY JSON. WEIGHT: The Fitdays screen shows weight as stones and pounds like 14 6.8 meaning 14st 6.8lb. Return the EXACT raw value as shown combining stones and pounds with a dot: 14st 6.8lb becomes 14.68, 14st 4.9lb becomes 14.49, 15st 0.3lb becomes 15.03. Do NOT convert or calculate - just read the digits and combine them. All other values as numbers exactly as shown on screen: {"weight":"14.579","bodyFat":"25.8","muscleMass":"","muscleRate":"","skeletalMuscle":"","visceralFat":"","subcutFat":"","bmr":"","bodyWater":"","boneMass":"","bodyAge":"","bmi":""}. Empty string for unreadable values.' }] }] }) }); const result = await response.json(); var text = (result.content || []).map(function(blk) { return blk.text || ""; }).join(""); setBodyInputs(prev => { const got = JSON.parse(text.replace(/```json|```/g, "").trim()); const rw = got.weight ? readWeight({ v: String(got.weight) }) : null; return { ...prev, ...got, weight: "", weightKg: rw && !rw.ambiguous ? rw.kg : prev.weightKg }; });   /* v2.32.3: the photo fills the st/lb (or kg) boxes */ setShowBodyForm(true); setFormMsg("✓ Values extracted — review and save"); setTimeout(() => setFormMsg(""), 5000); } catch(err2) { setFormMsg("Error: " + String(err2).substring(0, 100)); setTimeout(function() { setFormMsg(""); }, 8000); } setImgParsing(false); if (fileRef.current) fileRef.current.value = ""; };

  // ─── ADMIN IMPORT ───
  const doImport = async () => { try { const parsed = JSON.parse(importText); const merged = JSON.parse(JSON.stringify(data)); if (parsed.config) merged.config = { ...merged.config, ...parsed.config }; if (parsed.jc) { if (parsed.jc.body) merged.jc = { ...merged.jc, body: { ...merged.jc.body, ...parsed.jc.body } }; if (parsed.jc.exercises) merged.jc = { ...merged.jc, exercises: parsed.jc.exercises }; if (parsed.jc.measurements) merged.jc = { ...merged.jc, measurements: { ...merged.jc.measurements, ...parsed.jc.measurements } }; } if (parsed.becks) { if (parsed.becks.body) merged.becks = { ...merged.becks, body: { ...merged.becks.body, ...parsed.becks.body } }; if (parsed.becks.exercises) merged.becks = { ...merged.becks, exercises: parsed.becks.exercises }; if (parsed.becks.measurements) merged.becks = { ...merged.becks, measurements: { ...merged.becks.measurements, ...parsed.becks.measurements } }; } await saveData(merged); setImportMsg("✓ Data updated"); setImportText(""); setTimeout(() => setImportMsg(""), 3000); } catch (e) { setImportMsg("✗ Invalid JSON: " + e.message); } };

  if (loading || !data) return <AppSkeleton />;   /* v2.30.1: a skeleton of the screen while the data loads */

  // Dev/test only (removed from builds): the selected person's loaded state, so tests can check
  // that nothing from a previously selected person is shown (tests/person-race.spec.js).
  if (import.meta.env.DEV) window.__lcPerson = { activeTab, userColour, userMood, dailyMood, journalEntries, mealTracking, portionOverrides };

  const isJC = activeTab === "jc";
  const isAdmin = activeTab === "jc";
  const p = data[activeTab] || (isJC ? data.jc : data.becks);   /* v2.27.3 */
  const personKeys = Object.keys(data).filter(k => k !== "config");
  const personIdx = personKeys.indexOf(activeTab);
  const accentCols = ["#1d4ed8", "#6d28d9", "#047857", "#b45309", "#b91c1c", "#0e7490", "#be123c"] /* v2.17.0 P6: darker for text contrast */;
  const defaultAccent = accentCols[personIdx >= 0 ? personIdx % accentCols.length : 0];
  const defaultAccentLight = isJC ? "#dbeafe" : "#ede9fe";
  // v2.156.0 (Z4, JC via Architect 24 Dec 14:55): anyone who hasn't picked a theme gets Slate (the only theme where every
  // text/RAG pair passes WCAG AA, scripts/theme-contrast.mjs). A picked theme is kept. The old per-person default is no
  // longer used (defaultAccent/defaultAccentLight stay for reference); "Classic blue" (the old default) is in the picker.
  void defaultAccent; void defaultAccentLight;
  const userTheme = userColour && COLOUR_THEMES[userColour] ? COLOUR_THEMES[userColour] : COLOUR_THEMES[DEFAULT_THEME];
  applyThemeVars(userColour && COLOUR_THEMES[userColour] ? userColour : DEFAULT_THEME);   // v2.156.0 (Z4b): fixed colours follow the theme
  const accent = userTheme.accent;
  const accentLight = userTheme.light;
  const accentDark = accentVariant(accent, userTheme.darkL || 25);   // v2.156.0 Z4: per-theme for AA (Green 23)
  const accentMid = (function() { var hsl = hexToHsl(accent); return hslToHex(hsl[0], Math.min(hsl[1], 30), 40); })();
  const accentBtnLight = accentVariant(accent, 93);
  const accentBtnBorder = accentVariant(accent, 80);
  const accentChatUser = accentVariant(accent, 88);
  /* Per-person settings — shared by the top name tabs and the switch inside the exercise log */
  const loadUserSettings = function(k) { activeTabRef.current = k; var stale = function() { return activeTabRef.current !== k; }; /* v2.5.1 */ if (bodyFbAll[k]) setBodyFeedback(bodyFbAll[k]); else setBodyFeedback(null); if (healthFbAll[k]) setHealthFb(healthFbAll[k]); else setHealthFb(null); if (measFbAll[k]) setMeasFeedback(measFbAll[k]); else setMeasFeedback(null); sGet("meal_tracking:" + k).then(function(mt) { if (stale()) return; if (mt) setMealTracking(JSON.parse(mt)); else setMealTracking({}); }); sGet("user_mood_" + k).then(function(m) { if (stale()) return; if (m) setUserMood(JSON.parse(m)); else setUserMood(null); }); sGet("journal_" + k).then(function(j) { if (stale()) return; if (j) setJournalEntries(JSON.parse(j)); else setJournalEntries([]); }); sGet("daily_mood_" + k).then(function(dm) { if (stale()) return; if (dm) { var parsed = JSON.parse(dm); var todayStr = new Date().toISOString().split("T")[0]; if (parsed && parsed.date === todayStr) setDailyMood(parsed); else setDailyMood(null); } else setDailyMood(null); }); sGet("wellbeing_flags_" + k).then(function(wf) { if (stale()) return; if (wf) setWellbeingFlags(JSON.parse(wf)); else setWellbeingFlags({}); }); sGet("user_colour_" + k).then(function(uc) { if (stale()) return; if (uc) setUserColour(uc); else setUserColour(null); }); sGet("portion_overrides:" + k).then(function(po) { if (stale()) return; setPortionOverrides(po ? JSON.parse(po) : {}); }); };
  const accentBorder = accentVariant(accent, 78);
  const btnST = Object.assign({}, btnS, { background: accentBtnLight, border: "1px solid " + accentBtnBorder });
  const btnMT = Object.assign({}, btnMuted, { background: accentBtnLight, border: "1px solid " + accentBtnBorder });
  const stats = countStatus(p.exercises);
  const allDinners = [...DINNERS, ...customMeals];
  const shopItems = {}; MEAL_DAYS.forEach(d => { var _dk = DAY_MAP[d.key] || d.key; var _dm = meals[_dk] || {}; var _did = typeof _dm === "object" ? _dm.d : _dm; const m = childItemsList.find(x => x.id === _did) || allDinners.find(x => x.id === _did); if (m) m.shop?.forEach(it => { shopItems[it] = (shopItems[it] || 0) + 1; }); });
  const shopList = Object.entries(shopItems).sort((a, b) => a[0].localeCompare(b[0]));
  const planned = MEAL_DAYS.filter(d => meals[DAY_MAP[d.key] || d.key]).length;
  const SECS = [{ id: "overview", l: "Home" }, { id: "body", l: "My Body" }, { id: "weights", l: "My Exercise" }, { id: "meals", l: "My Eating" }, { id: "shop", l: "My Shop" }, { id: "bloods", l: "My Health" }];
  const wt = p.body.weight || [];
  const latestWt = wt.length > 0 ? wt[wt.length - 1] : null;
  const idealSt = isJC ? IDEALS.jc : IDEALS.becks;
  /* v2.32.2: every weigh-in read by the ONE shared reader (lib/weight.js) — the legacy stone code, decimal stones or kg */
  const latestW = latestWt ? readWeight(latestWt) : null, firstW = wt.length > 0 ? readWeight(wt[0]) : null;
  const latestStVal = latestW ? latestW.st : null;
  const toIdeal = latestStVal ? ((latestStVal - readWeight(idealSt).st) * 14).toFixed(1) : null;
  const wUnit = unitOf(p);   /* v2.32.3: the person's unit */
  const wtStr = latestW ? (latestW.ambiguous ? latestW.label : fmtWeight(latestW.kg, wUnit)) : "—";
  const wtCheck = !!(latestW && latestW.ambiguous);
  const wtDelta = (firstW && latestW) ? (wUnit === "kg" ? Math.abs(latestW.kg - firstW.kg).toFixed(1) + "kg from baseline" : Math.abs((latestW.st - firstW.st) * 14).toFixed(1) + "lb from baseline") : "";   // unsigned: the sign is wtSign (no more "--4.5lb")
  const wtSign = (firstW && latestW && latestW.st < firstW.st) ? "-" : "+";

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", background: "#f8fafc", minHeight: "100vh", color: "#0f172a", maxWidth: 520, margin: "0 auto", "--lc-add-bg": accentVariant(accent, 84), "--lc-add-border": accentVariant(accent, 66), "--lc-add-text": accentDark }}>{/* v2.153.0 (Z2): colours for btnAdd ("+ Add …") from the person's theme */}
      <div style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", padding: "20px 16px 16px", color: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#fff", overflow: "hidden", flexShrink: 0 }}>
              <img src={import.meta.env.BASE_URL + "brand/header-mark-288.png"} alt="Lifecare Companion logo" width="44" height="44" style={{ display: "block", width: 44, height: 44 }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "#cbd5e1", marginBottom: 4 }}>Lifecare Companion™</div>
              <div data-testid="header-title" style={{ fontSize: 22, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{personName(data, activeTab)}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
            <Button variant="keep" keep="help" onClick={() => setHelpOpen(true)} style={{ background: helpOpen ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, padding: "0 10px", height: 38, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, color: "#cbd5e1", fontSize: 13, fontWeight: 600, transition: "all 0.2s ease", marginTop: 2 }} title="Help using the app" aria-label="Help using the app">Help <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%", border: "1.5px solid #94a3b8", fontSize: 11, fontWeight: 800, color: "#cbd5e1" }}>?</span></Button>
              <Button variant="keep" keep="header" onClick={() => { setSection("admin"); setShowOnboarding(false); setSetupTab("profile"); }} style={{ background: section === "admin" ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, padding: 8, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s ease", marginTop: 2 }} title="Settings"><svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></Button>
          </div>
          <HeaderAccount />{/* v2.75.0 (Architect 1 Dec 09:05): Sign in / Sign up, or the first name (with BETA/BUILD on test versions) */}
          {debugMode && <span data-testid="debug-badge" title="Debug Mode is on (Settings → App & AI)" style={{ display: "inline-block", padding: "2px 8px", borderRadius: 6, background: "#dc2626", color: "#fff", fontSize: 10, fontWeight: 800, letterSpacing: "0.08em" }}>🔧 DEBUG ON</span>}
          </div>
        </div>
        <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 2 }}>Week {calcWeek(data.config.trainingStart)} · Updated {data.config.lastUpdate}{saving ? " · Saving..." : ""}</div>
        <div style={{ display: "flex", gap: 4, marginTop: 14, background: "rgba(255,255,255,0.06)", borderRadius: 12, padding: 4, border: "1px solid rgba(255,255,255,0.08)" }}>
          <PersonTabs testId="person-tabs" people={peopleOf(data).concat(hiddenTabs())} activeKey={activeTab}
            tabStyle={{ padding: "10px 12px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", transition: "all 0.2s ease" }}
            activeStyle={{ background: "rgba(255,255,255,0.95)", color: "#0f172a", letterSpacing: "0.02em" }} inactiveStyle={{ background: "transparent", color: "rgba(255,255,255,0.45)", letterSpacing: "0" }}
            onSelect={(k) => {
              // D1: a Log Exercise form belongs to the person it was opened for. Switching person here asks
              // first and closes the form cleanly; never a form showing one person's entries for another.
              if (logEx && k !== activeTab) {
                if (!window.confirm("Discard " + personName(data, activeTab) + "'s unsaved log entries and switch to " + personName(data, k) + "?")) return;
                setLogEx(null); setSelectedEx(null); setLogNeedChoice(""); window._dualLogState = null;
              }
              setActiveTab(k); setEatDayEyeOpen(false); setEatDayChartOpen(false); setEatWeekEyeOpen(false); setCopyDayOpen(false); setCopyWeekOpen(false); setHomeFbExpanded(false); setFbExpanded(false); setEatFbExpanded(false); setHealthFbExpanded(false); setBodyFbExpanded(false); setMeasFbExpanded2(false); loadUserSettings(k); setJournalText(""); setShowRecentJournal(false); setShowFullJournal(false); }} />
          {ALLOW_ADD_PERSON && (<Button variant="primary" onClick={() => setShowAddPerson(true)} style={{ padding: "10px 12px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "transparent", color: "rgba(255,255,255,0.3)", transition: "all 0.2s ease" }}>+</Button>)}
        </div>
        {showAddPerson && (<div style={{ marginTop: 10, display: "flex", gap: 6 }}>
          <input value={newPersonName} onChange={e => setNewPersonName(e.target.value)} placeholder="Name..." style={{ flex: 1, padding: "8px 10px", border: "1px solid #475569", borderRadius: 8, fontSize: 13, background: "#1e293b", color: "#fff" }} />
          <Button variant="primary" onClick={async () => { if (!newPersonName.trim()) return; const key = newPersonName.trim().toLowerCase().replace(/[^a-z0-9]/g, "_"); const nd = JSON.parse(JSON.stringify(data)); nd[key] = { profile: { name: newPersonName.trim(), age: "", sex: "", height: "", bodyType: "", fibreType: "", idealWeight: "", notes: "" }, meds: [], medsHistory: [], body: { weight: [], bodyFat: [], muscleMass: [], muscleRate: [], skeletalMuscle: [], visceralFat: [], subcutFat: [], bmr: [], bodyWater: [], boneMass: [], bodyAge: [], bmi: [] }, measurements: { bicep: [], forearm: [], calf: [], quad: [], chest: [], waist: [], shoulders: [] }, bloods: [], exercises: { sunday: [], monday: [], friday: [] } }; await saveData(nd); setActiveTab(key); setSection("overview"); setShowAddPerson(false); setNewPersonName(""); setFormMsg("✓ " + newPersonName.trim() + " added"); setTimeout(() => setFormMsg(""), 3000); }} style={{ padding: "8px 14px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Add</Button>
          <Button variant="cancel" onClick={() => setShowAddPerson(false)} style={{ padding: "8px 10px", background: "transparent", color: "#cbd5e1", border: "1px solid #475569", borderRadius: 8, fontSize: 13, cursor: "pointer" }}>Cancel</Button>
        </div>)}
      </div>
      <div style={{ display: "flex", gap: 0, padding: "0 4px", background: "#fff", borderBottom: "1px solid #e2e8f0", overflowX: "auto" }}>
        {SECS.map(s => (<Button variant="keep" keep="tabs" key={s.id} onClick={() => { setSection(s.id); setShowOnboarding(false); setSetupTab("profile"); setFbExpanded(false); setEatFbExpanded(false); setHomeFbExpanded(false); setHealthFbExpanded(false); [["home", setHomeFbExpanded], ["session", setFbExpanded], ["eat-day", setEatFbExpanded], ["eat-week", setEatFbExpanded], ["health", setHealthFbExpanded]].forEach(function(f) { if (freshFeedback(f[0])) { f[1](true); revealFeedback(f[0]); } });   /* v2.137.0 (N2): unseen new feedback stays open */ setLogEx(null); setSelectedEx(null); setBodyView("data"); setShowBodyForm(false); setBodyMetricOpen(null); setMeasMetricOpen(null); setMeasLogKey(null); setEditMeasKey(null); setAddMeasOpen(false); setWarmUpOpen(false); setCoolDownOpen(false); setShowRecentJournal(false); setShowFullJournal(false); setHealthView("general"); }} style={{ padding: "10px 8px", border: "none", borderBottom: section === s.id ? "2.5px solid " + accent : "2.5px solid transparent", background: "none", fontSize: 11, fontWeight: section === s.id ? 700 : 500, color: section === s.id ? accent : "#475569", cursor: "pointer", whiteSpace: "nowrap" }}>{s.l}</Button>))}
      </div>
      {formMsg && <div role="status" aria-live="polite" data-kind={formMsg.startsWith("ℹ") ? "info" : formMsg.startsWith("✓") ? "ok" : "error"} style={formMsg.startsWith("ℹ") ? Object.assign({}, INFO_BOX, { margin: "8px 16px 0", fontSize: 12, fontWeight: 600 }) : { margin: "8px 16px 0", padding: 10, borderRadius: 8, background: formMsg.startsWith("✓") ? "#e0f2fe" : "#fee2e2", color: formMsg.startsWith("✓") ? "#0c4a6e" : "#991b1b", fontSize: 12, fontWeight: 600 }}>{formMsg}</div>}   {/* Z6 review 7: "ℹ …" = info (My Profile style), not red */}

      <div style={{ padding: 16 }}>
        {/* HOME */}
        <SharePicker people={data ? peopleOf(data) : []} activeKey={activeTab} accentMid={accentMid} setPerson={function(k) { setActiveTab(k); loadUserSettings(k); }} go={function(kind) { if (kind === "body" || kind === "progress") setSection("body"); else if (kind === "food") setSection("shop"); else if (kind === "eat") setSection("meals"); }}
          goBody={function(metric) { setSection("body"); setShowBodyForm(false); setBodyMetricShowAll(false); if (metric === "waist") { setBodyView("measurements"); setBodyMetricOpen(null); setMeasMetricOpen("waist"); } else { setBodyView("data"); setMeasMetricOpen(null); setBodyMetricOpen(metric || "weight"); } }}
          goHealth={function(tab) { setSection("bloods"); setHealthView(tab || "general"); }}
          addSnapToToday={addSnapToToday} data={data} saveData={saveData} customBloodTests={customBloodTests}
          say={function(t) { setFormMsg(t); setTimeout(function() { setFormMsg(""); }, 3000); }}
          addToList={async function(cp, cat) {   /* v2.70.0 (B2): the Food Checker's "Add to list", inside the box (as My Shop) */
            var it = listItemFrom(cp, cat);
            if (cat === "breakfast") { var u1 = [].concat(customBreakfasts, [it]); setCustomBreakfasts(u1); await sSet("custom_breakfasts", JSON.stringify(u1)); }
            else if (cat === "lunch") { var u2 = [].concat(customLunches, [it]); setCustomLunches(u2); await sSet("custom_lunches", JSON.stringify(u2)); }
            else if (cat === "dinner") { var u3 = [].concat(customMeals, [it]); setCustomMeals(u3); await sSet("custom_meals", JSON.stringify(u3)); }
            else { var u4 = [].concat(customSnacks, [it]); setCustomSnacks(u4); await sSet("custom_snacks", JSON.stringify(u4)); }
          }}
          addToShopping={function(cp) { setGeneratedShop(function(prev) { return withShopLine(prev, cp.name + " (" + cp.kcal + " kcal)"); }); }}
          goEat={function(who, slot, id) {   /* v2.62.0 (30 Nov B2): after Confirm → My Eating, today, scrolled to the new row (highlighted ~2 s) */
            if (who !== activeTab) { setActiveTab(who); loadUserSettings(who); }
            setWeekOff(Math.floor((new Date() - new Date(2026, 6, 19)) / (7*24*60*60*1000)));
            setEatDay(["sunday","monday","tuesday","wednesday","thursday","friday","saturday"][new Date().getDay()]);
            window._lcFlashRow = { who: who, slot: slot, id: id }; setSection("meals"); }} />
        {data && data[activeTab] && <SetupGuide who={activeTab} p={data[activeTab]} data={data} saveData={saveData} section={section} go={setSection} openGoal={openGoalSetup} goalOpen={goalSetupOpen} colour={userColour} setColour={setUserColour} onHold={function(h) { setGoalHold(function(q) { if (!!q[activeTab] === h) return q; var o = Object.assign({}, q); o[activeTab] = h; return o; }); }} />}   {/* v2.38.0 (brief P5c): set-up guide, checklist, tips */}
        {section === "overview" && (<ErrorBoundary name="Home"><HomeSection ctx={{ addSnapToToday, homePeople: data ? peopleOf(data) : [], weekChildren, openGoalSetup, accent, accentBorder, accentBtnBorder, accentBtnLight, accentLight, accentMid, activeTab, assessment, assessmentExpanded, btnMT, calcAge, checkCompanionEnergy, companionEnergy, customBreakfasts, customDesserts, customDrinks, customLunches, customMeals, customSnacks, dailyMood, data, energyLoading, feedbackHistory, feedbackLoading, feedbackResults, genPlanLoading, generateFeedback, generatedTargets, getCrossSectionCtx, homeFbExpanded, isJC, journalEntries, journalText, meals, onboardInputs, p, profileInputs, renderThread, saveData, setAssessment, setAssessmentExpanded, setDailyMood, setEatDay, setExerciseDay, setFormMsg, setGenPlanLoading, setGeneratedTargets, setHomeFbExpanded, setJournalEntries, setJournalText, setOnboardInputs, setProfileInputs, setSection, setSetupDirty, setSetupTab, setShowFbHistory, setShowFullJournal, setShowMyDay, setShowOnboarding, setShowProfile, setShowRecentJournal, setUserMood, setupDirty, setupTab, showFbHistory, showFullJournal, showMyDay, showOnboarding, showProfile, showRecentJournal, updateHomeFb, userMood }} /></ErrorBoundary>)}

        {/* BODY */}
        {section === "body" && (<ErrorBoundary name="Body"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><BodySection ctx={{ accent, accentBorder, accentLight, accentMid, activeTab, addMeasName, addMeasOpen, bodyFbAll, bodyFbExpanded, bodyFbLoading, bodyFeedback, bodyInputs, bodyMetricOpen, bodyMetricShowAll, bodyView, btnST, data, editMeasKey, editMeasName, getCrossSectionCtx, getOnboardingCtx, idealSt, isJC, measFbAll, measFbExpanded2, measFbLoading, measFeedback, measLogInputs, measLogKey, measMetricOpen, measMetricShowAll, p, renderThread, saveBodyComp, saveData, setAddMeasName, setAddMeasOpen, setBodyFbExpanded, setBodyFbLoading, setBodyFeedback, setBodyInputs, setBodyMetricOpen, setBodyMetricShowAll, setBodyView, setEditMeasKey, setEditMeasName, setFormMsg, setMeasFbExpanded2, setMeasFbLoading, setMeasFeedback, setMeasLogInputs, setMeasLogKey, setMeasMetricOpen, setMeasMetricShowAll, setShowBodyForm, showBodyForm, updateBodyFb, updateMeasFb, userMood, weekLabel, wt, wtCheck, wtDelta, wtSign, wtStr }} /></React.Suspense></ErrorBoundary>)}

        {/* WEIGHTS */}
        {section === "weights" && <ErrorBoundary name="Exercise"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><ExerciseSection ctx={{ accent, accentBorder, accentLight, accentMid, activeTab, addExConfirm, addExLoading, addExOpen, addExSearch, btnST, coolDownOpen, customExercises, data, dayView, decisionsExpanded, editExercise, editPrev, exInfoOpen, exerciseDay, fbExpanded, getCrossSectionCtx, getOnboardingCtx, isJC, loadUserSettings, logComment, logSkipped, setLogSkipped, logEffort, setLogEffort, logEx, logFormRef, logFullRange, logGoodForm, logOverride, logSets, logWeek, newExName, openLogForm, p, prevComment, renderThread, saveData, saveLog, selectedEx, sessionFbLoading, sessionFeedback, sessionGuideLoading, setActiveTab, setAddExConfirm, setAddExLoading, setAddExOpen, setAddExSearch, setCoolDownOpen, setCustomExercises, setDayView, setDecisionsExpanded, setEditExercise, setEditPrev, setExInfoOpen, setExerciseDay, setFbExpanded, setFormMsg, setLogComment, setLogEx, setLogFullRange, setLogGoodForm, setLogOverride, setLogSets, setLogWeek, setNewExName, setNewSectionName, setSelectedEx, setSessionFbLoading, setSessionFeedback, setSessionGuideLoading, setShowNewExForm, setShowNewSection, setStoppedExOpen, setWarmUpOpen, stoppedExOpen, updateSessionFb, userMood, warmUpOpen, weekLabel , logNeedChoice, setLogNeedChoice, saveChatEntry}} /></React.Suspense></ErrorBoundary>}

        {/* MEDS */}

        {/* MEALS */}
        {section === "meals" && <ErrorBoundary name="Eating"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><EatingSection ctx={{ mealLoading, setFactorNow, patchChildrenNow, saveData, accent, accentBorder, accentBtnBorder, accentBtnLight, accentLight, accentMid, activeTab, addingCategory, addingNew, addingSlotDay, addingSlotKey, addingSource, baseStart, bulkReviewItems, calcRAG, cameraPreview, copyDayOpen, copyDayTargets, copyWeekOpen, copyWeekTargets, customBreakfasts, customDesserts, customDrinks, customLunches, customMeals, customSnacks, data, defScopes, eatDay, eatDayEyeOpen, eatFbExpanded, eatFbLoading, eatFbResults, eatFbHistory, eatWeekEyeOpen, editDraft, editingItem, formMsg, generateEatFeedback, generateWeekEatFeedback, generating, helpEatCat, helpEatLoading, helpEatResult, helpEatText, isJC, manageListsOpen, mealDefaults, mealTracking, meals, newItemLoading, newItemName, offLoading, offResults, openAddForm, p, pastWeeksMeals, portionLoading, portionOverrides, portionPlanned, portionResult, portionSlot, quickPrepMins, ragRecalcLoading, ragRecalcMsg, recalculateAllRag, renderThread, reviewCategories, reviewSideType, saveMeals, setChildAt, weekChildren, childItemsList, searchOFF, setAddingCategory, setAddingNew, setAddingSlotDay, setAddingSlotKey, setBulkReviewItems, setCameraPreview, setCopyDayOpen, setCopyDayTargets, setCopyWeekOpen, setCopyWeekTargets, setCustomBreakfasts, setCustomDesserts, setCustomDrinks, setCustomLunches, setCustomMeals, setCustomSnacks, setDefScopes, setEatDay, setEatDayChartOpen, setEatDayEyeOpen, setEatFbExpanded, setEatWeekEyeOpen, setEditDraft, setEditingItem, setFormMsg, setGenerating, setHelpEatCat, setHelpEatLoading, setHelpEatResult, setHelpEatText, setManageListsOpen, setMealDefaults, setMealTracking, setMeals, setNewItemLoading, setNewItemName, setOffResults, setOffSearchTerm, setPortionLoading, setPortionOverrides, setPortionPlanned, setPortionResult, setPortionSlot, setQuickPrepMins, setRagRecalcMsg, setReviewCategories, setReviewSideType, setSaving, setWeekOff, updateEatDayFb, updateEatWeekFb, weekLabel, weekOff, weekStart }} /></React.Suspense></ErrorBoundary>}

        {section === "shop" && (<ErrorBoundary name="Shop"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><ShopSection ctx={{ accentBorder, accentBtnBorder, accentBtnLight, accentLight, activeTab, customBreakfasts, customDesserts, customDrinks, customLunches, customMeals, customSnacks, data, editHealthText, editingHealthLog, foodCheckerCategory, foodCheckerLoading, foodCheckerPreview, foodCheckerText, generatedShop, planned, setCustomBreakfasts, setCustomLunches, setCustomMeals, setCustomSnacks, setEditHealthText, setEditingHealthLog, setFoodCheckerCategory, setFoodCheckerLoading, setFoodCheckerPreview, setFoodCheckerText, setFormMsg, setGeneratedShop, setShopDefaults, setShopLoading, setSupermarket, setWeekOff, shopDefaults, shopList, shopLoading, supermarket, weekLabel, weekStart }} /></React.Suspense></ErrorBoundary>)}

        {/* TARGETS */}
        {/* ADMIN */}
        
        {/* HEALTH */}
        {section === "bloods" && <ErrorBoundary name="Health"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><HealthSection ctx={{ accent, accentBorder, accentBtnBorder, accentBtnLight, accentLight, accentMid, activeTab, bloodInputs, customBloodTests, customMedNames, data, editHealthText, editMedIdx, editingHealthLog, getCrossSectionCtx, getOnboardingCtx, healthComment, healthFb, healthFbAll, healthFbExpanded, healthFbLoading, healthView, isJC, medInputs, p, saveData, setBloodInputs, setCustomMedNames, setEditHealthText, setEditMedIdx, setEditingHealthLog, setFormMsg, setHealthComment, setHealthFb, setHealthFbExpanded, setHealthFbLoading, setHealthView, setMedInputs, setShowBloodForm, setShowBloodResults, setShowMedForm, setVitalsInput, setWeekOff, showBloodForm, showBloodResults, showMedForm, userMood, vitalsInput, weekLabel }} /></React.Suspense></ErrorBoundary>}

{section === "admin" && (<ErrorBoundary name="Settings"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><SettingsSection ctx={{ data, saveData, accentBtnLight, activeTab, companionEnergy, customMeasTypes, debugLog, debugMode, isAdmin, isJC, measInputs, setCustomMeasTypes, setDebugLog, setDebugMode, setFormMsg, setMeasInputs, setUserColour, userColour , setSection}} /></React.Suspense></ErrorBoundary>)}

{section === "data" && isAdmin && (<ErrorBoundary name="Data"><React.Suspense fallback={<div data-testid="section-loading" style={{ minHeight: 200 }} />}><DataSection ctx={{ accent, accentBorder, accentLight, data, dataExpandEx, saveData, setDataExpandEx, setFormMsg, setSection }} /></React.Suspense></ErrorBoundary>)}

      </div>

      {/* Feedback Button and Form */}
      <ErrorBoundary name="FeedbackForm"><FeedbackForm ctx={{ activeTab, section, feedbackOpen, feedbackSending, feedbackSent, feedbackText, feedbackType, setFeedbackOpen, setFeedbackSending, setFeedbackSent, setFeedbackText, setFeedbackType }} /></ErrorBoundary>

      {/* Legal links row */}
      <div style={{ display: "flex", justifyContent: "center", gap: 16, padding: "6px 16px 2px" }}>
        <Button variant="keep" keep="link" onClick={function(){ setShowPrivacy(true); }} style={{ background: "none", border: "none", fontSize: 9, color: "#475569", cursor: "pointer", textDecoration: "underline", padding: 0 }}>Privacy Policy</Button>
      </div>

      <div style={{ borderTop: "1px solid #e2e8f0", marginTop: 8, padding: "12px 16px 4px", textAlign: "center" }}>
        <div style={{ fontSize: 10, color: "#475569" }}>Lifecare Companion™ · Created by Companion Apps Studio™</div>
        <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>© Jan-Christian Zaluski 2026</div></div>

      {/* Privacy Policy overlay */}
      {consentActive() ? (showPrivacy && <LegalViewer which="privacy" onClose={function() { setShowPrivacy(false); }} />) /* v2.16.7 P8: pilot Privacy Notice replaces the old policy */
        : <ErrorBoundary name="PrivacyPolicy"><PrivacyPolicy ctx={{ accent, setShowPrivacy, showPrivacy }} /></ErrorBoundary>}
      {data && consentRec !== undefined && needsConsent(consentRec) && <ConsentScreen person={activeTab} name={personName(data, activeTab)} current={consentRec} onDone={function(c) { window._lcConsent = c; setConsentRec(c); auditLog("consent", activeTab, "pilot legal docs + choices"); }} />}
      {data && data[activeTab] && !(consentRec !== undefined && needsConsent(consentRec)) && (goalSetupOpen || (!setupComplete(data[activeTab]) && !goalLater[activeTab] && !goalHold[activeTab] && !window._lcLookAround)) && <GoalSetup key={activeTab} data={data} who={activeTab} name={personName(data, activeTab)} saveData={saveData} editing={goalSetupOpen && setupComplete(data[activeTab])} onDone={function() { setGoalSetupOpen(false); setFormMsg("✓ Goal saved"); setTimeout(function() { setFormMsg(""); }, 3000); }} onLater={function() { setGoalSetupOpen(false); setGoalLater(function(q) { var o = Object.assign({}, q); o[activeTab] = true; return o; }); }} laterLabel={goalSetupOpen && setupComplete(data[activeTab]) ? "Cancel" : "Later"} />}
      <div style={{ textAlign: "center", fontSize: 9, color: "#475569", paddingBottom: 12 }}>{APP_VERSION}
      </div>

      {/* Floating Ask a Question button */}
      
      {!qaOpen && !helpOpen && <Button variant="ai" data-lc-bubble="true" onClick={() => setQaOpen(true)} style={{ transition: "transform 0.2s", position: "fixed", bottom: "calc(12px + env(safe-area-inset-bottom))", right: "calc(12px + env(safe-area-inset-right))", width: 52, height: 52, borderRadius: "50%", background: GRAD_PRIMARY, color: "#fff", border: "none", boxShadow: "0 4px 14px rgba(30,58,95,0.4)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} title="Chat with your Companion" aria-label="Chat with your Companion"><svg aria-hidden="true" focusable="false" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.7-.8L3 21l1.9-5.1A8.3 8.3 0 0 1 3.5 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/><circle cx="8.5" cy="11.5" r="0.6" fill="#fff"/><circle cx="12" cy="11.5" r="0.6" fill="#fff"/><circle cx="15.5" cy="11.5" r="0.6" fill="#fff"/></svg></Button>}

      {/* Ask a Question overlay panel */}
      <ErrorBoundary name="HelpPanel"><HelpPanel ctx={{ accentBorder, accentChatUser, activeTab, askHelp, helpHistory, helpLoading, helpMsg, helpOpen, setHelpOpen, setShowHelpHistory, showHelpHistory }} /></ErrorBoundary>
      <ErrorBoundary name="ChatPanel"><ChatPanel ctx={{ accentBorder, accentChatUser, activeTab, askQuestion, qaHistory, qaLoading, qaMsg, qaOpen, setQaOpen, setShowQaHistory, showQaHistory, support, setSupport, supportHist, supportShot, setSupportShot }} /></ErrorBoundary>

      {/* Global review overlay — for day view add forms when manage lists is closed */}
      <ErrorBoundary name="ReviewItemOverlay"><ReviewItemOverlay ctx={{ accentBtnBorder, accentBtnLight, cameraPreview, formMsg, manageListsOpen, reviewCategories, reviewSideType, section, setAddingSlotDay, setAddingSlotKey, setCameraPreview, setFormMsg, setReviewCategories, setReviewSideType }} /></ErrorBoundary>

    </div>
  );
}

export default Dashboard;
