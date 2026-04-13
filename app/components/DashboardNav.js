"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { logoutLocalUser } from "../../lib/localData";
import ThemeToggle from "./ThemeToggle";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: "overview" },
  { href: "/goals", label: "Goals", icon: "target" },
  { href: "/reminders", label: "Reminders", icon: "bell" },
  { href: "/chat", label: "AI Chat", icon: "AI" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

function NavIcon({ icon }) {
  if (icon === "overview") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 19.25h14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M7.5 17V10.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12 17V6.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M16.5 17v-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (icon === "target") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 4.5a7.5 7.5 0 1 0 7.5 7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M12 8a4 4 0 1 0 4 4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M14 10 19.5 4.5M15.5 4.5h4v4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === "bell") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 5.25a4 4 0 0 0-4 4v2.15c0 .7-.24 1.38-.69 1.92l-1.06 1.31c-.42.53-.05 1.32.63 1.32h10.24c.68 0 1.05-.79.63-1.32l-1.06-1.31a3 3 0 0 1-.69-1.92V9.25a4 4 0 0 0-4-4Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 18a2 2 0 0 0 4 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (icon === "profile") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 11a3.25 3.25 0 1 0 0-6.5A3.25 3.25 0 0 0 12 11Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5.75 18.5a6.25 6.25 0 0 1 12.5 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (icon === "logout") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M9 20h-2.5A2.5 2.5 0 0 1 4 17.5v-11A2.5 2.5 0 0 1 6.5 4H9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 16 19 12l-5-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19 12H10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return <span>{icon}</span>;
}

export default function DashboardNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeItem = navItems.find((item) => item.href === pathname);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.classList.remove("route-changing");
    }

    setMobileMenuOpen(false);
  }, [pathname]);

  const handleNavClick = (targetHref) => {
    if (typeof document !== "undefined" && targetHref !== pathname) {
      document.body.classList.add("route-changing");
    }
  };

  const handleLogout = () => {
    if (typeof document !== "undefined") {
      document.body.classList.add("route-changing");
    }

    setMobileMenuOpen(false);
    logoutLocalUser();
    router.push("/");
  };

  return (
    <>
      <nav className="dashboard-menu" aria-label="Primary">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const isProfile = item.href === "/profile";

          return (
            <div key={item.href} className={`dashboard-menu-item ${isProfile ? "profile-menu-item" : ""}`}>
              <Link
                href={item.href}
                className={`dashboard-menu-link ${isActive ? "active" : ""}`}
                onClick={() => handleNavClick(item.href)}
              >
                <span className="dashboard-menu-icon" aria-hidden="true">
                  <NavIcon icon={item.icon} />
                </span>
                <span className="dashboard-menu-title">{item.label}</span>
              </Link>

              {isProfile ? (
                <div className="dashboard-submenu" role="menu" aria-label="Profile options">
                  <button type="button" className="dashboard-submenu-link" onClick={handleLogout}>
                    <span className="dashboard-submenu-icon" aria-hidden="true">
                      <NavIcon icon="logout" />
                    </span>
                    Logout
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}

        <div className="dashboard-menu-item dashboard-theme-item">
          <ThemeToggle className="theme-toggle--nav" />
        </div>
      </nav>

      <div className="dashboard-mobile-nav">
        <button
          type="button"
          className="dashboard-mobile-toggle"
          aria-expanded={mobileMenuOpen}
          aria-controls="dashboard-mobile-menu"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          <span>{activeItem ? activeItem.label : "Menu"}</span>
          <span aria-hidden="true">{mobileMenuOpen ? "-" : "+"}</span>
        </button>

        <div
          id="dashboard-mobile-menu"
          className={`dashboard-mobile-menu ${mobileMenuOpen ? "open" : ""}`}
          role="menu"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <Link
                key={`mobile_${item.href}`}
                href={item.href}
                className={`dashboard-mobile-link ${isActive ? "active" : ""}`}
                onClick={() => {
                  handleNavClick(item.href);
                  setMobileMenuOpen(false);
                }}
              >
                <span className="dashboard-mobile-link-icon" aria-hidden="true">
                  <NavIcon icon={item.icon} />
                </span>
                {item.label}
              </Link>
            );
          })}

          <div className="dashboard-mobile-theme-toggle">
            <ThemeToggle className="theme-toggle--menu" />
          </div>

          <button type="button" className="dashboard-mobile-link dashboard-mobile-logout" onClick={handleLogout}>
            <span className="dashboard-mobile-link-icon" aria-hidden="true">
              <NavIcon icon="logout" />
            </span>
            Logout
          </button>
        </div>
      </div>
    </>
  );
}
