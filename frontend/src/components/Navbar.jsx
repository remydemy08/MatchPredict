
import { Bell, LogOut, Search, UserCircle } from "lucide-react";

export default function Navbar({ activePage, user, onLogout }) {
  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 pl-16 sm:px-8 sm:pl-20 md:pl-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800">
          {activePage}
        </h2>
        <p className="hidden text-xs text-slate-500 sm:block">
          Welcome to MatchPredict AI
        </p>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 sm:flex">
          <Search size={17} className="text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            className="w-32 bg-transparent text-sm outline-none lg:w-44"
          />
        </div>

        <button className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100">
          <Bell size={20} />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500" />
        </button>

        <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
          <UserCircle size={31} className="text-emerald-600" />
          <div className="hidden sm:block">
            <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
              {user.fullName}
            </p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          aria-label="Log out"
        >
          <LogOut size={18} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
