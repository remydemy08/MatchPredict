
export const analyzeTeam = (matches, teamId) => {
  const teamMatches = matches.filter((match) => {
    const involvesTeam =
      Number(match.home_team_id) === Number(teamId) ||
      Number(match.away_team_id) === Number(teamId);

    return (
      involvesTeam &&
      match.status === "finished" &&
      match.home_score !== null &&
      match.home_score !== undefined &&
      match.away_score !== null &&
      match.away_score !== undefined
    );
  });

  let wins = 0;
  let draws = 0;
  let losses = 0;
  let goalsScored = 0;
  let goalsConceded = 0;
  let points = 0;

  teamMatches.forEach((match) => {
    const isHome =
      Number(match.home_team_id) === Number(teamId);

    const scored = Number(
      isHome ? match.home_score : match.away_score
    );

    const conceded = Number(
      isHome ? match.away_score : match.home_score
    );

    goalsScored += scored;
    goalsConceded += conceded;

    if (scored > conceded) {
      wins++;
      points += 3;
    } else if (scored === conceded) {
      draws++;
      points += 1;
    } else {
      losses++;
    }
  });

  const played = teamMatches.length;

  return {
    played,
    wins,
    draws,
    losses,
    goalsScored,
    goalsConceded,
    points,

    pointsPerMatch: played
      ? Number((points / played).toFixed(2))
      : 0,

    averageGoals: played
      ? Number((goalsScored / played).toFixed(2))
      : 0,

    averageConceded: played
      ? Number((goalsConceded / played).toFixed(2))
      : 0,

    goalDifference: goalsScored - goalsConceded,

    form: `${wins}W ${draws}D ${losses}L`
  };
};

export const predictMatch = (homeStats, awayStats) => {
  if (!homeStats.played || !awayStats.played) {
    throw new Error(
      "Not enough finished matches for analysis."
    );
  }

  const calculateStrength = (stats, homeAdvantage = 0) => {
    return (
      stats.pointsPerMatch * 0.5 +
      stats.averageGoals * 0.3 -
      stats.averageConceded * 0.2 +
      homeAdvantage
    );
  };

  const homeStrength = calculateStrength(homeStats, 0.25);
  const awayStrength = calculateStrength(awayStats);

  const homeScore = Math.exp(homeStrength);
  const awayScore = Math.exp(awayStrength);
  const drawScore = Math.exp(1.2);

  const total = homeScore + awayScore + drawScore;

  const homeWin = (homeScore / total) * 100;
  const draw = (drawScore / total) * 100;
  const awayWin = (awayScore / total) * 100;

  const outcomes = [
    { outcome: "Home Win", probability: homeWin },
    { outcome: "Draw", probability: draw },
    { outcome: "Away Win", probability: awayWin }
  ];

  const predicted = outcomes.reduce((best, current) =>
    current.probability > best.probability
      ? current
      : best
  );

  return {
    homeWin: Number(homeWin.toFixed(2)),
    draw: Number(draw.toFixed(2)),
    awayWin: Number(awayWin.toFixed(2)),
    predictedOutcome: predicted.outcome,

    note:
      "Experimental statistical estimate based on recent finished matches. It is uncertain and not a guaranteed result."
  };
};
