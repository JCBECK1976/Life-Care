// v2.104.0 (S2): the email sign-in link inside a paste (pure; tested on its own).
/** Pure: the sign-in link inside whatever was pasted (mail apps may wrap it in a redirect or add text around it): the
 *  INNERMOST link carrying mode=signIn + oobCode, with only the sign-in parameters kept. */
var LINK_KEYS = ["apiKey", "mode", "oobCode", "continueUrl", "lang", "tenantId"];
export function findSignInLink(text) {
  var t = String(text || "").trim();
  for (var i = 0; i < 4; i++) {
    for (var at = t.lastIndexOf("http"); at >= 0; at = at > 0 ? t.lastIndexOf("http", at - 1) : -1) {
      var m = t.slice(at).match(/^https?:\/\/[^\s"'<>\/?]+[^\s"'<>?]*\?[^\s"'<>]*/);
      if (!m) continue;
      try {
        var u = new URL(m[0]);
        if (u.searchParams.get("mode") !== "signIn" || !u.searchParams.get("oobCode")) continue;
        var keep = new URLSearchParams();
        u.searchParams.forEach(function(v, k) { if (LINK_KEYS.indexOf(k) >= 0) keep.append(k, v); });
        return u.origin + u.pathname + "?" + keep.toString();
      } catch (e) { /* not a URL */ }
    }
    var d; try { d = decodeURIComponent(t); } catch (e) { d = t; }
    if (d === t) break; t = d;
  }
  return null;
}
