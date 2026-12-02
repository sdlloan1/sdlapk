import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { computeSdlScore } from "../../shared/sdlScore.ts";

// Gives an SDL partner the SDL score of the borrowers whose loans use their capital.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const assignmentPage = await base44.asServiceRole.entities.PartnerLoanAssignment.filter(
      { partner_id: user.id },
      { limit: 200 }
    );
    const assignments = assignmentPage.items || [];
    if (assignments.length === 0) return Response.json({ scores: {} });

    const loanIds = [...new Set(assignments.map((a) => a.loan_id).filter(Boolean))];
    if (loanIds.length === 0) return Response.json({ scores: {} });

    const loanPage = await base44.asServiceRole.entities.LoanApplication.filter(
      { id: { $in: loanIds } },
      { limit: 200 }
    );
    const loans = loanPage.items || [];

    const borrowerIds = [...new Set(loans.map((l) => l.user_id).filter(Boolean))];
    const borrowerLoans = borrowerIds.length
      ? (await base44.asServiceRole.entities.LoanApplication.filter(
          { user_id: { $in: borrowerIds } },
          { limit: 500 }
        )).items || []
      : [];

    const loansByUser: Record<string, any[]> = {};
    borrowerLoans.forEach((l) => {
      if (!loansByUser[l.user_id]) loansByUser[l.user_id] = [];
      loansByUser[l.user_id].push(l);
    });

    const scores: Record<string, any> = {};
    loans.forEach((loan) => {
      const { score, band } = computeSdlScore(loansByUser[loan.user_id] || []);
      scores[loan.id] = { score, band: band?.label || null };
    });

    return Response.json({ scores });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}