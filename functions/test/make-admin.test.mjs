// v2.129.0 make-admin, RETIRED by P1b: the script refuses, reads and writes nothing, and holds no account ID.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { asOwner, DBH } from "./helpers.mjs";

const NS = "lc-make-admin";
const SCRIPT = new URL("../../scripts/make-admin.mjs", import.meta.url).pathname;
const env = { ...process.env, FIREBASE_DATABASE_EMULATOR_HOST: DBH.replace("http://", ""), LC_DB_URL: DBH + "?ns=" + NS };

test("make-admin (retired by P1b): exits with the notice, writes nothing, holds no 28-character ID", async () => {
  await asOwner(NS, "", "PUT", { data: { keep: "x" } });
  assert.throws(() => execFileSync(process.execPath, [SCRIPT], { env, encoding: "utf8", stdio: "pipe" }), /make-admin is retired \(P1b\)/);
  assert.deepEqual(await (await asOwner(NS, "")).json(), { data: { keep: "x" } });
  assert.ok(!/[A-Za-z0-9]{28}/.test(readFileSync(SCRIPT, "utf8").replace(/[a-z-]{28,}/gi, "")));
  await asOwner(NS, "", "DELETE");
});
