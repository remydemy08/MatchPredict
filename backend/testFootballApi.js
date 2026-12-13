
import "dotenv/config";
import {
  getTeamsFromAPI,
  getFixturesFromAPI,
  getStandingsFromAPI,
} from "./services/footballApi.js";

async function testAPI() {
  try {
    console.log("Testing API Ninjas...");

    const teams = await getTeamsFromAPI("epl");
    console.log("TEAMS:", teams.length);
    console.log("FIRST TEAM:", teams[0]);

    const fixtures = await getFixturesFromAPI("epl", 2026);
    console.log("FIXTURES:", fixtures.length);
    console.log("FIRST FIXTURE:", fixtures[0]);

    const standings = await getStandingsFromAPI("epl", 2026);
    console.log("STANDINGS:", standings.length);
    console.log("FIRST STANDING:", standings[0]);

  } catch (error) {
    console.error("TEST FAILED:", error.message);
  }
}

testAPI();
