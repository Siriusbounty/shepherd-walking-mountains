// terrain.js — pre-renders the whole steppe once: biomes, river, migration road
import { WORLD, MIGRATION_ROUTE, RIVER, BIOMES, WALKING_MOUNTAINS, SEASON_BELLS, CAMPS, seededRandom, distanceToPolyline, distance } from "./world-data.js";

function blob(ctx, x, y, r, color, rnd, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.78 + 0.3 * Math.sin(a * 3 + x * 0.01) + rnd() * 0.08);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.78;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

function strokeLine(ctx, line, width, color, dash = null) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); line.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke(); ctx.restore();
}

export function buildTerrainCanvas() {
  const c = document.createElement("canvas"); c.width = WORLD.w; c.height = WORLD.h;
  const ctx = c.getContext("2d"); const rnd = seededRandom(20261224);
  const base = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  base.addColorStop(0, "#93ad63"); base.addColorStop(0.45, "#a8b06a");
  base.addColorStop(0.75, "#b3a06b"); base.addColorStop(1, "#8d9a62");
  ctx.fillStyle = base; ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  for (const b of BIOMES) { blob(ctx, b.x, b.y, b.r, b.color, rnd, 0.9); blob(ctx, b.x, b.y, b.r * 0.62, b.color, rnd, 0.55); }
  // rolling steppe shading
  for (let i = 0; i < 90; i++)
    blob(ctx, rnd() * WORLD.w, rnd() * WORLD.h, 90 + rnd() * 260, rnd() > 0.5 ? "#9db56c" : "#87995c", rnd, 0.16);
  // salt pan cracks
  ctx.strokeStyle = "rgba(160,145,110,.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = 1680 + rnd() * 680, y = 980 + rnd() * 620;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) ctx.lineTo(x + (rnd() - 0.5) * 130, y + (rnd() - 0.5) * 90);
    ctx.stroke();
  }
  // canyon strata
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(140,74,44,.45)" : "rgba(214,150,96,.5)";
    ctx.lineWidth = 7 + rnd() * 12; ctx.beginPath();
    const y = 430 + i * 26 + rnd() * 14;
    ctx.moveTo(2050 + rnd() * 120, y);
    ctx.bezierCurveTo(2350, y - 60, 2620, y + 60, 2920, y - 30); ctx.stroke();
  }
  // snow sparkle field
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (let i = 0; i < 700; i++) { const x = 2620 + rnd() * 760, y = rnd() * 820; ctx.fillRect(x, y, 3, 3); }
  // flower steppe
  const petals = ["#e86a92", "#f2c14e", "#ffffff", "#9b7ede", "#e4572e"];
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * 1500, y = 1450 + rnd() * 920;
    ctx.fillStyle = petals[(rnd() * petals.length) | 0];
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  // grass strokes everywhere on green ground
  ctx.lineWidth = 2;
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h;
    if (distanceToPolyline(x, y, RIVER) < 58) continue;
    ctx.strokeStyle = rnd() > 0.5 ? "rgba(90,120,58,.55)" : "rgba(190,190,110,.5)";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 8, y - 7 - rnd() * 8); ctx.stroke();
  }
  // river: banks, water, inner light
  strokeLine(ctx, RIVER, 132, "#c9b183");
  strokeLine(ctx, RIVER, 104, "#4f8fa8");
  strokeLine(ctx, RIVER, 72, "#63a9bd");
  strokeLine(ctx, RIVER, 30, "rgba(190,230,235,.55)");
  ctx.fillStyle = "rgba(255,255,255,.65)";
  for (let i = 0; i < 260; i++) {
    const t = rnd(); const seg = Math.min(RIVER.length - 2, (t * (RIVER.length - 1)) | 0);
    const f = t * (RIVER.length - 1) - seg;
    const x = RIVER[seg][0] + (RIVER[seg + 1][0] - RIVER[seg][0]) * f + (rnd() - 0.5) * 60;
    const y = RIVER[seg][1] + (RIVER[seg + 1][1] - RIVER[seg][1]) * f + (rnd() - 0.5) * 60;
    ctx.fillRect(x, y, 14 + rnd() * 22, 3);
  }
  // migration road: worn earth, wheel ruts, pale centre dashes
  strokeLine(ctx, MIGRATION_ROUTE, 58, "rgba(176,144,96,.85)");
  strokeLine(ctx, MIGRATION_ROUTE, 40, "#c2a26e");
  strokeLine(ctx, MIGRATION_ROUTE, 5, "rgba(120,92,54,.55)", [26, 30]);
  // bridge planks over the ford
  ctx.save(); ctx.translate(960, 1500); ctx.rotate(-0.32);
  ctx.fillStyle = "#8a623c"; ctx.fillRect(-95, -34, 190, 68);
  ctx.fillStyle = "#a67a48";
  for (let x = -90; x < 90; x += 18) ctx.fillRect(x, -34, 12, 68);
  ctx.fillStyle = "#6e4c2c"; ctx.fillRect(-95, -40, 190, 8); ctx.fillRect(-95, 32, 190, 8);
  ctx.restore();
  // reeds and lily pads along the river banks
  for (let i = 0; i < 380; i++) {
    const t = rnd(); const seg = Math.min(RIVER.length - 2, (t * (RIVER.length - 1)) | 0);
    const f = t * (RIVER.length - 1) - seg;
    const x = RIVER[seg][0] + (RIVER[seg + 1][0] - RIVER[seg][0]) * f + (rnd() > 0.5 ? 1 : -1) * (52 + rnd() * 26);
    const y = RIVER[seg][1] + (RIVER[seg + 1][1] - RIVER[seg][1]) * f + (rnd() - 0.5) * 40;
    ctx.strokeStyle = "rgba(70,130,80,.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 7, y - 18 - rnd() * 16); ctx.stroke();
    if (rnd() > 0.72) { ctx.fillStyle = "#5d9a6a"; ctx.beginPath(); ctx.ellipse(x, y, 10, 5, rnd() * 3, 0, 7); ctx.fill(); }
  }
  // scattered stones
  for (let i = 0; i < 420; i++) {
    const x = rnd() * WORLD.w, y = rnd() * WORLD.h, r = 3 + rnd() * 10;
    ctx.fillStyle = rnd() > 0.5 ? "rgba(120,118,105,.8)" : "rgba(150,146,128,.8)";
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.65, rnd() * 3, 0, 7); ctx.fill();
  }
  return c;
}

