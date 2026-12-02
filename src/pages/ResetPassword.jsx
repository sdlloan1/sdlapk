const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import NeuAuthLayout from "@/components/NeuAuthLayout";
import PasswordInput from "@/components/PasswordInput";
import NeuButton from "@/components/NeuButton";
import { AlertTriangle } from "lucide-react";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();

  // Read the token straight from the raw URL: URLSearchParams turns "+" into a
  // space, which corrupts tokens that contain a plus sign.
  const tokenCandidates = React.useMemo(() => {
    const list = [];
    const match = (window.location.search || "").match(/[?&]token=([^&]*)/);
    if (match) {
      const raw = match[1].split("&amp;")[0];
      try {
        list.push(decodeURIComponent(raw).trim());
      } catch {
        list.push(raw.trim());
      }
    }
    const decoded = (searchParams.get("token") || "").trim();
    if (decoded && !list.includes(decoded)) list.push(decoded);
    return list.filter(Boolean);
  }, [searchParams]);

  const resetToken = tokenCandidates[0] || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      let lastError = null;
      for (const token of tokenCandidates) {
        try {
          await db.auth.resetPassword({ resetToken: token, newPassword });
          window.location.href = "/login";
          return;
        } catch (err) {
          lastError = err;
          if (!/invalid|expired/i.test(err?.message || "")) break;
        }
      }
      const msg = lastError?.message || "Failed to reset password";
      setError(msg);
      if (/invalid|expired/i.test(msg)) setExpired(true);
    } finally {
      setLoading(false);
    }
  };

  if (!resetToken || expired) {
    return (
      <NeuAuthLayout
        title={expired ? "Link Expired" : "Invalid Reset Link"}
        subtitle={expired ? "This reset link has already been used or is too old" : "This password reset link is missing or invalid"}
        footer={
          <Link to="/forgot-password" className="sdl-gradient-text font-semibold">Request a new link</Link>
        }
      >
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full neu-card-sm mb-4">
            <AlertTriangle className="w-8 h-8 text-sdl-red" />
          </div>
          <p className="text-sm text-slate-600 mb-2">
            {expired
              ? "Each reset link works once and expires after 1 hour. Please request a fresh link and use it right away."
              : "The link you used appears to be incomplete. Please request a new password reset email."}
          </p>
          <Link to="/forgot-password" className="sdl-gradient inline-flex items-center justify-center h-11 px-6 rounded-2xl text-white text-sm font-semibold shadow-lg mt-3">
            Send a new reset link
          </Link>
        </div>
      </NeuAuthLayout>
    );
  }

  return (
    <NeuAuthLayout title="New Password" subtitle="Enter your new password below">
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 text-sdl-red text-sm text-center neu-inset-sm">{error}</div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">New Password</label>
          <PasswordInput
            autoComplete="new-password"
            autoFocus
            placeholder="••••••••"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Confirm Password</label>
          <PasswordInput
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>
        <NeuButton type="submit" variant="gradient" loading={loading} className="w-full h-12 rounded-2xl">
          Reset Password
        </NeuButton>
      </form>
    </NeuAuthLayout>
  );
}