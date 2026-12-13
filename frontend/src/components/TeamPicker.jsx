import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import TeamCrest from "./TeamCrest";

export default function TeamPicker({
  label,
  teams,
  value,
  onChange,
  placeholder,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selectedTeam = teams.find((team) => String(team.id) === String(value));

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative min-w-0">
      <span className="mb-2 block text-sm font-medium text-slate-200">{label}</span>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="flex w-full items-center gap-3 rounded-xl border border-slate-600 bg-[#0f172a] px-4 py-3 text-left text-sm text-white outline-none transition hover:border-slate-500 focus:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {selectedTeam ? (
          <>
            <TeamCrest
              src={selectedTeam.logo}
              teamName={selectedTeam.team_name}
              className="h-7 w-7 rounded-full"
            />
            <span className="min-w-0 flex-1 truncate">{selectedTeam.team_name}</span>
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-slate-400">
            {placeholder}
          </span>
        )}
        <ChevronDown
          size={17}
          className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-600 bg-[#101a2b] p-1.5 shadow-2xl"
        >
          {teams.length ? (
            teams.map((team) => (
              <button
                type="button"
                role="option"
                aria-selected={String(team.id) === String(value)}
                key={team.id}
                onClick={() => {
                  onChange(String(team.id));
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-slate-700/70 aria-selected:bg-emerald-400/10 aria-selected:text-emerald-200"
              >
                <TeamCrest
                  src={team.logo}
                  teamName={team.team_name}
                  className="h-7 w-7 rounded-full"
                />
                <span className="truncate">{team.team_name}</span>
              </button>
            ))
          ) : (
            <p className="px-3 py-3 text-sm text-slate-400">
              No teams available.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
