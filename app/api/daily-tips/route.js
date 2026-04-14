import { NextResponse } from "next/server";

const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const EMERGENCY_FALLBACK_MODEL = "openrouter/auto";

function buildPrompt({ profile, goals, history }) {
  const safeProfile = profile || {};
  const safeGoals = Array.isArray(goals) ? goals : [];
  const safeHistory = Array.isArray(history) ? history : [];
  const trimmedHistory = safeHistory.slice(-120);

  return `
Generate exactly 3 short and practical self-improvement tips for today.
Each tip must be different from all historical tips listed below.
Avoid repeating the same idea, wording, or sentence structure.
Do not include markdown.
Return JSON only in this exact shape:
{"career":"...","money":"...","health":"..."}

User profile:
- Name: ${safeProfile.name || "Unknown"}
- Age: ${safeProfile.age || "Unknown"}
- Profession: ${safeProfile.profession || "Unknown"}
- Main goals: ${safeProfile.goals || "Unknown"}

Tracked goals:
${safeGoals.length ? safeGoals.map((goal) => `- ${goal.title}: ${goal.current || 0}/${goal.target || 0}, deadline ${goal.deadline || "none"}`).join("\n") : "- No tracked goals yet"}

Previously used tips (do not repeat these):
${trimmedHistory.length ? trimmedHistory.map((item) => `- ${item}`).join("\n") : "- None"}
  `.trim();
}

function getModelCandidates() {
  const rawFallbacks = process.env.OPENROUTER_FALLBACK_MODELS || "";
  const fallbackModels = rawFallbacks
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set([DEFAULT_MODEL, ...fallbackModels, EMERGENCY_FALLBACK_MODEL]));
}

function parseTipsPayload(text) {
  if (!text) {
    return null;
  }

  const cleaned = String(text).trim();

  try {
    const parsed = JSON.parse(cleaned);
    const normalized = {
      career: String(parsed?.career || "").trim(),
      money: String(parsed?.money || "").trim(),
      health: String(parsed?.health || "").trim(),
    };

    if (!normalized.career || !normalized.money || !normalized.health) {
      return null;
    }

    return normalized;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start < 0 || end <= start) {
      return null;
    }

    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      const normalized = {
        career: String(parsed?.career || "").trim(),
        money: String(parsed?.money || "").trim(),
        health: String(parsed?.health || "").trim(),
      };

      if (!normalized.career || !normalized.money || !normalized.health) {
        return null;
      }

      return normalized;
    } catch {
      return null;
    }
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: "Missing OPENROUTER_API_KEY." }, { status: 500 });
    }

    const modelCandidates = getModelCandidates();

    for (let modelIndex = 0; modelIndex < modelCandidates.length; modelIndex += 1) {
      const model = modelCandidates[modelIndex];

      try {
        const response = await fetch(OPENROUTER_API_URL, {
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
                  "You generate concise daily tips for productivity, finance, and health. Output must be valid JSON only.",
              },
              {
                role: "user",
                content: buildPrompt(body),
              },
            ],
            temperature: 0.85,
            max_tokens: 200,
          }),
        });

        const result = await response.json();
        if (!response.ok) {
          continue;
        }

        const reply = result?.choices?.[0]?.message?.content;
        const tips = parseTipsPayload(reply);

        if (tips) {
          return NextResponse.json({ tips });
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json({ error: "Unable to generate daily tips right now." }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "Failed to process daily tips request." }, { status: 500 });
  }
}