/* ============================================
   Dead Reckoning — App Controller
   Main game state machine, wires all modules
   ============================================ */

import {
  initMap, setPortsData, updateTrailToProgress,
  autoPlayTrail, stopTrailAnimation, flyToTrail, resetCamera,
  clearMap, highlightSelectedPort, onPortClick, animateRevealRoute
} from './map.js';

import {
  createGameState, getCurrentJourney, submitGuess, nextRound
} from './game.js';

import {
  showOverlay, hideOverlay, onModeSelect, showLoading, hideLoading,
  showNarrative, hideNarrative, showScrubber, hideScrubber, onScrubberInput,
  setScrubberValue, initGuessPanel, showGuessPanel, hideGuessPanel,
  selectPort, onSubmitGuess, showRoundIndicator, hideRoundIndicator,
  updateTotalScore, showReveal, hideReveal, onNextRound,
  showEndScreen, hideEndScreen, onPlayAgain, onShare
} from './ui.js';

import { PORTS_GEOJSON } from './ports.js';

// ---- State ----
let journeys = [];
let gameState = null;
let currentGuessCoord = null;

const CAMERA_FLY_MS = 2000;

// ---- Bootstrap ----

async function boot() {
  showLoading();

  try {
    // Load map and data in parallel
    const [mapInstance, journeyData] = await Promise.all([
      initMap(),
      fetch('data/journeys.json').then(r => {
        if (!r.ok) throw new Error(`Failed to load journeys: ${r.status}`);
        return r.json();
      })
    ]);

    journeys = journeyData;
  } catch (e) {
    console.error('Boot failed:', e);
    hideLoading();
    return;
  }

  // Set port data on map
  setPortsData(PORTS_GEOJSON);

  // Initialize guess panel with ports
  initGuessPanel(PORTS_GEOJSON, onPortSelectedInPanel);

  // Wire port click on map
  onPortClick((feature) => {
    const props = feature.properties;
    const coords = feature.geometry.coordinates;
    selectPort(props.id, coords, props.name);
    highlightSelectedPort(coords);
  });

  // Wire scrubber
  onScrubberInput((progress) => {
    const journey = getCurrentJourney(gameState);
    if (!journey) return;
    stopTrailAnimation();
    updateTrailToProgress(journey.trailCoordinates, progress, journey.darkGap);
    setScrubberValue(progress);
  });

  // Wire submit
  onSubmitGuess(handleSubmitGuess);

  // Wire next round
  onNextRound(handleNextRound);

  // Wire play again
  onPlayAgain(handlePlayAgain);

  // Wire mode select
  onModeSelect(handleModeSelect);

  // Hide loading to reveal title screen underneath
  hideLoading();
}

// ---- Event Handlers ----

function onPortSelectedInPanel(portId, coordinates, portName) {
  currentGuessCoord = coordinates;
  highlightSelectedPort(coordinates);
}

function handleModeSelect(mode) {
  hideOverlay('title-screen');
  startGame(mode);
}

async function startGame(mode) {
  gameState = createGameState(mode, journeys);

  if (gameState.totalRounds === 0) {
    showOverlay('title-screen');
    return;
  }

  await startRound();
}

async function startRound() {
  const journey = getCurrentJourney(gameState);
  if (!journey) return;

  clearMap();
  currentGuessCoord = null;

  // Show UI
  showNarrative(journey);
  showScrubber();
  showGuessPanel();
  showRoundIndicator(
    gameState.currentRound + 1,
    gameState.totalRounds,
    gameState.totalScore
  );

  // Fly to trail area
  flyToTrail(journey.trailCoordinates);

  // Auto-play trail animation after camera settles
  await new Promise(r => setTimeout(r, CAMERA_FLY_MS + 200));
  await autoPlayTrail(journey.trailCoordinates, journey.darkGap, 3000);
  setScrubberValue(1);
}

async function handleSubmitGuess(portId, portCoord, portName) {
  const journey = getCurrentJourney(gameState);
  if (!journey) return;

  const result = submitGuess(gameState, portId, portCoord, journey.destination.coordinates);

  // Hide game UI
  hideGuessPanel();
  hideScrubber();
  hideNarrative();

  // Animate reveal
  await animateRevealRoute(
    journey.fullRouteCoordinates,
    journey.origin.coordinates,
    journey.destination.coordinates,
    portCoord
  );

  // Show score overlay
  showReveal(
    result.score,
    result.distanceNM,
    result.streak,
    journey.debrief || [],
    journey.origin,
    journey.destination
  );

  updateTotalScore(gameState.totalScore);
}

function handleNextRound() {
  hideReveal();

  const hasMore = nextRound(gameState);

  if (hasMore) {
    startRound();
  } else {
    // Game over
    hideRoundIndicator();
    clearMap();
    resetCamera();
    showEndScreen(gameState);
    onShare(gameState);
  }
}

function handlePlayAgain() {
  hideEndScreen();
  clearMap();
  resetCamera();
  showOverlay('title-screen');
}

// ---- Go ----
boot();
