"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardNav from "../components/DashboardNav";
import { addCustomReminder, addGoal, getCurrentUserEmail, getGoals, getProfile } from "../../lib/localData";

const starterPrompts = ["Which job is better for me?", "How to save money?", "How should I improve my current goals?"];
const CHAT_STORAGE_PREFIX = "alg_chat_history_";
const CHAT_COOLDOWN_MS = 2000;

function isAddGoalRequest(text) {
  const normalized = text.toLowerCase();
  return normalized.includes("add this goal") || normalized.includes("add to my goal") || normalized.includes("add this to my goal");
}

function buildGoalFromChat(history) {
  const combinedHistory = history.map((item) => item.text.toLowerCase()).join(" ");

  if (combinedHistory.includes("6-day gym plan")) {
    return {
      title: "Follow 6-day gym plan",
      target: 6,
      current: 0,
      deadline: "",
    };
  }

  if (combinedHistory.includes("gym") || combinedHistory.includes("workout") || combinedHistory.includes("fitness")) {
    return {
      title: "Start gym routine",
      target: 3,
      current: 0,
      deadline: "",
    };
  }

  return null;
}

function normalizeDateInput(value) {
  if (!value) {
    return "";
  }

  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const match = trimmed.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (!match) {
    return "";
  }

  const day = match[1].padStart(2, "0");
  const month = match[2].padStart(2, "0");
  const year = match[3];
  return `${year}-${month}-${day}`;
}

function getRelativeDateLabel(value) {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized !== "today" && normalized !== "tomorrow") {
    return "";
  }

  const date = new Date();
  if (normalized === "tomorrow") {
    date.setDate(date.getDate() + 1);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayDateLabel() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeTimeInput(value) {
  if (!value) {
    return "";
  }

  const trimmed = value.trim().toLowerCase();
  const match = trimmed.match(/^(\d{1,2})(?::(\d{2}))?(?:\s*([ap]m))?$/);

  if (!match) {
    return "";
  }

  let hour = Number(match[1]);
  const minute = String(match[2] ?? "00").padStart(2, "0");
  const meridiem = match[3];

  if (hour > 23 || Number(minute) > 59) {
    return "";
  }

  if (meridiem) {
    if (hour < 1 || hour > 12) {
      return "";
    }

    if (meridiem === "pm" && hour !== 12) {
      hour += 12;
    }

    if (meridiem === "am" && hour === 12) {
      hour = 0;
    }
  }

  return `${String(hour).padStart(2, "0")}:${minute}`;
}

function parseGoalDetails(text) {
  const normalized = text.toLowerCase();
  const isGoalCommand = /\b(add|create|set)\b/.test(normalized) && /\bgoal\b/.test(normalized);

  if (!isGoalCommand) {
    return null;
  }

  const titleMatch =
    text.match(/(?:goal(?:\s+name|\s+title)?|title)\s*[:=-]\s*([^,;\n]+)/i) ||
    text.match(/(?:add|create|set)\s+(?:a\s+)?goal\s+(?:named|called)\s+([^,;\n]+)/i);
  const targetMatch = text.match(/(?:target|goal\s+target)\s*[:=-]?\s*(\d+)/i);
  const currentMatch = text.match(/(?:current|progress|saved)\s*[:=-]?\s*(\d+)/i);
  const deadlineMatch = text.match(
    /(?:deadline|due\s+date|due)\s*[:=-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4})/i,
  );

  return {
    title: titleMatch ? titleMatch[1].trim() : "",
    target: targetMatch ? Number(targetMatch[1]) : NaN,
    current: currentMatch ? Number(currentMatch[1]) : 0,
    deadline: normalizeDateInput(deadlineMatch ? deadlineMatch[1] : ""),
  };
}

function parseReminderDetails(text) {
  const normalized = text.toLowerCase();
  const isReminderCommand =
    (/\b(add|create|set)\b/.test(normalized) && /\breminder\b/.test(normalized)) ||
    /\bremind\s+me\b/.test(normalized);

  if (!isReminderCommand) {
    return null;
  }

  const nameMatch =
    text.match(/(?:reminder(?:\s+name|\s+title)?|name|title)\s*[:=-]\s*([^,;\n]+)/i) ||
    text.match(/(?:add|create|set)\s+(?:a\s+)?reminder\s+(?:to\s+)?([^,;\n]+?)(?=\s+(?:on|by|for|at|today|tomorrow)\b|$)/i) ||
    text.match(/remind\s+me\s+to\s+([^,;\n]+?)(?=\s+(?:on|by|for|at|today|tomorrow)\b|$)/i) ||
    text.match(/(?:add|create|set)\s+(.+?)\s+reminder(?=\s+(?:on|by|for|at|today|tomorrow)\b|$)/i);
  const dateMatch = text.match(
    /(?:on|by|for|due\s+date|due)\s*[:=-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-]\d{4}|today|tomorrow)/i,
  );
  const fallbackRelativeDateMatch = text.match(/\b(today|tomorrow)\b/i);
  const timeMatch = text.match(/(?:time|at)\s*[:=-]?\s*(\d{1,2}(?::\d{2})?(?:\s*[ap]m)?)/i);
  const isRecurring = /\b(weekdays|weekday|daily|every day|everyday)\b/i.test(text);

  const rawDateValue = dateMatch ? dateMatch[1] : fallbackRelativeDateMatch ? fallbackRelativeDateMatch[1] : "";
  const normalizedDate = normalizeDateInput(rawDateValue) || getRelativeDateLabel(rawDateValue) || (isRecurring ? getTodayDateLabel() : "");

  let reminderText = nameMatch ? nameMatch[1].trim() : "";
  if (isRecurring && reminderText && !/\bweekdays\b/i.test(reminderText)) {
    reminderText = `${reminderText} (weekdays)`;
  }

  return {
    text: reminderText,
    dueDate: normalizedDate,
    dueTime: normalizeTimeInput(timeMatch ? timeMatch[1] : ""),
  };
}

