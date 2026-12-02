const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";

import PhoneVerify from "@/components/PhoneVerify";
import { SDL_LOGO } from "@/lib/sdlUtils";
import { ShieldCheck, ArrowLeft, Phone } from "lucide-react";

// Blocks the app until the signed-in user verifies their mobile number.
export default function PhoneVerifyGate({ user, onDone }) {
  const [mobile, setMobile] = useState(String(user.mobile_number || "").replace(/\D/g, "").slice(-10));

  return (
    <div className="min-h-screen px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md neu-card p-6 neu-slide-in">
        <div className="flex flex-col items-center text-center mb-5">
          <img src={SDL_LOGO} alt="SDL" className="w-16 h-16 rounded-2xl object-cover mb-3" />
          <div className="w-11 h-11 rounded-full sdl-gradient flex items-center justify-center mb-2 shadow-lg">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold sdl-gradient-text">Verify Your Mobile Number</h1>
          <p className="text-xs text-slate-500 mt-1">
            We send an OTP by SMS. Verify your number to continue using SDL.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Mobile Number (10 digits)</label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none z-10" />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                placeholder="9876543210"
                className="neu-input w-full h-12 pl-11 pr-4 text-sm text-slate-700 placeholder:text-slate-400"
              />
            </div>
            <p className="text-[10px] text-slate-400 mt-1 ml-1">
              Number wrong? Change it above, then verify. You get 3 OTP attempts per day.
            </p>
          </div>

          <PhoneVerify mobile={mobile} onVerified={() => onDone?.()} />
        </div>

        <button
          onClick={() => db.auth.logout("/login")}
          className="mx-auto mt-5 text-xs text-slate-400 font-medium flex items-center gap-1 hover:text-sdl-orange transition-colors"
        >
          <ArrowLeft className="w-3 h-3" /> Back to Login
        </button>
      </div>
    </div>
  );
}