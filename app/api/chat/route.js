import { NextResponse } from "next/server";

const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_RETRIES_PER_MODEL = 0;
const RETRY_BACKOFF_BASE_MS = 350;
const MAX_OUTPUT_TOKENS = 220;
const EMERGENCY_FALLBACK_MODEL = "openrouter/auto";

function buildPrompt({ message, profile, goals, history }) {
  const safeProfile = profile || {};
  const safeGoals = Array.isArray(goals) ? goals : [];
  const recentHistory = Array.isArray(history) ? history.slice(-6) : [];

  return `
You are AI Life Guardian, a supportive assistant for goal planning, career guidance, money-saving advice, routines, and reminders.
Keep replies practical, warm, and concise.
Use short paragraphs or short numbered lists.
Do not use markdown headings.
Keep the answer easy to scan on a chat screen.

User profile:
- Name: ${safeProfile.name || "Unknown"}
- Age: ${safeProfile.age || "Unknown"}
- Profession: ${safeProfile.profession || "Unknown"}
- Main goals: ${safeProfile.goals || "Unknown"}

Tracked goals:
${safeGoals.length ? safeGoals.map((goal) => `- ${goal.title}: ${goal.current || 0}/${goal.target || 0}, deadline ${goal.deadline || "none"}`).join("\n") : "- No tracked goals yet"}

Recent conversation:
${recentHistory.length ? recentHistory.map((item) => `- ${item.role}: ${item.text}`).join("\n") : "- No recent conversation"}

User message:
${message}
  `.trim();
}

function sanitizeReply(reply) {
  return (reply || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildSafeFallbackReply({ profile, goals, message }) {
  const name = profile?.name?.trim() || "there";
  const safeGoals = Array.isArray(goals) ? goals : [];
  const activeGoal = safeGoals[0];

  if (activeGoal) {
    return [
      `I could not reach the AI model in time, ${name}, but I can still help right now.`,
      "",
      `Quick suggestion for your current goal **${activeGoal.title}**:`,
      "1. Define one small next step you can finish today.",
      "2. Set a fixed time block (25-30 mins) for that step.",
      "3. Review progress tonight and update your target if needed.",
      "",
      `If you want, I can break this goal into a 7-day plan from your message: \"${String(message || "").slice(0, 80)}\".`,
    ].join("\n");
  }

  return [
    `I could not reach the AI model in time, ${name}, but I can still help right now.`,
    "",
    "Try this starter plan:",
    "1. Pick one goal for this week.",
    "2. Set a measurable target.",
    "3. Add one reminder for tomorrow.",
    "",
    "Reply with your goal and I will structure it step-by-step.",
  ].join("\n");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getModelCandidates() {
  const rawFallbacks = process.env.OPENROUTER_FALLBACK_MODELS || "";
  const fallbackModels = rawFallbacks
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set([DEFAULT_MODEL, ...fallbackModels, EMERGENCY_FALLBACK_MODEL]));
}

function getModelOutputTokens(modelIndex) {
  if (modelIndex === 0) {
    return MAX_OUTPUT_TOKENS;
  }

  if (modelIndex === 1) {
    return 180;
  }

  return 140;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const message = body?.message?.trim();

    if (!message) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: "Missing OPENROUTER_API_KEY." }, { status: 500 });
    }

    const modelCandidates = getModelCandidates();
    let lastStatus = 500;
    let lastError = "OpenRouter request failed.";

    for (let modelIndex = 0; modelIndex < modelCandidates.length; modelIndex += 1) {
      const model = modelCandidates[modelIndex];
      const modelMaxTokens = getModelOutputTokens(modelIndex);

      for (let attempt = 0; attempt <= MAX_RETRIES_PER_MODEL; attempt += 1) {
        let response;
        let result;

        try {
          response = await fetch(OPENROUTER_API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${apiKey}`,
              "HTTP-Referer": process.env.APP_BASE_URL || "http://localhost:3000",
              "X-Title": "AI Life Guardian",
            },
            body: JSON.stringify({
              model,
              messages: [
                {
                  role: "system",
                  content:
                    "You are AI Life Guardian, a supportive assistant for goal planning, career guidance, money-saving advice, routines, and reminders. Keep replies practical, warm, and concise. Use short paragraphs or short numbered lists. Do not use markdown headings. Keep the answer easy to scan on a chat screen.",
                },
                {
                  role: "user",
                  content: buildPrompt(body),
                },
              ],
              temperature: 0.7,
              max_tokens: modelMaxTokens,
            }),
          });

          result = await response.json();
        } catch (error) {
          lastStatus = 500;
          lastError = "OpenRouter request failed.";

          break;
        }

        if (response.ok) {
          const reply = sanitizeReply(result?.choices?.[0]?.message?.content);

          if (!reply) {
            return NextResponse.json({ error: "AI provider returned an empty reply." }, { status: 502 });
          }

          return NextResponse.json({ reply });
        }

        lastStatus = response.status;
        lastError = result?.error?.message || "OpenRouter request failed.";

        const isRetriable = response.status === 429 || response.status >= 500;
        const canRetry = attempt < MAX_RETRIES_PER_MODEL;

        if (isRetriable && canRetry) {
          const backoffMs = RETRY_BACKOFF_BASE_MS * 2 ** attempt;
          await sleep(backoffMs);
          continue;
        }

        break;
      }
    }

    console.error("OpenRouter API error:", lastStatus, lastError);

    const safeReply = buildSafeFallbackReply(body);
    return NextResponse.json(
      {
        reply: safeReply,
        degraded: true,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("OpenRouter route failure:", error);
    const safeReply = buildSafeFallbackReply({});
    return NextResponse.json({ reply: safeReply, degraded: true }, { status: 200 });
  }
}
