import React, { useMemo } from "react";
import { Smartphone, CheckCircle2, Clock, BellRing } from "lucide-react";

function when(v) {
  if (!v) return "";
  return new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// Who has the app on their phone, on which version, and who still has to install
// the latest published update.
export default function AppUpdateStatus({ users = [], latest }) {
  const installed = useMemo(() => users.filter((u) => u.app_installed), [users]);

  const { upToDate, pending } = useMemo(() => {
    if (!latest) return { upToDate: [], pending: installed };
    const version = String(latest.version || "").trim();
    const done = [];
    const waiting = [];
    installed.forEach((u) => {
      if (String(u.app_version || "").trim() === version) done.push(u);
      else waiting.push(u);
    });
    return { upToDate: done, pending: waiting };
  }, [installed, latest]);

  const nameOf = (u) => u.display_name || u.full_name || u.email || "User";

  return (
    <div>
      <p className="text-xs font-bold text-slate-600 mb-2 flex items-center gap-1">
        <BellRing className="w-3.5 h-3.5 text-slate-400" /> App Update Status
      </p>

      {!latest ? (
        <p className="text-[11px] text-slate-400 py-2">No update has been published yet.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="rounded-lg border border-slate-200 px-2.5 py-2">
              <p className="text-[10px] text-slate-400">Latest version</p>
              <p className="text-sm font-bold text-slate-700">v{latest.version}</p>
              <p className="text-[9px] text-slate-400">{when(latest.sent_at || latest.created_date)}</p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2">
              <p className="text-[10px] text-emerald-600">Up to date</p>
              <p className="text-sm font-bold text-emerald-700">{upToDate.length}</p>
            </div>
            <div className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-2">
              <p className="text-[10px] text-orange-600">Update pending</p>
              <p className="text-sm font-bold text-orange-700">{pending.length}</p>
            </div>
          </div>

          {pending.length === 0 ? (
            <p className="text-[11px] text-slate-400 py-1">Everyone with the app installed is on the latest version.</p>
          ) : (
            <div className="space-y-1.5">
              {pending.slice(0, 15).map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-2 rounded-lg border border-orange-100 bg-orange-50/60 px-2.5 py-1.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-700 truncate">{nameOf(u)}</p>
                    <p className="text-[10px] text-slate-500 truncate">{u.mobile_number || u.email || "No contact"}</p>
                  </div>
                  <span className="text-[9px] font-bold text-orange-700 bg-orange-100 rounded-full px-2 py-0.5 shrink-0 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {u.app_version ? `on v${u.app_version}` : "not installed yet"}
                  </span>
                </div>
              ))}
              {pending.length > 15 && (
                <p className="text-[10px] text-slate-400">+{pending.length - 15} more users pending</p>
              )}
            </div>
          )}
        </>
      )}

      <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
        <Smartphone className="w-3 h-3" /> {installed.length} user{installed.length === 1 ? "" : "s"} use the app on their phone
        {upToDate.length > 0 && (
          <span className="text-emerald-600 flex items-center gap-0.5 ml-1">
            <CheckCircle2 className="w-3 h-3" /> {upToDate.length} updated
          </span>
        )}
      </p>
    </div>
  );
}
