import {
  Activity,
  BrainCircuit,
  CalendarDays,
  GitCompareArrows,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  Target,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";

const menuItems = [
  { name: "Home", path: "/", icon: House },
  { name: "Match Predict", path: "/match-predict", icon: BrainCircuit },
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Leagues", path: "/leagues", icon: Trophy },
  { name: "Teams", path: "/teams", icon: Users },
  { name: "Matches", path: "/matches", icon: CalendarDays },
  { name: "Analysis", path: "/analysis", icon: BrainCircuit },
  { name: "Head To Head", path: "/head-to-head", icon: GitCompareArrows },
  { name: "Today's Top 10", path: "/top-predictions", icon: Target },
];

export default function Sidebar({ activePage, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed left-4 top-4 z-50 rounded-lg bg-slate-900 p-2 text-white md:hidden"
      >
        {mobileOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#101B32] px-5 py-7 text-white transition-transform duration-300 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <NavLink to="/" className="mb-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
            <Activity size={25} />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">MatchPredict</h1>
            <p className="text-xs text-emerald-400">AI FOOTBALL ANALYTICS</p>
          </div>
        </NavLink>

        <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Main Menu
        </p>

        <nav className="flex-1 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.name;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/20"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          className="mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <LogOut size={19} />
          Logout
        </button>
        <p className="mt-5 text-center text-xs text-slate-500">
          © 2026 MatchPredict AI
        </p>
      </aside>
    </>
  );
}
