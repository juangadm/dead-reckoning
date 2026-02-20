#!/usr/bin/env node
/* ============================================
   Dead Reckoning — Extract Voyages from AIS CSV
   Parses raw AIS data, reconstructs voyages,
   detects AIS gaps, outputs game-ready JSON
   ============================================ */

import { readFileSync, writeFileSync, createReadStream } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// ---- Config ----
const PORT_RADIUS_NM = 5;          // Within 5 NM of port = "at port"
const PORT_SPEED_THRESHOLD = 1;     // < 1 knot for port detection
const PORT_DWELL_HOURS = 2;         // Must be slow for 2+ hours
const DEPARTURE_SPEED = 3;          // > 3 knots = departed
const TRAIL_HOURS = 48;             // Last 48 hours visible to player
const TRAIL_POINTS = 70;            // Target trail points
const ROUTE_POINTS = 200;           // Target full route points
const AIS_GAP_HOURS = 4;           // > 4 hours gap = dark fleet

// ---- CLI Args ----
const args = process.argv.slice(2);
const inputIdx = args.indexOf('--input');
const outputIdx = args.indexOf('--output');
const countIdx = args.indexOf('--count');

const INPUT = inputIdx >= 0 ? args[inputIdx + 1] : null;
const OUTPUT = outputIdx >= 0 ? args[outputIdx + 1] : join(ROOT, 'data', 'journeys.json');
const COUNT = countIdx >= 0 ? parseInt(args[countIdx + 1]) : 20;

if (!INPUT) {
  console.log(`
  Dead Reckoning — Voyage Extractor

  Usage:
    node pipeline/extract-voyages.js --input ./raw-ais/data.csv [--output ./data/journeys.json] [--count 20]

  Expected CSV columns (Danish Maritime Authority format):
    Timestamp, Type of mobile, MMSI, Latitude, Longitude, Navigational status,
    ROT, SOG, COG, Heading, IMO, Callsign, Name, Ship type, Cargo type,
    Width, Length, Type of position fixing device, Draught, Destination, ETA

  Or NOAA AccessAIS format:
    MMSI, BaseDateTime, LAT, LON, SOG, COG, Heading, VesselName, IMO,
    CallSign, VesselType, Status, Length, Width, Draft, Cargo

  The script auto-detects the format.
  `);
  process.exit(0);
}

// ---- Load ports for matching ----
let portsData;
try {
  const portsModule = readFileSync(join(ROOT, 'js', 'ports.js'), 'utf-8');
  // Extract JSON from the JS file
  const match = portsModule.match(/PORTS_GEOJSON\s*=\s*(\{[\s\S]*\});/);
  if (match) {
    portsData = JSON.parse(match[1]);
  }
} catch (e) {
  console.error('Could not load ports.js. Run download-ports.js first.');
  process.exit(1);
}

const ports = portsData.features.map(f => ({
  id: f.properties.id,
  name: f.properties.name,
  lng: f.geometry.coordinates[0],
  lat: f.geometry.coordinates[1]
}));

// ---- Haversine ----
function haversineNM(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) / 1.852;
}

function findNearestPort(lat, lng) {
  let best = null;
  let bestDist = Infinity;
  for (const port of ports) {
    const d = haversineNM(lat, lng, port.lat, port.lng);
    if (d < bestDist) {
      bestDist = d;
      best = port;
    }
  }
  return bestDist < PORT_RADIUS_NM ? best : null;
}

