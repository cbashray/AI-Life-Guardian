"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { getSupabaseBrowserClient } from "../../lib/supabaseClient";

const buildParticlesConfig = (particleColor) => ({
  particles: {
    number: {
      value: 100,
      density: {
        enable: true,
        value_area: 800,
      },
    },
    color: {
      value: particleColor,
    },
    shape: {
      type: "circle",
      stroke: {
        width: 0,
        color: "#000000",
      },
      polygon: {
        nb_sides: 5,
      },
    },
    opacity: {
      value: 0.8,
      random: true,
      anim: {
        enable: true,
        speed: 1,
        opacity_min: 0.4,
        sync: false,
      },
    },
    size: {
      value: 5,
      random: true,
      anim: {
        enable: true,
        speed: 2,
        size_min: 1,
        sync: false,
      },
    },
    line_linked: {
      enable: true,
      distance: 150,
      color: particleColor,
      opacity: 0.6,
      width: 1.5,
    },
    move: {
      enable: true,
      speed: 1.7,
      direction: "none",
      random: true,
      straight: false,
      out_mode: "out",
      bounce: false,
      attract: {
        enable: true,
        rotateX: 600,
        rotateY: 1200,
      },
    },
  },
  interactivity: {
    detect_on: "canvas",
    events: {
      onhover: {
        enable: true,
        mode: "repulse",
      },
      onclick: {
        enable: true,
        mode: "push",
      },
      resize: true,
    },
    modes: {
      grab: {
        distance: 400,
        line_linked: {
          opacity: 1,
        },
      },
      bubble: {
        distance: 400,
        size: 40,
        duration: 2,
        opacity: 8,
        speed: 3,
      },
      repulse: {
        distance: 100,
        duration: 0.4,
      },
      push: {
        particles_nb: 4,
      },
      remove: {
        particles_nb: 2,
      },
    },
  },
  retina_detect: true,
});

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [hasRecoverySession, setHasRecoverySession] = useState(false);

  const getParticleColor = () => {
    if (typeof document === "undefined") {
      return "#d5dbe3";
    }

    const activeTheme = document.documentElement.getAttribute("data-theme");
    return activeTheme === "light" ? "#111111" : "#d5dbe3";
  };

  const destroyParticles = () => {
    if (typeof window === "undefined" || !Array.isArray(window.pJSDom)) {
      return;
    }

    window.pJSDom.forEach((item) => {
      item?.pJS?.fn?.vendors?.destroypJS?.();
    });
    window.pJSDom = [];
  };

  useEffect(() => {
    if (typeof window !== "undefined" && window.particlesJS) {
      const color = getParticleColor();
      destroyParticles();
      window.particlesJS("particles-js", buildParticlesConfig(color));
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setHasRecoverySession(Boolean(data.session));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setHasRecoverySession(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const initParticles = () => {
    if (window.particlesJS) {
      const color = getParticleColor();
      destroyParticles();
      window.particlesJS("particles-js", buildParticlesConfig(color));
    }
  };

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const observer = new MutationObserver((mutations) => {
      const themeChanged = mutations.some(
        (mutation) => mutation.type === "attributes" && mutation.attributeName === "data-theme",
      );

      if (themeChanged) {
        initParticles();
      }
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      observer.disconnect();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet. Add NEXT_PUBLIC keys in .env.local.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess("Password updated. You can sign in with your new password.");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <main>
      <Script
        src="https://cdn.jsdelivr.net/particles.js/2.0.0/particles.min.js"
        strategy="afterInteractive"
        onLoad={initParticles}
      />

      <div id="particles-js"></div>

      <div className="container">
        <div className="form-box">
          <h2>New Password</h2>
          <p>Set a fresh password securely</p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <input
                type="password"
                id="newPassword"
                required
                minLength={6}
                className="input-field"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
              <label htmlFor="newPassword">New Password</label>
              <div className="glow-line"></div>
            </div>

            <div className="input-group">
              <input
                type="password"
                id="confirmPassword"
                required
                minLength={6}
                className="input-field"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="glow-line"></div>
            </div>

            <button type="submit" className="login-btn" disabled={loading || !hasRecoverySession}>
              <span>{loading ? "UPDATING..." : "UPDATE PASSWORD"}</span>
              <div className="btn-glow"></div>
            </button>

            {!hasRecoverySession ? (
              <p className="form-feedback error">Open this page from the reset email link to update your password.</p>
            ) : null}
            {error ? <p className="form-feedback error">{error}</p> : null}
            {success ? <p className="form-feedback success">{success}</p> : null}

            <div className="signup-link">
              Back to login <Link href="/">Sign In</Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
