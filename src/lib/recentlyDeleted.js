// v2.73.0 (Architect 30 Nov 19:40, A2-S): deleting an exercise moves it to "Recently deleted" (Settings) for 30 days, with
// Restore; older entries are purged. It lives in the person's own record (p.recentlyDeleted), so the delete and the copy
// are ONE save, and it travels with every backup and export. The 8-second Undo stays.
export var KEEP_DAYS = 30;
var DAY = 864e5;

/** Pure: the person's record with the exercise removed AND kept in recentlyDeleted (older than 30 days purged). */
export function deleteExercise(p, day, idx, now) {
  var t = now || Date.now(), list = (p.exercises && p.exercises[day]) || [], ex = list[idx]; if (!ex) return p;
  list.splice(idx, 1);
  p.recentlyDeleted = purge(p.recentlyDeleted, t).concat([{ id: "rd_" + t + "_" + idx, kind: "exercise", at: new Date(t).toISOString(), day: day, idx: idx, item: ex }]);
  return p;
}
export function purge(list, now) {
  var t = now || Date.now();
  return (Array.isArray(list) ? list : []).filter(function(e) { return e && e.at && t - Date.parse(e.at) < KEEP_DAYS * DAY; });
}
export function daysLeft(e, now) { return Math.max(0, KEEP_DAYS - Math.floor(((now || Date.now()) - Date.parse(e.at)) / DAY)); }
var norm = function(s) { return String(s || "").trim().toLowerCase(); };
/** Pure: put it back → { p } or { refuse } (an exercise with the same name already on that day). */
export function restoreDeleted(p, id) {
  var e = (p.recentlyDeleted || []).find(function(x) { return x.id === id; }); if (!e) return { refuse: "It's no longer in Recently deleted." };
  p.exercises = p.exercises || {}; var list = p.exercises[e.day] = p.exercises[e.day] || [];
  if (list.some(function(x) { return x && norm(x.name) === norm(e.item.name); })) return { refuse: e.item.name + " is already on " + e.day + ". Nothing changed." };
  list.splice(Math.min(e.idx, list.length), 0, e.item);
  p.recentlyDeleted = p.recentlyDeleted.filter(function(x) { return x.id !== id; });
  return { p: p };
}
