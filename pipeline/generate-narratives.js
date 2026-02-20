#!/usr/bin/env node
/* ============================================
   Dead Reckoning — Generate Narratives
   Adds atmospheric narrative hooks and debrief
   clues to extracted voyages
   ============================================ */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const args = process.argv.slice(2);
const inputIdx = args.indexOf('--input');
const INPUT = inputIdx >= 0 ? args[inputIdx + 1] : join(ROOT, 'data', 'journeys.json');

// ---- Narrative Templates ----

const SHIP_TYPE_DESCRIPTORS = {
  'Container': ['container ship', 'boxship', 'container carrier'],
  'Tanker': ['tanker', 'oil tanker', 'petroleum carrier'],
  'Bulk Carrier': ['bulk carrier', 'bulker', 'dry bulk vessel'],
  'Cargo': ['cargo vessel', 'general cargo ship', 'freighter'],
  'LNG Carrier': ['LNG carrier', 'gas carrier', 'liquefied gas tanker']
};

const SPEED_CLUES = {
  slow: [
    'Moving at reduced speed — possibly laden with heavy cargo.',
    'Her pace suggests a fully loaded hold.',
    'Economical speed — fuel costs weigh on every mile.'
  ],
  fast: [
    'Maintaining high speed — schedule pressure or time-sensitive cargo.',
    'Running hot — someone is paying for urgency.',
    'Fast transit speed suggests just-in-time delivery commitments.'
  ],
  normal: [
    'Steady cruising speed — routine passage.',
    'Unremarkable pace for her class.',
    'Standard transit speed.'
  ]
};

const GAP_NARRATIVES = [
  'Her AIS transponder went silent for {hours} hours near {location}. When the signal returned, she had moved {distance} nautical miles.',
  'AIS contact was lost for {hours} hours. The gap raises questions — equipment failure, or something deliberate?',
  'For {hours} hours, this vessel was invisible to tracking systems. She reappeared {distance} NM from her last known position.',
  'A {hours}-hour blackout in her tracking data. In that time, she covered significant distance unseen.',
  'Signal lost. {hours} hours of darkness. Then the transponder blinked back to life, far from where she vanished.'
];

const DEPARTURE_CLUES = [
  'Departed {origin} with a heading that suggests a long ocean passage.',
  'Left {origin} {days} days ago. The voyage has been underway for some time.',
  'Set sail from {origin}. Her current position tells part of the story.',
  'Outbound from {origin}, she has crossed significant water since departure.'
];

const DEBRIEF_TEMPLATES = {
  route: [
    'Route passed through {waypoint}',
    'Transited via {waypoint}',
    'Followed the {waypoint} corridor'
  ],
  speed: [
    'Maintained {speed} knots average — consistent with {interpretation}',
    'Average speed of {speed} knots through open water',
    '{speed} knot average indicates {interpretation}'
  ],
  cargo: [
    '{type} vessels on this route typically carry {cargo}',
    'Common trade: {cargo} between {origin} and {destination}',
    'This corridor handles significant {cargo} traffic'
  ],
  flag: [
    '{flag}-flagged vessel — {flag_detail}',
    'Registered under {flag} flag'
  ]
};

// ---- Waypoint detection (rough) ----
const WAYPOINTS = [
  { name: 'the Strait of Gibraltar', lng: [-6, -5], lat: [35, 37] },
  { name: 'the Suez Canal', lng: [32, 33], lat: [29, 32] },
  { name: 'the Strait of Malacca', lng: [99, 104], lat: [0, 6] },
  { name: 'the English Channel', lng: [-5, 2], lat: [49, 51] },
  { name: 'the Panama Canal approaches', lng: [-80, -79], lat: [8, 10] },
  { name: 'the Cape of Good Hope', lng: [17, 20], lat: [-35, -33] },
  { name: 'the South China Sea', lng: [105, 120], lat: [5, 22] },
  { name: 'the Mediterranean', lng: [-5, 35], lat: [30, 45] },
  { name: 'the North Atlantic', lng: [-60, -10], lat: [35, 60] },
  { name: 'the Indian Ocean', lng: [40, 100], lat: [-30, 20] },
  { name: 'the Bay of Biscay', lng: [-10, -1], lat: [43, 48] },
  { name: 'the Red Sea', lng: [32, 44], lat: [12, 30] },
  { name: 'the Gulf of Aden', lng: [43, 52], lat: [10, 16] },
  { name: 'the Caribbean Sea', lng: [-85, -60], lat: [10, 22] }
];

function findWaypoints(coordinates) {
  const found = [];
  for (const wp of WAYPOINTS) {
    for (const coord of coordinates) {
      const [lng, lat] = coord;
      if (lng >= wp.lng[0] && lng <= wp.lng[1] && lat >= wp.lat[0] && lat <= wp.lat[1]) {
        if (!found.includes(wp.name)) found.push(wp.name);
        break;
      }
    }
  }
  return found;
}

// ---- Cargo guesses by route ----
const CARGO_MAP = {
  'Container': 'manufactured goods, electronics, and consumer products',
  'Tanker': 'crude oil or petroleum products',
  'Bulk Carrier': 'iron ore, coal, or grain',
  'Cargo': 'mixed general cargo',
  'LNG Carrier': 'liquefied natural gas'
};

