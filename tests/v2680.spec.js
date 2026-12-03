import { test, expect } from "@playwright/test";
import { FSA, fsaLevel, claimLevel, levelFor } from "../src/lib/fsa.js";

// v2.68.0 (Architect 30 Nov DECISIONS, C1): FSA number colours — the thresholds at their boundaries.
test("food per 100 g: ≤ low, > low … ≤ high = medium, > high = high (fat, sat fat, sugars, salt)", () => {
  for (const [k, [a, b]] of Object.entries(FSA.food)) {
    expect(fsaLevel(k, a, 100, false)).toBe("low");
    expect(fsaLevel(k, a + 0.01, 100, false)).toBe("medium");
    expect(fsaLevel(k, b, 100, false)).toBe("medium");
    if (b + 0.01 <= FSA.portionHigh[k]) expect(fsaLevel(k, b + 0.01, 100, false)).toBe("high");
  }
  expect(fsaLevel("satFat", 2.5, 50, false)).toBe("medium");     // 5 g per 100 g
  expect(fsaLevel("satFat", 2.6, 50, false)).toBe("high");       // 5.2 g per 100 g
});
test("drinks per 100 ml: half the food fat/sat/sugar values; salt 0.3 / 0.75", () => {
  expect(fsaLevel("sugars", 2.5, 100, true)).toBe("low");
  expect(fsaLevel("sugars", 2.6, 100, true)).toBe("medium");
  expect(fsaLevel("sugars", 11.25, 100, true)).toBe("medium");
  expect(fsaLevel("sugars", 11.3, 100, true)).toBe("high");
  expect(fsaLevel("salt", 0.75, 100, true)).toBe("medium");
  expect(fsaLevel("salt", 0.76, 100, true)).toBe("high");
  expect(fsaLevel("fat", 1.5, 100, true)).toBe("low");
  expect(fsaLevel("satFat", 0.76, 100, true)).toBe("medium");
});
test("portion rule: > 30% of the reference intake is HIGH whatever the per-100 g colour; no grams → only that rule", () => {
  expect(fsaLevel("satFat", 6, 1000, false)).toBe("low");        // 0.6 g/100 g, exactly 6 g: not over
  expect(fsaLevel("satFat", 6.1, 1000, false)).toBe("high");     // > 6 g in the portion
  expect(fsaLevel("sugars", 27.1, 1000, false)).toBe("high");
  expect(fsaLevel("salt", 1.81, 1000, false)).toBe("high");
  expect(fsaLevel("fat", 21.1, 1000, false)).toBe("high");
  expect(fsaLevel("fat", 10, null, false)).toBe(null);           // never guessed
  expect(fsaLevel("fat", 22, null, false)).toBe("high");
});
test("protein and fibre: green only when the 'high in' claim is met; never amber or red", () => {
  expect(claimLevel("protein", 20, 400)).toBe("good");           // 80 kcal of 400 = 20%
  expect(claimLevel("protein", 19.9, 400)).toBe(null);
  expect(claimLevel("fibre", 6, 0, 100)).toBe("good");           // 6 g/100 g
  expect(claimLevel("fibre", 3, 100, null)).toBe("good");        // 3 g/100 kcal
  expect(claimLevel("fibre", 2.9, 100, 100)).toBe(null);
  expect(levelFor("addedSugar", { addedSugar: 30, totalGrams: 200 })).toBe("high");   // sugars, portion rule
  expect(levelFor("kcal", { kcal: 900, totalGrams: 100 })).toBe(null);
});
