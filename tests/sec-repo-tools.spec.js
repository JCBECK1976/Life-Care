// SEC-REPO P5 (copy-secrets) and P6 (apply-settings) against a MOCKED GitHub API. Never run against a real repo here.
import { test, expect } from "@playwright/test";
import { createRequire } from "node:module";
import { copySecrets, NEVER_COPY } from "../scripts/automation/copy-secrets.mjs";
import { applySettings } from "../scripts/automation/apply-settings.mjs";
const sodium = createRequire(import.meta.url)("libsodium-wrappers");   // a dependency of firebase-tools; the ESM build of 0.7.16 is broken

/** A tiny fake of the GitHub REST API: routes → handlers; records every call. */
function fakeGitHub(routes) {
  const calls = [];
  const fetchImpl = async (url, opt = {}) => {
    const path = url.replace("https://api.github.com", ""); const method = opt.method || "GET";
    const body = opt.body ? JSON.parse(opt.body) : undefined;
    calls.push({ method, path, body, auth: opt.headers && opt.headers.Authorization });
    for (const [k, h] of Object.entries(routes)) {
      const [m, p] = k.split(" ");
      if (m === method && (p === path || (p.endsWith("*") && path.startsWith(p.slice(0, -1))))) { const r = await h(path, body); return { ok: r.status < 400, status: r.status, json: async () => r.json }; }
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  return { calls, fetchImpl };
}

test("P5: every secret is sealed to the target's key and PUT; values never reach the log; tokens are never copied", async () => {
  await sodium.ready;
  const kp = sodium.crypto_box_keypair();
  const stored = {};
  const gh = fakeGitHub({
    "GET /repos/new/Life-Care/environments/production/actions/secrets/public-key": () => ({ status: 200, json: { key_id: "k1", key: sodium.to_base64(kp.publicKey, sodium.base64_variants.ORIGINAL) } }),
    "PUT /repos/new/Life-Care/environments/production/actions/secrets/*": (p, b) => { stored[decodeURIComponent(p.split("/").pop())] = b; return { status: 201 }; },
    "GET /repos/new/Life-Care/environments/production/actions/secrets?per_page=100": () => ({ status: 200, json: { secrets: Object.keys(stored).map((name) => ({ name })) } }),
  });
  const lines = [];
  const all = { github_token: "ghs_fake", MIGRATION_TOKEN: "mig_fake", PLAY_SERVICE_ACCOUNT_JSON: "synthetic-value-one", REPO_LEVEL: "synthetic-two", FIREBASE_DEPLOY_SERVICE_ACCOUNT: "synthetic-three" };
  const r = await copySecrets({ all, targetRepo: "new/Life-Care", scope: "env:production", token: "t", skip: ["REPO_LEVEL"], fetchImpl: gh.fetchImpl, sodium, log: (l) => lines.push(l) });
  expect(r.copied).toEqual(["FIREBASE_DEPLOY_SERVICE_ACCOUNT", "PLAY_SERVICE_ACCOUNT_JSON"]);
  for (const [n, b] of Object.entries(stored)) {
    expect(b.key_id).toBe("k1");
    const plain = sodium.to_string(sodium.crypto_box_seal_open(sodium.from_base64(b.encrypted_value, sodium.base64_variants.ORIGINAL), kp.publicKey, kp.privateKey));
    expect(plain).toBe(all[n]);
  }
  const log = lines.join("\n");
  for (const v of Object.values(all)) expect(log).not.toContain(v);
  expect(NEVER_COPY).toContain("MIGRATION_TOKEN");
  expect(log).toContain("Secrets now in new/Life-Care (env:production): FIREBASE_DEPLOY_SERVICE_ACCOUNT, PLAY_SERVICE_ACCOUNT_JSON");
});

test("P5: refuses a bad target, a missing token or a bad scope before calling the API", async () => {
  const gh = fakeGitHub({});
  await expect(copySecrets({ all: { A: "x" }, targetRepo: "nope", scope: "repo", token: "t", fetchImpl: gh.fetchImpl, sodium })).rejects.toThrow(/owner\/name/);
  await expect(copySecrets({ all: { A: "x" }, targetRepo: "a/b", scope: "repo", token: "", fetchImpl: gh.fetchImpl, sodium })).rejects.toThrow(/MIGRATION_TOKEN/);
  await expect(copySecrets({ all: { A: "x" }, targetRepo: "a/b", scope: "prod", token: "t", fetchImpl: gh.fetchImpl, sodium })).rejects.toThrow(/SCOPE/);
  expect(gh.calls).toEqual([]);
});

const WANT = {
  repo: { has_issues: true, delete_branch_on_merge: false }, default_branch: "main",
  environments: [{ name: "production", reviewers: ["JCBECK1976"], branches: ["main"] }],
  pages: { build_type: "workflow" },
  actions: { enabled: true, allowed_actions: "all", default_workflow_permissions: "read", can_approve_pull_request_reviews: false },
  security: { vulnerability_alerts: true, automated_security_fixes: true }, labels: ["bug", "dependencies"], branch_protection: "check_by_hand",
};

/** A stateful fake repo, so a second run can prove idempotence. */
function fakeRepo() {
  const s = { repo: { has_issues: false, delete_branch_on_merge: false, default_branch: "master" }, envs: {}, policies: {}, pages: null, actions: { enabled: true, allowed_actions: "selected" }, wf: { default_workflow_permissions: "write", can_approve_pull_request_reviews: true }, va: false, asf: false, labels: ["bug"] };
  return fakeGitHub({
    "GET /repos/new/Life-Care": () => ({ status: 200, json: s.repo }),
    "PATCH /repos/new/Life-Care": (p, b) => { Object.assign(s.repo, b); return { status: 200, json: s.repo }; },
    "GET /users/JCBECK1976": () => ({ status: 200, json: { id: 4242 } }),
    "GET /repos/new/Life-Care/environments/production/deployment-branch-policies": () => (s.envs.production ? { status: 200, json: { branch_policies: (s.policies.production || []).map((name) => ({ name })) } } : { status: 404 }),
    "POST /repos/new/Life-Care/environments/production/deployment-branch-policies": (p, b) => { (s.policies.production = s.policies.production || []).push(b.name); return { status: 200, json: {} }; },
    "GET /repos/new/Life-Care/environments/production": () => (s.envs.production ? { status: 200, json: s.envs.production } : { status: 404 }),
    "PUT /repos/new/Life-Care/environments/production": (p, b) => { s.envs.production = { protection_rules: [{ type: "required_reviewers", reviewers: b.reviewers.map((r) => ({ reviewer: { id: r.id } })) }], deployment_branch_policy: b.deployment_branch_policy }; return { status: 200, json: {} }; },
    "GET /repos/new/Life-Care/pages": () => (s.pages ? { status: 200, json: s.pages } : { status: 404 }),
    "POST /repos/new/Life-Care/pages": (p, b) => { s.pages = b; return { status: 201, json: s.pages }; },
    "GET /repos/new/Life-Care/actions/permissions": () => ({ status: 200, json: s.actions }),
    "PUT /repos/new/Life-Care/actions/permissions": (p, b) => { s.actions = b; return { status: 204 }; },
    "GET /repos/new/Life-Care/actions/permissions/workflow": () => ({ status: 200, json: s.wf }),
    "PUT /repos/new/Life-Care/actions/permissions/workflow": (p, b) => { s.wf = b; return { status: 204 }; },
    "GET /repos/new/Life-Care/vulnerability-alerts": () => (s.va ? { status: 204 } : { status: 404 }),
    "PUT /repos/new/Life-Care/vulnerability-alerts": () => { s.va = true; return { status: 204 }; },
    "GET /repos/new/Life-Care/automated-security-fixes": () => ({ status: 200, json: { enabled: s.asf } }),
    "PUT /repos/new/Life-Care/automated-security-fixes": () => { s.asf = true; return { status: 204 }; },
    "GET /repos/new/Life-Care/labels?per_page=100": () => ({ status: 200, json: s.labels.map((name) => ({ name })) }),
    "POST /repos/new/Life-Care/labels": (p, b) => { s.labels.push(b.name); return { status: 201, json: {} }; },
  });
}

test("P6: makes the repo match the wanted settings, then a second run changes nothing (idempotent)", async () => {
  const gh = fakeRepo();
  const first = await applySettings({ repo: "new/Life-Care", want: WANT, token: "t", fetchImpl: gh.fetchImpl, log: () => {} });
  expect(first).toEqual([
    "PATCH /repos/new/Life-Care",
    "PUT /repos/new/Life-Care/environments/production",
    "POST /repos/new/Life-Care/environments/production/deployment-branch-policies",
    "POST /repos/new/Life-Care/pages",
    "PUT /repos/new/Life-Care/actions/permissions",
    "PUT /repos/new/Life-Care/actions/permissions/workflow",
    "PUT /repos/new/Life-Care/vulnerability-alerts",
    "PUT /repos/new/Life-Care/automated-security-fixes",
    "POST /repos/new/Life-Care/labels",
  ]);
  const env = gh.calls.find((c) => c.method === "PUT" && c.path.endsWith("/environments/production"));
  expect(env.body).toEqual({ reviewers: [{ type: "User", id: 4242 }], deployment_branch_policy: { protected_branches: false, custom_branch_policies: true } });
  const second = await applySettings({ repo: "new/Life-Care", want: WANT, token: "t", fetchImpl: gh.fetchImpl, log: () => {} });
  expect(second).toEqual([]);
});

test("P6: --dry-run reads but never writes", async () => {
  const gh = fakeRepo();
  const planned = await applySettings({ repo: "new/Life-Care", want: WANT, token: "t", fetchImpl: gh.fetchImpl, dryRun: true, log: () => {} });
  expect(planned.length).toBeGreaterThan(0);
  expect(gh.calls.filter((c) => c.method !== "GET")).toEqual([]);
});
