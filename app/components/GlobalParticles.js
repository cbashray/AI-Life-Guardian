"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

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
    detect_on: "window",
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

export default function GlobalParticles() {
  const pathname = usePathname();

  const getParticleColor = () => {
    if (typeof document === "undefined") {
      return "#111111";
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

  const initParticles = () => {
    if (typeof window !== "undefined" && window.particlesJS) {
      const color = getParticleColor();
      destroyParticles();
      window.particlesJS("particles-js", buildParticlesConfig(color));
    }
  };

  useEffect(() => {
    initParticles();
  }, [pathname]);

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

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/particles.js/2.0.0/particles.min.js"
        strategy="afterInteractive"
        onLoad={initParticles}
      />
      <div id="particles-js" aria-hidden="true" />
    </>
  );
}