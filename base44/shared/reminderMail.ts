import { buildRawMessage } from "./emailTemplate.ts";
import { buildReminderEmailHtml, reminderSubject } from "./reminderContent.ts";

const FROM_ADDRESS = "shubhdhanlakshmifund@gmail.com";

// Sends one repayment reminder email through the connected Gmail account.
// Shared by the daily run and the admin's per-reminder Email button.
export async function sendReminderEmail(base44: any, record: any, websiteUrl: string) {
  if (!record?.user_email) return { ok: false, error: "No email address on this reminder" };

  let accessToken = "";
  try {
    const connection = await base44.asServiceRole.connectors.getConnection("gmail");
    accessToken = connection?.accessToken || "";
  } catch (e) {
    accessToken = "";
  }
  if (!accessToken) return { ok: false, error: "Gmail is not connected" };

  const base = {
    stage: record.stage,
    userName: record.user_name,
    loanCode: record.loan_code,
    loanAmount: record.loan_amount,
    repaymentAmount: record.repayment_amount,
    dueDate: record.due_date,
    overdueDays: record.overdue_days || 0,
    overdueAmount: record.overdue_amount || 0,
    waived: (record.overdue_days || 0) > 0 && !(record.overdue_amount || 0),
    totalPayable: record.total_payable,
    websiteUrl,
  };

  const raw = buildRawMessage(
    record.user_email,
    FROM_ADDRESS,
    reminderSubject(record.stage, record.total_payable || record.repayment_amount, record.overdue_days || 0),
    buildReminderEmailHtml(base)
  );

  try {
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, error: errText.slice(0, 300) };
    }
    return { ok: true, error: "" };
  } catch (e: any) {
    return { ok: false, error: String(e?.message || "Email failed").slice(0, 300) };
  }
}