import { useEffect, useState } from "react";
import { CalendarDays, LoaderCircle, ShieldAlert, Trophy } from "lucide-react";
import api from "../services/api";
import TeamCrest from "../components/TeamCrest";
import TeamPicker from "../components/TeamPicker";

export default function HeadToHead() {
  const [leagues, setLeagues] = useState([]);
  const [leagueId, setLeagueId] = useState("");
  const [teams, setTeams] = useState([]);
  const [homeTeamId, setHomeTeamId] = useState("");
  const [awayTeamId, setAwayTeamId] = useState("");
  const [data, setData] = useState(null);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/leagues")
      .then((response) => {
        if (active) {
          setLeagues(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((requestError) => {
        console.error("Head-to-head leagues loading error:", requestError);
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
    if (!leagueId) return undefined;
    let active = true;

    api
      .get("/teams", { params: { leagueId } })
      .then((response) => {
        if (active) {
          setTeams(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((requestError) => {
        console.error("Head-to-head teams loading error:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Could not load teams for this league.",
          );
        }
      })
      .finally(() => {
        if (active) setLoadingTeams(false);
      });

    return () => {
      active = false;
    };
  }, [leagueId]);

  const handleLeagueChange = (event) => {
    setLeagueId(event.target.value);
    setTeams([]);
    setHomeTeamId("");
    setAwayTeamId("");
    setData(null);
    setError("");
    setLoadingTeams(Boolean(event.target.value));
  };

  const compareTeams = async () => {
    if (!leagueId || !homeTeamId || !awayTeamId) {
      setError("Please select a league and both teams.");
      return;
    }

    if (homeTeamId === awayTeamId) {
      setError("Please choose two different teams.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);

    try {
      const response = await api.get(
        `/matches/leagues/${leagueId}/head-to-head/${homeTeamId}/${awayTeamId}`,
      );
      setData(response.data);
    } catch (requestError) {
      console.error("Head-to-head comparison error:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Comparison failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedLeague = leagues.find(
    (league) => String(league.id) === leagueId,
  );
  const homeTeam = teams.find((team) => String(team.id) === homeTeamId);
  const awayTeam = teams.find((team) => String(team.id) === awayTeamId);

  return (
    <div className="min-h-screen rounded-3xl bg-[#0b1220] p-5 text-white sm:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Match Predict
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">
            Head-to-Head Comparison
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Compare teams using completed results from their selected competition.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5 sm:p-6">
          <h2 className="mb-5 text-lg font-bold">Select a competition and teams</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-200">
                League
              </span>
              <select
                value={leagueId}
                onChange={handleLeagueChange}
                disabled={loadingLeagues}
                className="w-full rounded-xl border border-slate-600 bg-[#0f172a] px-4 py-3 text-sm text-white outline-none focus:border-emerald-400 disabled:opacity-60"
              >
                <option value="">
                  {loadingLeagues ? "Loading leagues..." : "Select league"}
                </option>
                {leagues.map((league) => (
                  <option key={league.id} value={league.id}>
                    {league.league_name} · {league.country}
                  </option>
                ))}
              </select>
            </label>

            <TeamPicker
              label="Home team"
              teams={teams.filter((team) => String(team.id) !== awayTeamId)}
              value={homeTeamId}
              placeholder={loadingTeams ? "Loading teams..." : "Select home team"}
              disabled={!leagueId || loadingTeams}
              onChange={(value) => {
                setHomeTeamId(value);
                setData(null);
                setError("");
              }}
            />

            <TeamPicker
              label="Away team"
              teams={teams.filter((team) => String(team.id) !== homeTeamId)}
              value={awayTeamId}
              placeholder={loadingTeams ? "Loading teams..." : "Select away team"}
              disabled={!leagueId || loadingTeams}
              onChange={(value) => {
                setAwayTeamId(value);
                setData(null);
                setError("");
              }}
            />
          </div>

          {selectedLeague && (
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-400">
              {selectedLeague.logo ? (
                <img
                  src={selectedLeague.logo}
                  alt=""
                  className="h-5 w-5 object-contain"
                />
              ) : (
                <Trophy size={15} className="text-emerald-400" />
              )}
              {teams.length} teams in {selectedLeague.league_name}
              {homeTeam && awayTeam && (
                <span className="ml-1 text-slate-300">
                  · {homeTeam.team_name} vs {awayTeam.team_name}
                </span>
              )}
            </p>
          )}

          {loadingTeams && (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-300">
              <LoaderCircle size={16} className="animate-spin text-emerald-400" />
              Loading competition teams...
            </p>
          )}

          <button
            type="button"
            onClick={compareTeams}
            disabled={loading || loadingTeams || !leagueId || !homeTeamId || !awayTeamId}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <LoaderCircle size={16} className="animate-spin" />}
            {loading ? "Comparing..." : "Compare Teams"}
          </button>
        </section>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
            <ShieldAlert size={18} />
            {error}
          </div>
        )}

        {data && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center gap-3">
              <TeamCrest
                src={data.homeTeam.logo}
                teamName={data.homeTeam.name}
                className="h-10 w-10 rounded-full"
              />
              <span className="text-slate-500">vs</span>
              <TeamCrest
                src={data.awayTeam.logo}
                teamName={data.awayTeam.name}
                className="h-10 w-10 rounded-full"
              />
              <div>
                <h2 className="text-xl font-bold">
                  {data.homeTeam.name} vs {data.awayTeam.name}
                </h2>
                <p className="text-sm text-slate-400">{data.league.league_name}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [data.summary.homeWins, `${data.homeTeam.name} wins`],
                [data.summary.draws, "Draws"],
                [data.summary.awayWins, `${data.awayTeam.name} wins`],
                [data.summary.played, "Matches played"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-700 bg-[#172033] p-5"
                >
                  <strong className="text-3xl text-emerald-300">{value}</strong>
                  <p className="mt-1 text-sm text-slate-400">{label}</p>
                </div>
              ))}
            </div>

            <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5">
              <h3 className="font-bold">Goals comparison</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <p className="rounded-xl bg-[#0f172a] p-4 text-sm">
                  {data.homeTeam.name}:{" "}
                  <strong className="text-emerald-300">
                    {data.summary.homeGoals}
                  </strong>
                </p>
                <p className="rounded-xl bg-[#0f172a] p-4 text-sm">
                  {data.awayTeam.name}:{" "}
                  <strong className="text-emerald-300">
                    {data.summary.awayGoals}
                  </strong>
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-700 bg-[#172033] p-5">
              <h3 className="flex items-center gap-2 font-bold">
                <CalendarDays size={18} className="text-emerald-400" />
                Match history
              </h3>
              {data.matches.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400">
                  No completed matches between these teams in this competition.
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.matches.slice(0, 20).map((match) => (
                    <div
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f172a] px-4 py-3 text-sm"
                    >
                      <strong className="flex items-center gap-2 text-slate-200">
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
                      </strong>
                      <span className="text-xs text-slate-500">
                        {new Date(match.match_date).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
