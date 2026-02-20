#!/usr/bin/env node
/* ============================================
   Dead Reckoning — Download & Parse World Port Index
   Fetches WPI data and outputs curated ports as GeoJSON
   ============================================ */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// If you have a World Port Index CSV (from Kaggle or NGA), place it at:
// raw-ais/world-port-index.csv
// Expected columns: Main Port Name, Latitude, Longitude, Country Code, World Port Number

const WPI_PATH = join(ROOT, 'raw-ais', 'world-port-index.csv');
const OUTPUT_PATH = join(ROOT, 'js', 'ports.js');

// Major ports to extract (slug → search terms)
const MAJOR_PORTS = {
  'shanghai': { name: 'Shanghai', country: 'China', code: 'CN', region: 'East Asia' },
  'singapore': { name: 'Singapore', country: 'Singapore', code: 'SG', region: 'Southeast Asia' },
  'rotterdam': { name: 'Rotterdam', country: 'Netherlands', code: 'NL', region: 'Europe' },
  'busan': { name: 'Busan', country: 'South Korea', code: 'KR', region: 'East Asia' },
  'hong-kong': { name: 'Hong Kong', country: 'China', code: 'HK', region: 'East Asia' },
  'hamburg': { name: 'Hamburg', country: 'Germany', code: 'DE', region: 'Europe' },
  'los-angeles': { name: 'Los Angeles', country: 'United States', code: 'US', region: 'North America' },
  'santos': { name: 'Santos', country: 'Brazil', code: 'BR', region: 'South America' },
  'jebel-ali': { name: 'Jebel Ali', country: 'UAE', code: 'AE', region: 'Middle East' },
  'antwerp': { name: 'Antwerp', country: 'Belgium', code: 'BE', region: 'Europe' },
};

function parseCSV(content) {
  const lines = content.split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));

  return lines.slice(1).filter(l => l.trim()).map(line => {
    const values = [];
    let current = '';
    let inQuotes = false;

    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());

    const obj = {};
    headers.forEach((h, i) => { obj[h] = values[i] || ''; });
    return obj;
  });
}

function run() {
  if (!existsSync(WPI_PATH)) {
    console.log(`\n  World Port Index CSV not found at: ${WPI_PATH}`);
    console.log(`\n  To use this script:`);
    console.log(`  1. Download from https://www.kaggle.com/datasets/mexwell/world-port-index`);
    console.log(`  2. Place the CSV at: raw-ais/world-port-index.csv`);
    console.log(`  3. Run this script again\n`);
    console.log(`  The game ships with pre-built ports.js — this script is for updating the port list.\n`);
    process.exit(0);
  }

  console.log('Reading World Port Index...');
  const content = readFileSync(WPI_PATH, 'utf-8');
  const records = parseCSV(content);
  console.log(`  Parsed ${records.length} port records`);

  // Try to find lat/lng columns
  const sample = records[0];
  const latKey = Object.keys(sample).find(k => /lat/i.test(k));
  const lngKey = Object.keys(sample).find(k => /lon/i.test(k));
  const nameKey = Object.keys(sample).find(k => /port.*name/i.test(k) || /main.*port/i.test(k));

  if (!latKey || !lngKey || !nameKey) {
    console.error('Could not identify lat/lng/name columns. Headers:', Object.keys(sample));
    process.exit(1);
  }

  console.log(`  Using columns: name="${nameKey}", lat="${latKey}", lng="${lngKey}"`);

  // Build features
  const features = [];

  for (const [slug, info] of Object.entries(MAJOR_PORTS)) {
    const match = records.find(r => {
      const name = (r[nameKey] || '').toLowerCase();
      return name.includes(info.name.toLowerCase());
    });

    if (match) {
      const lat = parseFloat(match[latKey]);
      const lng = parseFloat(match[lngKey]);

      if (!isNaN(lat) && !isNaN(lng)) {
        features.push({
          type: 'Feature',
          properties: {
            id: slug,
            name: info.name,
            country: info.country,
            countryCode: info.code,
            region: info.region
          },
          geometry: {
            type: 'Point',
            coordinates: [lng, lat]
          }
        });
      }
    } else {
      console.warn(`  ⚠ Could not find port: ${info.name}`);
    }
  }

  const geojson = { type: 'FeatureCollection', features };

  // Write as JS module
  const output = `// Auto-generated from World Port Index — ${features.length} ports
// Run: node pipeline/download-ports.js to regenerate

export const PORTS_GEOJSON = ${JSON.stringify(geojson, null, 2)};

if (typeof window !== 'undefined') window.PORTS_GEOJSON = PORTS_GEOJSON;
`;

  writeFileSync(OUTPUT_PATH, output);
  console.log(`\n  ✓ Wrote ${features.length} ports to ${OUTPUT_PATH}\n`);
}

run();
