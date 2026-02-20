/* ============================================
   Dead Reckoning — UI Module
   DOM manipulation, overlays, panels
   ============================================ */

import { formatDistance, formatScore } from './utils.js';
import { getRank, generateShareText, generateShareCanvas } from './game.js';

// ---- Element refs ----
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ---- Overlay Visibility ----

export function showOverlay(id) {
  const el = $(`#${id}`);
  if (el) el.classList.remove('hidden');
}

export function hideOverlay(id) {
  const el = $(`#${id}`);
  if (el) el.classList.add('hidden');
}

// ---- Title Screen ----

export function onModeSelect(callback) {
  $$('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      callback(mode);
    });
  });
}

// ---- Loading ----

export function showLoading() { showOverlay('loading'); }
export function hideLoading() { hideOverlay('loading'); }

// ---- Narrative Bar ----

export function showNarrative(journey) {
  const narrativeEl = $('#narrative-text');
  const infoEl = $('#ship-info');

  narrativeEl.textContent = journey.narrative || '';

  const ship = journey.ship;
  const shipSvg = getShipTypeSvg(ship.type);
  infoEl.innerHTML = `
    <span class="ship-flag">${getFlagEmoji(ship.flag)}</span> ${ship.name}<br>
    ${shipSvg} ${ship.type} &middot; ${ship.speed} kn
  `;

  $('#narrative-bar').classList.remove('hidden');
}

export function hideNarrative() {
  $('#narrative-bar').classList.add('hidden');
}

// ---- Scrubber ----

export function showScrubber() {
  $('#scrubber-bar').classList.remove('hidden');
  $('#scrubber').value = 0;
}

export function hideScrubber() {
  $('#scrubber-bar').classList.add('hidden');
}

export function onScrubberInput(callback) {
  $('#scrubber').addEventListener('input', (e) => {
    const progress = parseInt(e.target.value) / 1000;
    callback(progress);
  });
}

export function setScrubberValue(progress) {
  $('#scrubber').value = Math.round(progress * 1000);

  // Update time label
  const hours = Math.floor(progress * 48);
  const mins = Math.floor((progress * 48 - hours) * 60);
  $('#scrubber-time').textContent = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

// ---- Guess Panel ----

const REGIONS = [
  'North America', 'South America', 'Europe', 'Middle East',
  'Africa', 'South Asia', 'East Asia', 'Southeast Asia', 'Oceania'
];

let allPorts = [];
let activeRegion = null;
let selectedPortId = null;
let onPortSelectedCallback = null;

export function initGuessPanel(portsGeoJSON, onPortSelected) {
  allPorts = portsGeoJSON.features;
  onPortSelectedCallback = onPortSelected;

  // Build region chips
  const regionList = $('#region-list');
  regionList.innerHTML = '';

  const allChip = document.createElement('button');
  allChip.className = 'region-chip active';
  allChip.textContent = 'All';
  allChip.addEventListener('click', () => selectRegion(null));
  regionList.appendChild(allChip);

  REGIONS.forEach(region => {
    const chip = document.createElement('button');
    chip.className = 'region-chip';
    chip.textContent = region;
    chip.addEventListener('click', () => selectRegion(region));
    regionList.appendChild(chip);
  });

  // Search input
  $('#port-search').addEventListener('input', (e) => {
    renderPortList(e.target.value.trim());
  });

  renderPortList('');
}

function selectRegion(region) {
  activeRegion = region;

  // Update chip active states
  $$('.region-chip').forEach(chip => {
    const isAll = chip.textContent === 'All';
    const isActive = region === null ? isAll : chip.textContent === region;
    chip.classList.toggle('active', isActive);
  });

  // Reset search
  $('#port-search').value = '';
  renderPortList('');
}

function renderPortList(searchQuery) {
  const portList = $('#port-list');

  let filtered = allPorts;

  if (activeRegion) {
    filtered = filtered.filter(p => p.properties.region === activeRegion);
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      p.properties.name.toLowerCase().includes(q) ||
      p.properties.country.toLowerCase().includes(q)
    );
  }

  // Sort alphabetically
  filtered.sort((a, b) => a.properties.name.localeCompare(b.properties.name));

  portList.innerHTML = '';

  filtered.forEach(port => {
    const item = document.createElement('div');
    item.className = 'port-item';
    if (port.properties.id === selectedPortId) item.classList.add('selected');

    item.dataset.portId = port.properties.id;
    item.innerHTML = `
      <span class="port-item-flag">${getFlagEmoji(port.properties.countryCode)}</span>
      <span class="port-item-name">${port.properties.name}</span>
      <span class="port-item-country">${port.properties.country}</span>
    `;

    item.addEventListener('click', () => {
      selectPort(port.properties.id, port.geometry.coordinates, port.properties.name);
    });

    portList.appendChild(item);
  });
}

