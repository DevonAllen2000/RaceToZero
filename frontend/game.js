/*
  Frontend Game Logic

  Handles the browser-side game flow:
  - Starts and resets rounds
  - Generates target countdown times
  - Renders target buttons
  - Tracks click timing using performance.now()
  - Calculates total timing error
  - Updates leaderboard display
  - Sends final scores to the backend API through api.js
*/

// Import helper functions that handle communication with the backend API.
import { getLeaderboard, saveScore } from "./api.js";

//Store references to important HTML elements so they can be reused throughout the game
const gameBoard = document.getElementById("gameBoard");
const startButton = document.getElementById("startButton");
const difficultySelect = document.getElementById("difficultySelect");
const playerNameInput = document.getElementById("playerNameInput");

const totalErrorDisplay = document.getElementById("totalErrorDisplay");
const previousResultDisplay = document.getElementById("previousResultDisplay");
const targetsHitDisplay = document.getElementById("targetsHitDisplay");

//separated by difficulty so they can be displayed seperately 
const leaderboardLists = {
  easy: document.getElementById("easyLeaderboardList"),
  medium: document.getElementById("mediumLeaderboardList"),
  hard: document.getElementById("hardLeaderboardList")
};

//Game rule constants. Times stored in  milliseconds for more precise calculations
const MIN_TARGET_SPACING_MS = 1000;
const GOOD_CLICK_THRESHOLD_MS = 500;
const LAST_RESULT_KEY = "raceToZeroLastResult";

//Difficulty settings 
const difficultySettings = {
  easy: {
    targetCount: 4,
    minSeconds: 2.0,
    maxSeconds: 6.0
  },
  medium: {
    targetCount: 6,
    minSeconds: 2.0,
    maxSeconds: 8.0
  },
  hard: {
    targetCount: 8,
    minSeconds: 2.0,
    maxSeconds: 10.0
  }
};

//Stores current round state. Keeps gameplay grouped in one place for clarity
let gameState = {
  isRunning: false,
  startTime: 0,
  animationFrameId: null,
  targets: [],
  results: []
};

//Load the previous round's results from browser storage so it remains visible into the next round
let lastResultText = localStorage.getItem(LAST_RESULT_KEY) || "--";

//Start new round when start game button is clicked
startButton.addEventListener("click", startGame);

previousResultDisplay.textContent = lastResultText;
renderLeaderboard();

//Initializes a new round based on selected difficulty
function startGame() {
  const difficulty = difficultySelect.value;
  const settings = difficultySettings[difficulty];

  if (gameState.animationFrameId) {
    cancelAnimationFrame(gameState.animationFrameId);
  }

  gameState = {
    isRunning: true,
    //store exact start time for later store calculation
    startTime: performance.now(),
    animationFrameId: null,
    targets: createTargets(settings),
    results: []
  };

  renderTargets();
  updateStats();
  updateTimers();
}

//creates target objects from generated target times. Each target gets a unique ID so clicks can be matched to buttons.
function createTargets(settings) {
  const targetTimes = generateSeparatedTargetTimes(settings);

  return targetTimes.map((targetMs, index) => {
    return {
      id: crypto.randomUUID(),
      label: `Target ${index + 1}`,
      targetMs,
      isClicked: false,
      errorMs: null
    };
  });
}

//generates random target times and ensures they are 1 second apart for fairness
function generateSeparatedTargetTimes(settings) {
  const targetCount = settings.targetCount;
  const minMs = Math.round(settings.minSeconds * 1000);
  const maxMs = Math.round(settings.maxSeconds * 1000);

  const requiredRange = MIN_TARGET_SPACING_MS * (targetCount - 1);
  const availableRange = maxMs - minMs;

  //makes sure initialized with enough space
  if (availableRange < requiredRange) {
    throw new Error(
      `Not enough time range for ${targetCount} targets with ${MIN_TARGET_SPACING_MS}ms spacing.`
    );
  }

  const flexibleRange = availableRange - requiredRange;
  const randomOffsets = [];

  for (let i = 0; i < targetCount; i++) {
    randomOffsets.push(Math.random() * flexibleRange);
  }

  randomOffsets.sort((a, b) => a - b);

  const targetTimes = randomOffsets.map((offset, index) => {
    return Math.round(minMs + offset + index * MIN_TARGET_SPACING_MS);
  });

  //shuffle the arrays  to ensure targets aren't sorted by target time and are in random positions
  return shuffleArray(targetTimes);
}

//randomizes the target order. Uses Fisher  Yates shuffle algorithm
function shuffleArray(items) {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));

    const temp = shuffled[i];
    shuffled[i] = shuffled[randomIndex];
    shuffled[randomIndex] = temp;
  }

  return shuffled;
}

//Dynamically create the target buttons and place them on the game board
function renderTargets() {
  gameBoard.innerHTML = "";

  gameState.targets.forEach((target, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "target-button";
    button.dataset.targetId = target.id;

    const position = getButtonPosition(index, gameState.targets.length);
    button.style.left = position.left;
    button.style.top = position.top;

    button.innerHTML = `
      <span class="target-label">${target.label}</span>
      <span class="target-time">${formatMilliseconds(target.targetMs)}</span>
      <span class="target-score">Waiting...</span>
    `;

    button.addEventListener("click", () => handleTargetClick(target.id));

    gameBoard.appendChild(button);
  });
}

