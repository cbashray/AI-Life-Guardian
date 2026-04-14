import { NextResponse } from "next/server";

const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-4-26b-a4b-it:free";
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const EMERGENCY_FALLBACK_MODEL = "openrouter/auto";

function buildPrompt({ profile, goals, history }) {
  const safeProfile = profile || {};
  const safeGoals = Array.isArray(goals) ? goals : [];
  const safeHistory = Array.isArray(history) ? history : [];
  const trimmedHistory = safeHistory.slice(-140);

  return `
Generate exactly 4 practical daily suggestions for this user.
Each suggestion must be one sentence and action-oriented.
Do not repeat or closely paraphrase any historical suggestion listed below.
Do not include markdown.
Return JSON only in this exact shape:
{"suggestions":["...","...","...","..."]}

User profile:
- Name: ${safeProfile.name || "Unknown"}
- Age: ${safeProfile.age || "Unknown"}
- Profession: ${safeProfile.profession || "Unknown"}
- Main goals: ${safeProfile.goals || "Unknown"}

Tracked goals:
${safeGoals.length ? safeGoals.map((goal) => `- ${goal.title}: ${goal.current || 0}/${goal.target || 0}, deadline ${goal.deadline || "none"}`).join("\n") : "- No tracked goals yet"}

Previously used suggestions (do not repeat):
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

function parseSuggestionsPayload(text) {
  if (!text) {
    return null;
  }

  const cleaned = String(text).trim();

  const parseAndNormalize = (raw) => {
    const parsed = JSON.parse(raw);
    const suggestions = Array.isArray(parsed?.suggestions)
      ? parsed.suggestions.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

    const uniqueSuggestions = Array.from(new Set(suggestions)).slice(0, 4);
    if (uniqueSuggestions.length < 3) {
      return null;
    }

    return uniqueSuggestions;
  };

  try {
    return parseAndNormalize(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start < 0 || end <= start) {
      return null;
    }

    try {
      return parseAndNormalize(cleaned.slice(start, end + 1));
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
                  "You generate concise daily suggestions for a personal growth dashboard. Output must be valid JSON only.",
              },
              {
                role: "user",
                content: buildPrompt(body),
              },
            ],
            temperature: 0.9,
            max_tokens: 240,
          }),
        });

        const result = await response.json();
        if (!response.ok) {
          continue;
        }

        const reply = result?.choices?.[0]?.message?.content;
        const suggestions = parseSuggestionsPayload(reply);

        if (suggestions) {
          return NextResponse.json({ suggestions });
        }
      } catch {
        continue;
      }
    }

    return NextResponse.json({ error: "Unable to generate daily suggestions right now." }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "Failed to process daily suggestions request." }, { status: 500 });
  }
}