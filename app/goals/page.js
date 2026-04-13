"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardNav from "../components/DashboardNav";
import { addGoal, deleteGoal, getCurrentUserEmail, getGoalSummary, getGoals, updateGoal } from "../../lib/localData";

const getTodayDate = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const emptyForm = {
  title: "",
  target: "",
  current: "",
  deadline: "",
};

export default function GoalsPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [goals, setGoals] = useState([]);
  const [goalForm, setGoalForm] = useState(emptyForm);
  const [editingGoalId, setEditingGoalId] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const activeEmail = getCurrentUserEmail();

    if (!activeEmail) {
      router.push("/");
      return;
    }

    setEmail(activeEmail);
    setGoals(getGoals(activeEmail));
  }, [router]);

  const summary = useMemo(() => getGoalSummary(goals), [goals]);

  const handleFormChange = (field, value) => {
    setGoalForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setGoalForm(emptyForm);
    setEditingGoalId("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!goalForm.title.trim() || !goalForm.target) {
      setFeedback("Add at least a title and target for the goal.");
      return;
    }

    const targetValue = Math.max(0, Number(goalForm.target) || 0);
    const currentValue = Math.max(0, Number(goalForm.current) || 0);

    if (currentValue > targetValue) {
      setFeedback("Current progress cannot be greater than target value.");
      return;
    }

    if (goalForm.deadline && goalForm.deadline < getTodayDate()) {
      setFeedback("Past dates are not allowed for goal deadlines.");
      return;
    }

    const payload = {
      title: goalForm.title.trim(),
      target: targetValue,
      current: currentValue,
      deadline: goalForm.deadline,
    };

    const nextGoals = editingGoalId ? updateGoal(email, editingGoalId, payload) : addGoal(email, payload);

    setGoals(nextGoals);
    setFeedback(editingGoalId ? "Goal updated." : "Goal created.");
    resetForm();
  };

  const handleEdit = (goal) => {
    setEditingGoalId(goal.id);
    setGoalForm({
      title: goal.title,
      target: String(goal.target),
      current: String(goal.current),
      deadline: goal.deadline || "",
    });
    setFeedback("");
  };

  const handleDelete = (goalId) => {
    const nextGoals = deleteGoal(email, goalId);
    setGoals(nextGoals);

    if (editingGoalId === goalId) {
      resetForm();
    }

    setFeedback("Goal deleted.");
  };

  return (
    <main className="dashboard-main">
      <div className="dashboard-bg-shape dashboard-bg-shape-a" />
      <div className="dashboard-bg-shape dashboard-bg-shape-b" />

      <section className="dashboard-shell">
        <header className="dashboard-topbar dashboard-header-tight">
          <div className="dashboard-brand">
            <h1>Goals Workspace</h1>
            <p>Create, modify, and delete your goals in one place.</p>
          </div>
          <DashboardNav />
        </header>

        <section className="dashboard-grid">
          <article className="panel-card">
            <h2>{editingGoalId ? "Edit Goal" : "Create Goal"}</h2>
            <form className="goal-form" onSubmit={handleSubmit}>
              <input
                value={goalForm.title}
                onChange={(event) => handleFormChange("title", event.target.value)}
                placeholder="Goal title"
                className="dash-input"
              />
              <input
                type="number"
                value={goalForm.target}
                onChange={(event) => handleFormChange("target", event.target.value)}
                placeholder="Target value"
                className="dash-input"
              />
              <input
                type="number"
                value={goalForm.current}
                onChange={(event) => handleFormChange("current", event.target.value)}
                placeholder="Current progress"
                className="dash-input"
              />
              <input
                type="date"
                value={goalForm.deadline}
                onChange={(event) => handleFormChange("deadline", event.target.value)}
                className="dash-input"
                min={getTodayDate()}
              />
              <div className="button-row">
                <button className="login-btn slim-btn" type="submit">
                  <span>{editingGoalId ? "Save Goal" : "Add Goal"}</span>
                  <div className="btn-glow" />
                </button>
                {editingGoalId ? (
                  <button type="button" className="ghost-btn" onClick={resetForm}>
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </form>
            {feedback ? <p className="inline-feedback">{feedback}</p> : null}
          </article>

          <article className="panel-card">
            <h2>Goal Summary</h2>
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
          </article>

          <article className="panel-card page-span-full">
            <h2>All Goals</h2>
            <div className="goal-list tall-list">
              {goals.length === 0 ? <p className="muted">No goals yet. Create your first goal to get started.</p> : null}
              {goals.map((goal) => {
                const progress = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;

                return (
                  <div className="goal-item" key={goal.id}>
                    <div className="goal-row">
                      <strong>{goal.title}</strong>
                      <span>{progress}%</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="goal-row compact-row">
                      <small>
                        {goal.current}/{goal.target}
                      </small>
                      <small>{goal.deadline || "No deadline"}</small>
                    </div>
                    <div className="button-row">
                      <button type="button" className="ghost-btn" onClick={() => handleEdit(goal)}>
                        Edit
                      </button>
                      <button type="button" className="ghost-btn danger-btn" onClick={() => handleDelete(goal.id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}
