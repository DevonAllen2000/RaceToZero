/*
  API Helper Functions

  Contains frontend functions for communicating with the ASP.NET Core backend:
  - Fetches leaderboard scores by difficulty
  - Sends completed game results to the backend
  - Keeps API request logic separate from game logic
*/

const API_BASE_URL = "http://localhost:5126/api/scores";

//retrieves top scores for a specific difficulty
export async function getLeaderboard(difficulty) {
  const url = `${API_BASE_URL}?difficulty=${encodeURIComponent(difficulty)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to load ${difficulty} leaderboard. Status: ${response.status}`);
  }

  return await response.json();
}

//sends completed game results to the backend to be saved to the database
export async function saveScore(scoreEntry) {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(scoreEntry)
  });

  if (!response.ok) {
    throw new Error(`Failed to save score. Status: ${response.status}`);
  }

  return await response.json();
}