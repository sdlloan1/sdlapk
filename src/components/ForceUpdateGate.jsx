import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Capacitor } from "@capacitor/core";
import { AlertTriangle, Download, Smartphone } from "lucide-react";
import { APP_VERSION, isNewerVersion } from "@/lib/appVersion";
import NeuAppLoader from "@/components/NeuAppLoader";

// True only inside the installed SDL app (APK / installed PWA), never for the
// website opened in a normal browser.
function runningAsInstalledApp() {
  try {
    if (Capacitor.isNativePlatform()) return true;
    const modes = ["standalone", "fullscreen", "minimal-ui"];
    if (modes.some((m) => window.matchMedia(`(display-mode: ${m})`).matches)) return true;
  } catch (e) {
    // fall through to the standalone check
  }
  return window.navigator.standalone === true;
}

// Blocks the installed app until it runs the published version. Once the user
// installs that build there is nothing left to show, so the popup disappears.
export default function ForceUpdateGate({ children }) {
  const installed = runningAsInstalledApp();
  const [checking, setChecking] = useState(installed);
  const [update, setUpdate] = useState(null);
  const [packageName, setPackageName] = useState("");

  // The Android package name lets the update button open the system uninstall
  // screen for the old app before downloading the new one.
  useEffect(() => {
    if (!installed) return;
    base44.entities.AppSettings.list()
      .then((s) => setPackageName(String(s?.[0]?.android_package_name || "").trim()))
      .catch(() => {});
  }, [installed]);

  useEffect(() => {
    if (!installed) return;
    let alive = true;

    base44.entities.AppUpdate.filter({ is_active: true }, "-created_date", 1)
      .then((list) => {
        const latest = list[0];
        if (alive && latest && isNewerVersion(latest.version)) setUpdate(latest);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setChecking(false);
      });

    return () => {
      alive = false;
    };
  }, [installed]);

  if (!installed) return children;
  if (checking) return <NeuAppLoader label="Checking for updates..." />;
  if (!update) return children;

  const isAndroid = /Android/i.test(window.navigator.userAgent || "");
  const canUninstallFirst = isAndroid && !!packageName;

  // Android asks "Do you want to uninstall this app?" — the web app cannot remove
  // another app silently. As soon as the user confirms, the new download starts.
  const uninstallThenInstall = () => {
    window.location.href = `intent:#Intent;action=android.intent.action.DELETE;package=${encodeURIComponent(packageName)};end`;
    setTimeout(() => { window.location.href = update.download_url; }, 2500);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5 bg-[#E8EAF2]">
      <div className="neu-card p-6 w-full max-w-md neu-pop">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-full sdl-gradient flex items-center justify-center">
            <Smartphone className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold sdl-gradient-text">Update required</h3>
            <p className="text-[10px] text-slate-400">New version v{update.version} · you have v{APP_VERSION}</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed mb-3">
          The app can only be used after installing the latest version. Install the new build below and open the app again.
        </p>

        {update.notes && (
          <div className="neu-inset-sm rounded-xl p-3 mb-3">
            <p className="text-[10px] font-semibold text-slate-500 mb-1">What's new</p>
            <p className="text-xs text-slate-600 leading-relaxed">{update.notes}</p>
          </div>
        )}

        <div className="neu-inset rounded-2xl p-3 mb-4 flex items-start gap-2" style={{ background: "rgba(255,140,66,0.12)" }}>
          <AlertTriangle className="w-4 h-4 text-sdl-orange shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            {canUninstallFirst
              ? "Tap the button below. Android will ask to remove the old SDL app — confirm it, and the new version's download starts automatically."
              : "Delete the existing SDL app from your phone first, then install the new version from the link."}
          </p>
        </div>

        {canUninstallFirst ? (
          <>
            <button
              onClick={uninstallThenInstall}
              className="sdl-gradient w-full h-12 rounded-2xl text-white font-semibold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform">
              <Download className="w-4 h-4" /> Remove old app &amp; install new
            </button>
            <a
              href={update.download_url}
              target="_blank"
              rel="noreferrer"
              className="w-full h-9 mt-2 rounded-xl text-slate-500 text-[11px] font-medium flex items-center justify-center">
              Download the new version only
            </a>
          </>
        ) : (
          <a
            href={update.download_url}
            target="_blank"
            rel="noreferrer"
            className="sdl-gradient w-full h-12 rounded-2xl text-white font-semibold text-sm shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform">
            <Download className="w-4 h-4" /> Update now
          </a>
        )}
      </div>
    </div>
  );
}
