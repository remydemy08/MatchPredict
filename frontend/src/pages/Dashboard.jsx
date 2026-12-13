
import { useEffect, useState } from "react";
import {
  Trophy,
  Users,
  CalendarDays,
  BrainCircuit,
  ArrowUpRight,
  Activity,
} from "lucide-react";
import api from "../services/api";
import StatCard from "../components/StatCard";
import TeamCrest from "../components/TeamCrest";

export default function Dashboard() {
  const [leagues, setLeagues] = useState([]);
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const [leagueRes, teamRes, matchRes] = await Promise.all([
          api.get("/leagues"),
          api.get("/teams"),
          api.get("/matches"),
        ]);

        setLeagues(Array.isArray(leagueRes.data) ? leagueRes.data : []);
        setTeams(Array.isArray(teamRes.data) ? teamRes.data : []);
        setMatches(Array.isArray(matchRes.data) ? matchRes.data : []);
      } catch (err) {
        setError("Could not load dashboard data. Check your backend server.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const getTeam = (id) =>
    teams.find((team) => Number(team.id) === Number(id));

  const formatDate = (date) => {
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#101B32] to-[#174C45] p-7 text-white shadow-lg sm:p-9">
        <div className="relative z-10 max-w-2xl">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Activity size={14} /> FOOTBALL ANALYTICS PLATFORM
          </span>

          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Understand the Game.
            <br />
            <span className="text-emerald-400">Analyze the Future.</span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">
            Explore football statistics, compare team performance and
            understand match outcome estimates using recent match data.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950">
            <BrainCircuit size={18} />
            AI Match Analysis
            <ArrowUpRight size={16} />
          </div>
        </div>

        <div className="pointer-events-none absolute -right-12 -top-16 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full border-[35px] border-emerald-300/10" />
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Platform Overview
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your football data at a glance
            </p>
          </div>
          <span className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
            {loading ? "Loading..." : "Overview"}
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Leagues"
            value={loading ? "..." : leagues.length}
            subtitle="Available competitions"
            icon={Trophy}
            color="emerald"
          />
          <StatCard
            title="Total Teams"
            value={loading ? "..." : teams.length}
            subtitle="Registered football teams"
            icon={Users}
            color="blue"
          />
          <StatCard
            title="Total Matches"
            value={loading ? "..." : matches.length}
            subtitle="Stored match records"
            icon={CalendarDays}
            color="purple"
          />
          <StatCard
            title="Analysis"
            value="AI"
            subtitle="Experimental estimates"
            icon={BrainCircuit}
            color="orange"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-800">Recent Matches</h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest matches available in your database
            </p>
          </div>
          <CalendarDays className="text-emerald-600" />
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading matches...
          </p>
        ) : matches.length === 0 ? (
          <div className="rounded-xl bg-slate-50 py-10 text-center">
            <CalendarDays className="mx-auto mb-3 text-slate-300" size={35} />
            <p className="font-semibold text-slate-600">No matches available</p>
            <p className="mt-1 text-sm text-slate-400">
              Add match records or connect your football data API.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="px-4 py-4">Home Team</th>
                  <th className="px-4 py-4 text-center">Score</th>
                  <th className="px-4 py-4">Away Team</th>
                  <th className="px-4 py-4">Date</th>
                  <th className="px-4 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {matches.slice(0, 6).map((match) => (
                  <tr key={match.id} className="border-b border-slate-50 text-sm">
                    <td className="px-4 py-4 font-semibold text-slate-700">
                      <span className="flex items-center gap-2">
                        <TeamCrest
                          src={getTeam(match.home_team_id)?.logo}
                          teamName={getTeam(match.home_team_id)?.team_name}
                          className="h-7 w-7 rounded-full"
                        />
                        {getTeam(match.home_team_id)?.team_name ||
                          getTeam(match.home_team_id)?.TeamName ||
                          "Unknown Team"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center font-bold text-slate-800">
                      {match.home_score ?? "-"} : {match.away_score ?? "-"}
                    </td>
                    <td className="px-4 py-4 font-semibold text-slate-700">
                      <span className="flex items-center gap-2">
                        <TeamCrest
                          src={getTeam(match.away_team_id)?.logo}
                          teamName={getTeam(match.away_team_id)?.team_name}
                          className="h-7 w-7 rounded-full"
                        />
                        {getTeam(match.away_team_id)?.team_name ||
                          getTeam(match.away_team_id)?.TeamName ||
                          "Unknown Team"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-slate-500">
                      {formatDate(match.match_date)}
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                        {match.status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
