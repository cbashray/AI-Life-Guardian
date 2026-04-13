import { NextResponse } from "next/server";

const RESEND_API_URL = "https://api.resend.com/emails";

function buildReminderEmail(reminder) {
  const dueText = reminder?.dueTime ? `${reminder.dueDate} ${reminder.dueTime}` : reminder?.dueDate;

  return {
    subject: `Reminder: ${reminder?.text || "Task due"}`,
    text: [
      "AI Life Guardian Reminder",
      "",
      `Reminder: ${reminder?.text || "Your task"}`,
      `Due: ${dueText || "Now"}`,
      "",
      "Open AI Life Guardian to update your progress.",
    ].join("\n"),
  };
}

export async function POST(request) {
  try {
    const body = await request.json();
    const to = String(body?.to || "").trim().toLowerCase();
    const reminder = body?.reminder || {};

    if (!to || !reminder?.text) {
      return NextResponse.json({ error: "Recipient and reminder text are required." }, { status: 400 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.REMINDER_FROM_EMAIL;

    if (!apiKey || !from) {
      return NextResponse.json({ error: "Email service is not configured." }, { status: 500 });
    }

    const emailContent = buildReminderEmail(reminder);

    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: emailContent.subject,
        text: emailContent.text,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      const apiError = result?.message || result?.error?.message || "Failed to send reminder email.";
      return NextResponse.json({ error: apiError }, { status: response.status });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Reminder email route failure:", error);
    return NextResponse.json({ error: "Unable to send reminder email right now." }, { status: 500 });
  }
}
