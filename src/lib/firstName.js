// v2.75.0: the account's first name for the header — the first word of its display name; never taken from the email.
export function firstName(user) {
  var n = user && typeof user.displayName === "string" ? user.displayName.trim() : "";
  return n ? n.split(/\s+/)[0].slice(0, 16) : "";
}