export function scatterDecor() {
  const rnd = seededRandom(777001);
  const trees = [], pines = [], rocks = [], bushes = [];
  for (let i = 0; i < 1500 && trees.length < 250; i++) {
    const x = 80 + rnd() * (WORLD.w - 160), y = 80 + rnd() * (WORLD.h - 160);
    if (distanceToPolyline(x, y, MIGRATION_ROUTE) < 78) continue;
    if (distanceToPolyline(x, y, RIVER) < 86) continue;
    if (WALKING_MOUNTAINS.some(m => distance(x, y, m.x, m.y) < m.r + 56)) continue;
    if (SEASON_BELLS.some(b => distance(x, y, b.x, b.y) < 165)) continue;
    if (CAMPS.some(c => distance(x, y, c.x, c.y) < 175)) continue;
    if (distance(x, y, 3020, 520) < 240) continue;
    const inPine = Math.hypot(x - 1320, y - 980) < 520;
    const inSalt = Math.hypot(x - 2020, y - 1300) < 400;
    const inCanyon = Math.hypot(x - 2440, y - 760) < 430;
    const inSnow = x > 2720 && y < 760;
    if (inSalt) continue;
    if (inCanyon && rnd() < 0.82) { bushes.push({ x, y, s: 0.6 + rnd() * 0.7 }); continue; }
    if (inPine || inSnow) { if (rnd() < 0.9) pines.push({ x, y, s: 0.8 + rnd() * 0.7, snow: inSnow }); }
    else if (rnd() < 0.62) trees.push({ x, y, s: 0.75 + rnd() * 0.8, hue: rnd() });
    else bushes.push({ x, y, s: 0.7 + rnd() * 0.9 });
  }
  for (let i = 0; i < 130; i++) {
    const x = 1900 + rnd() * 1400, y = 200 + rnd() * 1500;
    if (distanceToPolyline(x, y, MIGRATION_ROUTE) < 84) continue;
    if (Math.hypot(x - 2020, y - 1300) < 420) continue;
    if (SEASON_BELLS.some(b => distance(x, y, b.x, b.y) < 180)) continue;
    if (distance(x, y, 3020, 520) < 260) continue;
    rocks.push({ x, y, s: 0.5 + rnd() * 0.85, a: rnd() * 3 });
  }
  return { trees, pines, rocks, bushes };
}
