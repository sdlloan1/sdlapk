import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizeMobile } from "../../shared/sms.ts";

// Sends one app message (loan, KYC, repayment…) as SMS to the borrower.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const mobile = normalizeMobile(body?.mobile);
    const message = String(body?.message || "").trim();
    if (mobile.length !== 10) return Response.json({ error: "Invalid mobile number" }, { status: 400 });
    if (!message) return Response.json({ error: "Message is required" }, { status: 400 });

    // Only admins send app messages to borrowers.
    if (user.role !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // SMS is OTP only: app messages and reminders are not sent as text.
    return Response.json({ success: false, skipped: true, reason: "SMS is OTP only" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
