import { Cinzel, Poppins, Rajdhani } from "next/font/google";
import "./globals.css";
import GlobalParticles from "./components/GlobalParticles";
import ReminderNotifier from "./components/ReminderNotifier";
import ThemeToggle from "./components/ThemeToggle";
import { SpeedInsights } from "@vercel/speed-insights/next";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-cinzel",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-poppins",
});

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-rajdhani",
});

export const metadata = {
  title: "AI Life Guardian",
  description: "Personal growth and goal tracking workspace",
};

export default function RootLayout({ children }) {
  const currentYear = new Date().getFullYear();

  return (
    <html lang="en" data-theme="dark">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(() => { try { const key = 'alg_theme'; const stored = localStorage.getItem(key); const theme = stored === 'light' || stored === 'dark' ? stored : 'light'; const mapped = theme === 'light' ? 'dark' : 'light'; document.documentElement.setAttribute('data-theme', mapped); } catch (error) { document.documentElement.setAttribute('data-theme', 'dark'); } })();",
          }}
        />
      </head>
      <body className={`${cinzel.variable} ${poppins.variable} ${rajdhani.variable}`}>
        <GlobalParticles />
        <ReminderNotifier />
        <ThemeToggle className="theme-toggle--global" />
        <div className="app-content">{children}</div>
        <footer className="site-footer">
          <p>
            &copy; {currentYear}{" "}
            <a href="https://ashray.me/" target="_blank" rel="noopener noreferrer">
              CB Ashray
            </a>
            . All rights reserved.
          </p>
        </footer>
        <SpeedInsights />
      </body>
    </html>
  );
}