function renderMessageWithBold(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`bold_${index}`}>{part.slice(2, -2)}</strong>;
    }

    return <span key={`text_${index}`}>{part}</span>;
  });
}

export default function ChatPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      id: "initial_ai_message",
      role: "ai",
      text: "I am your AI Life Guardian assistant. Ask about career, money savings, or goal planning.",
    },
  ]);
  const [isSending, setIsSending] = useState(false);
  const [nextSendAt, setNextSendAt] = useState(0);
  const [nowTick, setNowTick] = useState(Date.now());
  const isSubmittingRef = useRef(false);
  const chatBoxRef = useRef(null);
  const hasMountedRef = useRef(false);

  const readStoredChatMessages = (activeEmail) => {
    if (typeof window === "undefined" || !activeEmail) {
      return null;
    }

    try {
      const rawValue = window.sessionStorage.getItem(`${CHAT_STORAGE_PREFIX}${activeEmail}`);
      return rawValue ? JSON.parse(rawValue) : null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    const activeEmail = getCurrentUserEmail();

    if (!activeEmail) {
      router.push("/");
      return;
    }

    setEmail(activeEmail);
    setProfile(getProfile(activeEmail));
    setGoals(getGoals(activeEmail));

    // Cleanup older persistent chat history from previous versions.
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(`${CHAT_STORAGE_PREFIX}${activeEmail}`);
    }

    const storedMessages = readStoredChatMessages(activeEmail);

    if (Array.isArray(storedMessages) && storedMessages.length > 0) {
      setChatMessages(storedMessages);
    }
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined" || !email || chatMessages.length === 0) {
      return;
    }

    window.sessionStorage.setItem(`${CHAT_STORAGE_PREFIX}${email}`, JSON.stringify(chatMessages));
  }, [chatMessages, email]);

  useEffect(() => {
    if (!chatBoxRef.current || chatMessages.length === 0) {
      return;
    }

    const behavior = hasMountedRef.current ? "smooth" : "auto";
    chatBoxRef.current.scrollTo({
      top: chatBoxRef.current.scrollHeight,
      behavior,
    });

    hasMountedRef.current = true;
  }, [chatMessages]);

  useEffect(() => {
    if (nextSendAt <= Date.now()) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setNowTick(Date.now());
    }, 250);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [nextSendAt]);

  const cooldownRemainingSeconds = Math.max(0, Math.ceil((nextSendAt - nowTick) / 1000));
  const isCooldownActive = cooldownRemainingSeconds > 0;

  const submitMessage = async (forcedPrompt = "") => {
    const userText = (forcedPrompt || chatInput).trim();

    if (!userText || isSending || isCooldownActive || isSubmittingRef.current) {
      return;
    }

    isSubmittingRef.current = true;

    const aiMessageId = `ai_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const parsedGoal = parseGoalDetails(userText);
    if (parsedGoal) {
      const hasGoalDetails = Boolean(parsedGoal.title) && Number.isFinite(parsedGoal.target) && parsedGoal.target > 0;

      if (!hasGoalDetails) {
        setChatMessages((prev) => [
          ...prev,
          { id: `user_${aiMessageId}`, role: "user", text: userText },
          {
            id: aiMessageId,
            role: "ai",
            text: "To add a goal, share at least: **goal name** and **target**. Example: Add goal; title: Save Money; target: 2000; current: 100; deadline: 10-05-2026",
          },
        ]);
        setChatInput("");
        isSubmittingRef.current = false;
        return;
      }

      const nextGoals = addGoal(email, {
        title: parsedGoal.title,
        target: parsedGoal.target,
        current: Math.max(0, parsedGoal.current || 0),
        deadline: parsedGoal.deadline,
      });
      setGoals(nextGoals);
      setChatMessages((prev) => [
        ...prev,
        { id: `user_${aiMessageId}`, role: "user", text: userText },
        {
          id: aiMessageId,
          role: "ai",
          text: `Goal added: **${parsedGoal.title}** with target **${parsedGoal.target}**${parsedGoal.deadline ? ` and deadline **${parsedGoal.deadline}**` : ""}.`,
        },
      ]);
      setChatInput("");
      isSubmittingRef.current = false;
      return;
    }

    const parsedReminder = parseReminderDetails(userText);
    if (parsedReminder) {
      const hasReminderDetails = Boolean(parsedReminder.text) && Boolean(parsedReminder.dueDate);

      if (!hasReminderDetails) {
        setChatMessages((prev) => [
          ...prev,
          { id: `user_${aiMessageId}`, role: "user", text: userText },
          {
            id: aiMessageId,
            role: "ai",
            text: "To add a reminder, share: **reminder name** and **due date**. Example: Add reminder to Pay Rent on 30-04-2026 at 09:00. You can also use recurring style like: Set Wake Up reminder for weekdays at 5 AM.",
          },
        ]);
        setChatInput("");
        isSubmittingRef.current = false;
        return;
      }

      addCustomReminder(email, {
        text: parsedReminder.text,
        dueDate: parsedReminder.dueDate,
        dueTime: parsedReminder.dueTime,
      });
      setChatMessages((prev) => [
        ...prev,
        { id: `user_${aiMessageId}`, role: "user", text: userText },
        {
          id: aiMessageId,
          role: "ai",
          text: `Reminder added: **${parsedReminder.text}** for **${parsedReminder.dueDate}${
            parsedReminder.dueTime ? ` ${parsedReminder.dueTime}` : ""
          }**.`,
        },
      ]);
      setChatInput("");
      isSubmittingRef.current = false;
      return;
    }

    const history = chatMessages
      .filter((item) => item.text && item.text !== "Thinking...")
      .map((item) => ({ role: item.role, text: item.text }));

    if (isAddGoalRequest(userText)) {
      const nextGoal = buildGoalFromChat(history);

      setChatMessages((prev) => [
        ...prev,
        { id: `user_${aiMessageId}`, role: "user", text: userText },
        {
          id: aiMessageId,
          role: "ai",
          text: nextGoal
            ? `I added "${nextGoal.title}" to your goal list. You can review or edit it in the Goals workspace.`
            : "I could not identify a clear goal to add yet. Ask me for a plan first, then I can turn it into a goal for you.",
        },
      ]);
      setChatInput("");

      if (nextGoal && email) {
        setGoals(addGoal(email, nextGoal));
      }

      isSubmittingRef.current = false;
      return;
    }

    setChatMessages((prev) => [
      ...prev,
      { id: `user_${aiMessageId}`, role: "user", text: userText },
      { id: aiMessageId, role: "ai", text: "Thinking..." },
    ]);
    setChatInput("");
    setIsSending(true);
    setNextSendAt(Date.now() + CHAT_COOLDOWN_MS);
    setNowTick(Date.now());

    try {
      let errorMessage = "Unable to get an AI response right now.";

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userText,
          profile,
          goals,
          history,
        }),
      });

      const data = await response.json();
      errorMessage = data?.error || errorMessage;

      if (!response.ok) {
        throw new Error(errorMessage);
      }

      const replyText = data?.reply || "I could not get a useful response right now.";

      setChatMessages((prev) =>
        prev.map((item) =>
          item.id === aiMessageId
            ? {
                ...item,
                text: replyText,
              }
            : item,
        ),
      );
    } catch (error) {
      setChatMessages((prev) =>
        prev.map((item) =>
          item.id === aiMessageId
            ? {
                ...item,
                text:
                  error instanceof Error
                    ? error.message
                    : "I could not reach the AI service right now. Please try again in a moment.",
              }
            : item,
        ),
      );
    } finally {
      setIsSending(false);
      isSubmittingRef.current = false;
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    await submitMessage();
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-bg-shape dashboard-bg-shape-a" />
      <div className="dashboard-bg-shape dashboard-bg-shape-b" />

      <section className="dashboard-shell">
        <header className="dashboard-topbar dashboard-header-tight">
          <div className="dashboard-brand">
            <h1>AI Chat Workspace</h1>
            <p>Use your assistant for guidance on career, savings, and goal planning.</p>
          </div>
          <DashboardNav />
        </header>

        <section className="panel-card">
          <h2>AI Chat Assistant</h2>
          <div className="quick-prompts">
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="chip-btn"
                onClick={() => submitMessage(prompt)}
                disabled={isSending || isCooldownActive}
              >
                {prompt}
              </button>
            ))}
          </div>
          {isCooldownActive ? <p className="chat-status">Please wait {cooldownRemainingSeconds}s before sending again.</p> : null}
          <div className="chat-box chat-box-large" ref={chatBoxRef}>
            {chatMessages.map((msg) => (
              <div key={msg.id} className={`chat-bubble ${msg.role === "ai" ? "ai" : "user"}`}>
                {renderMessageWithBold(msg.text)}
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={handleSendMessage}>
            <input
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submitMessage();
                }
              }}
              className="dash-input"
              placeholder="Ask your AI Life Guardian something useful"
              disabled={isSending || isCooldownActive}
            />
            <button
              className="login-btn slim-btn"
              type="button"
              disabled={isSending || isCooldownActive}
              onClick={() => submitMessage()}
            >
              <span>{isSending ? "Sending..." : "Send"}</span>
              <div className="btn-glow" />
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}
