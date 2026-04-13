"use client";

import { useEffect } from "react";
import { getCurrentUserEmail, getCustomReminders } from "../../lib/localData";

const DELIVERY_LOG_KEY = "alg_reminder_delivery_log";
const CHECK_INTERVAL_MS = 10000;

function readDeliveryLog() {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    return JSON.parse(window.localStorage.getItem(DELIVERY_LOG_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeDeliveryLog(value) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(DELIVERY_LOG_KEY, JSON.stringify(value));
}

function getReminderTimestamp(reminder) {
  if (!reminder?.dueDate) {
    return Number.NaN;
  }

  const timeValue = reminder.dueTime || "09:00";
  const timestamp = new Date(`${reminder.dueDate}T${timeValue}`).getTime();
  return Number.isNaN(timestamp) ? Number.NaN : timestamp;
}

function normalizeDeliveryState(value) {
  if (!value || typeof value !== "object") {
    return { browserNotified: false, emailSent: false };
  }

  return {
    browserNotified: Boolean(value.browserNotified),
    emailSent: Boolean(value.emailSent),
  };
}

function canUseBrowserNotifications() {
  return typeof window !== "undefined" && "Notification" in window;
}

function tryRequestNotificationPermission() {
  if (!canUseBrowserNotifications() || Notification.permission !== "default") {
    return;
  }

  const requestPermission = () => {
    Notification.requestPermission().catch(() => undefined);
    window.removeEventListener("click", requestPermission);
    window.removeEventListener("keydown", requestPermission);
    window.removeEventListener("touchstart", requestPermission);
  };

  window.addEventListener("click", requestPermission, { once: true });
  window.addEventListener("keydown", requestPermission, { once: true });
  window.addEventListener("touchstart", requestPermission, { once: true });
}

export default function ReminderNotifier() {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    tryRequestNotificationPermission();

    const runDeliveryCheck = async () => {
      const activeEmail = getCurrentUserEmail();

      if (!activeEmail) {
        return;
      }

      const reminders = getCustomReminders(activeEmail);
      if (!Array.isArray(reminders) || reminders.length === 0) {
        return;
      }

      const now = Date.now();
      const deliveryLog = readDeliveryLog();
      const nextDeliveryLog = { ...deliveryLog };

      for (const reminder of reminders) {
        const dueAt = getReminderTimestamp(reminder);
        if (!Number.isFinite(dueAt) || dueAt > now) {
          continue;
        }

        const dedupeKey = `${activeEmail}_${reminder.id}_${reminder.dueDate}_${reminder.dueTime || "09:00"}`;
        const deliveryState = normalizeDeliveryState(deliveryLog[dedupeKey]);
        if (deliveryState.browserNotified && deliveryState.emailSent) {
          continue;
        }

        const nextDeliveryState = { ...deliveryState };

        if (canUseBrowserNotifications() && Notification.permission === "granted" && !deliveryState.browserNotified) {
          const whenText = reminder.dueTime ? `${reminder.dueDate} ${reminder.dueTime}` : reminder.dueDate;
          try {
            new Notification("Life Guardian Reminder", {
              body: `${reminder.text} is due now (${whenText}).`,
            });
            nextDeliveryState.browserNotified = true;
          } catch {
            // Keep retrying in later checks.
          }
        } else if (!canUseBrowserNotifications() || Notification.permission === "denied") {
          // If browser notifications are unavailable, don't block email-only delivery.
          nextDeliveryState.browserNotified = true;
        }

        if (!deliveryState.emailSent) {
          try {
            const response = await fetch("/api/reminder-email", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                to: activeEmail,
                reminder: {
                  text: reminder.text,
                  dueDate: reminder.dueDate,
                  dueTime: reminder.dueTime || "",
                },
              }),
            });

            if (response.ok) {
              nextDeliveryState.emailSent = true;
            }
          } catch {
            // Keep retrying in later checks.
          }
        }

        nextDeliveryLog[dedupeKey] = nextDeliveryState;
      }

      writeDeliveryLog(nextDeliveryLog);
    };

    runDeliveryCheck();
    const intervalId = window.setInterval(() => {
      void runDeliveryCheck();
    }, CHECK_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  return null;
}
