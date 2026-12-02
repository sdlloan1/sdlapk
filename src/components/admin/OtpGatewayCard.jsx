import { base44 } from "@/api/base44Client";
import React, { useState } from "react";

import NeuInput from "@/components/NeuInput";
import { Loader2, Send, Save, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";

const GATEWAYS = [
  { id: "fast2sms", label: "Fast2SMS", note: "SMS" },
  { id: "2factor", label: "2Factor", note: "Voice call" },
  { id: "renflair", label: "Renflair", note: "SMS" },
];

const KEY_FIELDS = [
  { field: "fast2sms_api_key", label: "Fast2SMS API Key", hint: "fast2sms.com → Dev API → Authorization Key" },
  { field: "twofactor_api_key", label: "2Factor API Key", hint: "2factor.in → Dashboard → API Key" },
  { field: "renflair_api_key", label: "Renflair API Key", hint: "sms.renflair.in → your API key" },
];

export default function OtpGatewayCard({ settings, update }) {
  const gateway = ["2factor", "renflair"].includes(settings.otp_gateway) ? settings.otp_gateway : "fast2sms";
  const [mobile, setMobile] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [showKeys, setShowKeys] = useState(false);
  const [savingKeys, setSavingKeys] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  const saveKeys = async () => {
    if (!settings?.id) {
      setSaveMsg({ ok: false, message: "Settings record is not loaded yet. Reload the page and try again." });
      return;
    }
    setSavingKeys(true);
    setSaveMsg(null);
    try {
      await base44.entities.AppSettings.update(settings.id, {
        otp_gateway: gateway,
        fast2sms_api_key: settings.fast2sms_api_key || "",
        twofactor_api_key: settings.twofactor_api_key || "",
        renflair_api_key: settings.renflair_api_key || "",
      });
      setSaveMsg({ ok: true, message: "OTP keys saved. Send a test OTP to confirm." });
    } catch (e) {
      setSaveMsg({
        ok: false,
        message: e?.response?.data?.error || e?.message || "Could not save the OTP keys.",
      });
    } finally {
      setSavingKeys(false);
    }
  };

  const sendTest = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await base44.functions.invoke("sendTestOtp", { mobile, gateway });
      const data = res.data || {};
      if (data.error) {
        setResult({ ok: false, message: data.error });
      } else {
        const picked = GATEWAYS.find((g) => g.id === data.gateway) || GATEWAYS[0];
        setResult({
          ok: true,
          message: `Test OTP sent to ${data.mobile} via ${picked.label} (${picked.note.toLowerCase()}).`,
          detail: data.detail ? `${picked.label} reply: ${data.detail}` : "",
        });
      }
    } catch (e) {
      setResult({ ok: false, message: e?.response?.data?.error || "Could not send the test OTP." });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="neu-card p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-slate-700">OTP Gateway</p>
        <p className="text-xs text-slate-500 mt-1">Choose which provider sends mobile verification codes. Save settings to apply.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {GATEWAYS.map((g) => (
          <button
            key={g.id}
            onClick={() => update("otp_gateway", g.id)}
            className={`h-14 rounded-xl text-xs font-semibold flex flex-col items-center justify-center gap-0.5 ${gateway === g.id ? "sdl-gradient text-white shadow-lg" : "neu-btn text-slate-500"}`}
          >
            <span>{g.label}</span>
            <span className={`text-[9px] font-normal ${gateway === g.id ? "text-white/80" : "text-slate-400"}`}>{g.note}</span>
          </button>
        ))}
      </div>

      <p className="text-[10px] text-slate-400">
        2Factor delivers the code as an automated voice call (its SMS route is blocked by DLT). Fast2SMS and Renflair send the code as an SMS.
      </p>

      <div className="neu-inset-sm rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-600">OTP API Keys</p>
          <button onClick={() => setShowKeys((v) => !v)} className="text-[10px] font-semibold text-sdl-blue flex items-center gap-1">
            {showKeys ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />} {showKeys ? "Hide" : "Show"}
          </button>
        </div>
        {KEY_FIELDS.map((k) => (
          <div key={k.field} className="space-y-1">
            <label className="block text-[10px] font-medium text-slate-500 ml-1">{k.label}</label>
            <NeuInput
              type={showKeys ? "text" : "password"}
              autoComplete="off"
              value={settings[k.field] || ""}
              onChange={(e) => update(k.field, e.target.value)}
              placeholder="Paste the key here"
            />
            <p className="text-[9px] text-slate-400 ml-1">{k.hint}</p>
          </div>
        ))}
        <button
          onClick={saveKeys}
          disabled={savingKeys}
          className="sdl-gradient h-11 w-full rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
        >
          {savingKeys ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save OTP Keys
        </button>
        {saveMsg && (
          <p className={`text-[11px] flex items-start gap-1 ${saveMsg.ok ? "text-sdl-green" : "text-sdl-red"}`}>
            {saveMsg.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
            {saveMsg.message}
          </p>
        )}
        <p className="text-[10px] text-slate-400">
          Only admins can read these keys, and a key saved here is used before the platform secret.
        </p>
      </div>

      <div className="neu-inset-sm rounded-xl p-3 space-y-2">
        <p className="text-xs font-semibold text-slate-600">Send Test OTP</p>
        <NeuInput
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
          placeholder="10-digit mobile number"
          inputMode="numeric"
        />
        <button
          onClick={sendTest}
          disabled={sending || mobile.length !== 10}
          className="sdl-gradient h-11 w-full rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Test OTP
        </button>
        {result && (
          <div className="space-y-1">
            <p className={`text-[11px] flex items-start gap-1 ${result.ok ? "text-sdl-green" : "text-sdl-red"}`}>
              {result.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
              {result.message}
            </p>
            {result.detail && <p className="text-[10px] text-slate-400 break-words">{result.detail}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
