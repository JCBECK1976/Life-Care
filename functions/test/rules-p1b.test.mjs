// P1b (Architect 24 Dec 21:30): database rules with NO account ID. The household data (data/, data_build/) is open only
// to the account with platform/protected/<uid> = true. Nobody can write platform/admins or platform/protected from the
// app; each account can read only its own entry. The admin can do what it could before (go-live switches) and no more.
// Both rules files are tested: database.rules.json (live) and database.rules.next.json (ships with the functions).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { token, asOwner, asUser, DBH } from "./helpers.mjs";

async function load(ns, file) {
  const rules = fs.readFileSync(new URL("../../" + file, import.meta.url), "utf8");
  const r = await fetch(`${DBH}/.settings/rules.json?ns=${ns}`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: rules });
  if (!r.ok) throw new Error("rules load failed " + r.status + " " + await r.text());
}

for (const file of ["database.rules.json", "database.rules.next.json"]) {
  test("P1b rules (" + file + "): household data needs the protected flag; flags can't be written or read by others; admin unchanged", async () => {
    const ns = "lc-p1b-" + file.replace(/\W/g, "");
    await load(ns, file);
    const hh = await token("p1bhouse"), adm = await token("p1badmin"), other = await token("p1bother");
    await asOwner(ns, "", "PUT", {
      data: { "dashboard:data": "{\"x\":1}" }, data_build: { k: "v" },
      platform: { protected: { [hh.uid]: true }, admins: { [hh.uid]: true, [adm.uid]: true }, publicFlags: { useSteps: false } },
    });
    const code = async (r) => (await r).status;
    // household account: reads and writes its data (both paths)
    assert.equal(await code(asUser(ns, hh, "data")), 200);
    assert.equal(await code(asUser(ns, hh, "data/k", "PUT", "v")), 200);
    assert.equal(await code(asUser(ns, hh, "data_build")), 200);
    // an admin WITHOUT the protected flag: no household data (as before: only the household account could read it)
    assert.equal(await code(asUser(ns, adm, "data")), 401);
    assert.equal(await code(asUser(ns, adm, "data/k", "PUT", "x")), 401);
    // …but still flips the go-live switches (as before)
    assert.equal(await code(asUser(ns, adm, "platform/publicFlags/useSteps", "PUT", true)), 200);
    // an ordinary account: no data, no switches
    assert.equal(await code(asUser(ns, other, "data")), 401);
    assert.equal(await code(asUser(ns, other, "data_build")), 401);
    assert.equal(await code(asUser(ns, other, "platform/publicFlags/useSteps", "PUT", false)), 401);
    // flags: nobody can write them from the app — not the household, not an admin, not an ordinary account
    for (const t of [hh, adm, other]) {
      assert.equal(await code(asUser(ns, t, "platform/protected/" + t.uid, "PUT", true)), 401, "protected write");
      assert.equal(await code(asUser(ns, t, "platform/admins/" + t.uid, "PUT", true)), 401, "admins write");
      assert.equal(await code(asUser(ns, t, "platform/protected", "PUT", {})), 401);
    }
    assert.equal(await code(asUser(ns, other, "platform/protected/" + hh.uid, "DELETE")), 401);
    // reads: only your own entry; never the list, never someone else's
    assert.equal(await code(asUser(ns, other, "platform/protected")), 401);
    assert.equal(await code(asUser(ns, other, "platform/admins")), 401);
    assert.equal(await code(asUser(ns, other, "platform/protected/" + hh.uid)), 401);
    assert.equal(await code(asUser(ns, other, "platform/admins/" + adm.uid)), 401);
    assert.equal(await (await asUser(ns, other, "platform/protected/" + other.uid)).json(), null);   // own entry: readable (absent)
    assert.equal(await (await asUser(ns, hh, "platform/protected/" + hh.uid)).json(), true);
    // a flag that isn't exactly true opens nothing
    await asOwner(ns, "platform/protected/" + other.uid, "PUT", "true");
    assert.equal(await code(asUser(ns, other, "data")), 401);
    // removing the household flag closes the data (fail closed)
    await asOwner(ns, "platform/protected/" + hh.uid, "DELETE");
    assert.equal(await code(asUser(ns, hh, "data")), 401);
    await asOwner(ns, "", "DELETE");
  });
}
