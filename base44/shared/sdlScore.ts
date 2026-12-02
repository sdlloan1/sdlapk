// SDL Score — same rules as the app's src/lib/sdlScore.js, used by server code
// that shows a borrower's score to their referrer or partner.
export const SCORE_BANDS = [
  { label: "Excellent", min: 750, max: 900 },
  { label: "Good", min: 700, max: 749 },
  { label: "Fair", min: 650, max: 699 },
  { label: "Poor", min: 300, max: 649 },
];

const HISTORY_STATUSES = ["disbursed", "overdue", "repaid", "pending_verification"];

function dayValue(d: any) {
  const [y, m, dd] = String(d).slice(0, 10).split("-").map(Number);
  if (!y || !m || !dd) return null;
  return Date.UTC(y, m - 1, dd);
}

function daysBetween(a: any, b: any) {
  const va = dayValue(a);
  const vb = dayValue(b);
  if (va === null || vb === null) return 0;
  return Math.round((va - vb) / 86400000);
}

function istToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function computeSdlScore(loans: any[] = []) {
  const history = (loans || []).filter((l) => HISTORY_STATUSES.includes(l.status));
  if (history.length === 0) return { score: null, band: null, hasHistory: false };

  const today = istToday();
  let score = 750;

  history.forEach((loan) => {
    if (loan.status === "repaid") {
      const late = loan.repaid_date ? Math.max(0, daysBetween(loan.repaid_date, loan.due_date)) : 0;
      if (late === 0) score += 45;
      else score -= Math.min(150, 30 + late * 5);
    } else {
      const byDue = loan.status === "overdue" ? Math.max(0, daysBetween(today, loan.due_date)) : 0;
      const days = Math.max(byDue, Number(loan.overdue_days) || 0);
      if (days > 0) score -= Math.min(220, days * 10);
    }
  });

  score = Math.max(300, Math.min(900, Math.round(score)));
  const band = SCORE_BANDS.find((b) => score >= b.min && score <= b.max) || null;
  return { score, band, hasHistory: true };
}