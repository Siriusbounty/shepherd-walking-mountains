// world-data.js — the steppe, its migration route, walking mountains and camps
export const WORLD = { w: 3400, h: 2400 };
export const VIEW = { w: 1280, h: 720 };

export const MIGRATION_ROUTE = [
  [420, 1780], [700, 1620], [960, 1500], [1180, 1280], [1380, 1060],
  [1650, 1120], [1960, 1240], [2180, 1020], [2380, 820], [2580, 980],
  [2780, 1140], [2920, 820], [3020, 520],
];

export const RIVER = [
  [1120, -60], [1040, 260], [1160, 560], [1010, 880], [1080, 1180],
  [960, 1500], [1060, 1830], [940, 2140], [1010, 2460],
];

export const SEASON_BELLS = [
  { name: "River Ford Bell", x: 960, y: 1500, note: "Wake the ford stones" },
  { name: "Pine Hollow Bell", x: 1380, y: 1060, note: "Call the herd through the pines" },
  { name: "Salt Pan Bell", x: 1960, y: 1240, note: "Cross the white pan before noon" },
  { name: "Canyon Gate Bell", x: 2380, y: 820, note: "Thread the red canyon" },
  { name: "Standing Stones Bell", x: 2780, y: 1140, note: "Count the old shepherds" },
  { name: "Winter Gate Bell", x: 3020, y: 520, note: "Bring everyone home" },
];

export const WALKING_MOUNTAINS = [
  { name: "Great Mother Tuya", x: 1560, y: 635, r: 305, hue: "#5d7a4a", shell: "#7d8f57", drift: 26, phase: 0.4, houses: 9 },
  { name: "Young Sister Nara", x: 640, y: 720, r: 215, hue: "#6d8a52", shell: "#93a45f", drift: 34, phase: 2.4, houses: 5 },
  { name: "Old Father Boro", x: 2620, y: 1760, r: 275, hue: "#57704e", shell: "#7c8a5c", drift: 20, phase: 4.5, houses: 7 },
];

export const CAMPS = [
  { name: "Home Camp", x: 420, y: 1780, yurts: 5 },
  { name: "Ford Camp", x: 820, y: 1660, yurts: 3 },
  { name: "Pine Camp", x: 1260, y: 1180, yurts: 4 },
  { name: "Salt Camp", x: 1840, y: 1390, yurts: 3 },
  { name: "Canyon Camp", x: 2280, y: 960, yurts: 3 },
  { name: "Stones Camp", x: 2660, y: 1280, yurts: 4 },
  { name: "Winter Gate Camp", x: 2900, y: 640, yurts: 5 },
];

export const WELLS = [
  { name: "Home Well", x: 500, y: 1700 }, { name: "Ford Spring", x: 900, y: 1420 },
  { name: "Pine Spring", x: 1330, y: 1150 }, { name: "Salt Well", x: 1880, y: 1320 },
  { name: "Canyon Spring", x: 2320, y: 900 }, { name: "Stones Well", x: 2720, y: 1210 },
  { name: "Winter Well", x: 2960, y: 600 },
];

export const BIOMES = [
  { name: "Flower Steppe", x: 620, y: 1980, r: 620, color: "#8fae5f" },
  { name: "Pine Hollow", x: 1320, y: 980, r: 470, color: "#5f8652" },
  { name: "Salt Pan", x: 2020, y: 1300, r: 430, color: "#e8e0c8" },
  { name: "Red Canyon", x: 2440, y: 760, r: 480, color: "#b97a52" },
  { name: "Winter Shoulder", x: 3060, y: 420, r: 520, color: "#dfe8e4" },
  { name: "Marsh Banks", x: 1040, y: 1500, r: 420, color: "#7ba05e" },
];

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function distance(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function angleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
export function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return distance(px, py, ax + dx * t, ay + dy * t);
}
export function distanceToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++)
    best = Math.min(best, pointSegmentDistance(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  return best;
}
export function mountainPosition(m, time) {
  return {
    x: m.x + Math.sin(time * 0.018 + m.phase) * m.drift,
    y: m.y + Math.cos(time * 0.013 + m.phase) * m.drift * 0.45,
  };
}
export function migrationRouteLength() {
  let total = 0;
  for (let i = 0; i < MIGRATION_ROUTE.length - 1; i++)
    total += distance(MIGRATION_ROUTE[i][0], MIGRATION_ROUTE[i][1], MIGRATION_ROUTE[i + 1][0], MIGRATION_ROUTE[i + 1][1]);
  return Math.round(total);
}
export function biomeAt(x, y) {
  let best = "Open Steppe", bd = Infinity;
  for (const b of BIOMES) { const d = distance(x, y, b.x, b.y) - b.r * 0.35; if (d < bd) { bd = d; best = b.name; } }
  if (distanceToPolyline(x, y, RIVER) < 120) return "River Banks";
  return best;
}
