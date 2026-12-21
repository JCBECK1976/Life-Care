// v2.150.2 (night item 4, Play P1): the Android release build is shrunk with R8 (DEX was 16.15 MB, over Play's 10 MB line),
// and every native plugin keeps its classes so the Capacitor bridge still finds them by name.
// Static checks on the Gradle files — no Android build in the gate.
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("release build: R8 minify + resource shrinking on, with the optimize defaults and our rules file", () => {
  const g = read("android/app/build.gradle");
  const release = g.slice(g.indexOf("release {"), g.indexOf("}", g.indexOf("release {")));
  expect(release).toMatch(/minifyEnabled\s+true/);
  expect(release).toMatch(/shrinkResources\s+true/);
  expect(release).toContain("proguard-android-optimize.txt");
  expect(release).toContain("proguard-rules.pro");
});

test("every Capacitor plugin in capacitor.settings.gradle has a keep rule for its package", () => {
  const rules = read("android/app/proguard-rules.pro");
  const keeps = [...rules.matchAll(/-keep\s+class\s+([\w.]+)\.\*\*/g)].map((m) => m[1]);
  expect(keeps).toContain("com.getcapacitor"); // the bridge itself
  const dirs = [...read("android/capacitor.settings.gradle").matchAll(/new File\('\.\.\/(node_modules\/[^']+)'\)/g)].map((m) => m[1]);
  expect(dirs.length).toBeGreaterThan(5);
  for (const d of dirs) {
    if (d.endsWith("@capacitor/android/capacitor")) continue; // the bridge: covered by com.getcapacitor
    const f = ["build.gradle", "build.gradle.kts"].map((n) => path.join(root, d, n)).find((p) => fs.existsSync(p));
    const ns = fs.readFileSync(f, "utf8").match(/namespace\s*=?\s*["']([\w.]+)["']/)[1];
    expect(keeps.some((k) => ns === k || ns.startsWith(k + ".")), d + " (" + ns + ") has no -keep rule").toBe(true);
  }
});
