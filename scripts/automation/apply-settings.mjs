#!/usr/bin/env node
// SEC-REPO P6: make the NEW repo's settings match scripts/automation/repo-settings.json (cutover step 7). Idempotent:
// it reads first and only writes what differs, so a second run changes nothing. Never touches secrets (P5 does that).
//   GH_TOKEN=<token with Administration, Environments, Pages: write> node scripts/automation/apply-settings.mjs OWNER/REPO [--dry-run]
import { readFileSync } from "node:fs";

export async function applySettings({ repo, want, token, fetchImpl = fetch, dryRun = false, log = console.log }) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo || "")) throw new Error("repo must be owner/name");
  const H = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  const done = [];
  const call = async (method, path, body, okMissing) => {
    if (method !== "GET" && dryRun) { done.push("would " + method + " " + path); return null; }
    const r = await fetchImpl("https://api.github.com" + path, { method, headers: body ? { ...H, "Content-Type": "application/json" } : H, body: body ? JSON.stringify(body) : undefined });
    if (okMissing && r.status === 404) return null;
    if (!r.ok) throw new Error(method + " " + path + " → HTTP " + r.status);
    if (method !== "GET") done.push(method + " " + path);
    return r.status === 204 ? {} : r.json();
  };
  const R = "/repos/" + repo;
  const cur = await call("GET", R);
  const patch = {}; for (const [k, v] of Object.entries(want.repo || {})) if (cur[k] !== v) patch[k] = v;
  if (want.default_branch && cur.default_branch !== want.default_branch) patch.default_branch = want.default_branch;
  if (Object.keys(patch).length) await call("PATCH", R, patch);

  for (const e of want.environments || []) {
    const ids = []; for (const u of e.reviewers || []) ids.push({ type: "User", id: (await call("GET", "/users/" + encodeURIComponent(u))).id });
    const have = await call("GET", R + "/environments/" + encodeURIComponent(e.name), null, true);
    const haveIds = ((have && have.protection_rules) || []).flatMap((p) => (p.reviewers || []).map((v) => v.reviewer && v.reviewer.id)).sort();
    const custom = !!(have && have.deployment_branch_policy && have.deployment_branch_policy.custom_branch_policies);
    if (!have || JSON.stringify(haveIds) !== JSON.stringify(ids.map((i) => i.id).sort()) || !custom)
      await call("PUT", R + "/environments/" + encodeURIComponent(e.name), { reviewers: ids, deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } });
    const pol = (await call("GET", R + "/environments/" + encodeURIComponent(e.name) + "/deployment-branch-policies", null, true)) || { branch_policies: [] };
    const haveB = (pol.branch_policies || []).map((p) => p.name);
    for (const b of e.branches || []) if (haveB.indexOf(b) < 0) await call("POST", R + "/environments/" + encodeURIComponent(e.name) + "/deployment-branch-policies", { name: b, type: "branch" });
  }

  if (want.pages) {
    const p = await call("GET", R + "/pages", null, true);
    if (!p) await call("POST", R + "/pages", { build_type: want.pages.build_type });
    else if (p.build_type !== want.pages.build_type) await call("PUT", R + "/pages", { build_type: want.pages.build_type });
  }
  if (want.actions) {
    const a = await call("GET", R + "/actions/permissions");
    if (a.enabled !== want.actions.enabled || a.allowed_actions !== want.actions.allowed_actions) await call("PUT", R + "/actions/permissions", { enabled: want.actions.enabled, allowed_actions: want.actions.allowed_actions });
    const w = await call("GET", R + "/actions/permissions/workflow");
    if (w.default_workflow_permissions !== want.actions.default_workflow_permissions || w.can_approve_pull_request_reviews !== want.actions.can_approve_pull_request_reviews)
      await call("PUT", R + "/actions/permissions/workflow", { default_workflow_permissions: want.actions.default_workflow_permissions, can_approve_pull_request_reviews: want.actions.can_approve_pull_request_reviews });
  }
  if (want.security && want.security.vulnerability_alerts) { if (!(await call("GET", R + "/vulnerability-alerts", null, true))) await call("PUT", R + "/vulnerability-alerts"); }
  if (want.security && want.security.automated_security_fixes) { const f = await call("GET", R + "/automated-security-fixes", null, true); if (!f || !f.enabled) await call("PUT", R + "/automated-security-fixes"); }
  const labels = ((await call("GET", R + "/labels?per_page=100")) || []).map((l) => l.name);
  for (const l of want.labels || []) if (labels.indexOf(l) < 0) await call("POST", R + "/labels", { name: l });

  log((dryRun ? "dry run, " : "") + (done.length ? done.length + " change(s):\n  " + done.join("\n  ") : "no changes: the repo already matches"));
  if (typeof want.branch_protection === "string") log("check by hand: branch protection (" + want.branch_protection + ")");
  return done;
}

if (import.meta.url === "file://" + process.argv[1]) {
  const want = JSON.parse(readFileSync(new URL("./repo-settings.json", import.meta.url), "utf8"));
  applySettings({ repo: process.argv[2], want, token: process.env.GH_TOKEN, dryRun: process.argv.includes("--dry-run") })
    .catch((e) => { console.error("RED: " + e.message); process.exit(1); });
}
