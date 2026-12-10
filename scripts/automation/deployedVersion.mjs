// v2.118.3 (G2, Architect 10 Dec 18:55): the post-deploy smoke test ran while GitHub Pages still served the previous
// version of /build/, so it failed on a version mismatch that cleared a minute later. Read the deployed version with
// caches bypassed, and wait for the expected one (up to 5 minutes) before calling it a failure.

/** The version in the deployed bundle at url ("v2.118.1"), or "?" if it can't be read. fetchText(url) → text. */
export async function readVersion(url, fetchText) {
  var bust = (u) => u + (u.includes("?") ? "&" : "?") + "t=" + Date.now();
  var html = await fetchText(bust(url));
  var js = (html.match(/assets\/index-[\w-]+\.js/) || [])[0];
  if (!js) return "?";
  var src = await fetchText(bust(url + js));
  return (src.match(/"(v\d+\.\d+\.\d+)"/) || [])[1] || "?";
}

/** Re-reads until the version is the expected one or timeoutMs has passed. { version, ok, tries, waitedMs }. */
export async function waitForVersion(url, expected, opts) {
  var o = Object.assign({ timeoutMs: 5 * 60000, everyMs: 15000, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now() }, opts);
  var start = o.now(), tries = 0, version = "?";
  for (;;) {
    tries++;
    try { version = await readVersion(url, o.fetchText); } catch (e) { version = "?"; }
    if (!expected || version === expected) return { version: version, ok: true, tries: tries, waitedMs: o.now() - start };
    if (o.now() - start + o.everyMs > o.timeoutMs) return { version: version, ok: false, tries: tries, waitedMs: o.now() - start };
    await o.sleep(o.everyMs);
  }
}
