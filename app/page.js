"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../lib/supabaseClient";
import { ensureLocalProfile, getCurrentUserEmail, loginLocalUser, setCurrentUserEmail } from "../lib/localData";

const CHAT_STORAGE_PREFIX = "alg_chat_history_";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (getCurrentUserEmail()) {
      router.push("/dashboard");
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    setLoading(true);
    const supabase = getSupabaseBrowserClient();

    if (supabase) {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        const message = String(signInError.message || "").toLowerCase();
        setLoading(false);

        if (message.includes("email not confirmed") || message.includes("not confirmed")) {
          setError("Please verify your email first using the link sent to your inbox.");
          return;
        }

        setError("Invalid email or password.");
        return;
      }

      if (!data?.user?.email_confirmed_at) {
        await supabase.auth.signOut();
        setLoading(false);
        setError("Please verify your email first using the link sent to your inbox.");
        return;
      }

      setCurrentUserEmail(email);
      ensureLocalProfile(email, {
        name: data?.user?.user_metadata?.full_name,
        age: data?.user?.user_metadata?.age,
        profession: data?.user?.user_metadata?.profession,
        goals: data?.user?.user_metadata?.goals,
      });
    } else {
      const localResult = loginLocalUser({ email, password });
      if (!localResult.ok) {
        setLoading(false);
        setError(localResult.message);
        return;
      }
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(`${CHAT_STORAGE_PREFIX}${normalizedEmail}`);
      window.localStorage.removeItem(`${CHAT_STORAGE_PREFIX}${normalizedEmail}`);
    }

    setLoading(false);
    setSuccess("Signed in successfully. Redirecting...");
    setTimeout(() => {
      router.push("/dashboard");
    }, 700);
  };

  return (
    <main>
      <div className="container">
        <div className="form-box">
          <h2>Login</h2>
          <p>Welcome Back</p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <input
                type="email"
                id="email"
                required
                className="input-field"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <label htmlFor="email">Email</label>
              <div className="glow-line"></div>
            </div>

            <div className="input-group">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                required
                className="input-field with-toggle"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                <span className={`eye-icon ${showPassword ? "open" : "closed"}`} aria-hidden="true" />
              </button>
              <div className="glow-line"></div>
            </div>

            <div className="remember-forgot">
              <div className="remember">
                <input type="checkbox" id="remember" />
                <label htmlFor="remember">Remember me</label>
              </div>
              <Link href="/forgot-password" className="forgot">
                Forgot Password?
              </Link>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              <span>{loading ? "SIGNING IN..." : "SIGN IN"}</span>
              <div className="btn-glow"></div>
            </button>

            {error ? <p className="form-feedback error">{error}</p> : null}
            {success ? <p className="form-feedback success">{success}</p> : null}

            <div className="signup-link">
              Don&apos;t have an account? <Link href="/register">Register</Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
