
import { useEffect, useState } from "react";
import { Trophy, Globe2 } from "lucide-react";
import api from "../services/api";
import LeagueCrest from "../components/LeagueCrest";

export default function Leagues() {
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/leagues")
      .then((res) => {
        setLeagues(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setError("Unable to load leagues."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">
          Football Leagues
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Explore available football competitions.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading leagues...</p>
      ) : leagues.length === 0 ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center">
          <Trophy className="mx-auto mb-3 text-slate-300" size={40} />
          <h3 className="font-bold text-slate-700">No leagues found</h3>
          <p className="mt-2 text-sm text-slate-400">
            Your database does not contain league records yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {leagues.map((league) => (
            <div
              key={league.id}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-center gap-4">
                <LeagueCrest
                  src={league.logo}
                  leagueName={league.league_name}
                  className="h-14 w-14 rounded-xl bg-emerald-50 p-2.5"
                />
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-slate-800">
                    {league.league_name || "Unnamed League"}
                  </h3>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <Globe2 size={15} />
                    {league.country || "Country not specified"}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
