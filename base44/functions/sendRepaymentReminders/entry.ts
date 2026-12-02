import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  stageForOffset,
  stageLabel,
  buildReminderMessage,
} from "../../shared/reminderContent.ts";
import { sendSms, normalizeMobile } from "../../shared/sms.ts";
import { sendReminderEmail } from "../../shared/reminderMail.ts";
import { sendPush } from "../../shared/push.ts";

const IST = "Asia/Kolkata";
const DEFAULT_WEBSITE = "https://shubhdhanlakshmi.in/";

function istToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function dayDiff(a, b) {
  const toUtc = (s) => {
    const [y, m, d] = String(s).slice(0, 10).split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(a) - toUtc(b)) / 86400000);
}

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    // The daily automation runs without a signed-in user, so a missing session must not
    // kill the run; a caller that sends a token still has to be an admin.
    const hasToken = !!req.headers.get("authorization");
    const user = await base44.auth.me().catch(() => null);
    if (hasToken && !user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user && user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const force = body?.force === true;
    const dryRun = body?.dryRun === true;

    const settingsList = await base44.asServiceRole.entities.AppSettings.list();
    const settings = settingsList[0] || {};
    const websiteUrl = (settings.reminder_website_url || DEFAULT_WEBSITE).trim();
    const emailEnabled = settings.reminder_email_enabled !== false;
    const overdueRate = Number(settings.overdue_daily_rate) || 1;
    // SMS is OTP only: reminder texts are not sent.
    const smsEnabled = false;

    // Reminders are kept for 24 hours only — cleared here on every daily run.
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await base44.asServiceRole.entities.RepaymentReminder
      .deleteMany({ created_date: { $lt: cutoff } })
      .catch(() => {});

    const today = istToday();
    // The daily automation runs at 8:00 AM IST, so every run emails the reminders due today.
    const shouldSendEmail = emailEnabled && !dryRun;

    const loansPage = await base44.asServiceRole.entities.LoanApplication.filter(
      { status: { $in: ["disbursed", "overdue"] } },
      { limit: 500 }
    );
    const loans = loansPage.items || [];

    const candidates = [];
    for (const loan of loans) {
      if (!loan.due_date) continue;
      const offset = dayDiff(today, loan.due_date);
      const stage = stageForOffset(offset);
      if (!stage) continue;
      candidates.push({ loan, stage, offset });
    }

    if (candidates.length === 0) {
      return Response.json({ generated: 0, sent: 0, failed: 0, message: "No reminders scheduled for today" });
    }

    const existingPage = await base44.asServiceRole.entities.RepaymentReminder.filter(
      { loan_id: { $in: candidates.map((c) => c.loan.id) } },
      { limit: 500 }
    );
    const alreadyCreated = new Set((existingPage.items || []).map((r) => `${r.loan_id}:${r.stage}`));

    const userIds = [...new Set(candidates.map((c) => c.loan.user_id).filter(Boolean))];
    const users = userIds.length
      ? await base44.asServiceRole.entities.User.filter({ id: { $in: userIds } })
      : [];
    const userMap = {};
    users.forEach((u) => { userMap[u.id] = u; });

    const records = [];
    for (const { loan, stage, offset } of candidates) {
      if (alreadyCreated.has(`${loan.id}:${stage}`)) continue;
      const borrower = userMap[loan.user_id] || {};
      const overdueDays = Math.max(0, offset);
      const loanAmount = Number(loan.amount) || 0;
      const repaymentAmount = Number(loan.repayment_amount) || 0;
      const overdueAmount = overdueDays && !loan.overdue_waived
        ? Math.round((loanAmount * overdueDays * overdueRate) / 100)
        : 0;
      const userName = borrower.display_name || borrower.full_name || loan.user_name || "User";
      const base = {
        stage,
        userName,
        loanCode: loan.loan_id,
        loanAmount,
        repaymentAmount,
        dueDate: loan.due_date,
        overdueDays,
        overdueAmount,
        totalPayable: repaymentAmount + overdueAmount,
        waived: !!loan.overdue_waived,
        websiteUrl,
      };
      records.push({
        loan_id: loan.id,
        loan_code: loan.loan_id || "",
        user_id: loan.user_id || "",
        user_name: userName,
        user_mobile: loan.user_mobile || borrower.mobile_number || "",
        user_email: borrower.email || "",
        stage,
        stage_label: stageLabel(stage),
        scheduled_for: today,
        due_date: loan.due_date,
        loan_amount: loanAmount,
        repayment_amount: repaymentAmount,
        overdue_days: overdueDays,
        overdue_amount: overdueAmount,
        total_payable: repaymentAmount + overdueAmount,
        whatsapp_message: buildReminderMessage(base),
        email_status: shouldSendEmail && borrower.email ? "pending" : "skipped",
        sms_status: smsEnabled && normalizeMobile(loan.user_mobile || borrower.mobile_number) ? "pending" : "skipped",
      });
    }

    if (dryRun) {
      return Response.json({
        generated: 0,
        dryRun: true,
        wouldCreate: records.map((r) => ({ loan: r.loan_code, stage: r.stage, email: r.user_email })),
      });
    }

    if (records.length > 0) {
      await base44.asServiceRole.entities.RepaymentReminder.bulkCreate(records);

      // Best-effort native push, so a reminder reaches the borrower even with the app closed.
      await Promise.allSettled(
        records
          .filter((r) => r.user_id)
          .slice(0, 50)
          .map((r) =>
            sendPush(base44, {
              userId: r.user_id,
              title: `Repayment ${r.stage_label}`,
              content: `₹${r.total_payable} payable${r.due_date ? ` by ${r.due_date}` : ""}. Open SDL to repay.`,
            })
          )
      );
    }

    // Automatic SMS to the borrower's mobile (Fast2SMS) — every reminder goes out by text.
    let smsSent = 0;
    let smsFailed = 0;
    try {
      const smsPage = await base44.asServiceRole.entities.RepaymentReminder.filter(
        { scheduled_for: today, sms_status: { $ne: "sent" } },
        { sort: "-created_date", limit: 100 }
      );
      const smsPending = smsEnabled
        ? (smsPage.items || []).filter((r) => normalizeMobile(r.user_mobile).length === 10)
        : [];
      const smsUpdates = [];
      for (const batch of chunk(smsPending, 6)) {
        const results = await Promise.allSettled(
          batch.map(async (record) => {
            const result = await sendSms(record.user_mobile, record.whatsapp_message);
            if (!result.ok) throw new Error(result.error || "SMS failed");
            return record.id;
          })
        );
        results.forEach((result, index) => {
          const record = batch[index];
          if (result.status === "fulfilled") {
            smsSent += 1;
            smsUpdates.push({ id: record.id, sms_status: "sent" });
          } else {
            smsFailed += 1;
            smsUpdates.push({
              id: record.id,
              sms_status: "failed",
              sms_error: String(result.reason?.message || "SMS failed").slice(0, 300),
            });
          }
        });
      }
      if (smsUpdates.length) await base44.asServiceRole.entities.RepaymentReminder.bulkUpdate(smsUpdates);
    } catch (e) {
      // SMS must never block the reminder run.
    }

    if (!shouldSendEmail) {
      return Response.json({
        generated: records.length,
        sent: 0,
        failed: 0,
        sms_sent: smsSent,
        sms_failed: smsFailed,
        message: "Reminder emails are turned off in settings. WhatsApp messages are ready to copy.",
      });
    }

    // Any reminder due today that still has a recipient and no sent email goes out now.
    const pendingPage = await base44.asServiceRole.entities.RepaymentReminder.filter(
      { email_status: { $in: ["pending", "skipped"] }, scheduled_for: today },
      { sort: "-created_date", limit: 100 }
    );
    const pending = (pendingPage.items || []).filter((r) => r.user_email);
    if (pending.length === 0) {
      return Response.json({ generated: records.length, sent: 0, failed: 0, message: "Nothing pending to email" });
    }

    let sent = 0;
    const failedUpdates = [];
    const sentUpdates = [];

    for (const batch of chunk(pending, 6)) {
      const results = await Promise.allSettled(
        batch.map(async (record) => {
          const result = await sendReminderEmail(base44, record, websiteUrl);
          if (!result.ok) throw new Error(result.error || "send failed");
          return record.id;
        })
      );

      results.forEach((result, index) => {
        const record = batch[index];
        if (result.status === "fulfilled") {
          sent += 1;
          sentUpdates.push({ id: record.id, email_status: "sent", email_sent_at: new Date().toISOString() });
        } else {
          failedUpdates.push({
            id: record.id,
            email_status: "failed",
            email_error: String(result.reason?.message || result.reason || "send failed").slice(0, 400),
          });
        }
      });
    }

    if (sentUpdates.length) await base44.asServiceRole.entities.RepaymentReminder.bulkUpdate(sentUpdates);
    if (failedUpdates.length) await base44.asServiceRole.entities.RepaymentReminder.bulkUpdate(failedUpdates);

    return Response.json({ generated: records.length, sent, failed: failedUpdates.length, sms_sent: smsSent, sms_failed: smsFailed });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}