import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizeMobile } from "../../shared/sms.ts";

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
    const code = String(body?.code || "").replace(/\D/g, "");
    if (mobile.length !== 10) return Response.json({ error: "Enter a valid 10-digit mobile number" }, { status: 400 });
    if (code.length !== 6) return Response.json({ error: "Enter the 6-digit OTP" }, { status: 400 });

    const page = await base44.asServiceRole.entities.PhoneOtp.filter(
      { user_id: user.id, mobile },
      { sort: "-created_date", limit: 1 }
    );
    const record = (page.items || [])[0];
    if (!record) return Response.json({ error: "Please request a new OTP" }, { status: 400 });
    if (record.consumed) return Response.json({ error: "Please request a new OTP" }, { status: 400 });
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return Response.json({ error: "This OTP has expired. Please resend a new one." }, { status: 400 });
    }

    const hash = await hashCode(code, user.id);
    if (hash !== record.code_hash) {
      return Response.json({ error: "Incorrect OTP. Please try again." }, { status: 400 });
    }

    const owners = await base44.asServiceRole.entities.User.filter({ mobile_number: mobile });
    if (owners.some((u) => u.id !== user.id)) {
      return Response.json({ error: "This mobile number is already registered." }, { status: 400 });
    }

    await base44.asServiceRole.entities.PhoneOtp.update(record.id, { consumed: true });
    await base44.asServiceRole.entities.User.update(user.id, {
      mobile_verified: true,
      verified_mobile: mobile,
      mobile_number: mobile,
    });

    return Response.json({ success: true, mobile });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
