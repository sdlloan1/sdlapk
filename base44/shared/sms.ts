import { secrets } from "base44:runtime";

const ENDPOINT = "https://www.fast2sms.com/dev/bulkV2";

export function normalizeMobile(phone: string): string {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

// Gateway API keys: the key saved by the admin in App Settings wins, the
// platform secret is the fallback so an existing setup keeps working.
export function smsKeysFrom(settings: any) {
  const pick = (field: string, secret: string) =>
    String(settings?.[field] || "").trim() || String(secrets.get(secret) || "").trim();
  return {
    fast2sms: pick("fast2sms_api_key", "FAST2SMS_API_KEY"),
    twofactor: pick("twofactor_api_key", "TWO_FACTOR_API_KEY"),
    renflair: pick("renflair_api_key", "RENFLAIR_API_KEY"),
  };
}

// Sends one transactional SMS through Fast2SMS. Never throws.
export async function sendSms(mobile: string, message: string, apiKeyInput?: string) {
  const numbers = normalizeMobile(mobile);
  if (numbers.length !== 10) return { ok: false, error: "Invalid mobile number" };

  const apiKey = String(apiKeyInput || "").trim();
  if (!apiKey) return { ok: false, error: "Fast2SMS is not configured (add its API key in Admin → Settings → OTP Gateway)" };

  // Links are not allowed on the transactional route — drop them before sending.
  const text = String(message || "").replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim().slice(0, 900);
  if (!text) return { ok: false, error: "Empty message" };

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { authorization: apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ route: "q", message: text, language: "english", flash: 0, numbers }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.return === false) {
      const detail = Array.isArray(data?.message) ? data.message.join(" ") : String(data?.message || "");
      if (/quick api access is disabled/i.test(detail)) {
        return { ok: false, error: "SMS is not active yet — enable Quick SMS (Quick API Access) in your Fast2SMS dashboard." };
      }
      if (/sufficient wallet balance/i.test(detail)) {
        return { ok: false, error: "Fast2SMS wallet balance is too low to send this SMS." };
      }
      if (/authorization key|authorization/i.test(detail)) {
        return { ok: false, error: "The Fast2SMS API key is not valid. Please update it in Admin → Settings → OTP Gateway." };
      }
      return { ok: false, error: String(detail || `SMS failed (${res.status})`).slice(0, 300) };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: String(error?.message || "SMS failed").slice(0, 300) };
  }
}

// Which OTP provider the admin picked.
export function otpGatewayFrom(settings: any): string {
  const gateway = settings?.otp_gateway;
  return gateway === "2factor" || gateway === "renflair" ? gateway : "fast2sms";
}

// 2Factor voice OTP: its SMS route falls back to a call (DLT), so the VOICE endpoint is used.
export async function send2FactorVoiceOtp(mobile: string, code: string, apiKeyInput?: string) {
  const phone = normalizeMobile(mobile);
  if (phone.length !== 10) return { ok: false, error: "Invalid mobile number" };

  const apiKey = String(apiKeyInput || "").trim();
  if (!apiKey) return { ok: false, error: "2Factor is not configured (add its API key in Admin → Settings → OTP Gateway)" };

  try {
    const url = `https://2factor.in/API/V1/${encodeURIComponent(apiKey)}/VOICE/+91${phone}/${encodeURIComponent(code)}`;
    const res = await fetch(url, { method: "GET", signal: AbortSignal.timeout(15000) });
    const data = await res.json().catch(() => ({}));
    const detail = String(data?.Details || "");
    const okStatus = String(data?.Status || "").toLowerCase() === "success";
    if (!res.ok || !okStatus) {
      if (/api key/i.test(detail)) {
        return { ok: false, error: "The 2Factor API key is not valid. Please update it in Admin → Settings → OTP Gateway." };
      }
      if (/credit|balance/i.test(detail)) {
        return { ok: false, error: "2Factor wallet balance is too low to send this OTP." };
      }
      return { ok: false, error: String(detail || `OTP call failed (${res.status})`).slice(0, 300) };
    }
    return { ok: true, detail };
  } catch (error) {
    return { ok: false, error: String(error?.message || "OTP call failed").slice(0, 300) };
  }
}

// Sends a verification code by SMS through Renflair. Never throws.
export async function sendRenflairOtp(mobile: string, code: string, apiKeyInput?: string) {
  const phone = normalizeMobile(mobile);
  if (phone.length !== 10) return { ok: false, error: "Invalid mobile number" };

  const apiKey = String(apiKeyInput || "").trim();
  if (!apiKey) return { ok: false, error: "Renflair is not configured (add its API key in Admin → Settings → OTP Gateway)" };

  try {
    const url = `https://sms.renflair.in/V1.php?API=${encodeURIComponent(apiKey)}&PHONE=${phone}&OTP=${encodeURIComponent(code)}`;
    const res = await fetch(url, { method: "GET", signal: AbortSignal.timeout(15000) });
    const data = await res.json().catch(() => ({}));
    const status = String(data?.status || "").toUpperCase();
    const message = String(data?.message || "");
    if (!res.ok || status !== "SUCCESS") {
      if (/api key/i.test(message)) {
        return { ok: false, error: "The Renflair API key is not valid. Please update it in Admin → Settings → OTP Gateway." };
      }
      if (/balance|credit|recharge/i.test(message)) {
        return { ok: false, error: "Renflair wallet balance is too low to send this OTP." };
      }
      return { ok: false, error: String(message || `OTP failed (${res.status})`).slice(0, 300) };
    }
    return { ok: true, detail: message };
  } catch (error) {
    return { ok: false, error: String(error?.message || "OTP failed").slice(0, 300) };
  }
}

// Sends a verification code through the selected gateway. Never throws.
export async function sendOtpCode(mobile: string, code: string, gateway: string, keys?: any) {
  if (gateway === "2factor") return send2FactorVoiceOtp(mobile, code, keys?.twofactor);
  if (gateway === "renflair") return sendRenflairOtp(mobile, code, keys?.renflair);
  return sendSms(mobile, `Your SDL verification code is ${code}. Valid for 10 minutes. Do not share it with anyone.`, keys?.fast2sms);
}

export function istToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}