// ---- Flag details ----
const FLAG_DETAILS = {
  'PA': 'one of the world\'s largest flag-of-convenience registries',
  'LR': 'Liberia — a major open registry',
  'MH': 'Marshall Islands — popular with commercial fleets',
  'HK': 'a major Asian shipping hub registry',
  'SG': 'Singapore — a key maritime nation',
  'MT': 'Malta — an EU open registry',
  'BS': 'Bahamas — favored by cruise and cargo lines',
  'DE': 'a traditional European maritime nation',
  'GB': 'the UK — historically the world\'s maritime power',
  'NO': 'Norway — a major maritime and offshore nation',
  'GR': 'Greece — the world\'s largest shipowning nation',
  'CN': 'China — the world\'s largest trading nation',
  'JP': 'Japan — a major shipbuilding and maritime power',
  'KR': 'South Korea — a global shipbuilding leader',
  'DK': 'Denmark — home of Maersk, the shipping giant',
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function haversineNM(c1, c2) {
  const R = 6371;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(c2[1] - c1[1]);
  const dLng = toRad(c2[0] - c1[0]);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(c1[1])) * Math.cos(toRad(c2[1])) * Math.sin(dLng / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) / 1.852;
}

// ---- Generate for each voyage ----

function generateNarrative(voyage) {
  const ship = voyage.ship;
  const descriptor = pick(SHIP_TYPE_DESCRIPTORS[ship.type] || ['vessel']);
  const flag = ship.flag;

  // Estimate days since departure
  const trail = voyage.trailCoordinates;
  const route = voyage.fullRouteCoordinates;
  const totalDist = haversineNM(voyage.origin.coordinates, voyage.destination.coordinates);
  const days = Math.round(totalDist / (ship.speed * 24));

  let narrative = '';

  if (voyage.hasDarkGap && voyage.darkGap) {
    const gapHours = voyage.darkGap.durationHours;
    const gapDist = Math.round(haversineNM(voyage.darkGap.startCoord, voyage.darkGap.endCoord));

    // Find rough location name for gap
    const gapMidLng = (voyage.darkGap.startCoord[0] + voyage.darkGap.endCoord[0]) / 2;
    const gapMidLat = (voyage.darkGap.startCoord[1] + voyage.darkGap.endCoord[1]) / 2;
    let gapLocation = 'open water';
    for (const wp of WAYPOINTS) {
      if (gapMidLng >= wp.lng[0] && gapMidLng <= wp.lng[1] &&
          gapMidLat >= wp.lat[0] && gapMidLat <= wp.lat[1]) {
        gapLocation = wp.name;
        break;
      }
    }

    const template = pick(GAP_NARRATIVES);
    narrative = `A ${flag}-flagged ${descriptor} departed ${voyage.origin.name}. ` +
      template
        .replace('{hours}', gapHours)
        .replace('{location}', gapLocation)
        .replace('{distance}', gapDist);
  } else {
    const depClue = pick(DEPARTURE_CLUES)
      .replace('{origin}', voyage.origin.name)
      .replace('{days}', days);

    const speedCategory = ship.speed > 16 ? 'fast' : ship.speed < 11 ? 'slow' : 'normal';
    const speedClue = pick(SPEED_CLUES[speedCategory]);

    narrative = `A ${flag}-flagged ${descriptor} — ${depClue} ${speedClue}`;
  }

  // Debrief
  const debrief = [];
  const waypoints = findWaypoints(route);
  if (waypoints.length > 0) {
    debrief.push(pick(DEBRIEF_TEMPLATES.route).replace('{waypoint}', waypoints[0]));
    if (waypoints.length > 1) {
      debrief.push(pick(DEBRIEF_TEMPLATES.route).replace('{waypoint}', waypoints[1]));
    }
  }

  const speedInterp = ship.speed > 16 ? 'a vessel on a tight schedule' :
    ship.speed < 11 ? 'a laden vessel in no hurry' : `a routine ${ship.type.toLowerCase()} passage`;
  debrief.push(
    pick(DEBRIEF_TEMPLATES.speed)
      .replace('{speed}', ship.speed)
      .replace('{interpretation}', speedInterp)
  );

  debrief.push(
    pick(DEBRIEF_TEMPLATES.cargo)
      .replace('{type}', ship.type)
      .replace('{cargo}', CARGO_MAP[ship.type] || 'mixed cargo')
      .replace('{origin}', voyage.origin.name)
      .replace('{destination}', voyage.destination.name)
  );

  if (FLAG_DETAILS[flag]) {
    debrief.push(
      pick(DEBRIEF_TEMPLATES.flag)
        .replace('{flag}', flag)
        .replace('{flag_detail}', FLAG_DETAILS[flag])
    );
  }

  return { narrative, debrief: debrief.slice(0, 4) };
}

// ---- Main ----

function run() {
  console.log(`\n  Dead Reckoning — Narrative Generator`);
  console.log(`  Input: ${INPUT}\n`);

  const voyages = JSON.parse(readFileSync(INPUT, 'utf-8'));
  let updated = 0;

  for (const voyage of voyages) {
    const { narrative, debrief } = generateNarrative(voyage);

    // Only overwrite if empty
    if (!voyage.narrative) {
      voyage.narrative = narrative;
      updated++;
    }
    if (!voyage.debrief || voyage.debrief.length === 0) {
      voyage.debrief = debrief;
    }
  }

  writeFileSync(INPUT, JSON.stringify(voyages, null, 2));
  console.log(`  ✓ Updated ${updated} voyages with narratives\n`);
}

run();
