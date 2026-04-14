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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    setSent(false);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet. Add NEXT_PUBLIC keys in .env.local.");
      return;
    }

    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSent(true);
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
          <h2>Reset</h2>
          <p>Recover Access Securely</p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <input
                type="email"
                id="recoveryEmail"
                required
                className="input-field"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <label htmlFor="recoveryEmail">Email Address</label>
              <div className="glow-line"></div>
            </div>

            <button type="submit" className="login-btn" disabled={loading}>
              <span>{loading ? "SENDING..." : "SEND RESET LINK"}</span>
              <div className="btn-glow"></div>
            </button>

            {error ? <p className="form-feedback error">{error}</p> : null}

            {sent ? (
              <p className="form-feedback success">Password reset link sent. Check your inbox.</p>
            ) : null}

            <div className="signup-link">
              Remembered your password? <Link href="/">Back to Sign In</Link>
            </div>
            <div className="signup-link compact-link">
              Need an account? <Link href="/register">Register</Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
