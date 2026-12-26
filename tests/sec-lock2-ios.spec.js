import { test, expect } from "@playwright/test";
import fs from "fs";

// SEC-LOCK2 on iPhone (night run 4, wip): the iOS app-lock plugin hides the app-switcher picture like Android does.
// The real proof is the iOS compile check (ios-build.yml) plus JC's phone; this guards the shape of the change.
const SWIFT = "native/lc-app-lock/ios/Sources/LcAppLockPlugin/LcAppLockPlugin.swift";

test("iOS plugin exposes setRecentsPreview with the same contract as Android", () => {
  const s = fs.readFileSync(SWIFT, "utf8");
  expect(s).toMatch(/CAPPluginMethod\(name: "setRecentsPreview"/);
  expect(s).toMatch(/@objc func setRecentsPreview\(_ call: CAPPluginCall\)/);
  expect(s).toMatch(/call\.resolve\(\["applied": true, "hidden": hidden\]\)/);
});

test("the cover goes on as the app goes inactive and comes off when it is back, and only with the lock on", () => {
  const s = fs.readFileSync(SWIFT, "utf8");
  expect(s).toMatch(/willResignActiveNotification/);
  expect(s).toMatch(/didBecomeActiveNotification/);
  expect(s).toMatch(/guard hideRecents else \{ return \}/);
  expect(s).toMatch(/if !hidden \{ self\.removeCover\(\) \}/);
});

test("it is not a screenshot block (no secure text-field trick), matching Android's no-FLAG_SECURE rule", () => {
  const s = fs.readFileSync(SWIFT, "utf8");
  expect(s).not.toMatch(/isSecureTextEntry|userDidTakeScreenshotNotification/);
});
