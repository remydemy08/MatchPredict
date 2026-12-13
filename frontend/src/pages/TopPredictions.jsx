import { useEffect, useState } from "react";
import {
  Trophy,
  RefreshCw,
  CalendarDays,
  Activity,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";
import TeamCrest from "../components/TeamCrest";

export default function TopPredictions({
  dark = false,
  onAnalyze,
  showHeader = true,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/matches/top-today")
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch((err) => {
        console.error(err);
        if (active) {
          setError(
            err.response?.data?.message || "Failed to load today's predictions.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshPredictions = () => {
    setLoading(true);
    setError("");

    api
      .get("/matches/top-today")
      .then((response) => setData(response.data))
      .catch((err) => {
        console.error(err);
        setError(
          err.response?.data?.message || "Failed to load today's predictions.",
        );
      })
      .finally(() => setLoading(false));
  };

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Kigali",
    });

  const formatMatchDate = (date) =>
    new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "Africa/Kigali",
    });

  const panelClass = dark
    ? "border border-slate-700 bg-slate-900"
    : "bg-white";
  const secondaryTextClass = dark ? "text-slate-400" : "text-slate-500";
  const primaryTextClass = dark ? "text-white" : "text-slate-900";
  const predictions = Array.isArray(data?.predictions) ? data.predictions : [];
  const strongestPrediction = predictions.find((match) => match.prediction);

  const ProbabilityBar = ({ label, value, color, highlighted }) => (
    <div className="mb-3">
      <div className="mb-1 flex justify-between text-sm">
        <span
          className={`font-medium ${
            highlighted
              ? "text-emerald-400"
              : dark
                ? "text-slate-300"
                : "text-slate-600"
          }`}
        >
          {label}
          {highlighted && <span className="ml-2 text-xs">Highest 1X2</span>}
        </span>
        <span
          className={`font-bold ${
            highlighted
              ? "text-emerald-400"
              : dark
                ? "text-white"
                : "text-slate-800"
          }`}
        >
          {value}%
        </span>
      </div>
      <div
        className={`h-2.5 overflow-hidden rounded-full ${
          dark ? "bg-slate-700" : "bg-slate-200"
        }`}
      >
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {showHeader && (
          <div>
            <h1 className={`text-2xl font-bold ${primaryTextClass}`}>
              Today&apos;s Top 10
            </h1>
            <p className={`mt-1 text-sm ${secondaryTextClass}`}>
              Daily football statistical analysis
            </p>
          </div>
        )}
        <button
          onClick={refreshPredictions}
          disabled={loading}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
            dark ? "bg-slate-800 hover:bg-slate-700" : "bg-slate-900 hover:bg-slate-700"
          }`}
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {loading && (
        <div className={`rounded-2xl p-10 text-center shadow-sm ${panelClass}`}>
          <Activity
            className="mx-auto mb-3 animate-pulse text-emerald-500"
            size={35}
          />
          <p className={dark ? "text-slate-300" : "text-slate-600"}>
            Analyzing today&apos;s matches...
          </p>
        </div>
      )}

      {error && (
        <div
          className={`rounded-xl border p-4 ${
            dark
              ? "border-red-900 bg-red-950/50 text-red-300"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <AlertCircle className="mr-2 inline" size={18} />
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`rounded-2xl p-5 shadow-sm ${panelClass}`}>
              <CalendarDays className="mb-3 text-blue-500" size={25} />
              <p className={`text-sm ${secondaryTextClass}`}>Today&apos;s Date</p>
              <h2 className={`mt-1 font-bold ${primaryTextClass}`}>{data.date}</h2>
            </div>
            <div className={`rounded-2xl p-5 shadow-sm ${panelClass}`}>
              <Trophy className="mb-3 text-amber-500" size={25} />
              <p className={`text-sm ${secondaryTextClass}`}>Available Fixtures</p>
              <h2 className={`mt-1 text-2xl font-bold ${primaryTextClass}`}>
                {data.totalFixtures}
              </h2>
            </div>
            <div className={`rounded-2xl p-5 shadow-sm ${panelClass}`}>
              <Activity className="mb-3 text-emerald-500" size={25} />
              <p className={`text-sm ${secondaryTextClass}`}>Analyzed Matches</p>
              <h2 className={`mt-1 text-2xl font-bold ${primaryTextClass}`}>
                {data.totalAnalyzed}
              </h2>
            </div>
          </div>

          {predictions.length === 0 ? (
            <div className={`rounded-2xl p-10 text-center shadow-sm ${panelClass}`}>
              <CalendarDays
                className="mx-auto mb-3 text-slate-400"
                size={35}
              />
              <h3
                className={`font-bold ${
                  dark ? "text-white" : "text-slate-800"
                }`}
              >
                No analyzed matches today
              </h3>
              <p className={`mt-2 text-sm ${secondaryTextClass}`}>
                There are no fixtures with enough historical data.
              </p>
            </div>
          ) : (
            <>
            {strongestPrediction && (
              <div className={`rounded-2xl border border-emerald-500/30 p-5 ${
                dark ? "bg-emerald-950/30" : "bg-emerald-50"
              }`}>
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-500">
                  Strongest prediction today
                </p>
                <p className={`mt-2 text-lg font-extrabold ${primaryTextClass}`}>
                  {strongestPrediction.home_team} vs {strongestPrediction.away_team}
                  {" — "}{strongestPrediction.prediction.label}
                  {" · "}{Number(strongestPrediction.prediction.confidence).toFixed(1)}%
                </p>
                <p className={`mt-1 text-sm ${secondaryTextClass}`}>
                  {strongestPrediction.analysis?.reason}
                </p>
              </div>
            )}
            <div className="space-y-5">
              {predictions.map((match, index) => {
                const outcomes = match.prediction
                  ? [
                      {
                        label: "Home Win",
                        value: Number(match.prediction.homeWin),
                      },
                      { label: "Draw", value: Number(match.prediction.draw) },
                      {
                        label: "Away Win",
                        value: Number(match.prediction.awayWin),
                      },
                    ]
                  : [];
                const mostLikely = outcomes.length
                  ? outcomes.reduce((best, outcome) =>
                      outcome.value > best.value ? outcome : best,
                    )
                  : null;

                return (
                  <article
                    key={match.id}
                    className={`rounded-2xl border p-5 shadow-sm ${
                      dark
                        ? "border-slate-700 bg-slate-900"
                        : "border-slate-100 bg-white"
                    }`}
                  >
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-emerald-400/10 px-3 py-1 text-sm font-bold text-emerald-500">
                          #{index + 1}
                        </span>
                        <span
                          className={`text-sm font-semibold ${
                            dark ? "text-slate-300" : "text-slate-600"
                          }`}
                        >
                          {match.league_name}
                        </span>
                      </div>
                      <span className={`text-sm ${secondaryTextClass}`}>
                        {formatMatchDate(match.match_date)} ·{" "}
                        {formatTime(match.match_date)} Kigali
                      </span>
                    </div>

                    <div className="mb-6 grid grid-cols-3 items-center gap-2 text-center">
                      <div>
                        <TeamCrest
                          src={match.home_logo}
                          teamName={match.home_team}
                          className="mx-auto mb-2 h-12 w-12 rounded-full"
                        />
                        <h3 className={`font-bold ${primaryTextClass}`}>
                          {match.home_team}
                        </h3>
                        <p className={`text-xs ${secondaryTextClass}`}>Home</p>
                      </div>
                      <div
                        className={`text-lg font-bold ${
                          dark ? "text-slate-500" : "text-slate-400"
                        }`}
                      >
                        VS
                      </div>
                      <div>
                        <TeamCrest
                          src={match.away_logo}
                          teamName={match.away_team}
                          className="mx-auto mb-2 h-12 w-12 rounded-full"
                        />
                        <h3 className={`font-bold ${primaryTextClass}`}>
                          {match.away_team}
                        </h3>
                        <p className={`text-xs ${secondaryTextClass}`}>Away</p>
                      </div>
                    </div>

                    <div
                      className={`mb-5 rounded-xl border p-4 ${
                        dark
                          ? "border-slate-700 bg-slate-800/60"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className={`text-xs uppercase tracking-wide ${secondaryTextClass}`}>
                            Prediction
                          </p>
                          <p className={`mt-1 text-xl font-extrabold ${
                            dark ? "text-emerald-300" : "text-emerald-700"
                          }`}>
                            {match.prediction?.label || "Unavailable"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-xs uppercase tracking-wide ${secondaryTextClass}`}>
                            Confidence
                          </p>
                          <p className={`mt-1 font-bold ${primaryTextClass}`}>
                            {match.prediction
                              ? `${Number(match.prediction.confidence).toFixed(1)}%`
                              : "Unavailable"}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                          match.confidenceLevel === "LOW CONFIDENCE"
                            ? "bg-amber-400/10 text-amber-500"
                            : "bg-emerald-400/10 text-emerald-500"
                        }`}>
                          {match.confidenceLevel}
                        </span>
                      </div>
                      <p className={`mt-3 text-sm ${secondaryTextClass}`}>
                        {match.analysis?.reason}
                      </p>
                    </div>

                    <div
                      className={`border-t pt-5 ${
                        dark ? "border-slate-700" : "border-slate-100"
                      }`}
                    >
                      <h4
                        className={`mb-4 text-sm font-bold ${
                          dark ? "text-white" : "text-slate-800"
                        }`}
                      >
                        Statistical Probabilities
                      </h4>
                      {match.prediction ? (
                        outcomes.map((outcome, outcomeIndex) => (
                          <ProbabilityBar
                            key={outcome.label}
                            {...outcome}
                            color={
                              ["bg-emerald-500", "bg-amber-500", "bg-blue-500"][
                                outcomeIndex
                              ]
                            }
                            highlighted={outcome.label === mostLikely?.label}
                          />
                        ))
                      ) : (
                        <p className={`text-sm ${secondaryTextClass}`}>
                          Not enough historical results to calculate probabilities.
                        </p>
                      )}
                    </div>

                    <div className={`mt-5 grid gap-4 border-t pt-5 sm:grid-cols-2 ${
                      dark ? "border-slate-700" : "border-slate-100"
                    }`}>
                      <div>
                        <p className={`text-sm font-bold ${primaryTextClass}`}>
                          Recent form
                        </p>
                        <p className={`mt-1 text-xs ${secondaryTextClass}`}>
                          {match.home_team}: {match.analysis?.homeRecentForm
                            ?.map((item) => `${item.result} ${item.score} vs ${item.opponent}`)
                            .join(" · ") || "No recent results"}
                        </p>
                        <p className={`mt-1 text-xs ${secondaryTextClass}`}>
                          {match.away_team}: {match.analysis?.awayRecentForm
                            ?.map((item) => `${item.result} ${item.score} vs ${item.opponent}`)
                            .join(" · ") || "No recent results"}
                        </p>
                        <p className={`mt-2 text-xs ${secondaryTextClass}`}>
                          Recent goals scored/conceded:{" "}
                          {match.home_team} {match.homeStats.goalsScored}/
                          {match.homeStats.goalsConceded} · {match.away_team}{" "}
                          {match.awayStats.goalsScored}/{match.awayStats.goalsConceded}
                        </p>
                      </div>
                      <div>
                        <p className={`text-sm font-bold ${primaryTextClass}`}>
                          Head-to-head
                        </p>
                        <p className={`mt-1 text-xs ${secondaryTextClass}`}>
                          {match.analysis?.headToHead?.played
                            ? `${match.analysis.headToHead.homeWins} home-team wins · ${match.analysis.headToHead.draws} draws · ${match.analysis.headToHead.awayWins} away-team wins (${match.analysis.headToHead.played} matches)`
                            : "No previous head-to-head matches in this league"}
                        </p>
                        <p className={`mt-2 text-xs ${secondaryTextClass}`}>
                          Recent Over 2.5 estimate: home{" "}
                          {match.analysis?.over25?.homeRecentEstimate == null
                            ? "N/A"
                            : `${match.analysis.over25.homeRecentEstimate.toFixed(1)}%`}
                          {" · "}away{" "}
                          {match.analysis?.over25?.awayRecentEstimate == null
                            ? "N/A"
                            : `${match.analysis.over25.awayRecentEstimate.toFixed(1)}%`}
                        </p>
                      </div>
                      <p className={`text-xs sm:col-span-2 ${secondaryTextClass}`}>
                        Injury/suspension information: {match.analysis?.injuries?.message}
                      </p>
                    </div>

                    <div
                      className={`mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs ${
                        dark
                          ? "border-slate-700 text-slate-400"
                          : "border-slate-100 text-slate-500"
                      }`}
                    >
                      <span>
                        Matches analyzed: {match.dataQuality.homeMatches} /{" "}
                        {match.dataQuality.awayMatches} · H2H:{" "}
                        {match.dataQuality.headToHeadMatches}
                      </span>
                      <div className="flex items-center gap-3">
                        <span>
                          {match.prediction
                            ? `${match.prediction.label} is the selected outcome`
                            : "No reliable outcome estimate"}
                        </span>
                        {onAnalyze && (
                          <button
                            type="button"
                            onClick={onAnalyze}
                            className="rounded-lg bg-emerald-400 px-3 py-2 font-bold text-slate-950 transition hover:bg-emerald-300"
                          >
                            Analyze match
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            </>
          )}

          {data.note && (
            <p className={`text-center text-xs ${secondaryTextClass}`}>
              {data.note}
            </p>
          )}
        </>
      )}
    </div>
  );
}
