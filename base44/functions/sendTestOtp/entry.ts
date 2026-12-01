import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendOtpCode, otpGatewayFrom, smsKeysFrom, normalizeMobile } from "../../shared/sms.ts";

// Admin-only: sends a real test OTP to any number through the chosen gateway.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const mobile = normalizeMobile(body?.mobile);
    if (mobile.length !== 10) {
      return Response.json({ error: "Enter a valid 10-digit mobile number" }, { status: 400 });
    }

    const settingsList = await base44.asServiceRole.entities.AppSettings.list().catch(() => []);
    const settings = settingsList?.[0] || {};
    const gateway = ["fast2sms", "2factor", "renflair"].includes(body?.gateway)
      ? body.gateway
      : otpGatewayFrom(settings);

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const result = await sendOtpCode(mobile, code, gateway, smsKeysFrom(settings));
    if (!result.ok) {
      return Response.json({ error: result.error || "Test OTP failed", gateway }, { status: 502 });
    }

    return Response.json({ success: true, gateway, mobile, detail: result.detail || "" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
