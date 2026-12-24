#!/usr/bin/env node
// SEC-REPO P3: read-only settings inventory of a GitHub repo, through `gh api` (REST). NAMES ONLY: never a secret value,
// a variable value, a webhook URL or a key. Anything the token can't read is listed under "unreadable" with the HTTP
// status, so the Architect knows what to check by hand.   Usage: node scripts/automation/repo-inventory.mjs OWNER/REPO > out.json
import { execFileSync } from "node:child_process";

const repo = process.argv[2];
if (!/^[\w.-]+\/[\w.-]+$/.test(repo || "")) { console.error("usage: repo-inventory.mjs OWNER/REPO"); process.exit(2); }
const unreadable = [];
export function api(path, run = defaultRun) {
  try { return JSON.parse(run(path) || "null"); }
  catch (e) { unreadable.push({ path: path.replace(repo, "{repo}"), status: String((e && e.status) || (e && e.message || "").match(/HTTP (\d+)/)?.[1] || "error") }); return null; }
}
function defaultRun(path) { return execFileSync("gh", ["api", "-H", "Accept: application/vnd.github+json", path, "--paginate", "--slurp"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
const pages = (x) => (Array.isArray(x) ? x.flatMap((p) => (Array.isArray(p) ? p : p && Object.values(p).find(Array.isArray) || [])) : []);
const one = (x) => (Array.isArray(x) ? x[0] : x);
const names = (x, k = "name") => (x === null ? "unknown (unreadable)" : pages(x).map((i) => i[k]).filter(Boolean).sort());

export function inventory() {
  const R = "repos/" + repo;
  const meta = one(api(R)) || {};
  const envsRaw = names(api(R + "/environments")); const envs = Array.isArray(envsRaw) ? envsRaw : [];
  const environments = envs.map((e) => {
    const d = one(api(R + "/environments/" + encodeURIComponent(e))) || {};
    return {
      name: e,
      protection_rules: (d.protection_rules || []).map((r) => ({ type: r.type, reviewers: (r.reviewers || []).map((v) => (v.reviewer && (v.reviewer.login || v.reviewer.name)) || v.type), wait_timer: r.wait_timer })),
      deployment_branch_policy: d.deployment_branch_policy || null,
      secrets: names(api(R + "/environments/" + encodeURIComponent(e) + "/secrets")),
      variables: names(api(R + "/environments/" + encodeURIComponent(e) + "/variables")),
    };
  });
  const branches = names(api(R + "/branches"));
  return {
    repo: { full_name: meta.full_name, visibility: meta.visibility, default_branch: meta.default_branch, has_pages: meta.has_pages, has_issues: meta.has_issues, allow_merge_commit: meta.allow_merge_commit, allow_squash_merge: meta.allow_squash_merge, allow_rebase_merge: meta.allow_rebase_merge, delete_branch_on_merge: meta.delete_branch_on_merge },
    secrets: names(api(R + "/actions/secrets")),
    variables: names(api(R + "/actions/variables")),
    environments: Array.isArray(envsRaw) ? environments : envsRaw,
    branches,
    branch_protection: branches.filter((b) => ["main", "beta", "build"].includes(b)).map((b) => { const raw = api(R + "/branches/" + b + "/protection"); const p = one(raw); return { branch: b, protected: raw === null ? "unknown (unreadable or not protected)" : !!p, keys: p ? Object.keys(p).filter((k) => k !== "url").sort() : [] }; }),
    rulesets: pages(api(R + "/rulesets")).map((r) => ({ name: r.name, target: r.target, enforcement: r.enforcement })),
    pages: (() => { const p = one(api(R + "/pages")); return p ? { build_type: p.build_type, source: p.source || null, https_enforced: p.https_enforced, cname: p.cname || null } : null; })(),
    actions_permissions: one(api(R + "/actions/permissions")),
    workflow_permissions: one(api(R + "/actions/permissions/workflow")),
    workflows: pages(api(R + "/actions/workflows")).map((w) => ({ name: w.name, path: w.path, state: w.state })),
    dependabot_alerts_enabled: (() => { const x = api(R + "/vulnerability-alerts"); return x === null ? "unknown" : true; })(),
    code_scanning_default_setup: (() => { const x = one(api(R + "/code-scanning/default-setup")); return x ? { state: x.state, languages: x.languages } : null; })(),
    webhooks: (() => { const x = api(R + "/hooks"); return x === null ? "unknown (unreadable)" : pages(x).map((h) => ({ id: h.id, events: h.events, active: h.active })); })(),
    deploy_keys: (() => { const x = api(R + "/keys"); return x === null ? "unknown (unreadable)" : pages(x).map((k) => ({ title: k.title, read_only: k.read_only })); })(),
    installations_note: "Installed apps are only listed for the owner (Settings → GitHub Apps); check by hand.",
    labels: names(api(R + "/labels")),
    open_pull_requests: pages(api(R + "/pulls?state=open")).map((p) => ({ number: p.number, title: p.title, head: p.head && p.head.ref, base: p.base && p.base.ref })),
    open_issues: pages(api(R + "/issues?state=open")).filter((i) => !i.pull_request).map((i) => ({ number: i.number, title: i.title })),
    unreadable,
  };
}

if (import.meta.url === "file://" + process.argv[1]) console.log(JSON.stringify(inventory(), null, 2));
