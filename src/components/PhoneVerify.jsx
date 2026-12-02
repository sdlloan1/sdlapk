const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";

import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";

// Verify button → SMS OTP → green tick. 5 OTP sends per day per user.
export default function PhoneVerify({ mobile, verified = false, onVerified }) {
  const [stage, setStage] = useState(verified ? "verified" : "idle");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (verified) setStage("verified");
  }, [verified]);

  useEffect(() => {
    if (stage !== "verified") {
      setStage("idle");
      setCode("");
      setError("");
      setInfo("");
    }
  }, [mobile]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const send = async () => {
    if (!/^\d{10}$/.test(mobile || "")) {
      setError("Enter a valid 10-digit mobile number first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await db.functions.invoke("sendPhoneOtp", { mobile });
      const data = res.data || {};
      if (data.error) {
        setError(data.error);
        return;
      }
      setStage("sent");
      setCooldown(30);
      setInfo(`OTP sent to ${mobile}`);
    } catch (e) {
      setError(e?.response?.data?.error || "Could not send OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await db.functions.invoke("verifyPhoneOtp", { mobile, code });
      const data = res.data || {};
      if (data.error) {
        setError(data.error);
        return;
      }
      setStage("verified");
      onVerified?.(mobile);
    } catch (e) {
      setError(e?.response?.data?.error || "Verification failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (stage === "verified") {
    return (
      <div className="neu-inset-sm rounded-xl p-3 flex items-center gap-2">
        <CheckCircle2 className="w-5 h-5 text-sdl-green shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-sdl-green">Mobile number verified</p>
          <p className="text-[11px] text-slate-500">{mobile}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={send}
        disabled={busy || cooldown > 0}
        className="sdl-gradient h-11 w-full rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
        {stage === "sent" ? `Resend OTP${cooldown > 0 ? ` (${cooldown}s)` : ""}` : "Verify Mobile Number"}
      </button>

      {stage === "sent" && (
        <div className="space-y-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            maxLength={6}
            placeholder="Enter 6-digit OTP"
            className="neu-input w-full h-12 px-4 text-center text-lg font-bold tracking-[0.4em] text-slate-700 placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={verify}
            disabled={busy || code.length !== 6}
            className="bg-sdl-green h-11 w-full rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Confirm OTP
          </button>
        </div>
      )}

      {info && !error && <p className="text-[11px] text-sdl-green text-center">{info}</p>}
      {error && <p className="text-[11px] text-sdl-red text-center">{error}</p>}
    </div>
  );
}