"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardNav from "../components/DashboardNav";
import ReminderAlerts from "../components/ReminderAlerts";
import {
  buildDeadlineAlerts,
  buildReminders,
  buildSuggestions,
  getCustomReminders,
  getCurrentUserEmail,
  getDailyTips,
  getGoalSummary,
  getGoals,
  getProfile,
} from "../../lib/localData";

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [customReminders, setCustomReminders] = useState([]);
  const [toasts, setToasts] = useState([]);
  const reminderIndexRef = useRef(0);

  useEffect(() => {
    const activeEmail = getCurrentUserEmail();

    if (!activeEmail) {
      router.push("/");
      return;
    }

    setEmail(activeEmail);
    setProfile(getProfile(activeEmail));
    setGoals(getGoals(activeEmail));
    setCustomReminders(getCustomReminders(activeEmail));
  }, [router]);

  const summary = useMemo(() => getGoalSummary(goals), [goals]);
  const suggestions = useMemo(() => buildSuggestions(profile, goals), [profile, goals]);
  const reminders = useMemo(() => buildReminders(goals, customReminders), [goals, customReminders]);
  const deadlineAlerts = useMemo(() => buildDeadlineAlerts(goals), [goals]);
  const tips = useMemo(() => getDailyTips(), []);
  const displayName = profile?.name?.trim() || email.split("@")[0] || "there";

  const getReminderLevel = (message) => (/due in/i.test(message) ? "warning" : "info");

  const addToast = (message, level = "info") => {
    const toastId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setToasts((prev) => [...prev, { id: toastId, message, level }]);

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== toastId));
    }, 4500);
  };

  useEffect(() => {
    if (!email || reminders.length === 0) {
      return;
    }

    if (summary.completed > 0) {
      addToast(`Great progress. You have completed ${summary.completed} goal(s).`, "success");
    }

    addToast(`Reminder: ${reminders[0]}`, getReminderLevel(reminders[0]));

    const intervalId = window.setInterval(() => {
      reminderIndexRef.current = (reminderIndexRef.current + 1) % reminders.length;
      const nextReminder = reminders[reminderIndexRef.current];
      addToast(`Reminder: ${nextReminder}`, getReminderLevel(nextReminder));
    }, 45000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [email, reminders, summary.completed]);

  return (
    <main className="dashboard-main">
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-item ${toast.level}`}>
            {toast.message}
          </div>
        ))}
      </div>

      <div className="dashboard-bg-shape dashboard-bg-shape-a" />
      <div className="dashboard-bg-shape dashboard-bg-shape-b" />

      <section className="dashboard-shell">
        <header className="dashboard-topbar dashboard-header-tight">
          <div className="dashboard-brand">
            <h1>AI Life Guardian</h1>
            <p>Your personal growth companion</p>
          </div>
          <DashboardNav />
        </header>

        <section className="panel-card dashboard-greeting">
          <h2>Hello, {displayName}.</h2>
          <p className="panel-copy">
            Here&apos;s a quick view of your progress, reminders that deserve your attention today.
          </p>
        </section>

        <section className="panel-card dashboard-hero">
          <div>
            <h2>Take control of your goals and move forward with clarity.</h2>
            <p className="hero-copy">
              Manage goals, stay on top of reminders, chat with your AI assistant, and keep your personal profile
              updated.
            </p>
          </div>
        </section>

        <ReminderAlerts alerts={deadlineAlerts} />

        <section className="dashboard-grid">
          <article className="panel-card">
            <h2>Progress Snapshot</h2>
            <div className="stats-grid">
              <div className="stat-box">
                <span>Total Goals</span>
                <strong>{summary.total}</strong>
              </div>
              <div className="stat-box">
                <span>Completed</span>
                <strong>{summary.completed}</strong>
              </div>
              <div className="stat-box">
                <span>Avg Progress</span>
                <strong>{summary.averageProgress}%</strong>
              </div>
            </div>
            <h3>Suggestions</h3>
            <ul className="simple-list">
              {suggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="panel-card">
            <h2>Upcoming Reminders</h2>
            <ul className="simple-list">
              {reminders.map((item, index) => (
                <li key={`${item}_${index}`}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="panel-card tips-card">
            <h2>Tips & Suggestions</h2>
            <div className="tips-grid">
              <div>
                <h3>Career Tip</h3>
                <p>{tips.career}</p>
              </div>
              <div>
                <h3>Money Saving Tip</h3>
                <p>{tips.money}</p>
              </div>
              <div>
                <h3>Health Tip</h3>
                <p>{tips.health}</p>
              </div>
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}
