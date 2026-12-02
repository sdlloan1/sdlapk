const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";
import { Link } from "react-router-dom";

import NeuAuthLayout from "@/components/NeuAuthLayout";
import NeuInput from "@/components/NeuInput";
import PasswordInput from "@/components/PasswordInput";
import NeuButton from "@/components/NeuButton";
import { Mail, Lock, LogIn, KeyRound } from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifyMode, setVerifyMode] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await db.auth.loginViaEmailPassword(email, password);
      window.location.href = "/";
    } catch (err) {
      const msg = err.message || "Invalid email or password";
      setError(msg);
      // Account still unverified (e.g. after a password reset): finish it right here.
      if (/verify your email/i.test(msg)) {
        setVerifyMode(true);
        try {
          await db.auth.resendOtp(email);
          setInfo(`We sent a fresh 6-digit code to ${email}`);
        } catch (e) {}
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await db.auth.verifyOtp({ email, otpCode });
      if (result?.access_token) db.auth.setToken(result.access_token);
      window.location.href = "/";
    } catch (err) {
      setError(err.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    try {
      await db.auth.resendOtp(email);
      setInfo("A new code has been sent to your email.");
    } catch (err) {
      setError(err.message || "Could not resend the code");
    }
  };

  return (
    <NeuAuthLayout
      title="Welcome Back"
      subtitle="Log in to your SDL account"
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/register" className="sdl-gradient-text font-semibold">Create one</Link>
        </>
      }
    >
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 text-sdl-red text-sm text-center neu-inset-sm">
          {error}
        </div>
      )}
      {info && !error && (
        <div className="mb-4 p-3 rounded-xl bg-green-50 text-sdl-green text-sm text-center neu-inset-sm">
          {info}
        </div>
      )}
      {verifyMode ? (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Verification Code</label>
            <NeuInput
              type="text"
              icon={KeyRound}
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="6-digit code"
              className="text-center tracking-[0.5em] text-lg font-semibold"
              autoFocus
            />
          </div>
          <NeuButton variant="gradient" loading={loading} onClick={handleVerify} disabled={otpCode.length < 6} className="w-full h-12 rounded-2xl">
            Verify Email & Log In
          </NeuButton>
          <p className="text-center text-sm text-slate-500">
            Didn't receive the code?{" "}
            <button type="button" onClick={handleResend} className="sdl-gradient-text font-semibold">Resend</button>
          </p>
          <button
            type="button"
            onClick={() => { setVerifyMode(false); setOtpCode(""); setError(""); setInfo(""); }}
            className="w-full text-center text-xs text-slate-400 font-medium"
          >
            Back to login
          </button>
        </div>
      ) : (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Email</label>
          <NeuInput
            type="email"
            icon={Mail}
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-medium text-slate-500 ml-1">Password</label>
            <Link to="/forgot-password" className="text-xs sdl-gradient-text font-medium">Forgot password?</Link>
          </div>
          <PasswordInput
            icon={Lock}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <NeuButton type="submit" variant="gradient" loading={loading} className="w-full h-12 rounded-2xl mt-2">
          {!loading && <LogIn className="w-4 h-4" />}
          {loading ? "Logging in..." : "Log In"}
        </NeuButton>
      </form>
      )}
    </NeuAuthLayout>
  );
}