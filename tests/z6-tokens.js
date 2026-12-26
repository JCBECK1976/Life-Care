// Z6/Z7: the button colours as the browser reports them (rgb(...)), for tests that check a button's look.
// Z7: taken from UI_BASELINE.md §5 (tests/ui-audit.js DOC), not from the app's own tokens, so a drifted token fails.
import { DOC } from "./ui-audit.js";
export const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return "rgb(" + (n >> 16) + ", " + ((n >> 8) & 255) + ", " + (n & 255) + ")"; };
const set = (k) => { const [fill, text, border] = DOC.buttons[k], b = /#[0-9a-f]{6}/i.exec(border); return { bg: rgb(fill), text: rgb(text), border: rgb(b ? b[0] : fill) }; };
export const Z6 = {
  close: set("close"), edit: set("edit"), secondary: set("secondary"), cancel: set("cancel"),
  open: set("view-open"), log: set("view-log"), progress: set("view-progress"),
  danger: set("danger"), dangerSoft: set("danger-soft"), recheck: set("soft"), soft: set("soft"), tile: set("tile"),
  outline: { text: rgb(DOC.buttons.outline[1]), border: rgb(/#[0-9a-f]{6}/i.exec(DOC.buttons.outline[2])[0]) },
};
