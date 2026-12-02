import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendReminderEmail } from "../../shared/reminderMail.ts";

const DEFAULT_WEBSITE = "https://shubhdhanlakshmi.in/";

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const reminderId = body?.reminder_id;
    if (!reminderId) return Response.json({ error: "reminder_id is required" }, { status: 400 });

    const reminder = await base44.asServiceRole.entities.RepaymentReminder
      .get(reminderId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!reminder) return Response.json({ error: "Reminder not found" }, { status: 404 });
    if (!reminder.user_email) {
      return Response.json({ error: "This user has no email address" }, { status: 400 });
    }

    const settingsList = await base44.asServiceRole.entities.AppSettings.list();
    const websiteUrl = (settingsList[0]?.reminder_website_url || DEFAULT_WEBSITE).trim();

    const result = await sendReminderEmail(base44, reminder, websiteUrl);

    await base44.asServiceRole.entities.RepaymentReminder.update(reminder.id, {
      email_status: result.ok ? "sent" : "failed",
      email_sent_at: result.ok ? new Date().toISOString() : reminder.email_sent_at,
      email_error: result.ok ? "" : String(result.error || "send failed").slice(0, 400),
    });

    if (!result.ok) {
      return Response.json({ error: result.error || "Could not send the email", email_status: "failed" }, { status: 400 });
    }

    return Response.json({ ok: true, email_status: "sent" });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}