export function selectPort(portId, coordinates, portName) {
  selectedPortId = portId;

  // Update visual selection in list
  $$('.port-item').forEach(item => {
    item.classList.toggle('selected', item.dataset.portId === portId);
  });

  // Update footer
  const selectedEl = $('#selected-port');
  selectedEl.innerHTML = `<span class="selected-port-label">${portName}</span>`;
  selectedEl.classList.add('has-selection');

  // Enable submit
  $('#submit-guess').disabled = false;

  if (onPortSelectedCallback) {
    onPortSelectedCallback(portId, coordinates, portName);
  }
}

export function showGuessPanel() {
  selectedPortId = null;
  activeRegion = null;
  $('#port-search').value = '';
  $('#selected-port').innerHTML = '<span class="selected-port-label">No port selected</span>';
  $('#selected-port').classList.remove('has-selection');
  $('#submit-guess').disabled = true;

  // Reset region chips
  $$('.region-chip').forEach(chip => {
    chip.classList.toggle('active', chip.textContent === 'All');
  });

  renderPortList('');
  $('#guess-panel').classList.remove('hidden');
}

export function hideGuessPanel() {
  $('#guess-panel').classList.add('hidden');
}

export function onSubmitGuess(callback) {
  $('#submit-guess').addEventListener('click', () => {
    const btn = $('#submit-guess');
    if (btn.disabled || !selectedPortId) return;
    const port = allPorts.find(p => p.properties.id === selectedPortId);
    if (port) {
      btn.disabled = true; // prevent double-click
      callback(selectedPortId, port.geometry.coordinates, port.properties.name);
    }
  });
}

// ---- Round Indicator ----

export function showRoundIndicator(round, totalRounds, totalScore) {
  $('#round-text').textContent = `Round ${round} / ${totalRounds}`;
  $('#total-score').textContent = `${formatScore(totalScore)} pts`;
  $('#round-indicator').classList.remove('hidden');
}

export function hideRoundIndicator() {
  $('#round-indicator').classList.add('hidden');
}

export function updateTotalScore(score) {
  $('#total-score').textContent = `${formatScore(score)} pts`;
}

// ---- Reveal Overlay ----

export function showReveal(score, distanceNM, streak, debrief, origin, destination) {
  $('#reveal-distance').textContent = `${formatDistance(distanceNM)} from ${destination.name}`;

  // Animated score counter
  animateCounter($('#reveal-score'), 0, score, 1500);

  // Streak
  const streakEl = $('#reveal-streak');
  if (streak >= 2) {
    streakEl.textContent = `🔥 ${streak} streak — 1.5x multiplier!`;
  } else {
    streakEl.textContent = '';
  }

  // Debrief bullets
  const debriefEl = $('#reveal-debrief');
  debriefEl.innerHTML = '<ul>' + debrief.map(d => `<li>${d}</li>`).join('') + '</ul>';

  // Route info
  $('#reveal-route-info').textContent = `${origin.name} → ${destination.name}`;

  showOverlay('reveal-overlay');
}

export function hideReveal() {
  hideOverlay('reveal-overlay');
}

export function onNextRound(callback) {
  $('#next-round').addEventListener('click', callback);
}

// ---- End Screen ----

export function showEndScreen(gameState) {
  const rank = getRank(gameState.totalScore);

  animateCounter($('#end-total-score'), 0, gameState.totalScore, 2000);
  $('#end-rank').textContent = `${rank.emoji} ${rank.name}`;

  // Breakdown
  const breakdownEl = $('#end-breakdown');
  breakdownEl.innerHTML = gameState.rounds.map((journey, i) => {
    const score = gameState.scores[i] || 0;
    return `
      <div class="end-round">
        <span class="end-round-ship">${journey.ship.name}</span>
        <span class="end-round-score">${formatScore(score)}</span>
      </div>
    `;
  }).join('');

  showOverlay('end-screen');
}

