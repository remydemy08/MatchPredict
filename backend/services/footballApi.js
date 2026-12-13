
import "dotenv/config";
import axios from "axios";

const footballApi = axios.create({
  baseURL: "https://api.api-ninjas.com/v1",
  headers: {
    "X-Api-Key": process.env.API_NINJAS_KEY,
  },
  timeout: 30000,
});

const MAX_RATE_LIMIT_RETRIES = 3;
const MAX_FIXTURE_PAGES = 100;

function getRetryDelay(error, attempt) {
  const retryAfter = error.response?.headers?.["retry-after"];
  const retryAfterSeconds = Number(retryAfter);
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0) {
    return retryAfterSeconds * 1000;
  }

  if (typeof retryAfter === "string") {
    const retryAt = Date.parse(retryAfter);
    if (!Number.isNaN(retryAt)) return Math.max(0, retryAt - Date.now());
  }

  return Math.min(30000, 1000 * 2 ** attempt);
}

async function fetchData(endpoint, params = {}) {
  if (!process.env.API_NINJAS_KEY) {
    throw new Error("API_NINJAS_KEY is missing in backend .env");
  }

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await footballApi.get(endpoint, { params });
      return response.data;
    } catch (error) {
      if (error.response?.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
        const delay = getRetryDelay(error, attempt);
        console.warn(`API Ninjas rate limit reached; retrying in ${delay}ms.`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      console.error("API Ninjas error:", error.response?.data || error.message);

      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message,
      );
    }
  }
}

export async function getTeamsFromAPI(league = "epl") {
  return fetchData("/soccerclubs", { league });
}

export async function getFixturesFromAPI(league = "epl", season, filters = {}) {
  let allMatches = [];
  let offset = 0;
  let pageCount = 0;

  while (true) {
    if (pageCount >= MAX_FIXTURE_PAGES) {
      throw new Error(
        `Fixture pagination exceeded ${MAX_FIXTURE_PAGES} pages for ${league}.`,
      );
    }

    const params = {
      league,
      ...filters,
      offset,
    };
    if (season !== undefined && season !== null) params.season = season;

    const matches = await fetchData("/soccermatches", params);

    if (!Array.isArray(matches)) {
      throw new Error(`Unexpected fixture response for ${league}.`);
    }
    if (matches.length === 0) {
      break;
    }

    allMatches.push(...matches);
    pageCount++;

    if (matches.length < 50) {
      break;
    }

    offset += 50;
  }

  return allMatches;
}

export async function getStandingsFromAPI(league = "epl", season = 2026) {
  return fetchData("/soccerstandings", {
    league,
    season,
  });
}
