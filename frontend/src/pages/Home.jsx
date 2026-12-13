import { Activity, ArrowDown, ArrowRight, BarChart3, LogOut, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/useAuth";
import TopPredictions from "./TopPredictions";

export default function Home() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  const privateLinks = [
    ["Match Predict", "/match-predict"],
    ["Leagues", "/leagues"],
    ["Teams", "/teams"],
    ["Matches", "/matches"],
    ["Analysis", "/analysis"],
    ["Head-to-Head", "/head-to-head"],
  ];

  const openMatchPredict = () => {
    if (user) {
      navigate("/match-predict");
    } else {
      navigate("/login", {
        state: {
          from: { pathname: "/match-predict" },
          message: "Please log in or create an account to access this section.",
        },
      });
    }
  };

  const handleLogout = async () => {
    setLogoutError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      setLogoutError("We could not end your server session. Please try again.");
    }
  };

  const scrollToPredictions = () => {
    document.getElementById("today-predictions")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white">
      <header className="border-b border-white/10">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-5 sm:px-8">
          <a href="#home" className="flex items-center gap-3" aria-label="MatchPredict AI home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
              <Activity size={22} />
            </span>
            <span>
              <span className="block font-extrabold tracking-tight">MatchPredict AI</span>
              <span className="block text-[10px] font-semibold tracking-[0.18em] text-emerald-400">
                FOOTBALL ANALYTICS
              </span>
            </span>
          </a>

          <div className="flex min-w-0 items-center gap-3 overflow-x-auto sm:gap-5">
            {user ? (
              <>
                <Link
                  to="/"
                  className="whitespace-nowrap text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  Home
                </Link>
                {privateLinks.map(([label, path]) => (
                  <Link
                    key={path}
                    to={path}
                    className="whitespace-nowrap text-sm font-medium text-slate-300 transition hover:text-white"
                  >
                    {label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <LogOut size={19} />
                  <span className="sr-only">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/"
                  className="hidden whitespace-nowrap text-sm font-medium text-slate-300 transition hover:text-white sm:inline"
                >
                  Home
                </Link>
                <Link
                  to="/login"
                  className="whitespace-nowrap text-sm font-semibold text-slate-300 transition hover:text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="whitespace-nowrap rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
                >
                  Create account
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={scrollToPredictions}
              className="hidden whitespace-nowrap text-sm font-medium text-slate-300 transition hover:text-white lg:inline"
            >
              Today&apos;s predictions
            </button>
          </div>
        </nav>
      </header>

      <main id="home" className="mx-auto max-w-7xl px-5 sm:px-8">
        {logoutError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300"
          >
            {logoutError}
          </div>
        )}
        <section className="relative grid min-h-[420px] items-center overflow-hidden py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative z-10 max-w-2xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
              <ShieldCheck size={15} />
              DATA-DRIVEN FOOTBALL INSIGHTS
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              See the game
              <span className="block text-emerald-400">before kickoff.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              MatchPredict AI analyzes recent team performance to estimate match outcomes.
              Explore today&apos;s leading predictions and dive into the stats behind every matchup.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={scrollToPredictions}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
              >
                Explore today&apos;s top 10
                <ArrowDown size={17} />
              </button>
              <button
                type="button"
                onClick={openMatchPredict}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:border-emerald-300/50 hover:bg-white/5"
              >
                Analyze a match
                <ArrowRight size={17} />
              </button>
            </div>
            <p className="mt-5 text-xs text-slate-500">
              Statistical estimates are informational and do not guarantee match results.
            </p>
          </div>

          <div className="relative mt-12 hidden h-72 items-center justify-center lg:flex">
            <div className="absolute h-72 w-72 rounded-full border border-emerald-400/15" />
            <div className="absolute h-56 w-56 rounded-full border border-emerald-400/20" />
            <div className="absolute h-40 w-40 rounded-full border border-emerald-400/25" />
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-300 shadow-[0_0_90px_rgba(52,211,153,0.2)]">
              <BarChart3 size={52} strokeWidth={1.4} />
            </div>
            <span className="absolute right-8 top-10 rounded-xl border border-white/10 bg-[#151f30] px-4 py-3 text-sm font-semibold text-slate-200 shadow-xl">
              Form &amp; performance
            </span>
            <span className="absolute bottom-8 left-4 rounded-xl border border-white/10 bg-[#151f30] px-4 py-3 text-sm font-semibold text-slate-200 shadow-xl">
              Match probabilities
            </span>
          </div>
        </section>

        <section id="today-predictions" className="scroll-mt-6 border-t border-white/10 py-12 sm:py-16">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
              The numbers behind the game
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Today&apos;s Top 10 Predictions
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Upcoming matches ranked by their strongest statistical outcome probability,
              generated from the existing MatchPredict analysis engine.
            </p>
          </div>
          <TopPredictions
            dark
            showHeader={false}
            onAnalyze={openMatchPredict}
          />
        </section>
      </main>

      <footer className="border-t border-white/10 px-5 py-6 text-center text-xs text-slate-500">
        © 2026 MatchPredict AI · Experimental statistical estimates, not guaranteed results.
      </footer>
    </div>
  );
}
