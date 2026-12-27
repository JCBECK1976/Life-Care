// Z6: the design-system colours as the browser reports them (rgb(...)), for tests that check a button's look.
import { GREYS, VIEW, DANGER, OUTLINE, RECHECK, TILE } from "../src/constants/variants.js";
export const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return "rgb(" + (n >> 16) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ")"; };
const set = (t) => ({ bg: rgb(t.bg), text: rgb(t.text), border: rgb(t.border) });
export const Z6 = {
  close: set(GREYS.close), edit: set(GREYS.edit), secondary: set(GREYS.secondary), cancel: set(GREYS.cancel),
  open: set(VIEW.open), log: set(VIEW.log), progress: set(VIEW.progress),
  danger: set(DANGER.solid), dangerSoft: set(DANGER.soft), recheck: set(RECHECK), tile: set(TILE),
  outline: { text: rgb(OUTLINE.text), border: rgb(OUTLINE.border) },
};
