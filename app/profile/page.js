"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardNav from "../components/DashboardNav";
import { getSupabaseBrowserClient } from "../../lib/supabaseClient";
import { deleteLocalAccount, getCurrentUserEmail, getProfile, updateProfile } from "../../lib/localData";

const emptyProfile = {
  name: "",
  age: "",
  profession: "",
  goals: "",
};

export default function ProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState(emptyProfile);
  const [editing, setEditing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("success");

  useEffect(() => {
    const activeEmail = getCurrentUserEmail();

    if (!activeEmail) {
      router.push("/");
      return;
    }

    const nextProfile = getProfile(activeEmail) || emptyProfile;
    setEmail(activeEmail);
    setProfile({
      name: nextProfile.name || "",
      age: nextProfile.age || "",
      profession: nextProfile.profession || "",
      goals: nextProfile.goals || "",
    });
  }, [router]);

  const handleFieldChange = (field, value) => {
    if (feedback) {
      setFeedback("");
    }

    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = (event) => {
    event.preventDefault();

    const trimmedProfile = {
      name: profile.name.trim(),
      age: profile.age.trim(),
      profession: profile.profession.trim(),
      goals: profile.goals.trim(),
    };

    if (!trimmedProfile.name || !trimmedProfile.age || !trimmedProfile.profession || !trimmedProfile.goals || !email.trim()) {
      setFeedbackType("error");
      setFeedback("Name, age, profession, main life goals, and email are all required.");
      return;
    }

    const nextProfile = updateProfile(email, {
      name: trimmedProfile.name,
      age: trimmedProfile.age,
      profession: trimmedProfile.profession,
      goals: trimmedProfile.goals,
    });

    setProfile({
      name: nextProfile.name || "",
      age: nextProfile.age || "",
      profession: nextProfile.profession || "",
      goals: nextProfile.goals || "",
    });
    setEditing(false);
    setFeedbackType("success");
    setFeedback("Profile updated successfully.");
  };

  const handleDeleteAccount = async () => {
    if (!email.trim()) {
      setFeedbackType("error");
      setFeedback("Unable to delete account. Missing email.");
      return;
    }

    const confirmed = window.confirm("Delete your account permanently? This will remove your profile, goals, and reminders.");
    if (!confirmed) {
      return;
    }

    setFeedbackType("success");
    setFeedback("Deleting account...");

    const supabase = getSupabaseBrowserClient();

    if (supabase) {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (sessionError || !accessToken) {
        setFeedbackType("error");
        setFeedback("Please sign in again before deleting your account.");
        return;
      }

      try {
        const response = await fetch("/api/delete-account", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          const message = payload?.error || "Unable to delete your account right now.";
          setFeedbackType("error");
          setFeedback(message);
          return;
        }
      } catch {
        setFeedbackType("error");
        setFeedback("Unable to connect to the server. Please try again.");
        return;
      }

      await supabase.auth.signOut();
    }

    deleteLocalAccount(email);
    setFeedbackType("success");
    setFeedback("Account deletion Successful");

    setTimeout(() => {
      if (typeof document !== "undefined") {
        document.body.classList.add("route-changing");
      }

      router.push("/");
    }, 3000);
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-bg-shape dashboard-bg-shape-a" />
      <div className="dashboard-bg-shape dashboard-bg-shape-b" />

      <section className="dashboard-shell">
        <header className="dashboard-topbar dashboard-header-tight">
          <div className="dashboard-brand">
            <h1>Profile Workspace</h1>
            <p>Review and update your personal details here.</p>
          </div>
          <DashboardNav />
        </header>

        <section className="dashboard-grid profile-grid-layout">
          <article className="panel-card profile-card">
            <div className="section-heading">
              <h2>Profile Details</h2>
              <button type="button" className="ghost-btn" onClick={() => setEditing((prev) => !prev)}>
                {editing ? "Stop Editing" : "Edit Profile"}
              </button>
            </div>

            <form className="goal-form" onSubmit={handleSave}>
              <input
                value={profile.name}
                onChange={(event) => handleFieldChange("name", event.target.value)}
                placeholder="Full name"
                className="dash-input"
                required
                disabled={!editing}
              />
              <input
                value={profile.age}
                onChange={(event) => handleFieldChange("age", event.target.value)}
                placeholder="Age"
                className="dash-input"
                required
                disabled={!editing}
              />
              <input
                value={profile.profession}
                onChange={(event) => handleFieldChange("profession", event.target.value)}
                placeholder="Profession"
                className="dash-input"
                required
                disabled={!editing}
              />
              <textarea
                value={profile.goals}
                onChange={(event) => handleFieldChange("goals", event.target.value)}
                placeholder="Main life goals"
                className="dash-input dash-textarea"
                required
                disabled={!editing}
              />
              <input value={email} className="dash-input" required disabled />

              {editing ? (
                <div className="button-row profile-action-row">
                  <button className="login-btn slim-btn" type="submit">
                    <span>Save Profile</span>
                    <div className="btn-glow" />
                  </button>
                  <button className="login-btn slim-btn delete-account-btn" type="button" onClick={handleDeleteAccount}>
                    <span>Delete Account</span>
                    <div className="btn-glow" />
                  </button>
                </div>
              ) : null}
            </form>

            {feedback ? <p className={`inline-feedback ${feedbackType === "error" ? "error-feedback" : ""}`}>{feedback}</p> : null}
          </article>
        </section>
      </section>
    </main>
  );
}
