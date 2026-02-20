/* ============================================
   Dead Reckoning — Game Module
   Scoring, state, streaks, ranks, localStorage
   ============================================ */

import { calculateScore, formatScore, haversineNM, seededRandom, todayUTC } from './utils.js';

const ROUNDS_PER_GAME = 5;
const STORAGE_KEY = 'dead-reckoning-stats';

const RANKS = [
  { min: 0, name: 'Deckhand', emoji: '🔧' },
  { min: 5000, name: 'Able Seaman', emoji: '⚓' },
  { min: 10000, name: 'Bosun', emoji: '🧭' },
  { min: 15000, name: 'First Mate', emoji: '🔭' },
  { min: 20000, name: 'Captain', emoji: '🎖️' },
  { min: 23000, name: 'Admiral', emoji: '👑' },
];

export function createGameState(mode, journeys) {
  // Filter journeys by mode
  let pool = [...journeys];
  if (mode === 'darkfleet') {
    pool = pool.filter(j => j.hasDarkGap);
  }

  // Shuffle pool
  shuffleArray(pool);

  // Pick 5 (or however many are available)
  const selected = pool.slice(0, Math.min(ROUNDS_PER_GAME, pool.length));

  return {
    mode,
    rounds: selected,
    currentRound: 0,
    totalRounds: selected.length,
    scores: [],
    distances: [],
    streak: 0,
    totalScore: 0,
    guessedPort: null,
    guessedCoord: null,
    state: 'playing' // playing | revealed | ended
  };
}

export function getCurrentJourney(gameState) {
  return gameState.rounds[gameState.currentRound] || null;
}

export function submitGuess(gameState, portId, portCoord, destCoord) {
  const distanceNM = haversineNM(portCoord, destCoord);
  const score = calculateScore(distanceNM, gameState.streak);

  // Update streak — "correct ocean region" = within 500 NM
  if (distanceNM < 500) {
    gameState.streak++;
  } else {
    gameState.streak = 0;
  }

  gameState.scores.push(score);
  gameState.distances.push(distanceNM);
  gameState.totalScore += score;
  gameState.guessedPort = portId;
  gameState.guessedCoord = portCoord;
  gameState.state = 'revealed';

  return { score, distanceNM, streak: gameState.streak };
}

export function nextRound(gameState) {
  gameState.currentRound++;
  gameState.guessedPort = null;
  gameState.guessedCoord = null;

  if (gameState.currentRound >= gameState.totalRounds) {
    gameState.state = 'ended';
    saveStats(gameState);
    return false;
  }

  gameState.state = 'playing';
  return true;
}

export function getRank(totalScore) {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (totalScore >= r.min) rank = r;
  }
  return rank;
}

// ---- Stats / localStorage ----

export function saveStats(gameState) {
  const stats = loadStats();
  stats.gamesPlayed++;
  stats.totalScore += gameState.totalScore;
  stats.bestScore = Math.max(stats.bestScore, gameState.totalScore);
  stats.roundsPlayed += gameState.totalRounds;
  stats.history.push({
    date: todayUTC(),
    mode: gameState.mode,
    score: gameState.totalScore,
    rounds: gameState.scores
  });

  // Keep last 50 games
  if (stats.history.length > 50) {
    stats.history = stats.history.slice(-50);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {
    // localStorage might be full or unavailable
  }
}

export function loadStats() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // ignore
  }
  return {
    gamesPlayed: 0,
    totalScore: 0,
    bestScore: 0,
    roundsPlayed: 0,
    history: []
  };
}

// ---- Share Card ----

export function generateShareText(gameState) {
  const rank = getRank(gameState.totalScore);
  const modeLabel = gameState.mode === 'darkfleet' ? '☠️ Dark Fleet' : '⚓ Career';
  const bars = gameState.scores.map(s => {
    const blocks = Math.round((s / 5000) * 5);
    return '█'.repeat(blocks) + '░'.repeat(5 - blocks);
  });

  let text = `Dead Reckoning ${modeLabel}\n`;
  text += `${formatScore(gameState.totalScore)} pts — ${rank.emoji} ${rank.name}\n\n`;
  bars.forEach((bar, i) => {
    text += `${bar} ${formatScore(gameState.scores[i])}\n`;
  });
  text += `\ndeadreckoning.game`;
  return text;
}

export function generateShareCanvas(gameState) {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#060612';
  ctx.fillRect(0, 0, 600, 400);

  // Border
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, 568, 368);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "Playfair Display", serif';
  ctx.fillText('Dead Reckoning', 32, 56);

  // Mode
  const modeLabel = gameState.mode === 'darkfleet' ? 'Dark Fleet' : 'Career';
  ctx.fillStyle = '#888';
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText(modeLabel, 32, 80);

  // Score
  const rank = getRank(gameState.totalScore);
  ctx.fillStyle = '#ffd740';
  ctx.font = '700 48px "JetBrains Mono", monospace';
  ctx.fillText(formatScore(gameState.totalScore), 32, 140);

  ctx.fillStyle = '#888';
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText(`${rank.emoji} ${rank.name}`, 32, 164);

  // Score bars
  gameState.scores.forEach((s, i) => {
    const y = 200 + i * 32;
    const barWidth = Math.min(300, (s / 7500) * 300);

    ctx.fillStyle = 'rgba(0, 229, 255, 0.15)';
    ctx.fillRect(32, y, 300, 20);

    ctx.fillStyle = s > 3000 ? '#00e5ff' : s > 1000 ? '#00b8d4' : '#ff8f00';
    ctx.fillRect(32, y, barWidth, 20);

    ctx.fillStyle = '#e0e0e0';
    ctx.font = '400 12px "JetBrains Mono", monospace';
    ctx.fillText(`R${i + 1}`, 345, y + 15);
    ctx.fillText(formatScore(s), 380, y + 15);
  });

  return canvas;
}

// ---- Helpers ----

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

