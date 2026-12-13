import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ChevronRight,
  LoaderCircle,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../services/api";
import TeamCrest from "../components/TeamCrest";
import TeamPicker from "../components/TeamPicker";
import LeagueCrest from "../components/LeagueCrest";

const LEAGUE_ORDER = [
  "Premier League",
  "La Liga",
  "UEFA Champions League",
  "Ligue 1",
  "Serie A",
  "Bundesliga",
];

const OUTCOMES = [
  { key: "homeWin", label: "Home Win", color: "bg-emerald-400" },
  { key: "draw", label: "Draw", color: "bg-amber-400" },
  { key: "awayWin", label: "Away Win", color: "bg-sky-400" },
];

function getMatchResult(match, teamId) {
  const isHome = Number(match.home_team_id) === Number(teamId);
  const teamScore = Number(isHome ? match.home_score : match.away_score);
  const opponentScore = Number(isHome ? match.away_score : match.home_score);

  if (!Number.isFinite(teamScore) || !Number.isFinite(opponentScore)) {
    return "N/A";
  }
  if (teamScore > opponentScore) return "W";
  if (teamScore < opponentScore) return "L";
  return "D";
}

function StatTile({ label, value }) {
  return (
    <div className="rounded-xl bg-[#202c40] p-3">
      <span className="block text-xs text-slate-400">{label}</span>
      <strong className="mt-1 block text-lg text-white">{value ?? 0}</strong>
    </div>
  );
}