// ---- Parse CSV line by line ----
async function parseAIS(filePath) {
  const vessels = new Map(); // MMSI → sorted positions

  const rl = createInterface({
    input: createReadStream(filePath),
    crlfDelay: Infinity
  });

  let headers = null;
  let lineCount = 0;

  for await (const line of rl) {
    if (!headers) {
      headers = line.split(',').map(h => h.trim().replace(/"/g, ''));
      continue;
    }

    lineCount++;
    if (lineCount % 500000 === 0) {
      process.stdout.write(`  ${(lineCount / 1000000).toFixed(1)}M rows...\r`);
    }

    const values = line.split(',').map(v => v.trim().replace(/"/g, ''));

    // Auto-detect format
    const mmsiIdx = headers.findIndex(h => /^mmsi$/i.test(h));
    const latIdx = headers.findIndex(h => /^(lat|latitude)$/i.test(h));
    const lngIdx = headers.findIndex(h => /^(lon|lng|longitude)$/i.test(h));
    const sogIdx = headers.findIndex(h => /^sog$/i.test(h));
    const timeIdx = headers.findIndex(h => /^(timestamp|basedatetime)$/i.test(h));
    const nameIdx = headers.findIndex(h => /^(name|vesselname)$/i.test(h));
    const typeIdx = headers.findIndex(h => /^(ship.?type|vesseltype)$/i.test(h));
    const imoIdx = headers.findIndex(h => /^imo$/i.test(h));
    const headingIdx = headers.findIndex(h => /^heading$/i.test(h));

    if (mmsiIdx < 0 || latIdx < 0 || lngIdx < 0 || timeIdx < 0) continue;

    const mmsi = values[mmsiIdx];
    const lat = parseFloat(values[latIdx]);
    const lng = parseFloat(values[lngIdx]);
    const sog = sogIdx >= 0 ? parseFloat(values[sogIdx]) : 0;
    const timeStr = values[timeIdx];
    const name = nameIdx >= 0 ? values[nameIdx] : '';
    const type = typeIdx >= 0 ? values[typeIdx] : '';
    const imo = imoIdx >= 0 ? values[imoIdx] : '';
    const heading = headingIdx >= 0 ? parseFloat(values[headingIdx]) : 0;

    if (isNaN(lat) || isNaN(lng) || !mmsi) continue;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;

    // Parse timestamp
    let ts;
    if (/^\d+$/.test(timeStr)) {
      ts = parseInt(timeStr);
    } else {
      ts = Math.floor(new Date(timeStr).getTime() / 1000);
    }
    if (isNaN(ts)) continue;

    if (!vessels.has(mmsi)) {
      vessels.set(mmsi, { mmsi, name, type, imo, positions: [] });
    }

    const vessel = vessels.get(mmsi);
    if (!vessel.name && name) vessel.name = name;
    if (!vessel.type && type) vessel.type = type;

    vessel.positions.push({ lat, lng, sog, ts, heading });
  }

  console.log(`  Parsed ${lineCount.toLocaleString()} rows, ${vessels.size} unique vessels`);
  return vessels;
}

// ---- Reconstruct voyages ----
function extractVoyages(vessels) {
  const voyages = [];

  for (const [mmsi, vessel] of vessels) {
    // Sort by time
    vessel.positions.sort((a, b) => a.ts - b.ts);
    const positions = vessel.positions;
    if (positions.length < TRAIL_POINTS) continue;

    // Find port calls
    let currentPort = null;
    let portEntryIdx = null;
    let voyageStart = null;

    for (let i = 0; i < positions.length; i++) {
      const pos = positions[i];
      const port = findNearestPort(pos.lat, pos.lng);

      if (port && pos.sog < PORT_SPEED_THRESHOLD) {
        if (!currentPort || currentPort.id !== port.id) {
          // Arrived at a new port
          if (voyageStart !== null && currentPort === null) {
            // We were at sea — check if this is a valid voyage end
            const startPort = findNearestPort(
              positions[voyageStart].lat,
              positions[voyageStart].lng
            );
            if (startPort && startPort.id !== port.id) {
              voyages.push(buildVoyage(vessel, positions, voyageStart, i, startPort, port));
            }
          }
          currentPort = port;
          portEntryIdx = i;
        }
      } else if (currentPort && pos.sog > DEPARTURE_SPEED) {
        // Departed from port
        voyageStart = i;
        currentPort = null;
      }
    }
  }

  console.log(`  Found ${voyages.length} complete voyages`);
  return voyages;
}

function buildVoyage(vessel, positions, startIdx, endIdx, origin, destination) {
  const voyagePositions = positions.slice(startIdx, endIdx + 1);

  // Detect AIS gaps
  let darkGap = null;
  for (let i = 1; i < voyagePositions.length; i++) {
    const gap = (voyagePositions[i].ts - voyagePositions[i - 1].ts) / 3600;
    if (gap > AIS_GAP_HOURS) {
      darkGap = {
        startCoord: [voyagePositions[i - 1].lng, voyagePositions[i - 1].lat],
        endCoord: [voyagePositions[i].lng, voyagePositions[i].lat],
        startTime: voyagePositions[i - 1].ts,
        endTime: voyagePositions[i].ts,
        durationHours: Math.round(gap),
        gapIndex: -1 // will be set relative to trail
      };
      break; // Use first significant gap
    }
  }

  // Extract 48-hour trail (last portion)
  const trailEndTs = voyagePositions[voyagePositions.length - 1].ts;
  const trailStartTs = trailEndTs - TRAIL_HOURS * 3600;
  const trailPositions = voyagePositions.filter(p => p.ts >= trailStartTs);

  // Sample to target count
  const trail = samplePositions(trailPositions, TRAIL_POINTS);
  const fullRoute = samplePositions(voyagePositions, ROUTE_POINTS);

  // Update gap index relative to trail
  if (darkGap) {
    const gapTime = darkGap.startTime;
    darkGap.gapIndex = trail.findIndex(p => p[2] > gapTime);
    if (darkGap.gapIndex < 0) darkGap = null; // gap not in trail window
  }

  // Determine ship type
  const typeCode = parseInt(vessel.type) || 70;
  const typeName = typeCode >= 80 ? 'Tanker' :
    typeCode >= 70 ? 'Container' : 'Cargo';

  // Estimate avg speed
  const speeds = voyagePositions.filter(p => p.sog > 0).map(p => p.sog);
  const avgSpeed = speeds.length > 0
    ? Math.round(speeds.reduce((a, b) => a + b, 0) / speeds.length * 10) / 10
    : 12;

  return {
    id: `${vessel.mmsi}-${origin.id}-${destination.id}`,
    ship: {
      name: vessel.name || `VESSEL ${vessel.mmsi}`,
      mmsi: vessel.mmsi,
      imo: vessel.imo || '',
      type: typeName,
      typeCode,
      flag: mmsiToFlag(vessel.mmsi),
      flagName: '',
      speed: avgSpeed
    },
    origin: {
      portId: origin.id,
      name: origin.name,
      coordinates: [origin.lng, origin.lat]
    },
    destination: {
      portId: destination.id,
      name: destination.name,
      coordinates: [destination.lng, destination.lat]
    },
    trailCoordinates: trail.map(p => [
      Math.round(p.lng * 10000) / 10000,
      Math.round(p.lat * 10000) / 10000,
      p.ts
    ]),
    fullRouteCoordinates: fullRoute.map(p => [
      Math.round(p.lng * 10000) / 10000,
      Math.round(p.lat * 10000) / 10000
    ]),
    hasDarkGap: darkGap !== null,
    darkGap,
    narrative: '',
    debrief: []
  };
}

function samplePositions(positions, target) {
  if (positions.length <= target) return positions;
  const step = (positions.length - 1) / (target - 1);
  const result = [];
  for (let i = 0; i < target; i++) {
    result.push(positions[Math.round(i * step)]);
  }
  return result;
}

function mmsiToFlag(mmsi) {
  // MID → country code (first 3 digits of MMSI)
  const mid = mmsi.substring(0, 3);
  const midMap = {
    '201': 'AL', '202': 'AD', '203': 'AT', '204': 'PT', '205': 'BE',
    '209': 'MT', '210': 'CY', '211': 'DE', '212': 'CY', '215': 'MT',
    '218': 'DE', '219': 'DK', '220': 'DK', '224': 'ES', '225': 'ES',
    '226': 'FR', '227': 'FR', '228': 'FR', '229': 'MT', '230': 'FI',
    '231': 'FI', '232': 'GB', '233': 'GB', '234': 'GB', '235': 'GB',
    '236': 'GI', '237': 'GR', '238': 'HR', '239': 'GR', '240': 'GR',
    '241': 'GR', '242': 'MA', '244': 'NL', '245': 'NL', '246': 'NL',
    '247': 'IT', '248': 'MT', '249': 'MT', '250': 'IE', '255': 'PT',
    '256': 'MT', '257': 'NO', '258': 'NO', '259': 'NO', '261': 'PL',
    '263': 'PT', '265': 'SE', '266': 'SE', '269': 'CH', '270': 'CZ',
    '271': 'TR', '272': 'UA', '273': 'RU', '274': 'MK', '275': 'LV',
    '276': 'EE', '277': 'LT', '278': 'SI', '279': 'RS',
    '301': 'AI', '303': 'US', '304': 'AG', '305': 'AG',
    '306': 'CW', '307': 'AW', '308': 'BS', '309': 'BS', '310': 'BM',
    '311': 'BS', '312': 'BZ', '314': 'BB', '316': 'CA',
    '319': 'KY', '321': 'CR', '323': 'CU', '325': 'DM',
    '327': 'DO', '329': 'GP', '330': 'GD', '331': 'GL',
    '332': 'GT', '334': 'HN', '336': 'HT', '338': 'US',
    '339': 'JM', '341': 'KN', '343': 'LC', '345': 'MX',
    '347': 'MQ', '348': 'MS', '350': 'NI', '351': 'PA',
    '352': 'PA', '353': 'PA', '354': 'PA', '355': 'PA',
    '356': 'PA', '357': 'PA', '358': 'PR', '359': 'SV',
    '361': 'PM', '362': 'TT', '364': 'TC', '366': 'US',
    '367': 'US', '368': 'US', '369': 'US', '370': 'PA',
    '371': 'PA', '372': 'PA', '373': 'PA',
    '401': 'AF', '403': 'SA', '405': 'BD', '408': 'BH',
    '410': 'BT', '412': 'CN', '413': 'CN', '414': 'CN',
    '416': 'TW', '417': 'LK', '419': 'IN', '422': 'IR',
    '423': 'AZ', '425': 'IQ', '428': 'IL', '431': 'JP',
    '432': 'JP', '434': 'TM', '436': 'KZ', '437': 'UZ',
    '438': 'JO', '440': 'KR', '441': 'KR', '443': 'PS',
    '445': 'KP', '447': 'KW', '450': 'LB', '451': 'KG',
    '453': 'MO', '455': 'MV', '457': 'MN', '459': 'NP',
    '461': 'OM', '463': 'PK', '466': 'QA', '468': 'SY',
    '470': 'AE', '472': 'TJ', '473': 'YE', '475': 'MM',
    '477': 'HK', '478': 'BA',
    '501': 'AQ', '503': 'AU', '506': 'MM', '508': 'BN',
    '510': 'FM', '511': 'PW', '512': 'NZ', '514': 'KH',
    '515': 'KH', '516': 'CX', '518': 'CK', '520': 'FJ',
    '523': 'CC', '525': 'ID', '529': 'KI', '531': 'LA',
    '533': 'MY', '536': 'MP', '538': 'MH', '540': 'NC',
    '542': 'NU', '544': 'NR', '546': 'PF', '548': 'PH',
    '553': 'PG', '555': 'PN', '557': 'SB', '559': 'AS',
    '561': 'WS', '563': 'SG', '564': 'SG', '565': 'SG',
    '566': 'SG', '567': 'TH', '570': 'TO', '572': 'TV',
    '574': 'VN', '576': 'VU', '577': 'VU', '578': 'WF',
    '601': 'ZA', '603': 'AO', '605': 'DZ', '607': 'TF',
    '608': 'IO', '609': 'BI', '610': 'BJ', '611': 'BW',
    '612': 'CF', '613': 'CM', '615': 'CG', '616': 'KM',
    '617': 'CV', '618': 'AQ', '619': 'CI', '620': 'KM',
    '621': 'DJ', '622': 'EG', '624': 'ET', '625': 'ER',
    '626': 'GA', '627': 'GH', '629': 'GM', '630': 'GW',
    '631': 'GQ', '632': 'GN', '633': 'BF', '634': 'KE',
    '635': 'AQ', '636': 'LR', '637': 'LR', '638': 'SS',
    '642': 'LY', '644': 'LS', '645': 'MU', '647': 'MG',
    '649': 'ML', '650': 'MZ', '654': 'MR', '655': 'MW',
    '656': 'NE', '657': 'NG', '659': 'NA', '660': 'RE',
    '661': 'RW', '662': 'SD', '663': 'SN', '664': 'SC',
    '665': 'SH', '666': 'SO', '667': 'SL', '668': 'ST',
    '669': 'SZ', '670': 'TD', '671': 'TG', '672': 'TN',
    '674': 'TZ', '675': 'UG', '676': 'CD', '677': 'TZ',
    '678': 'ZM', '679': 'ZW',
  };

  return midMap[mid] || 'UN';
}

// ---- Main ----
async function run() {
  console.log(`\n  Dead Reckoning — Voyage Extractor`);
  console.log(`  Input:  ${INPUT}`);
  console.log(`  Output: ${OUTPUT}`);
  console.log(`  Count:  ${COUNT}\n`);

  const vessels = await parseAIS(INPUT);
  const voyages = extractVoyages(vessels);

  // Take requested count
  const selected = voyages.slice(0, COUNT);

  writeFileSync(OUTPUT, JSON.stringify(selected, null, 2));
  console.log(`\n  ✓ Wrote ${selected.length} voyages to ${OUTPUT}\n`);
}

run().catch(console.error);
