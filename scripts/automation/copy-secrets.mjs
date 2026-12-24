#!/usr/bin/env node
// SEC-REPO P5: copy Actions secrets from THIS (old) repo to the new repo, run only by the "Copy secrets to new repo"
// workflow (JC runs it; the production job needs his approval). Each secret is sealed-box encrypted to the new repo's
// (or environment's) public key and PUT through the GitHub API with MIGRATION_TOKEN. VALUES ARE NEVER PRINTED:
// only names. Ends by listing the secret names now present in the target.
//
// Env: ALL_SECRETS (toJSON(secrets) of the job), TARGET_REPO (owner/name), SCOPE ("repo" or "env:<name>"),
//      MIGRATION_TOKEN, SKIP (comma list of names to leave out, e.g. the repo-level names in the environment job).
export const NEVER_COPY = ["github_token", "GITHUB_TOKEN", "MIGRATION_TOKEN", "ACTIONS_RUNTIME_TOKEN", "ACTIONS_ID_TOKEN_REQUEST_TOKEN"];

export async function copySecrets({ all, targetRepo, scope, token, skip = [], fetchImpl = fetch, sodium, log = console.log }) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(targetRepo || "")) throw new Error("TARGET_REPO must be owner/name");
  if (!token) throw new Error("MIGRATION_TOKEN is not set");
  const env = scope && scope.startsWith("env:") ? scope.slice(4) : null;
  if (scope !== "repo" && !env) throw new Error("SCOPE must be repo or env:<name>");
  const base = "https://api.github.com/repos/" + targetRepo + (env ? "/environments/" + encodeURIComponent(env) : "") + "/actions/secrets";
  const H = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  const call = async (method, url, body) => {
    const r = await fetchImpl(url, { method, headers: body ? { ...H, "Content-Type": "application/json" } : H, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(method + " " + url.replace(/\/secrets\/[^/]+$/, "/secrets/<name>") + " → HTTP " + r.status);
    return r.status === 204 ? null : r.json();
  };
  const names = Object.keys(all || {}).filter((n) => NEVER_COPY.indexOf(n) < 0 && skip.indexOf(n) < 0).sort();
  if (!names.length) { log("No secrets to copy for " + scope + "."); return { copied: [], present: [] }; }
  await sodium.ready;
  const key = await call("GET", base + "/public-key");
  const pk = sodium.from_base64(key.key, sodium.base64_variants.ORIGINAL);
  const copied = [];
  for (const n of names) {
    const sealed = sodium.crypto_box_seal(sodium.from_string(String(all[n])), pk);
    await call("PUT", base + "/" + encodeURIComponent(n), { encrypted_value: sodium.to_base64(sealed, sodium.base64_variants.ORIGINAL), key_id: key.key_id });
    copied.push(n); log("copied " + n);
  }
  const list = await call("GET", base + "?per_page=100");
  const present = (list.secrets || []).map((s) => s.name).sort();
  log("Secrets now in " + targetRepo + " (" + scope + "): " + present.join(", "));
  return { copied, present };
}

if (import.meta.url === "file://" + process.argv[1]) {
  const sodium = (await import("node:module")).createRequire(import.meta.url)("libsodium-wrappers");   // the ESM build of 0.7.16 is broken; use the CommonJS one
  let all; try { all = JSON.parse(process.env.ALL_SECRETS || "{}"); } catch (e) { console.error("ALL_SECRETS is not JSON"); process.exit(1); }
  copySecrets({ all, targetRepo: process.env.TARGET_REPO, scope: process.env.SCOPE, token: process.env.MIGRATION_TOKEN, skip: String(process.env.SKIP || "").split(",").filter(Boolean), sodium })
    .catch((e) => { console.error("RED: " + e.message); process.exit(1); });
}
