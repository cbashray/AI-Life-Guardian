"use client";

import { useEffect, useMemo, useState } from "react";

const ALERT_STORAGE_KEY = "alg_notified_reminders";

function readNotifiedAlerts() {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    return JSON.parse(window.localStorage.getItem(ALERT_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeNotifiedAlerts(value) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(ALERT_STORAGE_KEY, JSON.stringify(value));
}

export default function ReminderAlerts({ alerts }) {
  const [permission, setPermission] = useState("default");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    const notifiedAlerts = readNotifiedAlerts();
    const todayKey = new Date().toISOString().slice(0, 10);
    const nextNotifiedAlerts = { ...notifiedAlerts };

    alerts.forEach((alert) => {
      const dedupeKey = `${alert.id}_${todayKey}`;

      if (notifiedAlerts[dedupeKey]) {
        return;
      }

      new Notification("Life Guardian Reminder", {
        body: alert.message,
      });

      nextNotifiedAlerts[dedupeKey] = true;
    });

    writeNotifiedAlerts(nextNotifiedAlerts);
  }, [alerts]);

  const sortedAlerts = useMemo(() => [...alerts].sort((a, b) => a.daysLeft - b.daysLeft), [alerts]);

  if (sortedAlerts.length === 0) {
    return null;
  }

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result);
  };

  return (
    <section className="panel-card reminder-alerts-card">
      <div className="section-heading">
        <h2>Nearby Alerts</h2>
        {permission !== "granted" ? (
          <button type="button" className="ghost-btn" onClick={requestPermission}>
            Enable Alerts
          </button>
        ) : null}
      </div>
      <div className="alert-list">
        {sortedAlerts.map((alert) => (
          <div key={alert.id} className="alert-item warning">
            <strong>{alert.title}</strong>
            <span>{alert.message}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
