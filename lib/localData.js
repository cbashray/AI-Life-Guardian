const USERS_KEY = "alg_users";
const CURRENT_USER_KEY = "alg_current_user";
const PROFILE_PREFIX = "alg_profile_";
const GOALS_PREFIX = "alg_goals_";
const REMINDERS_PREFIX = "alg_reminders_";
const DAILY_TIPS_PREFIX = "alg_daily_tips_";
const DAILY_SUGGESTIONS_PREFIX = "alg_daily_suggestions_";

const DAILY_TIPS = {
  career: [
    "Spend 20 minutes each day improving one job-relevant skill.",
    "Update one line in your resume every week to track progress.",
    "Ask for feedback after each major task to speed up growth.",
    "Build a small portfolio project to show practical skills.",
  ],
  money: [
    "Use the 50-30-20 rule: needs, wants, and savings.",
    "Automate savings right after salary day to stay consistent.",
    "Track your top three monthly expenses and reduce one by 10%.",
    "Delay non-essential purchases for 24 hours before buying.",
  ],
  health: [
    "Take a 10-minute walk after meals to improve energy.",
    "Keep a regular sleep schedule, even on weekends.",
    "Drink water before caffeine in the morning.",
    "Stretch for 5 minutes every 2 hours during work.",
  ],
};

const DAILY_TIPS_HISTORY_LIMIT = 180;
const DAILY_SUGGESTIONS_HISTORY_LIMIT = 240;

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function hasStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson(key, fallback) {
  if (!hasStorage()) {
    return fallback;
  }

  return safeParse(window.localStorage.getItem(key), fallback);
}

