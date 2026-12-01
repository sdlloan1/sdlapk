import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Capacitor } from "@capacitor/core";
import { formatDate } from "@/lib/sdlUtils";
import { APP_VERSION } from "@/lib/appVersion";
import { githubDownloadUrl } from "@/lib/githubDownloads";
import { Smartphone, Send, Loader2, CheckCircle2, Copy, Check, ExternalLink, History, AlertTriangle, UserRound, ShieldCheck } from "lucide-react";

const APK_FILES = [
  { key: "customer", title: "Customer App", name: "SDL - Shubh Dhan Lakshmi.apk", icon: UserRound },
  { key: "admin", title: "Admin App", name: "SDL Admin - Shubh Dhan Lakshmi.apk", icon: ShieldCheck },
];

// Inside the installed app the page origin is the local bundle, so a file link
// there is unusable — the GitHub Pages copy is the public download instead.
const apkUrl = (name) => {
  if (Capacitor.isNativePlatform()) return githubDownloadUrl(name);
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
  return new URL(`${import.meta.env.BASE_URL}download/${encodeURIComponent(name)}`, base).href;
};

export default function AdminAppUpdate() {
  const customerApk = apkUrl(APK_FILES[0].name);
  const [version, setVersion] = useState(APP_VERSION);
  const [url, setUrl] = useState(customerApk);
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState("");

  const loadUpdates = async () => {
    try {
      const list = await base44.entities.AppUpdate.list("-created_date", 20);
      setUpdates(list);
    } catch (e) {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => { loadUpdates(); }, []);

  const copyLink = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch (e) {
      // clipboard blocked in some browsers; the link stays selectable
    }
  };

  const handleSend = async () => {
    setError("");
    setResult(null);
    if (!version.trim()) { setError("Add the updated version."); return; }
    if (!/^https?:\/\/\S+$/i.test(url.trim())) { setError("Paste a valid download link starting with http:// or https://"); return; }
    if (!window.confirm(`Publish v${version.trim()}? Every installed app older than this version stays locked until the user installs the new APK.`)) return;

    setSending(true);
    try {
      const res = await base44.functions.invoke("sendAppUpdate", {
        version: version.trim(),
        download_url: url.trim(),
        notes: notes.trim(),
      });
      const data = res.data || {};
      if (data.error) { setError(data.error); return; }
      setResult(data);
      setNotes("");
      loadUpdates();
    } catch (e) {
      setError(e.response?.data?.error || e.message || "Could not send the notification.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="neu-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-9 h-9 rounded-full sdl-gradient flex items-center justify-center">
            <Smartphone className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-700">Publish App Update</h3>
            <p className="text-xs text-slate-400">Installed apps older than the published version stay locked until the user installs it. Once updated, the popup never appears again.</p>
          </div>
        </div>

        <div className="neu-inset-sm rounded-xl p-3 mb-4">
          <p className="text-[11px] text-slate-500">
            This build is <span className="font-semibold text-slate-700">v{APP_VERSION}</span>. Build the APKs with the new code first, upload them, then publish that same version here.
          </p>
        </div>

        <label className="block text-xs font-medium text-slate-500 mb-1">Updated version</label>
        <input
          value={version}
          onChange={(e) => setVersion(e.target.value)}
          placeholder={APP_VERSION}
          className="neu-input w-full h-11 px-3 text-sm text-slate-700 rounded-xl mb-3"
        />

        <label className="block text-xs font-medium text-slate-500 mb-1">Download link (customer APK)</label>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://..."
          className="neu-input w-full h-11 px-3 text-sm text-slate-700 rounded-xl mb-3"
        />

        <label className="block text-xs font-medium text-slate-500 mb-1">What's new (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Short note shown on the update screen..."
          className="neu-input w-full p-3 text-sm text-slate-700 rounded-xl resize-none mb-4"
        />

        {error && (
          <div className="neu-inset-sm rounded-xl p-3 mb-3 flex items-start gap-2" style={{ background: "rgba(244,67,54,0.06)" }}>
            <AlertTriangle className="w-4 h-4 text-sdl-red shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600">{error}</p>
          </div>
        )}

        {result && (
          <div className="neu-inset-sm rounded-xl p-3 mb-3 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-sdl-green shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600">Update v{result.update?.version} is live. {result.notified ?? 0} app user{result.notified === 1 ? "" : "s"} will see the update screen until they install it.</p>
          </div>
        )}

        <button
          onClick={handleSend}
          disabled={sending}
          className="sdl-gradient w-full h-11 rounded-xl text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg disabled:opacity-50">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4" /> Publish Update</>}
        </button>
      </div>

      <div className="neu-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Smartphone className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-700">App download links</h3>
        </div>
        <p className="text-xs text-slate-500 mb-3">Send these links to whoever needs the latest build. The customer link is the one to publish above.</p>
        <div className="space-y-2">
          {APK_FILES.map((file) => {
            const Icon = file.icon;
            const link = apkUrl(file.name);
            return (
              <div key={file.key} className="neu-inset-sm rounded-xl p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="w-4 h-4 text-slate-500 shrink-0" />
                  <p className="text-xs font-semibold text-slate-700 flex-1">{file.title}</p>
                  <a href={link} target="_blank" rel="noreferrer" className="neu-btn h-8 px-3 rounded-lg text-[10px] font-medium text-slate-600 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" /> Open
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <a href={link} className="text-[10px] text-slate-500 break-all leading-snug flex-1">{link}</a>
                  <button
                    onClick={() => copyLink(link, file.key)}
                    aria-label={`Copy ${file.title} link`}
                    className="neu-btn w-8 h-8 rounded-full flex items-center justify-center text-slate-500 shrink-0">
                    {copied === file.key ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="neu-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-700">Sent Updates</h3>
        </div>
        {loading ? (
          <p className="text-xs text-slate-400 text-center py-4">Loading...</p>
        ) : updates.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No update sent yet.</p>
        ) : (
          <div className="space-y-2">
            {updates.map((u) => (
              <div key={u.id} className="neu-inset-sm rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-700">v{u.version}</p>
                      {u.is_active ? (
                        <span className="text-[10px] font-bold text-sdl-green bg-green-100 px-2 py-0.5 rounded-full">Active</span>
                      ) : (
                        <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">Archived</span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400">
                      Sent {formatDate(u.sent_at || u.created_date)} • {u.sent_count || 0} user{u.sent_count === 1 ? "" : "s"}
                    </p>
                    {u.notes && <p className="text-xs text-slate-500 mt-1">{u.notes}</p>}
                  </div>
                  <a href={u.download_url} target="_blank" rel="noreferrer" className="neu-btn h-8 px-3 rounded-lg text-[10px] font-medium text-slate-600 flex items-center gap-1 shrink-0">
                    <ExternalLink className="w-3 h-3" /> Link
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