//handels player clicks, calculates error, records  result
function handleTargetClick(targetId) {
  if (!gameState.isRunning) {
    return;
  }

  const target = gameState.targets.find((item) => item.id === targetId);

  if (!target || target.isClicked) {
    return;
  }

  //abs used for time from 0
  const elapsedMs = performance.now() - gameState.startTime;
  const errorMs = Math.abs(elapsedMs - target.targetMs);
  const roundedErrorMs = Math.round(errorMs);

  target.isClicked = true;
  target.errorMs = roundedErrorMs;

  //Save the result of the click so it can be used to calculate final error
  gameState.results.push({
    label: target.label,
    targetMs: target.targetMs,
    clickedMs: Math.round(elapsedMs),
    errorMs: roundedErrorMs
  });


  const button = document.querySelector(`[data-target-id="${target.id}"]`);
  button.classList.add(errorMs <= GOOD_CLICK_THRESHOLD_MS ? "hit" : "missed");
  button.disabled = true;

  //feedback on if click is good or bad
  const scoreElement = button.querySelector(".target-score");
  const timingResult = errorMs <= GOOD_CLICK_THRESHOLD_MS ? "Good" : "Miss";
  scoreElement.textContent = `${timingResult} | ${formatErrorTime(roundedErrorMs)}`;

  updateStats();

  //finishes the round
  if (gameState.results.length === gameState.targets.length) {
    endGame();
  }
}

function updateTimers() {
  if (!gameState.isRunning) {
    return;
  }

  const elapsedMs = performance.now() - gameState.startTime;

  gameState.targets.forEach((target) => {
    if (target.isClicked) {
      return;
    }

    const button = document.querySelector(`[data-target-id="${target.id}"]`);

    if (!button) {
      return;
    }

    const timeElement = button.querySelector(".target-time");
    const remainingMs = target.targetMs - elapsedMs;

    timeElement.textContent = formatCountdown(remainingMs);
  });

  gameState.animationFrameId = requestAnimationFrame(updateTimers);
}

async function endGame() {
  gameState.isRunning = false;

  if (gameState.animationFrameId) {
    cancelAnimationFrame(gameState.animationFrameId);
  }

  const totalErrorMs = getTotalError();

  lastResultText = formatErrorTime(totalErrorMs);
  localStorage.setItem(LAST_RESULT_KEY, lastResultText);
  previousResultDisplay.textContent = lastResultText;

  const playerName = playerNameInput.value.trim() || "Anonymous";
  const difficulty = difficultySelect.value;

  try {
    await saveScore({
      playerName,
      totalErrorMs,
      difficulty
    });
  } catch (error) {
    console.error("Could not save result:", error);
  }

  await renderLeaderboard();
}

//loads and displays top scores for each difficulty from the backend
async function renderLeaderboard() {
  const difficulties = ["easy", "medium", "hard"];

  for (const difficulty of difficulties) {
    const listElement = leaderboardLists[difficulty];

    if (!listElement) {
      console.error(`Missing leaderboard list for ${difficulty}`);
      continue;
    }

    listElement.innerHTML = "<li>Loading...</li>";
  }

  for (const difficulty of difficulties) {
    const listElement = leaderboardLists[difficulty];

    if (!listElement) {
      continue;
    }

    try {
      const leaderboard = await getLeaderboard(difficulty);

      const items = leaderboard.map((entry) => {
        const item = document.createElement("li");

        item.textContent =
          `${entry.playerName} - ${formatErrorTime(entry.totalErrorMs)} away`;

        return item;
      });

      if (items.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.textContent = "No scores yet.";
        listElement.replaceChildren(emptyItem);
      } else {
        listElement.replaceChildren(...items);
      }
    } catch (error) {
      console.error(`Could not load ${difficulty} leaderboard:`, error);

      const errorItem = document.createElement("li");
      errorItem.textContent = "Could not load scores.";
      listElement.replaceChildren(errorItem);
    }
  }
}

//updates livee stat panel during the round
function updateStats() {
  const totalErrorMs = getTotalError();
  const targetsHit = gameState.results.length;
  const totalTargets = gameState.targets.length;

  totalErrorDisplay.textContent = formatErrorTime(totalErrorMs);
  previousResultDisplay.textContent = lastResultText;
  targetsHitDisplay.textContent = `${targetsHit} / ${totalTargets}`;
}

//Final score is the sum of all target timing scores lower total error is a better score
function getTotalError() {
  return gameState.results.reduce((total, result) => total + result.errorMs, 0);
}

function formatMilliseconds(ms) {
  return `${(ms / 1000).toFixed(2)}s`;
}

function formatCountdown(ms) {
  if (ms >= 0) {
    return `${(ms / 1000).toFixed(2)}s`;
  }

  return `+${(Math.abs(ms) / 1000).toFixed(2)}s`;
}

function formatErrorTime(ms) {
  return `${(ms / 1000).toFixed(2)}s`;
}

//Determines where each button appears on the board
function getButtonPosition(index, totalTargets) {
  const positionsForFour = [
    { left: "8%", top: "12%" },
    { left: "72%", top: "12%" },
    { left: "8%", top: "65%" },
    { left: "72%", top: "65%" }
  ];

  if (totalTargets === 4) {
    return positionsForFour[index];
  }

  const columns = 4;
  const row = Math.floor(index / columns);
  const column = index % columns;

  return {
    left: `${8 + column * 22}%`,
    top: `${12 + row * 38}%`
  };
}