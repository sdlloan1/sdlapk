// Best-effort native push notification.
// Reaches a phone that has the SDL app installed as a native build with push
// enabled. A browser-only user, or an app built without push credentials, simply
// gets no push — the caller keeps working either way.
export async function sendPush(base44, { userId, title, content, actionUrl }) {
  if (!userId) return { ok: false, skipped: true };
  try {
    await base44.asServiceRole.integrations.Core.SendPushNotification({
      user_id: userId,
      title,
      content,
      action_url: actionUrl || undefined,
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 200) };
  }
}
