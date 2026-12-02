import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendPush } from "../../shared/push.ts";

// Sends a native push notification to one user's phone. A signed-in user may only
// push to themselves; admins may push to anyone. Returns ok:false when the phone
// has no native app with push enabled — never an error for the caller.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const userId = String(body.user_id || "");
    const title = String(body.title || "").trim().slice(0, 120);
    const content = String(body.content || "").trim().slice(0, 500);
    if (!userId || !title || !content) {
      return Response.json({ error: "user_id, title and content are required" }, { status: 400 });
    }
    if (user.role !== "admin" && user.id !== userId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await sendPush(base44, {
      userId,
      title,
      content,
      actionUrl: body.action_url ? String(body.action_url).slice(0, 300) : "",
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
