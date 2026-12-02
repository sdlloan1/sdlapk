import React, { useState } from "react";
import NeuInput from "@/components/NeuInput";
import { Calculator, TrendingUp, PiggyBank, Wallet } from "lucide-react";

const MAX_MONTHS = 600;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const inr = (value) => `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(value || 0))}`;
const inr2 = (value) => `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value || 0)}`;

// Month 1: (x) * (1 + r). Month n: (previous total + x) * (1 + r)
// Rows are labelled by calendar month and year, starting from the chosen year.
function buildSchedule(amount, months, rate, startYear) {
  const rows = [];
  let total = 0;
  for (let m = 1; m <= months; m++) {
    const opening = total;
    const before = opening + amount;
    const closing = before * (1 + rate / 100);
    rows.push({
      month: m,
      label: `${MONTH_NAMES[(m - 1) % 12]} ${startYear + Math.floor((m - 1) / 12)}`,
      opening,
      sip: amount,
      before,
      closing,
    });
    total = closing;
  }
  return rows;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR + i);
const DEFAULTS = { amount: 1000, months: 5, rate: 18, startYear: CURRENT_YEAR + 1 };

export default function SipCalculator() {
  const [amount, setAmount] = useState(DEFAULTS.amount);
  const [months, setMonths] = useState(DEFAULTS.months);
  const [rate, setRate] = useState(DEFAULTS.rate);
  const [startYear, setStartYear] = useState(DEFAULTS.startYear);
  const [rows, setRows] = useState(() => buildSchedule(DEFAULTS.amount, DEFAULTS.months, DEFAULTS.rate, DEFAULTS.startYear));

  const calculate = () => {
    const a = Math.max(0, Number(amount) || 0);
    const n = Math.min(MAX_MONTHS, Math.max(1, Math.floor(Number(months) || 1)));
    const r = Number(rate) || 0;
    setRows(buildSchedule(a, n, r, Number(startYear) || CURRENT_YEAR));
  };

  const invested = rows.reduce((s, r) => s + r.sip, 0);
  const finalAmount = rows.length ? rows[rows.length - 1].closing : 0;
  const gain = finalAmount - invested;

  return (
    <div className="neu-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Calculator className="w-4 h-4 text-sdl-orange" />
        <div>
          <h3 className="text-sm font-bold text-slate-600">Monthly Compounding SIP Calculator</h3>
          <p className="text-[10px] text-slate-400 mt-0.5">Each month: (previous total + SIP) × (1 + rate%)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Monthly SIP Amount (₹)</label>
          <NeuInput type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1000" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Number of Months</label>
          <NeuInput type="number" min={1} max={MAX_MONTHS} value={months} onChange={(e) => setMonths(e.target.value)} placeholder="5" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Monthly Growth Rate (%)</label>
          <NeuInput type="number" min={0} value={rate} onChange={(e) => setRate(e.target.value)} placeholder="18" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-2 ml-1">Starting Year</label>
          <select
            value={startYear}
            onChange={(e) => setStartYear(Number(e.target.value))}
            className="neu-input w-full h-12 px-3 text-sm text-slate-700"
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={calculate}
        className="sdl-gradient h-11 w-full rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg"
      >
        <Calculator className="w-4 h-4" /> Calculate
      </button>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SummaryTile icon={Wallet} label="Total Invested" value={inr(invested)} tone="text-slate-700" bg="bg-slate-100" />
        <SummaryTile icon={TrendingUp} label="Total Gain" value={inr(gain)} tone="text-sdl-green" bg="bg-emerald-100" />
        <SummaryTile icon={PiggyBank} label="Final Amount" value={inr(finalAmount)} tone="text-sdl-orange" bg="bg-orange-100" />
      </div>

      <div className="neu-inset-sm rounded-xl p-2">
        <div className="max-h-80 overflow-y-auto overflow-x-auto">
          <table className="w-full text-[11px] min-w-[520px]">
            <thead className="sticky top-0 bg-[#E8EAF2] z-10">
              <tr className="text-slate-500">
                <th className="text-left font-semibold px-2 py-2">Month</th>
                <th className="text-right font-semibold px-2 py-2">Opening Balance</th>
                <th className="text-right font-semibold px-2 py-2">SIP Added</th>
                <th className="text-right font-semibold px-2 py-2">Before +{rate || 0}%</th>
                <th className="text-right font-semibold px-2 py-2">Closing Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month} className="border-t border-white/60">
                  <td className="px-2 py-2">
                    <span className="font-bold text-slate-700">{r.label}</span>
                    <span className="block text-[9px] text-slate-400">Month {r.month}</span>
                  </td>
                  <td className="px-2 py-2 text-right text-slate-600">{inr2(r.opening)}</td>
                  <td className="px-2 py-2 text-right text-slate-600">{inr2(r.sip)}</td>
                  <td className="px-2 py-2 text-right text-slate-600">{inr2(r.before)}</td>
                  <td className="px-2 py-2 text-right font-semibold text-sdl-orange">{inr2(r.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryTile({ icon: Icon, label, value, tone, bg }) {
  return (
    <div className="neu-inset-sm rounded-xl p-3">
      <div className={`w-8 h-8 rounded-full ${bg} flex items-center justify-center mb-2`}>
        <Icon className={`w-4 h-4 ${tone}`} />
      </div>
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className={`text-sm font-bold ${tone}`}>{value}</p>
    </div>
  );
}