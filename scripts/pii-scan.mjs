#!/usr/bin/env node
// SEC-REPO P2 (Architect 24 Dec; brief in the vault): the personal-data gate. Runs on every PR and push to build, beta
// and main (.github/workflows/pii-gate.yml) next to gitleaks, and blocks on any hit. Reports MASKED hits only
// (file + line + pattern, never the value).
//
//   node scripts/pii-scan.mjs                 scan the files git tracks in this checkout
//   node scripts/pii-scan.mjs --ref origin/x  scan the tree of a git ref (no checkout needed)
//   node scripts/pii-scan.mjs --strict        also fail on the known items still to fix (P4 snapshot uses this)
//
// Patterns: email addresses (except the allow-list below), UK mobile and landline numbers, UK postcodes, a date of birth
// with a value, a medicine name next to a dose, private IP addresses, and the household's account IDs. Those IDs are
// matched by SHA-256 hash (scripts/pii-hashes.json), so the value itself is never in this repo.
// Synthetic test data lives under tests/ and functions/test/ and the synthetic fixtures; the date-of-birth and
// medicine patterns skip those paths, and everything else (emails, phones, IDs) is still checked there.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";

const ALLOWED_EMAIL = [
  /@example\.(com|org|net)$/i, /@[a-z0-9.-]+\.example$/i, /@[a-z0-9.-]+\.test$/i, /@x\.iam\.gserviceaccount\.com$/i,
  /@users\.noreply\.github\.com$/i, /^noreply@/i, /^no-reply@/i, /@anthropic\.com$/i, /^jo@samaritans\.org$/i,
  /^git@github\.com$/i, /^github-actions(\[bot\])?@/i, /@z\.co$/i, /@[a-z0-9-]+\.iam\.gserviceaccount\.com$/i,
  /@developer\.gserviceaccount\.com$/i, /@lc\.test$/i, /@system\.gserviceaccount\.com$/i,
];
// Files that are never scanned: lockfiles (package authors' emails) and binary/media.
const SKIP_FILE = [/(^|\/)package-lock\.json$/, /\.(png|jpe?g|webp|gif|ico|pdf|woff2?|ttf|otf|aab|apk|jar|keystore|mp4|zip)$/i];
const SYNTHETIC = [/^tests\//, /^functions\/test\//, /^functions\/src\/fixture\.js$/, /^scripts\/make-fixture\.mjs$/, /^scripts\/make-lookaround\.mjs$/, /^src\/data\/lookAround\.json$/];
const MEDS = "atorvastatin|simvastatin|rosuvastatin|pravastatin|levothyroxine|metformin|amlodipine|ramipril|lisinopril|losartan|bisoprolol|omeprazole|lansoprazole|sertraline|citalopram|fluoxetine|mirtazapine|amitriptyline|gabapentin|pregabalin|warfarin|apixaban|rivaroxaban|insulin|prednisolone|salbutamol|estradiol|oestrogel|progesterone|utrogestan|testosterone|tamoxifen|letrozole";

export const PATTERNS = [
  { id: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, ok: (v) => ALLOWED_EMAIL.some((r) => r.test(v)) || /\.(png|jpe?g|webp|svg|gif)$/i.test(v) || /^[^@]+@\d/.test(v) },
  { id: "uk-mobile", re: /(?<![\d.])(?:\+44\s?7\d{3}|07\d{3})\s?\d{3}\s?\d{3}(?![\d])/g },
  { id: "uk-landline", re: /(?<![\d.])(?:\+44\s?|0)(?:1\d{2,3}|2\d)\s?\d{3,4}\s?\d{4}(?![\d])/g },
  { id: "uk-postcode", re: /\b(?:[A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?)\s\d[ABD-HJLNP-UW-Z]{2}\b/g },
  { id: "dob-value", re: /\b(?:dob|date ?of ?birth|birth ?date)\b["']?\s*[:=]\s*["']?(?:19|20)\d\d[-/]\d\d[-/]\d\d/gi, synthOk: true },
  { id: "medicine-dose", re: new RegExp("\\b(?:" + MEDS + ")\\b[^\\n]{0,24}?\\b\\d+(?:\\.\\d+)?\\s?(?:mg|mcg|µg|units?)\\b", "gi"), synthOk: true },
  { id: "private-ip", re: /\b(?:192\.168|10\.(?:\d{1,3})|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/g, ok: (v) => /^10\.0\.2\.2$/.test(v) },
  { id: "household-id", re: /\b[A-Za-z0-9]{28}\b/g, hashed: true },
];

const HASHES = (() => { try { return JSON.parse(readFileSync(new URL("./pii-hashes.json", import.meta.url), "utf8")); } catch (e) { return { ids: [] }; } })();
const KNOWN = (() => { try { return JSON.parse(readFileSync(new URL("./pii-known.json", import.meta.url), "utf8")).items || []; } catch (e) { return []; } })();
const sha = (s) => createHash("sha256").update(s).digest("hex");

/** All hits in one file's text: [{ file, line, id }] — never the value. */
export function scanText(file, text) {
  if (SKIP_FILE.some((r) => r.test(file))) return [];
  if (text.indexOf("\u0000") >= 0 && text.indexOf("\u0000") < 8000) return [];
  const synth = SYNTHETIC.some((r) => r.test(file));
  const out = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.length > 4000) continue;                          // minified bundles: not source
    for (const p of PATTERNS) {
      if (p.synthOk && synth) continue;
      p.re.lastIndex = 0;
      for (const m of l.matchAll(p.re)) {
        const v = m[0];
        if (p.ok && p.ok(v)) continue;
        if (p.hashed && HASHES.ids.indexOf(sha(v)) < 0) continue;
        out.push({ file, line: i + 1, id: p.id });
      }
    }
  }
  return out;
}

function filesOf(ref) {
  if (!ref) return execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean).map((f) => ({ f, text: () => (existsSync(f) ? readFileSync(f, "utf8") : "") }));
  return execFileSync("git", ["ls-tree", "-r", "-z", "--name-only", ref], { encoding: "utf8" }).split("\0").filter(Boolean)
    .map((f) => ({ f, text: () => execFileSync("git", ["show", ref + ":" + f], { encoding: "utf8", maxBuffer: 64 << 20 }) }));
}
const isKnown = (h) => KNOWN.some((k) => k.file === h.file && k.id === h.id);

if (import.meta.url === "file://" + process.argv[1]) {
  const a = process.argv.slice(2);
  const ref = a.indexOf("--ref") >= 0 ? a[a.indexOf("--ref") + 1] : null;
  const strict = a.indexOf("--strict") >= 0;
  const hits = [];
  for (const { f, text } of filesOf(ref)) { if (SKIP_FILE.some((r) => r.test(f))) continue; let t; try { t = text(); } catch (e) { continue; } hits.push(...scanText(f, t)); }
  const fresh = hits.filter((h) => !isKnown(h)), known = hits.filter(isKnown);
  for (const h of fresh) console.log("HIT   " + h.file + ":" + h.line + "  " + h.id);
  for (const h of known) console.log("KNOWN " + h.file + ":" + h.line + "  " + h.id + "  (listed in scripts/pii-known.json: still to fix)");
  const bad = fresh.length + (strict ? known.length : 0);
  console.log((bad ? "RED" : "ok") + ": personal-data scan of " + (ref || "the checkout") + ": " + fresh.length + " new, " + known.length + " known" + (strict ? " (strict)" : ""));
  process.exit(bad ? 1 : 0);
}
