"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "../../lib/supabaseClient";
import { registerLocalUser } from "../../lib/localData";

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

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [profession, setProfession] = useState("");
  const [goals, setGoals] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registered, setRegistered] = useState(false);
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
    setRegistered(false);

    if (!name.trim() || !age.trim() || !profession.trim() || !goals.trim()) {
      setError("Please complete all profile fields.");
      return;
    }

    const localResult = registerLocalUser({
      name,
      age,
      profession,
      goals,
      email,
      password,
    });

    if (!localResult.ok) {
      setError(localResult.message);
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      setLoading(true);
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            age,
            profession,
            goals,
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });
      setLoading(false);

      if (signUpError) {
        setError(`Local account created, but cloud signup failed: ${signUpError.message}`);
      }
    }

    setRegistered(true);
    setTimeout(() => {
      router.push("/");
    }, 1200);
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
          <h2>Register</h2>
          <p>Create Your Life Guardian Account</p>

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <input
                type="text"
                id="name"
                required
                className="input-field"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <label htmlFor="name">Name</label>
              <div className="glow-line"></div>
            </div>

            <div className="input-group">
              <input
                type="number"
                id="age"
                required
                className="input-field"
                min="1"
                value={age}
                onChange={(event) => setAge(event.target.value)}
              />
              <label htmlFor="age">Age</label>
              <div className="glow-line"></div>
            </div>

            <div className="input-group">
              <input
                type="text"
                id="profession"
                required
                className="input-field"
                value={profession}
                onChange={(event) => setProfession(event.target.value)}
              />
              <label htmlFor="profession">Profession</label>
              <div className="glow-line"></div>
            </div>

            <div className="input-group">
              <input
                type="text"
                id="goals"
                required
                className="input-field"
                value={goals}
                onChange={(event) => setGoals(event.target.value)}
              />
              <label htmlFor="goals">Life Goal</label>
              <div className="glow-line"></div>
            </div>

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
                id="newPassword"
                required
                className="input-field with-toggle"
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <label htmlFor="newPassword">Password</label>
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

            <button type="submit" className="login-btn" disabled={loading}>
              <span>{loading ? "CREATING..." : "CREATE ACCOUNT"}</span>
              <div className="btn-glow"></div>
            </button>

            {error ? <p className="form-feedback error">{error}</p> : null}

            {registered ? (
              <p className="form-feedback success">Registration successful. Verify your email from the inbox link before signing in.</p>
            ) : null}

            <div className="signup-link">
              Already have an account? <Link href="/">Sign In</Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