function TeamPanel({ team, side }) {
  const stats = team.stats || team;
  const teamName = team.name || team.team_name || "Football team";

  return (
    <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5">
      <div className="mb-5 flex items-center gap-3">
        <TeamCrest
          src={team.logo}
          teamName={teamName}
          className="h-12 w-12 rounded-full"
        />
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400">{side}</p>
          <h3 className="text-lg font-bold text-white">{teamName}</h3>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Played" value={stats.played} />
        <StatTile label="Wins" value={stats.wins} />
        <StatTile label="Draws" value={stats.draws} />
        <StatTile label="Losses" value={stats.losses} />
        <StatTile label="Goals scored" value={stats.goalsScored} />
        <StatTile label="Goals conceded" value={stats.goalsConceded} />
        <StatTile label="Points" value={stats.points} />
        <StatTile
          label="Points / match"
          value={Number(stats.pointsPerMatch || 0).toFixed(2)}
        />
      </div>

      <div className="mt-5">
        <h4 className="mb-3 text-sm font-semibold text-slate-200">
          Recent form · Last 5
        </h4>
        <div className="flex flex-wrap gap-2">
          {team.lastFiveMatches?.length ? (
            team.lastFiveMatches.slice(0, 5).map((match, index) => {
              const result = getMatchResult(match, team.id);
              const resultColor =
                result === "W"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : result === "D"
                    ? "bg-amber-500/20 text-amber-300"
                    : result === "L"
                      ? "bg-rose-500/20 text-rose-300"
                      : "bg-slate-700 text-slate-300";

              return (
                <span
                  key={match.id || match.api_fixture_id || index}
                  title={`${match.home_score} - ${match.away_score}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold ${resultColor}`}
                >
                  {result}
                </span>
              );
            })
          ) : (
            <span className="text-sm text-slate-400">
              No finished matches in this competition yet.
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function LeagueCard({ league, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(league)}
      className="group rounded-2xl border border-slate-700 bg-[#172033] p-5 text-left shadow-lg transition hover:-translate-y-1 hover:border-emerald-400/60 hover:bg-[#1b2940]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <LeagueCrest
          src={league.logo}
          leagueName={league.league_name}
          className="h-14 w-14 rounded-xl bg-white p-2 shadow-sm"
        />
        <div className="min-w-0">
          <h2 className="text-base font-bold leading-5 text-white sm:text-lg">
            {league.league_name}
          </h2>
          <p className="mt-1 text-sm text-slate-400">{league.country}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-700 pt-4 text-sm text-slate-300">
        <span className="flex items-center gap-2">
          <Users size={16} className="text-emerald-400" />
          {league.team_count ?? 0} teams
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-300">
          View teams
          <ChevronRight size={15} className="transition group-hover:translate-x-1" />
        </span>
      </div>
    </button>
  );
}

export default function Analysis() {
  const [leagues, setLeagues] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState(null);
  const [teams, setTeams] = useState([]);
  const [homeTeamId, setHomeTeamId] = useState("");
  const [awayTeamId, setAwayTeamId] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/leagues")
      .then((response) => {
        const leagueList = Array.isArray(response.data) ? response.data : [];
        leagueList.sort((left, right) => {
          const leftIndex = LEAGUE_ORDER.indexOf(left.league_name);
          const rightIndex = LEAGUE_ORDER.indexOf(right.league_name);
          return (
            (leftIndex < 0 ? LEAGUE_ORDER.length : leftIndex) -
            (rightIndex < 0 ? LEAGUE_ORDER.length : rightIndex)
          );
        });
        if (active) setLeagues(leagueList);
      })
      .catch((requestError) => {
        console.error("League loading error:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Could not load leagues. Check your backend server.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingLeagues(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedLeague) return undefined;
    let active = true;

    api
      .get("/teams", { params: { leagueId: selectedLeague.id } })
      .then((response) => {
        if (active) {
          setTeams(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((requestError) => {
        console.error("League teams loading error:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              `Could not load ${selectedLeague.league_name} teams.`,
          );
        }
      })
      .finally(() => {
        if (active) setLoadingTeams(false);
      });

    return () => {
      active = false;
    };
  }, [selectedLeague]);

  const selectLeague = (league) => {
    setSelectedLeague(league);
    setTeams([]);
    setHomeTeamId("");
    setAwayTeamId("");
    setAnalysis(null);
    setError("");
    setLoadingTeams(true);
  };

  const backToLeagues = () => {
    setSelectedLeague(null);
    setTeams([]);
    setHomeTeamId("");
    setAwayTeamId("");
    setAnalysis(null);
    setError("");
    setLoadingTeams(false);
  };

  const runAnalysis = async () => {
    if (!homeTeamId || !awayTeamId) {
      setError("Select both a home and an away team.");
      return;
    }

    if (homeTeamId === awayTeamId) {
      setError("Select two different teams.");
      return;
    }

    setLoadingAnalysis(true);
    setAnalysis(null);
    setError("");

    try {
      const [predictionResponse, headToHeadResponse] = await Promise.all([
        api.get(
          `/matches/leagues/${selectedLeague.id}/prediction/${homeTeamId}/${awayTeamId}`,
        ),
        api.get(
          `/matches/leagues/${selectedLeague.id}/head-to-head/${homeTeamId}/${awayTeamId}`,
        ),
      ]);

      const predictionResult =
        predictionResponse.data?.data || predictionResponse.data;
      if (
        !predictionResult?.homeTeam ||
        !predictionResult?.awayTeam ||
        !predictionResult?.prediction
      ) {
        throw new Error("Unexpected response from the prediction service.");
      }

      setAnalysis({
        ...predictionResult,
        headToHead: headToHeadResponse.data,
      });
    } catch (requestError) {
      console.error("Match analysis error:", requestError);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to analyze this match.",
      );
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const chartData = analysis
    ? [
        {
          metric: "Points / match",
          Home: Number(analysis.homeTeam.pointsPerMatch || 0),
          Away: Number(analysis.awayTeam.pointsPerMatch || 0),
        },
        {
          metric: "Goals scored",
          Home: Number(analysis.homeTeam.averageGoals || 0),
          Away: Number(analysis.awayTeam.averageGoals || 0),
        },
        {
          metric: "Goals conceded",
          Home: Number(analysis.homeTeam.averageConceded || 0),
          Away: Number(analysis.awayTeam.averageConceded || 0),
        },
      ]
    : [];

  if (!selectedLeague) {
    return (
      <div className="min-h-screen rounded-3xl bg-[#0b1220] p-5 text-white sm:p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
              Match Predict
            </p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
              Choose a competition
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Choose a league to see its teams and analyze matchups using results
              from that competition only.
            </p>
          </div>

          {loadingLeagues && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-[#172033] p-5 text-slate-300">
              <LoaderCircle className="animate-spin text-emerald-400" size={20} />
              Loading competitions...
            </div>
          )}

          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
              <ShieldAlert size={18} />
              {error}
            </div>
          )}

          {!loadingLeagues && !error && leagues.length === 0 && (
            <div className="rounded-2xl border border-slate-700 bg-[#172033] p-8 text-center text-slate-300">
              No leagues are available yet. Sync league data to get started.
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {leagues.map((league) => (
              <LeagueCard
                key={league.id}
                league={league}
                onSelect={selectLeague}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen rounded-3xl bg-[#0b1220] p-5 text-white sm:p-8">
      <div className="mx-auto max-w-7xl">
        <button
          type="button"
          onClick={backToLeagues}
          className="mb-6 inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 transition hover:border-emerald-400/50 hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Leagues
        </button>

        <header className="mb-7 flex flex-wrap items-center gap-4">
          <LeagueCrest
            src={selectedLeague.logo}
            leagueName={selectedLeague.league_name}
            className="h-14 w-14 rounded-xl bg-white p-2 shadow-sm"
          />
          <div>
            <p className="text-sm text-slate-400">{selectedLeague.country}</p>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              {selectedLeague.league_name}
            </h1>
          </div>
          <span className="ml-auto rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
            {teams.length} teams
          </span>
        </header>

        <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold">Analyze a matchup</h2>
            <p className="mt-1 text-sm text-slate-400">
              All form, predictions and match history are limited to this league.
            </p>
          </div>

          {loadingTeams ? (
            <div className="flex items-center gap-3 py-6 text-slate-300">
              <LoaderCircle className="animate-spin text-emerald-400" size={20} />
              Loading {selectedLeague.league_name} teams...
            </div>
          ) : teams.length === 0 ? (
            <div className="rounded-xl border border-slate-700 bg-[#0f172a] p-5 text-sm text-slate-300">
              No teams are linked to this league yet. Sync its competition data
              and try again.
            </div>
          ) : (
            <div className="grid items-end gap-4 md:grid-cols-[1fr_auto_1fr_auto]">
              <TeamPicker
                label="Home team"
                teams={teams.filter((team) => String(team.id) !== awayTeamId)}
                value={homeTeamId}
                placeholder="Select home team"
                onChange={(value) => {
                  setHomeTeamId(value);
                  setAnalysis(null);
                  setError("");
                }}
              />

              <span className="pb-3 text-center text-sm font-bold text-slate-500">
                VS
              </span>

              <TeamPicker
                label="Away team"
                teams={teams.filter((team) => String(team.id) !== homeTeamId)}
                value={awayTeamId}
                placeholder="Select away team"
                onChange={(value) => {
                  setAwayTeamId(value);
                  setAnalysis(null);
                  setError("");
                }}
              />

              <button
                type="button"
                onClick={runAnalysis}
                disabled={
                  loadingAnalysis ||
                  !homeTeamId ||
                  !awayTeamId ||
                  homeTeamId === awayTeamId
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loadingAnalysis && (
                  <LoaderCircle size={17} className="animate-spin" />
                )}
                {loadingAnalysis ? "Analyzing..." : "Analyze Match"}
              </button>
            </div>
          )}
        </section>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
            <ShieldAlert size={18} />
            {error}
          </div>
        )}

        {!analysis && !loadingAnalysis && !loadingTeams && teams.length > 0 && (
          <div className="mt-6 rounded-2xl border border-slate-700 bg-[#172033] px-5 py-10 text-center">
            <ShieldCheck className="mx-auto mb-3 text-emerald-400" size={32} />
            <h2 className="font-bold text-white">Select two teams to begin</h2>
            <p className="mt-2 text-sm text-slate-400">
              Predictions use the recent completed matches from{" "}
              {selectedLeague.league_name}.
            </p>
          </div>
        )}

        {loadingAnalysis && (
          <div className="mt-6 flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-[#172033] p-10 text-slate-300">
            <LoaderCircle className="animate-spin text-emerald-400" size={22} />
            Analyzing competition-specific form and history...
          </div>
        )}

        {analysis && (
          <div className="mt-7 space-y-6">
            <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">Match prediction</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {analysis.league.league_name} · experimental statistical estimate
                  </p>
                </div>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  {analysis.prediction.predictedOutcome || "Outcome unavailable"}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {OUTCOMES.map((outcome) => {
                  const probability = Math.max(
                    0,
                    Math.min(100, Number(analysis.prediction[outcome.key]) || 0),
                  );
                  return (
                    <div
                      key={outcome.key}
                      className="rounded-xl border border-slate-700 bg-[#0f172a] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-300">
                          {outcome.label}
                        </span>
                        <strong className="text-lg text-white">
                          {probability}%
                        </strong>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-full bg-slate-700"
                        role="progressbar"
                        aria-label={`${outcome.label} probability`}
                        aria-valuenow={probability}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className={`h-full rounded-full ${outcome.color}`}
                          style={{ width: `${probability}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {analysis.prediction.note && (
                <p className="mt-4 text-xs leading-5 text-slate-500">
                  {analysis.prediction.note}
                </p>
              )}
            </section>

            <section>
              <div className="mb-4 flex items-center gap-2">
                <BarChart3 size={19} className="text-emerald-400" />
                <h2 className="text-lg font-bold">Team performance comparison</h2>
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <TeamPanel team={analysis.homeTeam} side="Home" />
                <TeamPanel team={analysis.awayTeam} side="Away" />
              </div>
              <div className="mt-5 h-80 rounded-2xl border border-slate-700 bg-[#172033] p-4 sm:p-6">
                <h3 className="mb-3 text-sm font-semibold text-slate-200">
                  Competition stats comparison
                </h3>
                <ResponsiveContainer width="100%" height="90%">
                  <BarChart data={chartData}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="metric" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: 10,
                        color: "#fff",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="Home" fill="#34d399" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="Away" fill="#38bdf8" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-2">
                <CalendarDays size={19} className="text-emerald-400" />
                <div>
                  <h2 className="text-lg font-bold">Head-to-head history</h2>
                  <p className="text-xs text-slate-400">
                    {analysis.headToHead.league.league_name} matches only
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  [analysis.headToHead.summary.homeWins, `${analysis.homeTeam.name} wins`],
                  [analysis.headToHead.summary.draws, "Draws"],
                  [analysis.headToHead.summary.awayWins, `${analysis.awayTeam.name} wins`],
                  [analysis.headToHead.summary.played, "Matches played"],
                ].map(([value, label]) => (
                  <div
                    key={label}
                    className="rounded-xl bg-[#0f172a] p-4 text-center"
                  >
                    <strong className="text-2xl text-emerald-300">{value}</strong>
                    <p className="mt-1 text-xs text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {analysis.headToHead.matches.length ? (
                  analysis.headToHead.matches.slice(0, 10).map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f172a] px-4 py-3 text-sm"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-200">
                        <TeamCrest
                          src={match.home_logo}
                          teamName={match.home_team}
                          className="h-6 w-6 rounded-full"
                        />
                        <span>{match.home_team}</span>
                        <span>{match.home_score} – {match.away_score}</span>
                        <TeamCrest
                          src={match.away_logo}
                          teamName={match.away_team}
                          className="h-6 w-6 rounded-full"
                        />
                        <span>{match.away_team}</span>
                      </span>
                      <span className="text-xs text-slate-500">
                        {new Date(match.match_date).toLocaleDateString()}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="py-4 text-sm text-slate-400">
                    No completed head-to-head matches in this competition yet.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