function writeJson(key, value) {
  if (!hasStorage()) {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

function normalizeGoal(goal) {
  const target = Math.max(0, Number(goal?.target) || 0);
  const rawCurrent = Math.max(0, Number(goal?.current) || 0);
  const current = target > 0 ? Math.min(rawCurrent, target) : 0;
  const deadline = sanitizeGoalDeadline(goal?.deadline || "");

  return {
    ...goal,
    target,
    current,
    deadline,
  };
}

function getTodayDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getCurrentTimeValue() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function sanitizeGoalDeadline(value) {
  if (!value) {
    return "";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "";
  }

  const todayDate = getTodayDateValue();
  return value < todayDate ? todayDate : value;
}

function sanitizeReminderDate(value, fallbackDate) {
  const dateValue = value || fallbackDate;
  const todayDate = getTodayDateValue();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return todayDate;
  }

  return dateValue < todayDate ? todayDate : dateValue;
}

function sanitizeReminderTime(dueDate, value) {
  if (!value) {
    return "";
  }

  if (!/^\d{2}:\d{2}$/.test(value)) {
    return "";
  }

  const todayDate = getTodayDateValue();
  if (dueDate === todayDate) {
    const currentTime = getCurrentTimeValue();
    return value < currentTime ? currentTime : value;
  }

  return value;
}

function normalizeReminder(reminder) {
  const createdAt = reminder?.createdAt || new Date().toISOString();
  const fallbackDate = createdAt.slice(0, 10);
  const dueDate = sanitizeReminderDate(reminder?.dueDate, fallbackDate);
  const dueTime = sanitizeReminderTime(dueDate, reminder?.dueTime || "");

  return {
    id: reminder?.id || `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    text: String(reminder?.text || "").trim(),
    dueDate,
    dueTime,
    createdAt,
  };
}

export function getUsers() {
  return readJson(USERS_KEY, []);
}

export function registerLocalUser({ name, age, profession, goals, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = getUsers();
  const exists = users.some((user) => user.email === normalizedEmail);

  if (exists) {
    return { ok: false, message: "User already exists with this email." };
  }

  const nextUsers = [...users, { email: normalizedEmail, password }];
  writeJson(USERS_KEY, nextUsers);

  writeJson(`${PROFILE_PREFIX}${normalizedEmail}`, {
    name: name.trim(),
    age: age.trim(),
    profession: profession.trim(),
    goals: goals.trim(),
    email: normalizedEmail,
  });

  writeJson(`${GOALS_PREFIX}${normalizedEmail}`, []);

  return { ok: true };
}

export function loginLocalUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = getUsers();
  const matched = users.find((user) => user.email === normalizedEmail && user.password === password);

  if (!matched) {
    return { ok: false, message: "Invalid email or password." };
  }

  window.localStorage.setItem(CURRENT_USER_KEY, normalizedEmail);
  return { ok: true };
}

export function setCurrentUserEmail(email) {
  if (!hasStorage()) {
    return;
  }

  window.localStorage.setItem(CURRENT_USER_KEY, email.trim().toLowerCase());
}

export function ensureLocalProfile(email, profile = {}) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = getProfile(normalizedEmail) || {};

  writeJson(`${PROFILE_PREFIX}${normalizedEmail}`, {
    name: existing.name || profile.name || "User",
    age: existing.age || profile.age || "",
    profession: existing.profession || profile.profession || "",
    goals: existing.goals || profile.goals || "",
    email: normalizedEmail,
  });

  if (hasStorage() && window.localStorage.getItem(`${GOALS_PREFIX}${normalizedEmail}`) === null) {
    writeJson(`${GOALS_PREFIX}${normalizedEmail}`, []);
  }
}

export function logoutLocalUser() {
  if (!hasStorage()) {
    return;
  }

  window.localStorage.removeItem(CURRENT_USER_KEY);
}

export function deleteLocalAccount(email) {
  if (!hasStorage() || !email) {
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const users = getUsers();
  const nextUsers = users.filter((user) => user.email !== normalizedEmail);

  writeJson(USERS_KEY, nextUsers);
  window.localStorage.removeItem(`${PROFILE_PREFIX}${normalizedEmail}`);
  window.localStorage.removeItem(`${GOALS_PREFIX}${normalizedEmail}`);
  window.localStorage.removeItem(`${REMINDERS_PREFIX}${normalizedEmail}`);
  window.localStorage.removeItem(`${DAILY_TIPS_PREFIX}${normalizedEmail}`);
  window.localStorage.removeItem(`${DAILY_SUGGESTIONS_PREFIX}${normalizedEmail}`);

  const currentUser = window.localStorage.getItem(CURRENT_USER_KEY);
  if (currentUser === normalizedEmail) {
    window.localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function getCurrentUserEmail() {
  if (!hasStorage()) {
    return "";
  }

  return window.localStorage.getItem(CURRENT_USER_KEY) || "";
}

export function getProfile(email) {
  if (!email) {
    return null;
  }

  return readJson(`${PROFILE_PREFIX}${email}`, null);
}

export function updateProfile(email, nextProfile) {
  const current = getProfile(email) || {};
  const merged = { ...current, ...nextProfile, email };
  writeJson(`${PROFILE_PREFIX}${email}`, merged);
  return merged;
}

export function getGoals(email) {
  if (!email) {
    return [];
  }

  const goals = readJson(`${GOALS_PREFIX}${email}`, []).map(normalizeGoal);
  writeJson(`${GOALS_PREFIX}${email}`, goals);
  return goals;
}

export function getCustomReminders(email) {
  if (!email) {
    return [];
  }

  const reminders = readJson(`${REMINDERS_PREFIX}${email}`, [])
    .map(normalizeReminder)
    .filter((item) => item.text);

  writeJson(`${REMINDERS_PREFIX}${email}`, reminders);
  return reminders;
}

export function addCustomReminder(email, reminder) {
  const reminders = getCustomReminders(email);
  const nextReminder = normalizeReminder(reminder);

  if (!nextReminder.text) {
    return reminders;
  }

  const nextReminders = [nextReminder, ...reminders];
  writeJson(`${REMINDERS_PREFIX}${email}`, nextReminders);
  return nextReminders;
}

export function deleteCustomReminder(email, reminderId) {
  const reminders = getCustomReminders(email);
  const nextReminders = reminders.filter((item) => item.id !== reminderId);
  writeJson(`${REMINDERS_PREFIX}${email}`, nextReminders);
  return nextReminders;
}

export function addGoal(email, goal) {
  const goals = getGoals(email);
  const nextGoal = normalizeGoal({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: goal.title,
    target: goal.target,
    current: goal.current,
    deadline: goal.deadline || "",
  });

  const nextGoals = [nextGoal, ...goals];
  writeJson(`${GOALS_PREFIX}${email}`, nextGoals);
  return nextGoals;
}

export function updateGoalProgress(email, goalId, currentValue) {
  const goals = getGoals(email);
  const nextGoals = goals.map((goal) => {
    if (goal.id !== goalId) {
      return goal;
    }

    return normalizeGoal({
      ...goal,
      current: currentValue,
    });
  });

  writeJson(`${GOALS_PREFIX}${email}`, nextGoals);
  return nextGoals;
}

export function updateGoal(email, goalId, updates) {
  const goals = getGoals(email);
  const nextGoals = goals.map((goal) => {
    if (goal.id !== goalId) {
      return goal;
    }

    return normalizeGoal({
      ...goal,
      title: updates.title ?? goal.title,
      target: updates.target !== undefined ? updates.target : goal.target,
      current: updates.current !== undefined ? updates.current : goal.current,
      deadline: updates.deadline ?? goal.deadline,
    });
  });

  writeJson(`${GOALS_PREFIX}${email}`, nextGoals);
  return nextGoals;
}

export function deleteGoal(email, goalId) {
  const goals = getGoals(email);
  const nextGoals = goals.filter((goal) => goal.id !== goalId);
  writeJson(`${GOALS_PREFIX}${email}`, nextGoals);
  return nextGoals;
}

export function getGoalSummary(goals) {
  if (!goals.length) {
    return { total: 0, completed: 0, averageProgress: 0 };
  }

  const progressValues = goals.map((goal) => {
    if (!goal.target || goal.target <= 0) {
      return 0;
    }

    return Math.min(100, Math.round((goal.current / goal.target) * 100));
  });

  const completed = progressValues.filter((value) => value >= 100).length;
  const averageProgress = Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length);

  return {
    total: goals.length,
    completed,
    averageProgress,
  };
}

export function buildSuggestions(profile, goals) {
  const summary = getGoalSummary(goals);
  const items = [];

  if (profile?.profession) {
    items.push(`As a ${profile.profession}, block 30 focused minutes daily for growth.`);
  }

  if (summary.total === 0) {
    items.push("Start with one small weekly goal to build consistency.");
  }

  if (summary.averageProgress < 40 && summary.total > 0) {
    items.push("Break each goal into 3 mini-steps and track one step per day.");
  }

  if (summary.averageProgress >= 40 && summary.averageProgress < 80) {
    items.push("You are progressing well. Add a fixed review time every Sunday.");
  }

  if (summary.averageProgress >= 80) {
    items.push("You are close to completion. Set your next milestone now.");
  }

  if (items.length < 3) {
    items.push("Save first, spend later: move money to savings at the start of the month.");
    items.push("Protect your energy: add a short walk and consistent sleep timing.");
  }

  return items.slice(0, 4);
}

export function buildReminders(goals, customReminders = []) {
  const reminders = [];

  const deadlineAlerts = buildDeadlineAlerts(goals);
  deadlineAlerts.forEach((alert) => {
    reminders.push(alert.message);
  });

  const today = new Date();
  const msInDay = 1000 * 60 * 60 * 24;

  customReminders.forEach((reminder) => {
    if (!reminder?.dueDate || !reminder?.text) {
      return;
    }

    const dueDate = new Date(reminder.dueDate);
    if (Number.isNaN(dueDate.getTime())) {
      return;
    }

    const daysLeft = Math.ceil((dueDate.getTime() - today.getTime()) / msInDay);

    if (daysLeft >= 0 && daysLeft <= 3) {
      reminders.push(`Reminder "${reminder.text}" is due in ${daysLeft} day(s).`);
    }
  });

  return reminders;
}

export function buildDeadlineAlerts(goals) {
  const alerts = [];

  const today = new Date();

  goals.forEach((goal) => {
    if (!goal.deadline) {
      return;
    }

    const deadline = new Date(goal.deadline);
    if (Number.isNaN(deadline.getTime())) {
      return;
    }

    const msInDay = 1000 * 60 * 60 * 24;
    const daysLeft = Math.ceil((deadline.getTime() - today.getTime()) / msInDay);

    if (daysLeft >= 0 && daysLeft <= 3) {
      alerts.push({
        id: `${goal.id}_${daysLeft}`,
        goalId: goal.id,
        title: goal.title,
        daysLeft,
        message: `Goal "${goal.title}" is due in ${daysLeft} day(s).`,
      });
    }
  });

  return alerts;
}

export function getDailyTips() {
  const dayIndex = new Date().getDate();

  return {
    career: DAILY_TIPS.career[dayIndex % DAILY_TIPS.career.length],
    money: DAILY_TIPS.money[dayIndex % DAILY_TIPS.money.length],
    health: DAILY_TIPS.health[dayIndex % DAILY_TIPS.health.length],
  };
}

function normalizeTipPayload(value) {
  const normalized = {
    career: String(value?.career || "").trim(),
    money: String(value?.money || "").trim(),
    health: String(value?.health || "").trim(),
  };

  if (!normalized.career || !normalized.money || !normalized.health) {
    return null;
  }

  return normalized;
}

function normalizeSuggestionsPayload(value) {
  if (!Array.isArray(value)) {
    return null;
  }

  const suggestions = Array.from(
    new Set(
      value
        .map((item) => String(item || "").trim())
        .filter(Boolean),
    ),
  ).slice(0, 4);

  if (suggestions.length < 3) {
    return null;
  }

  return suggestions;
}

function getDailyTipsKey(email) {
  return `${DAILY_TIPS_PREFIX}${String(email || "").trim().toLowerCase()}`;
}

function getDailySuggestionsKey(email) {
  return `${DAILY_SUGGESTIONS_PREFIX}${String(email || "").trim().toLowerCase()}`;
}

export function getStoredDailyTips(email) {
  if (!email) {
    return null;
  }

  const data = readJson(getDailyTipsKey(email), {
    date: "",
    tips: null,
    history: [],
  });

  const tips = normalizeTipPayload(data?.tips);
  if (!tips) {
    return null;
  }

  return {
    date: String(data?.date || ""),
    tips,
  };
}

export function getTipHistory(email) {
  if (!email) {
    return [];
  }

  const data = readJson(getDailyTipsKey(email), {
    date: "",
    tips: null,
    history: [],
  });

  if (!Array.isArray(data?.history)) {
    return [];
  }

  return data.history
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(-DAILY_TIPS_HISTORY_LIMIT);
}

export function saveDailyTips(email, nextTips) {
  if (!email) {
    return null;
  }

  const normalizedTips = normalizeTipPayload(nextTips);
  if (!normalizedTips) {
    return null;
  }

  const key = getDailyTipsKey(email);
  const existing = readJson(key, {
    date: "",
    tips: null,
    history: [],
  });

  const existingHistory = Array.isArray(existing?.history)
    ? existing.history.map((item) => String(item || "").trim()).filter(Boolean)
    : [];

  const nextHistory = Array.from(
    new Set([
      ...existingHistory,
      normalizedTips.career,
      normalizedTips.money,
      normalizedTips.health,
    ]),
  ).slice(-DAILY_TIPS_HISTORY_LIMIT);

  const nextPayload = {
    date: getTodayDateValue(),
    tips: normalizedTips,
    history: nextHistory,
  };

  writeJson(key, nextPayload);
  return nextPayload;
}

export function getStoredDailySuggestions(email) {
  if (!email) {
    return null;
  }

  const data = readJson(getDailySuggestionsKey(email), {
    date: "",
    suggestions: [],
    history: [],
  });

  const suggestions = normalizeSuggestionsPayload(data?.suggestions);
  if (!suggestions) {
    return null;
  }

  return {
    date: String(data?.date || ""),
    suggestions,
  };
}

export function getSuggestionHistory(email) {
  if (!email) {
    return [];
  }

  const data = readJson(getDailySuggestionsKey(email), {
    date: "",
    suggestions: [],
    history: [],
  });

  if (!Array.isArray(data?.history)) {
    return [];
  }

  return data.history
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(-DAILY_SUGGESTIONS_HISTORY_LIMIT);
}

export function saveDailySuggestions(email, nextSuggestions) {
  if (!email) {
    return null;
  }

  const normalizedSuggestions = normalizeSuggestionsPayload(nextSuggestions);
  if (!normalizedSuggestions) {
    return null;
  }

  const key = getDailySuggestionsKey(email);
  const existing = readJson(key, {
    date: "",
    suggestions: [],
    history: [],
  });

  const existingHistory = Array.isArray(existing?.history)
    ? existing.history.map((item) => String(item || "").trim()).filter(Boolean)
    : [];

  const nextHistory = Array.from(new Set([...existingHistory, ...normalizedSuggestions])).slice(
    -DAILY_SUGGESTIONS_HISTORY_LIMIT,
  );

  const nextPayload = {
    date: getTodayDateValue(),
    suggestions: normalizedSuggestions,
    history: nextHistory,
  };

  writeJson(key, nextPayload);
  return nextPayload;
}
