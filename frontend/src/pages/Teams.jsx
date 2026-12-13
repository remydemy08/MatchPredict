
import { useEffect, useRef, useState } from "react";
import { Users, Trophy, RefreshCw } from "lucide-react";
import api from "../services/api";
import TeamCrest from "../components/TeamCrest";

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const loadData = async (leagueId = selectedLeague) => {
    const requestId = ++requestIdRef.current;
    try {
      setLoading(true);
      setError("");

      const [teamsRes, leaguesRes] = await Promise.all([
        leagueId === "all"
          ? api.get("/teams")
          : api.get("/teams", { params: { leagueId } }),
        api.get("/leagues"),
      ]);

      const teamData = Array.isArray(teamsRes.data)
        ? teamsRes.data
        : teamsRes.data.teams || [];

      const leagueData = Array.isArray(leaguesRes.data)
        ? leaguesRes.data
        : leaguesRes.data.leagues || [];

      if (requestId !== requestIdRef.current) return;
      setTeams(teamData);
      setLeagues(leagueData);
    } catch (err) {
      console.error(err);
      if (requestId !== requestIdRef.current) return;
      setError("Unable to load teams and leagues. Check the backend API.");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    loadData("all");
  }, []);

  const filteredTeams = teams;

  const getLeagueName = (team) => {
    const league = leagues.find(
      (item) => String(item.id) === String(team.league_id)
    );

    return team.league_name || league?.league_name || "Other League";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">
            Football Teams
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Explore teams in every football competition.
          </p>
        </div>

        <button
          onClick={() => loadData(selectedLeague)}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <Users className="mb-3 text-blue-600" size={25} />
              <p className="text-sm text-slate-500">Total Teams</p>
              <h2 className="text-3xl font-extrabold text-slate-800">
                {teams.length}
              </h2>
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <Trophy className="mb-3 text-emerald-600" size={25} />
              <p className="text-sm text-slate-500">Competitions</p>
              <h2 className="text-3xl font-extrabold text-slate-800">
                {leagues.length}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setSelectedLeague("all");
                loadData("all");
              }}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                selectedLeague === "all"
                  ? "bg-emerald-500 text-white"
                  : "bg-white text-slate-600"
              }`}
            >
              All Leagues
            </button>

            {leagues.map((league) => (
              <button
                key={league.id}
                onClick={() => {
                  const leagueId = String(league.id);
                  setSelectedLeague(leagueId);
                  loadData(leagueId);
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                  String(selectedLeague) === String(league.id)
                    ? "bg-emerald-500 text-white"
                    : "bg-white text-slate-600"
                }`}
              >
                {league.league_name}
              </button>
            ))}
          </div>

          <p className="text-sm font-medium text-slate-500">
            Showing {filteredTeams.length} teams
          </p>
        </>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading teams...</p>
      ) : filteredTeams.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center">
          <Users className="mx-auto mb-3 text-slate-300" size={40} />
          <h3 className="font-bold text-slate-700">No teams found</h3>
          <p className="mt-2 text-sm text-slate-400">
            No teams are available for this competition.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {filteredTeams.map((team) => (
            <div
              key={team.id}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                <TeamCrest
                  src={team.logo}
                  teamName={team.team_name}
                  className="h-11 w-11 rounded-full"
                />
              </div>

              <h3 className="font-bold text-slate-800">
                {team.team_name || "Unnamed Team"}
              </h3>

              <p className="mt-2 text-xs text-emerald-600">
                {getLeagueName(team)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Team ID: {team.id}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
