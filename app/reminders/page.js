"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardNav from "../components/DashboardNav";
import ReminderAlerts from "../components/ReminderAlerts";
import {
  addCustomReminder,
  buildDeadlineAlerts,
  buildReminders,
  deleteCustomReminder,
  getCurrentUserEmail,
  getCustomReminders,
  getGoals,
} from "../../lib/localData";

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCurrentTime = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const emptyReminderForm = {
  text: "",
  dueDate: getTodayDate(),
  dueTime: "",
};

export default function RemindersPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [goals, setGoals] = useState([]);
  const [customReminders, setCustomReminders] = useState([]);
  const [reminderForm, setReminderForm] = useState(emptyReminderForm);
  const [feedback, setFeedback] = useState("");
  const todayDate = getTodayDate();
  const minTimeForToday = getCurrentTime();

  useEffect(() => {
    const activeEmail = getCurrentUserEmail();

    if (!activeEmail) {
      router.push("/");
      return;
    }

    setEmail(activeEmail);
    setGoals(getGoals(activeEmail));
    setCustomReminders(getCustomReminders(activeEmail));
  }, [router]);

  const reminders = useMemo(() => buildReminders(goals), [goals]);
  const deadlineAlerts = useMemo(() => buildDeadlineAlerts(goals), [goals]);

  const getReminderTimestamp = (item) => {
    if (!item?.dueDate) {
      return Number.POSITIVE_INFINITY;
    }

    const timeValue = item.dueTime || "23:59";
    const timestamp = new Date(`${item.dueDate}T${timeValue}`).getTime();
    return Number.isNaN(timestamp) ? Number.POSITIVE_INFINITY : timestamp;
  };

  const upcomingReminders = useMemo(() => {
    const goalItems = reminders.map((message, index) => ({
      id: `goal_${index}_${message}`,
      text: message,
      dueDate: "",
      dueTime: "",
      source: "goal",
    }));

    const now = Date.now();

    const customItems = customReminders
      .filter((item) => {
        if (!item.dueDate) {
          return true;
        }

        const dueTimestamp = getReminderTimestamp(item);
        if (!Number.isFinite(dueTimestamp)) {
          return true;
        }

        return dueTimestamp >= now;
      })
      .map((item) => ({
        id: item.id,
        text: item.dueDate
          ? `${item.text} (due ${item.dueDate}${item.dueTime ? ` ${item.dueTime}` : ""})`
          : item.text,
        dueDate: item.dueDate || "",
        dueTime: item.dueTime || "",
        source: "custom",
      }));

    return [...goalItems, ...customItems].sort((a, b) => {
      return getReminderTimestamp(a) - getReminderTimestamp(b);
    });
  }, [reminders, customReminders]);

  const handleFormChange = (field, value) => {
    setReminderForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!reminderForm.text.trim()) {
      setFeedback("Add a reminder name before saving.");
      return;
    }

    if (!reminderForm.dueDate) {
      setFeedback("Select a due date for this reminder.");
      return;
    }

    if (reminderForm.dueDate < todayDate) {
      setFeedback("Past dates are not allowed for custom reminders.");
      return;
    }

    if (reminderForm.dueDate === todayDate && reminderForm.dueTime && reminderForm.dueTime < minTimeForToday) {
      setFeedback("Past time is not allowed when reminder date is today.");
      return;
    }

    const nextReminders = addCustomReminder(email, {
      text: reminderForm.text,
      dueDate: reminderForm.dueDate,
      dueTime: reminderForm.dueTime,
    });

    setCustomReminders(nextReminders);
    setReminderForm(emptyReminderForm);
    setFeedback("Custom reminder added.");
  };

  const handleDeleteCustomReminder = (reminderId) => {
    const nextReminders = deleteCustomReminder(email, reminderId);
    setCustomReminders(nextReminders);
    setFeedback("Custom reminder deleted.");
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-bg-shape dashboard-bg-shape-a" />
      <div className="dashboard-bg-shape dashboard-bg-shape-b" />

      <section className="dashboard-shell">
        <header className="dashboard-topbar dashboard-header-tight">
          <div className="dashboard-brand">
            <h1>Reminders Workspace</h1>
            <p>Stay on top of the next actions and deadlines tied to your goals.</p>
          </div>
          <DashboardNav />
        </header>

        <ReminderAlerts alerts={deadlineAlerts} />

        <section className="dashboard-grid">
          <article className="panel-card">
            <h2>Add Custom Reminder</h2>
            <form className="goal-form" onSubmit={handleSubmit}>
              <input
                value={reminderForm.text}
                onChange={(event) => handleFormChange("text", event.target.value)}
                placeholder="Reminder name"
                className="dash-input"
              />
              <input
                type="date"
                value={reminderForm.dueDate}
                onChange={(event) => handleFormChange("dueDate", event.target.value)}
                className="dash-input"
                min={todayDate}
                required
              />
              <input
                type="time"
                value={reminderForm.dueTime}
                onChange={(event) => handleFormChange("dueTime", event.target.value)}
                className="dash-input"
                min={reminderForm.dueDate === todayDate ? minTimeForToday : "00:00"}
              />
              <button className="login-btn slim-btn" type="submit">
                <span>Add Reminder</span>
                <div className="btn-glow" />
              </button>
            </form>
            {feedback ? <p className="inline-feedback">{feedback}</p> : null}
          </article>

          <article className="panel-card">
            <h2>Custom Reminders</h2>
            <div className="goal-list">
              {customReminders.length === 0 ? <p className="muted">No custom reminders yet.</p> : null}
              {customReminders.map((item) => (
                <div className="goal-item" key={item.id}>
                  <div className="goal-row">
                    <strong>{item.text}</strong>
                  </div>
                  <div className="goal-row compact-row">
                    <small>
                      {item.dueDate ? `${item.dueDate}${item.dueTime ? ` ${item.dueTime}` : ""}` : "Due date required"}
                    </small>
                  </div>
                  <div className="button-row">
                    <button
                      type="button"
                      className="ghost-btn danger-btn"
                      onClick={() => handleDeleteCustomReminder(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="panel-card page-span-full">
            <h2>Upcoming Reminders</h2>
            <ul className="simple-list reminders-list">
              {upcomingReminders.length === 0 ? (
                <li>No upcoming reminders yet. Add a custom reminder or set a nearby goal deadline.</li>
              ) : (
                upcomingReminders.map((item) => <li key={item.id}>{item.text}</li>)
              )}
            </ul>
          </article>
        </section>
      </section>
    </main>
  );
}
