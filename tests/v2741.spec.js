import { test, expect } from "@playwright/test";
import { scrub, counts, flags, refusal, replacer } from "../scripts/make-lookaround.mjs";
import { makeFixture } from "../scripts/make-fixture.mjs";

// v2.83.0 (F9, JC 1 Dec, Architect 23:45) — replaces the v2.74.1 whitelist test: the demo keeps EVERYTHING REAL EXCEPT
// PERSONAL IDENTIFIERS. Synthetic data with planted health data, free text and identifiers.
function planted() {
  const f = makeFixture(), d = JSON.parse(f["dashboard:data"]), p = d.jc;
  p.meds = [{ name: "Levothyroxine", dose: "50mcg", note: "JC takes it before breakfast" }]; p.bloods = [{ date: "2026-11-01", tests: { tsh: 2.1 } }];
  p.vitals = [{ bp: "120/80" }]; p.hrt = [{ name: "Testogel", dose: "1 pump" }]; p.healthNotes = "Becks says JC sleeps better since October";
  p.profile = { ...p.profile, dob: "1970-01-01", email: "someone@example.com", uid: "uid-123", notes: "Lives in Plantedtown with Rebecca and Kiddo" };
  p.attachments = [{ name: "scan.jpg", data: "data:image/jpeg;base64,AAAA" }];
  const ex = Object.values(p.exercises).flat()[0]; ex.prog[0].note = "Felt good, Becks came along";
  f["dashboard:data"] = JSON.stringify(d);
  f["comment:jc:" + ex.name + ":3"] = "JC: knee fine after the walk with Kiddo";
  f["eat_children:jc:2026-11-29"] = JSON.stringify({ v: 1, children: { c_1: { parentId: "b_0", date: "2026-11-30", slot: "b", notes: "at Plantedtown cafe", snapshot: { name: "Porridge with honey", kcal: 300 }, nutrition: { kcal: 300 } } } });
  f["eat_children:becks:2026-11-29"] = JSON.stringify({ v: 1, children: {} });
  f.security_signedOutAt = "123"; f.feedback_results = JSON.stringify({ jc: { text: "JC did well" }, becks: { text: "hers" } });
  return { f, ex };
}

test("keeps My Health (incl. HRT as recorded), history and free text; drops Becks, identifiers, DOB, photos and the API key", () => {
  const { f, ex } = planted();
  const { out, dropped } = scrub(f, [{ find: "Kiddo", with: "my son" }, { find: "Plantedtown", with: "town" }]), all = JSON.stringify(out), c = counts(out);
  const p = JSON.parse(out["dashboard:data"]).jc;
  expect(c.people).toBe(1); expect(refusal(c)).toBe("");
  expect(p.meds[0].name).toBe("Levothyroxine"); expect(p.hrt[0].name).toBe("Testogel"); expect(p.bloods[0].tests.tsh).toBe(2.1); expect(p.vitals[0].bp).toBe("120/80");
  expect(p.meds[0].note).toBe("Alex takes it before breakfast");
  expect(p.healthNotes).toBe("partner says Alex sleeps better since October");
  expect(p.profile.notes).toBe("Lives in town with partner and my son"); expect(p.profile.name).toBe("Alex");
  expect(out["comment:jc:" + ex.name + ":3"]).toBe("Alex: knee fine after the walk with my son");
  expect(JSON.parse(out["eat_children:jc:2026-11-29"]).children.c_1.snapshot.name).toBe("Porridge with honey");   // real food names stay
  expect(JSON.parse(out.feedback_results)).toEqual({ jc: { text: "Alex did well" } });
  expect(all).not.toMatch(/1970-01-01|someone@example\.com|uid-123|data:image|Becks|Rebecca|Kiddo|Plantedtown|sk-ant/);
  expect(Object.keys(out).some((k) => /becks|security|anthropic_api_key/i.test(k))).toBe(false);
  expect(dropped).toEqual(expect.arrayContaining(["anthropic_api_key", "eat_children:*"]));
});

test("capitalised words left mid-sentence are flagged for review (with no private list, the names show up)", () => {
  const { f } = planted();
  const words = flags(scrub(f).out).map((w) => w.word);
  expect(words).toEqual(expect.arrayContaining(["Kiddo", "Plantedtown"]));
  expect(words).not.toContain("Alex"); expect(words).not.toContain("October");
});

test("refuses a snapshot with an email, an API key, a partner name or two people", () => {
  const ok = { people: 1, emails: 0, apiKeys: 0, partnerNames: 0, photos: 0 };
  expect(refusal(ok)).toBe("");
  expect(refusal({ ...ok, people: 2 })).toMatch(/one person/); expect(refusal({ ...ok, emails: 1 })).toMatch(/email/);
  expect(refusal({ ...ok, partnerNames: 1 })).toMatch(/partner/); expect(refusal({ ...ok, photos: 1 })).toMatch(/photo/);
  expect(replacer([])("JC and Jan-Christian Zaluski met Becks")).toBe("Alex and Alex met partner");
  expect(replacer([])("jc-test stays")).toBe("jc-test stays");   // only whole words, JC is case-sensitive
});
