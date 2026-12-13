export const LEAGUE_LOGOS = [
  {
    code: "epl",
    name: "Premier League",
    country: "England",
    apiSportsId: 39,
  },
  {
    code: "laliga",
    name: "La Liga",
    country: "Spain",
    apiSportsId: 140,
  },
  {
    code: "ucl",
    name: "UEFA Champions League",
    country: "Europe",
    apiSportsId: 2,
  },
  {
    code: "ligue1",
    name: "Ligue 1",
    country: "France",
    apiSportsId: 61,
  },
  {
    code: "seriea",
    name: "Serie A",
    country: "Italy",
    apiSportsId: 135,
  },
  {
    code: "bundesliga",
    name: "Bundesliga",
    country: "Germany",
    apiSportsId: 78,
  },
];

export function getLeagueLogoUrl(leagueCode) {
  const league = LEAGUE_LOGOS.find((item) => item.code === leagueCode);
  if (!league) {
    throw new Error(`No official league logo mapping for ${leagueCode}.`);
  }

  return `https://media.api-sports.io/football/leagues/${league.apiSportsId}.png`;
}
