import axios from "axios";

const ESPN_LEAGUES = {
  epl: "eng.1",
  laliga: "esp.1",
  ucl: "uefa.champions",
  ligue1: "fra.1",
  seriea: "ita.1",
  bundesliga: "ger.1",
};

export async function getTeamLogosFromAPI(leagueCode) {
  const espnLeague = ESPN_LEAGUES[leagueCode];
  if (!espnLeague) {
    throw new Error(`No ESPN competition mapping for ${leagueCode}.`);
  }

  const response = await axios.get(
    `https://site.api.espn.com/apis/site/v2/sports/soccer/${espnLeague}/teams`,
    {
      params: { limit: 1000 },
      timeout: 30000,
    },
  );
  const teams = response.data?.sports?.[0]?.leagues?.[0]?.teams;

  if (!Array.isArray(teams) || teams.length === 0) {
    throw new Error(`ESPN returned no team data for ${leagueCode}.`);
  }

  return teams
    .map(({ team }) => {
      if (!team) return null;

      const logo =
        team.logos?.find(
          (image) => image.href && image.rel?.includes("default"),
        ) || team.logos?.find((image) => image.href);
      if (!logo) return null;

      let url;
      try {
        url = new URL(logo.href);
      } catch {
        return null;
      }

      if (
        url.protocol !== "https:" ||
        url.hostname !== "a.espncdn.com" ||
        !/^\/i\/teamlogos\/soccer\/500\/\d+\.(?:png|svg)$/i.test(url.pathname)
      ) {
        return null;
      }

      return {
        id: String(team.id),
        logo: url.toString(),
        names: [
          team.displayName,
          team.name,
          team.shortDisplayName,
        ].filter(Boolean),
      };
    })
    .filter(Boolean);
}

export function normalizeTeamName(name) {
  return String(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

export function findUniqueTeamLogo(teamName, providerTeams) {
  const targetName = normalizeTeamName(teamName);
  const matches = providerTeams.filter((team) =>
    team.names.some((name) => normalizeTeamName(name) === targetName),
  );
  const uniqueMatches = [
    ...new Map(matches.map((team) => [team.id, team])).values(),
  ];

  return uniqueMatches.length === 1 ? uniqueMatches[0].logo : null;
}