import React, { useEffect, useState } from "react";
import { Gauge, Info } from "lucide-react";
import { computeSdlScore, SCORE_BANDS } from "@/lib/sdlScore";

const storageKey = (userId) => `sdl_score_seen_${userId}`;

export default function SdlScoreCard({ loans = [], user }) {
  const { score, band } = computeSdlScore(loans);
  const [display, setDisplay] = useState(score || 0);

  // Count the score up when it has grown since the user last saw it.
  useEffect(() => {
    if (!score) {
      setDisplay(0);
      return;
    }
    let previous = 0;
    if (user?.id) {
      try {
        previous = Number(localStorage.getItem(storageKey(user.id)) || 0);
      } catch (e) {
        previous = 0;
      }
      try {
        localStorage.setItem(storageKey(user.id), String(score));
      } catch (e) {}
    }

    const from = previous > 0 && previous < score ? previous : score;
    if (from === score) {
      setDisplay(score);
      return;
    }

    const startedAt = performance.now();
    const duration = 1200;
    let frame;
    const step = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(from + (score - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [score, user?.id]);

  return (
    <div className="neu-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-9 h-9 rounded-full sdl-gradient flex items-center justify-center">
          <Gauge className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-bold text-slate-600">
            SDL Score <span className="text-[10px] font-medium text-slate-400">(Not CIBIL score)</span>
          </h3>
          <p className="text-[10px] text-slate-400">Your creditworthiness, 300 – 900</p>
        </div>
        {score && (
          <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${band.bg} ${band.text}`}>{band.label}</span>
        )}
      </div>

      {score ? (
        <div className="neu-inset rounded-2xl p-4 text-center mb-3">
          <p className={`text-4xl font-extrabold ${band.text} leading-none tabular-nums`}>{display}</p>
          <p className="text-[10px] text-slate-400 mt-1">out of 900</p>
        </div>
      ) : (
        <div className="neu-inset rounded-2xl p-4 mb-3 text-center">
          <p className="text-xs text-slate-500 leading-relaxed">
            The SDL score will generate after your good transaction.
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        {SCORE_BANDS.map((b) => {
          const here = score && score >= b.min && score <= b.max;
          return (
            <div
              key={b.label}
              className={`flex items-center justify-between rounded-xl px-3 py-2 ${here ? "neu-inset-sm" : ""}`}
            >
              <span className="text-xs font-semibold text-slate-600">
                {b.min} – {b.max} <span className={`${b.text}`}>({b.label})</span>
              </span>
              {here && <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wide">You are here</span>}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
        <p className="text-[10px] text-slate-400 leading-relaxed">
          How score is calculated: it tracks whether you repay the loan amount on time. Even a single late payment,
          overdue time or default significantly drops your score.
        </p>
      </div>
    </div>
  );
}