export function hideEndScreen() {
  hideOverlay('end-screen');
}

export function onPlayAgain(callback) {
  $('#play-again').addEventListener('click', callback);
}

let shareHandlerBound = false;
let currentShareGameState = null;

export function onShare(gameState) {
  currentShareGameState = gameState;

  if (shareHandlerBound) return;
  shareHandlerBound = true;

  $('#share-btn').addEventListener('click', async () => {
    if (!currentShareGameState) return;
    const text = generateShareText(currentShareGameState);

    // Try Web Share API
    if (navigator.share) {
      try {
        const canvas = generateShareCanvas(currentShareGameState);
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        const file = new File([blob], 'dead-reckoning.png', { type: 'image/png' });
        await navigator.share({ text, files: [file] });
        return;
      } catch (e) {
        // Fall through to clipboard
      }
    }

    // Fallback: copy text to clipboard
    try {
      await navigator.clipboard.writeText(text);
      const btn = $('#share-btn');
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = orig; }, 2000);
    } catch (e) {
      // ignore
    }
  });
}

// ---- Helpers ----

function animateCounter(el, from, to, durationMs) {
  const startTime = performance.now();
  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    // Ease out
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(from + (to - from) * eased);
    el.textContent = formatScore(current);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

function getFlagEmoji(countryCode) {
  if (!countryCode || countryCode.length !== 2) return '🏳️';
  const offset = 127397;
  return String.fromCodePoint(
    ...countryCode.toUpperCase().split('').map(c => c.charCodeAt(0) + offset)
  );
}

function getShipTypeSvg(type) {
  const svgs = {
    'Container': '<svg class="ship-silhouette" viewBox="0 0 120 40" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 30 L5 25 L5 15 L15 10 L105 10 L115 15 L115 25 L110 30 Z" stroke-linejoin="round"/><line x1="25" y1="10" x2="25" y2="30"/><line x1="40" y1="10" x2="40" y2="30"/><line x1="55" y1="10" x2="55" y2="30"/><line x1="70" y1="10" x2="70" y2="30"/><line x1="85" y1="10" x2="85" y2="30"/><rect x="30" y="5" width="20" height="5" rx="1"/></svg>',
    'Tanker': '<svg class="ship-silhouette" viewBox="0 0 120 40" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 28 L3 22 L3 16 L20 12 L110 12 L117 16 L117 22 L112 28 Z" stroke-linejoin="round"/><circle cx="40" cy="20" r="5"/><circle cx="60" cy="20" r="5"/><circle cx="80" cy="20" r="5"/><rect x="95" y="8" width="10" height="8" rx="1"/></svg>',
    'Bulk Carrier': '<svg class="ship-silhouette" viewBox="0 0 120 40" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 30 L3 24 L3 14 L18 10 L108 10 L117 14 L117 24 L112 30 Z" stroke-linejoin="round"/><path d="M25 10 L30 18 L35 10" stroke-linejoin="round"/><path d="M45 10 L50 18 L55 10" stroke-linejoin="round"/><path d="M65 10 L70 18 L75 10" stroke-linejoin="round"/><path d="M85 10 L90 18 L95 10" stroke-linejoin="round"/><rect x="98" y="5" width="10" height="8" rx="1"/></svg>',
    'Cargo': '<svg class="ship-silhouette" viewBox="0 0 120 40" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 30 L5 24 L5 14 L20 10 L105 10 L115 14 L115 24 L110 30 Z" stroke-linejoin="round"/><line x1="35" y1="5" x2="35" y2="10"/><line x1="33" y1="5" x2="37" y2="5"/><line x1="75" y1="5" x2="75" y2="10"/><line x1="73" y1="5" x2="77" y2="5"/><rect x="45" y="14" width="25" height="12" rx="1"/><rect x="90" y="5" width="12" height="8" rx="1"/></svg>',
    'LNG Carrier': '<svg class="ship-silhouette" viewBox="0 0 120 40" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 28 L3 22 L3 16 L20 12 L110 12 L117 16 L117 22 L112 28 Z" stroke-linejoin="round"/><circle cx="35" cy="14" r="8"/><circle cx="55" cy="14" r="8"/><circle cx="75" cy="14" r="8"/><circle cx="95" cy="14" r="8"/><rect x="100" y="6" width="8" height="8" rx="1"/></svg>'
  };
  return svgs[type] || svgs['Cargo'];
}
