// ---------------------------------------------------------------------------
// utils.js — Utility functions for dead-reckoning maritime ship-tracking game
// ---------------------------------------------------------------------------

const EARTH_RADIUS_KM = 6371;
const KM_PER_NM = 1.852;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Haversine distance between two [lng, lat] points.
 * @param {[number, number]} coord1 - [longitude, latitude] in degrees
 * @param {[number, number]} coord2 - [longitude, latitude] in degrees
 * @returns {number} Distance in nautical miles
 */
export function haversineNM(coord1, coord2) {
  const [lng1, lat1] = coord1;
  const [lng2, lat2] = coord2;

  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const deltaPhi = (lat2 - lat1) * DEG_TO_RAD;
  const deltaLambda = (lng2 - lng1) * DEG_TO_RAD;

  const a =
    Math.sin(deltaPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = EARTH_RADIUS_KM * c;

  return distanceKm / KM_PER_NM;
}

/**
 * Initial bearing from coord1 to coord2.
 * @param {[number, number]} coord1 - [longitude, latitude] in degrees
 * @param {[number, number]} coord2 - [longitude, latitude] in degrees
 * @returns {number} Bearing in degrees (0-360, 0 = north, clockwise)
 */
export function bearing(coord1, coord2) {
  const [lng1, lat1] = coord1;
  const [lng2, lat2] = coord2;

  const phi1 = lat1 * DEG_TO_RAD;
  const phi2 = lat2 * DEG_TO_RAD;
  const deltaLambda = (lng2 - lng1) * DEG_TO_RAD;

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  const theta = Math.atan2(y, x);
  return ((theta * RAD_TO_DEG) + 360) % 360;
}

/**
 * Seeded pseudo-random number generator (mulberry32).
 * Produces deterministic sequences for a given seed string,
 * useful for daily-ship mode where every player gets the same ship.
 * @param {string} seed - Any string (e.g. "2026-02-19")
 * @returns {() => number} A function that returns the next random value in [0, 1)
 */
export function seededRandom(seed) {
  // Hash the seed string into a 32-bit integer (simple djb2 variant)
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h << 5) - h + seed.charCodeAt(i);
    h |= 0; // Convert to 32-bit integer
  }

  // Mulberry32 PRNG
  let state = h >>> 0;
  return function () {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * Format a distance for display.
 * @param {number} nm - Distance in nautical miles
 * @returns {string} Formatted string, e.g. "1,234 NM" or "< 1 NM"
 */
export function formatDistance(nm) {
  if (nm < 1) {
    return "< 1 NM";
  }
  return `${Math.round(nm).toLocaleString("en-US")} NM`;
}

/**
 * Format a numeric score with comma separators.
 * @param {number} score
 * @returns {string} Formatted score, e.g. "5,000"
 */
export function formatScore(score) {
  return Math.round(score).toLocaleString("en-US");
}

/**
 * Calculate a game score based on distance error and current streak.
 *
 * Base score = max(0, 5000 - floor(distanceNM))
 * Streak bonus: if streak >= 2, multiply base by 1.5
 *
 * @param {number} distanceNM - Distance error in nautical miles
 * @param {number} streak - Current consecutive-correct streak
 * @returns {number} Final integer score
 */
export function calculateScore(distanceNM, streak) {
  const base = Math.max(0, 5000 - Math.floor(distanceNM));
  const multiplier = streak >= 2 ? 1.5 : 1;
  return Math.floor(base * multiplier);
}

/**
 * Ease-in-out cubic easing function.
 * @param {number} t - Progress value in [0, 1]
 * @returns {number} Eased value in [0, 1]
 */
export function easeInOutCubic(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Linear interpolation between two values.
 * @param {number} a - Start value
 * @param {number} b - End value
 * @param {number} t - Interpolation factor in [0, 1]
 * @returns {number} Interpolated value
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Clamp a value between min and max (inclusive).
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number} Clamped value
 */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Get today's date as a YYYY-MM-DD string in UTC.
 * @returns {string} e.g. "2026-02-19"
 */
export function todayUTC() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
