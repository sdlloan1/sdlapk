// Version of this app build. Keep it identical to `versionName` in
// android/app/build.gradle: the installed app compares its own build against the
// version published in Admin → App Update and stays locked until the user
// installs a build at least as new.
export const APP_VERSION = "1.0.14";

const parts = (value) =>
  String(value || "")
    .replace(/^v/i, "")
    .trim()
    .split(/[^0-9]+/)
    .filter((part) => part !== "")
    .map((part) => Number(part));

// True only when `latest` is a newer build than `current`. Unreadable versions
// never lock the app.
export function isNewerVersion(latest, current = APP_VERSION) {
  const next = parts(latest);
  const now = parts(current);
  if (!next.length || !now.length) return false;
  const length = Math.max(next.length, now.length);
  for (let i = 0; i < length; i += 1) {
    const a = next[i] || 0;
    const b = now[i] || 0;
    if (a !== b) return a > b;
  }
  return false;
}
