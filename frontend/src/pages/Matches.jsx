import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";
import api from "../services/api";
import LeagueCrest from "../components/LeagueCrest";
import TeamCrest from "../components/TeamCrest";

const PAGE_SIZE = 25;

function Matches() {
  const [leagues, setLeagues] = useState([]);
  const [matches, setMatches] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });
  const [selectedLeagueKey, setSelectedLeagueKey] = useState("all");
  const [leagueSearch, setLeagueSearch] = useState("");
  const [teamSearch, setTeamSearch] = useState("");
  const [debouncedTeamSearch, setDebouncedTeamSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const [leagueMenuOpen, setLeagueMenuOpen] = useState(false);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [teamSearchPending, setTeamSearchPending] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [leagueError, setLeagueError] = useState("");
  const [matchError, setMatchError] = useState("");
  const [syncError, setSyncError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [matchRefresh, setMatchRefresh] = useState(0);

  const selectedLeague = leagues.find(
    (league) => league.key === selectedLeagueKey,
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadLeagues = async () => {
      setLoadingLeagues(true);
      setLeagueError("");

      try {
        const response = await api.get("/matches/leagues", {
          signal: controller.signal,
        });
        if (!Array.isArray(response.data)) {
          throw new Error("Unexpected competition data from the server.");
        }
        setLeagues(response.data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Matches leagues error:", error);
        setLeagueError(
          error.response?.data?.message || "Could not load football leagues.",
        );
      } finally {
        if (!controller.signal.aborted) setLoadingLeagues(false);
      }
    };

    loadLeagues();
    return () => controller.abort();
  }, [catalogRefresh]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedTeamSearch(teamSearch.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [teamSearch]);

  useEffect(() => {
    const controller = new AbortController();

    const loadMatches = async () => {
      setLoadingMatches(true);
      setMatchError("");
      setMatches([]);

      const params = {
        period,
        page,
        pageSize: PAGE_SIZE,
      };
      if (selectedLeague?.id != null) {
        params.leagueId = selectedLeague.id;
      } else if (selectedLeague?.api_code) {
        params.leagueCode = selectedLeague.api_code;
      }
      if (debouncedTeamSearch) {
        params.teamSearch = debouncedTeamSearch;
      }

      try {
        const response = await api.get("/matches", {
          params,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        const data = response.data;
        if (!Array.isArray(data?.matches) || !data?.pagination) {
          throw new Error("Unexpected match data from the server.");
        }
        setMatches(data.matches);
        setPagination(data.pagination);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Matches error:", error);
        setMatchError(
          error.response?.data?.message ||
            error.message ||
            "Could not load matches. Check whether the backend is running.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingMatches(false);
          setTeamSearchPending(false);
        }
      }
    };

    loadMatches();
    return () => controller.abort();
  }, [
    debouncedTeamSearch,
    matchRefresh,
    page,
    period,
    selectedLeague,
  ]);

  const matchingLeagues = useMemo(() => {
    const query = leagueSearch.trim().toLocaleLowerCase();
    if (!query) return leagues;

    return leagues.filter((league) =>
      `${league.league_name} ${league.country || ""} ${league.api_code || ""}`
        .toLocaleLowerCase()
        .includes(query),
    );
  }, [leagueSearch, leagues]);

  const hasDuplicateLeague = (league) =>
    leagues.some(
      (candidate) =>
        candidate.key !== league.key &&
        candidate.league_name === league.league_name &&
        candidate.country === league.country,
    );

  const getLeagueLabel = (league) => {
    const country = league.country ? ` · ${league.country}` : "";
    if (!hasDuplicateLeague(league)) {
      return `${league.league_name}${country}`;
    }

    const source =
      league.provider === "api-football"
        ? "API-Football"
        : league.provider === "api-ninjas"
          ? "API Ninjas"
          : league.provider;
    return `${league.league_name}${country} (${source})`;
  };

  const resetMatchResults = () => {
    setMatches([]);
    setPagination({
      page: 1,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 0,
    });
    setMatchError("");
  };

  const handleLeagueSelect = (leagueKey) => {
    setSelectedLeagueKey(leagueKey);
    setLeagueMenuOpen(false);
    setLeagueSearch("");
    setPage(1);
    resetMatchResults();
    setSyncError("");
    setSyncMessage("");
  };

  const goToPage = (nextPage) => {
    setPage(nextPage);
    setMatches([]);
  };

  const syncSelectedLeague = async () => {
    if (!selectedLeague?.api_code) return;

    setSyncing(true);
    setSyncError("");
    setSyncMessage("");

    try {
      const response = await api.post("/sync/league", {
        leagueId: selectedLeague.api_code,
      });
      setSyncMessage(
        response.data?.message || "League fixtures synchronized successfully.",
      );
      setCatalogRefresh((current) => current + 1);
    } catch (error) {
      console.error("League synchronization error:", error);
      setSyncError(
        error.response?.data?.details ||
          error.response?.data?.message ||
          "Could not synchronize this league from the football API.",
      );
    } finally {
      setSyncing(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const value = String(date);
    const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
    const normalized = value.includes(" ")
      ? value.replace(" ", "T")
      : value;
    const parsedDate = new Date(
      hasTimezone ? normalized : `${normalized}Z`,
    );

    if (Number.isNaN(parsedDate.getTime())) return "Invalid date";
    return parsedDate.toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusLabel = (status) => {
    const labels = {
      finished: "Finished",
      live: "Live",
      upcoming: "Upcoming",
      postponed: "Postponed",
      canceled: "Canceled",
      suspended: "Suspended",
      delayed: "Delayed",
    };
    return labels[status] || String(status || "Unknown");
  };

  const getStatusClass = (status) =>
    ["finished", "live", "upcoming"].includes(status) ? status : "other";

  const refreshMatches = () => setMatchRefresh((current) => current + 1);

  return (
    <div className="matches-page">
      <header className="matches-header">
        <div>
          <h1>Football Matches</h1>
          <p>Browse synchronized fixtures and results by competition and date.</p>
        </div>
        <button
          className="refresh-btn"
          onClick={refreshMatches}
          disabled={loadingMatches}
          type="button"
        >
          <RefreshCw
            size={16}
            className={loadingMatches ? "matches-spin" : ""}
          />
          {loadingMatches ? "Loading..." : "Refresh"}
        </button>
      </header>

      <div className="matches-stats">
        <div className="match-stat-card">
          <span>Matches in selection</span>
          <h2>{pagination.total}</h2>
        </div>
        <div className="match-stat-card">
          <span>Available competitions</span>
          <h2>{leagues.length}</h2>
        </div>
        <div className="match-stat-card">
          <span>Page</span>
          <h2>
            {pagination.totalPages ? `${page} / ${pagination.totalPages}` : "—"}
          </h2>
        </div>
      </div>

      <div className="matches-toolbar">
        <div className="league-selector">
          <button
            aria-expanded={leagueMenuOpen}
            aria-haspopup="listbox"
            className="league-picker-button"
            onClick={() => setLeagueMenuOpen((open) => !open)}
            type="button"
          >
            {selectedLeague ? (
              <LeagueCrest
                src={selectedLeague.logo}
                leagueName={selectedLeague.league_name}
                className="h-9 w-9 rounded-lg bg-slate-800 p-1"
              />
            ) : (
              <span className="all-leagues-icon" aria-hidden="true">
                <Trophy size={18} />
              </span>
            )}
            <span className="league-picker-label">
              {selectedLeague ? getLeagueLabel(selectedLeague) : "All Leagues"}
            </span>
            <ChevronDown size={17} />
          </button>

          {leagueMenuOpen && (
            <div className="league-picker-menu">
              <label className="league-search">
                <Search size={16} aria-hidden="true" />
                <input
                  autoFocus
                  aria-label="Search leagues by name or country"
                  placeholder="Search league or country..."
                  value={leagueSearch}
                  onChange={(event) => setLeagueSearch(event.target.value)}
                />
              </label>

              {loadingLeagues ? (
                <p className="league-menu-message">Loading leagues...</p>
              ) : (
                <div className="league-options" role="listbox">
                  <button
                    className={`league-option ${
                      selectedLeagueKey === "all" ? "selected" : ""
                    }`}
                    onClick={() => handleLeagueSelect("all")}
                    role="option"
                    aria-selected={selectedLeagueKey === "all"}
                    type="button"
                  >
                    <span className="all-leagues-icon" aria-hidden="true">
                      <Trophy size={17} />
                    </span>
                    <span>
                      <strong>All Leagues</strong>
                      <small>Every synchronized competition</small>
                    </span>
                  </button>
                  {matchingLeagues.map((league) => (
                    <button
                      key={league.key}
                      className={`league-option ${
                        selectedLeagueKey === league.key ? "selected" : ""
                      }`}
                      onClick={() => handleLeagueSelect(league.key)}
                      role="option"
                      aria-selected={selectedLeagueKey === league.key}
                      type="button"
                    >
                      <LeagueCrest
                        src={league.logo}
                        leagueName={league.league_name}
                        className="h-9 w-9 rounded-lg bg-slate-800 p-1"
                      />
                      <span>
                        <strong>{league.league_name}</strong>
                        <small>
                          {league.country || "International"} ·{" "}
                          {league.match_count} stored matches
                        </small>
                      </span>
                    </button>
                  ))}
                  {matchingLeagues.length === 0 && (
                    <p className="league-menu-message">No leagues match your search.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <label className="period-filter">
          <CalendarDays size={17} aria-hidden="true" />
          <select
            aria-label="Filter matches by date or status"
            value={period}
            onChange={(event) => {
              setPeriod(event.target.value);
              setPage(1);
              resetMatchResults();
            }}
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="tomorrow">Tomorrow</option>
            <option value="upcoming">Upcoming</option>
            <option value="live">Live</option>
            <option value="finished">Finished</option>
          </select>
        </label>

        <label className="team-search">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search matches by team"
            placeholder="Search team..."
            value={teamSearch}
            onChange={(event) => {
              setTeamSearch(event.target.value);
              setTeamSearchPending(true);
              resetMatchResults();
            }}
          />
        </label>
      </div>

      {leagueError && (
        <div className="matches-error" role="alert">
          <p>{leagueError}</p>
          <button
            type="button"
            onClick={() => setCatalogRefresh((current) => current + 1)}
          >
            Retry leagues
          </button>
        </div>
      )}

      {selectedLeague?.api_code && (
        <div className="league-sync-panel">
          <div>
            <strong>{selectedLeague.match_count} matches stored</strong>
            <p>
              Fetch the current season from the football API when you need to
              refresh this competition.
            </p>
          </div>
          <button
            type="button"
            className="sync-btn"
            onClick={syncSelectedLeague}
            disabled={syncing || loadingMatches}
          >
            <RefreshCw
              size={16}
              className={syncing ? "matches-spin" : ""}
            />
            {syncing ? "Syncing..." : "Sync Current Season"}
          </button>
        </div>
      )}

      {syncMessage && <p className="matches-success">{syncMessage}</p>}
      {syncError && (
        <div className="matches-error">
          <p>{syncError}</p>
          <button type="button" onClick={syncSelectedLeague} disabled={syncing}>
            Retry sync
          </button>
        </div>
      )}

      {loadingMatches || teamSearchPending ? (
        <div className="matches-message" role="status">
          <RefreshCw className="matches-spin" size={20} />
          <span>Loading matches...</span>
        </div>
      ) : matchError ? (
        <div className="matches-error" role="alert">
          <p>{matchError}</p>
          <button type="button" onClick={refreshMatches}>
            Retry
          </button>
        </div>
      ) : matches.length === 0 ? (
        <div className="matches-message">
          <CalendarDays className="empty-icon" size={35} />
          <p>
            {selectedLeague
              ? "No matches available in this league for the selected date."
              : "No matches available for the selected date."}
          </p>
        </div>
      ) : (
        <>
          <div className="matches-table-wrapper">
            <table className="matches-table">
              <thead>
                <tr>
                  <th>League</th>
                  <th>Home Team</th>
                  <th>Score</th>
                  <th>Away Team</th>
                  <th>Date &amp; Kickoff</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr key={match.id}>
                    <td>
                      <span className="match-league">
                        <LeagueCrest
                          src={match.league_logo}
                          leagueName={match.league_name || "Football league"}
                          className="h-7 w-7 rounded-md bg-slate-800 p-1"
                        />
                        <span className="match-league-name">
                          {match.league_name || "Unknown league"}
                          <small>{match.league_country || "International"}</small>
                        </span>
                      </span>
                    </td>
                    <td className="team-name">
                      <span className="match-team">
                        <TeamCrest
                          src={match.home_logo}
                          teamName={match.home_team || "Unknown Team"}
                          className="h-7 w-7 rounded-full"
                        />
                        {match.home_team || "Unknown Team"}
                      </span>
                    </td>
                    <td className="match-score">
                      {match.home_score ?? "-"} - {match.away_score ?? "-"}
                    </td>
                    <td className="team-name">
                      <span className="match-team">
                        <TeamCrest
                          src={match.away_logo}
                          teamName={match.away_team || "Unknown Team"}
                          className="h-7 w-7 rounded-full"
                        />
                        {match.away_team || "Unknown Team"}
                      </span>
                    </td>
                    <td>{formatDate(match.match_date)}</td>
                    <td>
                      <span
                        className={`match-status ${getStatusClass(match.status)}`}
                      >
                        {getStatusLabel(match.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <nav className="matches-pagination" aria-label="Match pages">
              <button
                type="button"
                onClick={() =>
                  goToPage(Math.max(1, page - 1))
                }
                disabled={page <= 1 || loadingMatches}
              >
                <ChevronLeft size={17} />
                Previous
              </button>
              <span>
                Page {page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  goToPage(Math.min(pagination.totalPages, page + 1))
                }
                disabled={page >= pagination.totalPages || loadingMatches}
              >
                Next
                <ChevronRight size={17} />
              </button>
            </nav>
          )}
        </>
      )}

      <style>{`
        .matches-page {
          padding: 25px;
          color: #f1f5f9;
          min-height: 100vh;
        }

        .matches-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 25px;
        }

        .matches-header h1 {
          font-size: 28px;
          margin: 0 0 8px;
        }

        .matches-header p,
        .league-sync-panel p {
          color: #94a3b8;
          margin: 0;
        }

        .refresh-btn,
        .sync-btn,
        .matches-error button,
        .league-menu-error button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: #2563eb;
          color: white;
          border: none;
          padding: 11px 18px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
        }

        .refresh-btn:disabled,
        .sync-btn:disabled,
        .matches-pagination button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .matches-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .match-stat-card {
          background: #172033;
          border: 1px solid #293449;
          padding: 18px 20px;
          border-radius: 12px;
        }

        .match-stat-card span {
          color: #94a3b8;
          font-size: 14px;
        }

        .match-stat-card h2 {
          font-size: 24px;
          margin: 9px 0 0;
        }

        .matches-toolbar {
          display: grid;
          grid-template-columns: minmax(250px, 1.3fr) minmax(180px, 0.7fr) minmax(200px, 1fr);
          gap: 12px;
          margin-bottom: 18px;
        }

        .league-selector {
          position: relative;
          min-width: 0;
        }

        .league-picker-button,
        .period-filter,
        .team-search {
          min-height: 48px;
          display: flex;
          align-items: center;
          gap: 10px;
          background: #172033;
          border: 1px solid #334155;
          color: white;
          padding: 7px 12px;
          border-radius: 9px;
        }

        .league-picker-button {
          width: 100%;
          text-align: left;
          cursor: pointer;
        }

        .league-picker-label {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-weight: 600;
        }

        .all-leagues-icon {
          flex: 0 0 36px;
          width: 36px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #34d399;
          border-radius: 9px;
          background: #064e3b;
        }

        .league-picker-menu {
          position: absolute;
          z-index: 20;
          top: calc(100% + 7px);
          left: 0;
          width: 100%;
          min-width: 280px;
          padding: 9px;
          background: #111827;
          border: 1px solid #334155;
          border-radius: 12px;
          box-shadow: 0 18px 40px rgb(0 0 0 / 35%);
        }

        .league-search,
        .team-search {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #94a3b8;
          background: #0f172a;
          border: 1px solid #334155;
          border-radius: 8px;
          padding: 10px 12px;
        }

        .league-search input,
        .team-search input {
          width: 100%;
          min-width: 0;
          color: white;
          background: transparent;
          border: 0;
          outline: 0;
        }

        .league-search input::placeholder,
        .team-search input::placeholder {
          color: #64748b;
        }

        .league-options {
          max-height: 340px;
          overflow-y: auto;
          margin-top: 7px;
        }

        .league-option {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 9px;
          color: #e2e8f0;
          text-align: left;
          border: 0;
          border-radius: 8px;
          background: transparent;
          cursor: pointer;
        }

        .league-option:hover,
        .league-option.selected {
          background: #1e293b;
        }

        .league-option > span:last-child {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .league-option strong,
        .league-option small {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .league-option small,
        .league-menu-message {
          color: #94a3b8;
          font-size: 12px;
        }

        .league-menu-message {
          padding: 12px;
        }

        .league-menu-error button {
          margin-top: 7px;
          padding: 7px 12px;
        }

        .period-filter {
          color: #94a3b8;
        }

        .period-filter select {
          flex: 1;
          width: 100%;
          color: white;
          background: transparent;
          border: 0;
          outline: 0;
        }

        .period-filter option {
          color: white;
          background: #172033;
        }

        .league-sync-panel {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 15px 18px;
          margin-bottom: 18px;
          border: 1px solid #293449;
          border-radius: 12px;
          background: #172033;
        }

        .league-sync-panel p {
          margin-top: 4px;
          font-size: 12px;
        }

        .sync-btn {
          flex: 0 0 auto;
          background: #047857;
        }

        .matches-success {
          padding: 12px 15px;
          margin-bottom: 16px;
          color: #6ee7b7;
          background: #064e3b;
          border: 1px solid #065f46;
          border-radius: 9px;
        }

        .matches-table-wrapper {
          width: 100%;
          overflow-x: auto;
          background: #172033;
          border: 1px solid #293449;
          border-radius: 12px;
        }

        .matches-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 900px;
        }

        .matches-table th,
        .matches-table td {
          padding: 14px;
          text-align: left;
          border-bottom: 1px solid #293449;
          white-space: nowrap;
        }

        .matches-table th {
          color: #94a3b8;
          font-size: 13px;
          font-weight: 600;
        }

        .matches-table td {
          font-size: 14px;
        }

        .matches-table tbody tr:hover {
          background: #202c40;
        }

        .match-league,
        .match-team {
          display: inline-flex;
          align-items: center;
          gap: 9px;
        }

        .match-league {
          font-weight: 600;
        }

        .match-league-name {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .match-league-name small {
          color: #94a3b8;
          font-size: 11px;
          font-weight: 400;
        }

        .team-name {
          font-weight: 600;
        }

        .match-score {
          font-weight: 800;
          color: #60a5fa;
          text-align: center !important;
        }

        .match-status {
          display: inline-block;
          padding: 6px 10px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          text-transform: capitalize;
        }

        .match-status.finished {
          background: #123b2d;
          color: #4ade80;
        }

        .match-status.upcoming {
          background: #3b3217;
          color: #facc15;
        }

        .match-status.live {
          background: #451a1a;
          color: #f87171;
        }

        .match-status.other {
          background: #293449;
          color: #cbd5e1;
        }

        .matches-message,
        .matches-error {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 12px;
          background: #172033;
          border: 1px solid #293449;
          border-radius: 12px;
          padding: 30px;
          text-align: center;
          color: #94a3b8;
        }

        .matches-error {
          color: #fca5a5;
        }

        .empty-icon {
          color: #64748b;
        }

        .matches-pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          padding: 18px 0;
          color: #cbd5e1;
        }

        .matches-pagination button {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 9px 12px;
          color: white;
          background: #172033;
          border: 1px solid #334155;
          border-radius: 8px;
          cursor: pointer;
        }

        .matches-spin {
          animation: matches-spin 1s linear infinite;
        }

        @keyframes matches-spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 900px) {
          .matches-toolbar {
            grid-template-columns: 1fr 1fr;
          }

          .league-selector {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 600px) {
          .matches-page {
            padding: 15px;
          }

          .matches-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .matches-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .matches-toolbar {
            grid-template-columns: 1fr;
          }

          .league-selector {
            grid-column: auto;
          }

          .league-picker-menu {
            min-width: 0;
          }

          .league-sync-panel {
            align-items: flex-start;
            flex-direction: column;
          }

          .matches-pagination {
            gap: 8px;
            font-size: 13px;
          }
        }
      `}</style>
    </div>
  );
}

export default Matches;
