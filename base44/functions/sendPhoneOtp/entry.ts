import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { sendOtpCode, otpGatewayFrom, smsKeysFrom, normalizeMobile, istToday } from "../../shared/sms.ts";

const DAILY_OTP_LIMIT = 5;

async function hashCode(code: string, userId: string) {
  const data = new TextEncoder().encode(`${code}:${userId}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const mobile = normalizeMobile(body?.mobile);
    if (mobile.length !== 10) {
      return Response.json({ error: "Enter a valid 10-digit mobile number" }, { status: 400 });
    }

    const today = istToday();
    const usedToday = user.otp_attempt_date === today ? Number(user.otp_attempt_count) || 0 : 0;

    // Hard limit: 5 OTPs per user per day.
    if (usedToday >= DAILY_OTP_LIMIT) {
      return Response.json(
        { error: `You have reached today's limit of ${DAILY_OTP_LIMIT} OTPs. Please try again tomorrow.` },
        { status: 429 }
      );
    }

    // One number per account.
    const owners = await base44.asServiceRole.entities.User.filter({ mobile_number: mobile });
    if (owners.some((u) => u.id !== user.id)) {
      return Response.json({ error: "This mobile number is already registered." }, { status: 400 });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const code_hash = await hashCode(code, user.id);
    const expires_at = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Older codes stop working as soon as a new one is requested.
    await base44.asServiceRole.entities.PhoneOtp
      .updateMany({ user_id: user.id, consumed: false }, { $set: { consumed: true } })
      .catch(() => {});
    await base44.asServiceRole.entities.PhoneOtp.create({
      user_id: user.id,
      mobile,
      code_hash,
      expires_at,
      consumed: false,
    });

    const settingsList = await base44.asServiceRole.entities.AppSettings.list().catch(() => []);
    const settings = settingsList?.[0] || {};
    const gateway = otpGatewayFrom(settings);

    const sms = await sendOtpCode(mobile, code, gateway, smsKeysFrom(settings));
    if (!sms.ok) {
      return Response.json({ error: sms.error || "Could not send OTP" }, { status: 502 });
    }

    await base44.asServiceRole.entities.User.update(user.id, {
      otp_attempt_count: usedToday + 1,
      otp_attempt_date: today,
    }).catch(() => {});

    return Response.json({ success: true, mobile });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
