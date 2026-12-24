// render-hud-map.js — task card, migration minimap, compass and full map
import { WORLD, VIEW, MIGRATION_ROUTE, RIVER, SEASON_BELLS, WALKING_MOUNTAINS, CAMPS, mountainPosition, distance, biomeAt } from "./world-data.js";
import { currentBell, herdNearCount, herdMood } from "./quests.js";
import { roundRect } from "./render-world.js";

function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.save();
  ctx.fillStyle = `rgba(24,36,28,${alpha})`; roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,217,122,.65)"; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size = 16, color = "#fff7dd", bold = false, align = "left") {
  ctx.save(); ctx.font = `${bold ? "700 " : ""}${size}px Georgia, serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y); ctx.restore();
}

export function drawMinimap(ctx, state, player, herd, time, big = false) {
  const w = big ? 820 : 252, h = big ? 540 : 180;
  const x = big ? (VIEW.w - w) / 2 : VIEW.w - w - 16, y = big ? 38 : 14;
  if (big) { ctx.fillStyle = "rgba(16,26,20,.62)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
  panel(ctx, x - 8, y - 8, w + 16, h + (big ? 58 : 40), 0.92);
  const sx = v => x + (v / WORLD.w) * w, sy = v => y + (v / WORLD.h) * h;
  // parchment land
  const land = ctx.createLinearGradient(x, y, x + w, y + h);
  land.addColorStop(0, "#a8b06a"); land.addColorStop(0.55, "#c2b078"); land.addColorStop(1, "#dfe8e4");
  ctx.fillStyle = land; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = "rgba(95,134,82,.8)"; ctx.beginPath(); ctx.ellipse(sx(1320), sy(980), w * 0.13, h * 0.18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(232,224,200,.95)"; ctx.beginPath(); ctx.ellipse(sx(2020), sy(1300), w * 0.12, h * 0.17, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(185,122,82,.85)"; ctx.beginPath(); ctx.ellipse(sx(2440), sy(760), w * 0.13, h * 0.19, 0, 0, 7); ctx.fill();
  // river
  ctx.strokeStyle = "#4f8fa8"; ctx.lineWidth = big ? 9 : 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); RIVER.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))); ctx.stroke();
  // migration route: walked part solid gold, ahead dashed
  ctx.lineWidth = big ? 6 : 4; ctx.strokeStyle = "#fff3cf"; ctx.setLineDash([2, big ? 14 : 9]);
  ctx.beginPath(); MIGRATION_ROUTE.forEach(([rx, ry], i) => i ? ctx.lineTo(sx(rx), sy(ry)) : ctx.moveTo(sx(rx), sy(ry))); ctx.stroke();
  ctx.setLineDash([]); ctx.strokeStyle = "#e4572e"; ctx.lineWidth = big ? 5 : 3.5;
  ctx.beginPath();
  MIGRATION_ROUTE.forEach(([rx, ry], i) => {
    const done = i <= state.bellIndex + 1;
    if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else if (done) ctx.lineTo(sx(rx), sy(ry));
  });
  ctx.stroke();
  // walking mountains as little shell-villages
  for (const m of WALKING_MOUNTAINS) {
    const p = mountainPosition(m, time), mx = sx(p.x), my = sy(p.y), mr = (m.r / WORLD.w) * w;
    ctx.fillStyle = "rgba(70,95,58,.9)"; ctx.beginPath(); ctx.ellipse(mx, my, mr, mr * 0.72, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#3f5a38"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#f0e4c8";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(mx + Math.cos(i * 1.9) * mr * 0.45, my + Math.sin(i * 1.9) * mr * 0.3, big ? 5 : 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#82936a"; ctx.beginPath(); ctx.ellipse(mx + mr * 1.15, my + 3, mr * 0.28, mr * 0.2, 0, 0, 7); ctx.fill();
    if (big) text(ctx, m.name, mx, my - mr - 8, 17, "#2e4630", true, "center");
  }
  for (const c of CAMPS) { ctx.fillStyle = "#7a4a2b"; ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), big ? 5 : 3.2, 0, 7); ctx.fill(); }
  // bells
  SEASON_BELLS.forEach((b, i) => {
    const bx = sx(b.x), by = sy(b.y), active = i === state.bellIndex && !state.won;
    if (active) { ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bx, by, (big ? 17 : 12) + Math.sin(time * 4) * 3, 0, 7); ctx.stroke(); }
    ctx.fillStyle = state.lit[i] ? "#e8a83e" : active ? "#ffd97a" : "#fff7dd";
    ctx.beginPath(); ctx.arc(bx, by, big ? 10 : 7, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7a551f"; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, state.lit[i] ? "✓" : String(i + 1), bx, by + (big ? 6 : 4.5), big ? 15 : 11, "#5d4315", true, "center");
    if (big) text(ctx, b.name, bx, by + 30, 15.5, "#2e4630", true, "center");
  });
  // herd + player
  ctx.fillStyle = "#fff";
  for (const m of herd) { ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), big ? 4 : 2.6, 0, 7); ctx.fill(); }
  const px = sx(player.x), py = sy(player.y);
  ctx.fillStyle = "#2e7f86"; ctx.beginPath(); ctx.arc(px, py, big ? 10 : 7.5, 0, 7); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#e4572e";
  ctx.beginPath(); ctx.moveTo(px + Math.cos(player.a) * (big ? 20 : 15), py + Math.sin(player.a) * (big ? 20 : 15));
  ctx.lineTo(px + Math.cos(player.a + 2.5) * 9, py + Math.sin(player.a + 2.5) * 9);
  ctx.lineTo(px + Math.cos(player.a - 2.5) * 9, py + Math.sin(player.a - 2.5) * 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  text(ctx, big ? "THE MIGRATION MAP — villages ride the walking mountains" : "MIGRATION MAP  (M)", x + w / 2, y + h + (big ? 34 : 27), big ? 19 : 14.5, "#ffe9a8", true, "center");
  if (big) text(ctx, "Gold route = bells rung · dashed = road ahead · shell domes = walking mountains · press M to close", x + w / 2, y + h + 56, 15, "#d8e6c8", false, "center");
}

export function drawHud(ctx, state, player, herd, time) {
  const bell = currentBell(state);
  const dist = Math.round(distance(player.x, player.y, bell.x, bell.y));
  // title + task card
  panel(ctx, 14, 14, 452, 128);
  text(ctx, "SHEPHERD OF THE WALKING MOUNTAINS", 30, 42, 19.5, "#ffe9a8", true);
  if (state.won) text(ctx, "★ The herd is home. The mountains rest. ★", 30, 72, 18, "#cfe8a8", true);
  else if (state.lost) text(ctx, "The migration failed — press R to walk it again", 30, 72, 17.5, "#ffb59a", true);
  else {
    text(ctx, `TASK ${state.bellIndex + 1}/6 — Ring the ${bell.name}`, 30, 70, 18.5, "#ffffff", true);
    text(ctx, `${bell.note} · ${dist}m ${player.inCart ? "by cart" : "on foot"} · herd ${herdMood(herd, player.x, player.y)} ${herdNearCount(herd, player.x, player.y)}/9`, 30, 94, 15, "#d8e6c8");
  }
  SEASON_BELLS.forEach((b, i) => {
    const cx = 44 + i * 42, cy = 120;
    ctx.fillStyle = state.lit[i] ? "#e8a83e" : i === state.bellIndex ? "#ffd97a" : "rgba(255,247,221,.35)";
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, 7); ctx.fill();
    text(ctx, state.lit[i] ? "✓" : String(i + 1), cx, cy + 5, 13, "#3a2c10", true, "center");
    if (i < 5) { ctx.strokeStyle = "rgba(255,217,122,.5)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + 13, cy); ctx.lineTo(cx + 29, cy); ctx.stroke(); }
  });
  text(ctx, biomeAt(player.x, player.y), 316, 126, 15, "#ffe9a8", true);
  // compass
  panel(ctx, VIEW.w / 2 - 150, 14, 300, 40, 0.72);
  const dirs = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"];
  const heading = dirs[Math.round(((player.a % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8];
  text(ctx, `N · NE · E · SE · S · SW · W · NW    ▸ ${heading}`, VIEW.w / 2, 40, 15.5, "#fff7dd", true, "center");
  // resources bottom-left
  panel(ctx, 14, VIEW.h - 118, 330, 104);
  const mins = Math.max(0, Math.floor(state.seasonLeft / 60)), secs = Math.max(0, Math.floor(state.seasonLeft % 60));
  text(ctx, `Season left  ${mins}:${String(secs).padStart(2, "0")}`, 30, VIEW.h - 88, 16.5, state.seasonLeft < 90 ? "#ffb59a" : "#fff7dd", true);
  text(ctx, `Moon-grass  ${"🌾".repeat(Math.min(6, state.moonGrass)) || "—"}  ${state.moonGrass} (2 per bell)`, 30, VIEW.h - 62, 15.5, "#d8e6c8");
  text(ctx, "Canteen", 30, VIEW.h - 34, 15.5, "#d8e6c8", true);
  ctx.fillStyle = "rgba(255,255,255,.18)"; roundRect(ctx, 108, VIEW.h - 48, 200, 16, 8); ctx.fill();
  ctx.fillStyle = state.canteen < 25 ? "#e4572e" : "#63a9bd";
  roundRect(ctx, 108, VIEW.h - 48, 200 * Math.max(0, state.canteen) / 100, 16, 8); ctx.fill();
  text(ctx, `${Math.round(state.canteen)}%`, 318, VIEW.h - 34, 14, "#fff7dd", true);
  // controls strip
  panel(ctx, 358, VIEW.h - 52, 908, 40, 0.78);
  text(ctx, "WASD / arrows move · SHIFT hurry · F ride cart · E ring bell · SPACE call herd · click waypoint · M map · P pause · R restart",
    812, VIEW.h - 26, 15, "#fff7dd", false, "center");
  // message toast
  if (state.messageT > 0 && state.message) {
    ctx.save();
    let size = 16.5;
    ctx.font = `700 ${size}px Georgia, serif`;
    while (ctx.measureText(state.message).width > 420 && size > 11.5) { size -= 0.5; ctx.font = `700 ${size}px Georgia, serif`; }
    panel(ctx, 14, 152, 452, 42, 0.9);
    text(ctx, state.message, 30, 179, size, "#ffe9a8", true, "left");
    ctx.restore();
  }
  drawObjectiveArrow(ctx, state, player, time);
}

function drawObjectiveArrow(ctx, state, player, time) {
  if (state.won || state.lost) return;
  const bell = currentBell(state);
  const a = Math.atan2(bell.y - player.y, bell.x - player.x);
  const cx = VIEW.w / 2 + Math.cos(a) * 190, cy = VIEW.h / 2 + Math.sin(a) * 150 + Math.sin(time * 3) * 4;
  if (distance(player.x, player.y, bell.x, bell.y) < 300) return;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
  ctx.fillStyle = "rgba(255,217,122,.95)";
  ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -13); ctx.lineTo(-5, 0); ctx.lineTo(-12, 13); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a551f"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  text(ctx, `${Math.round(distance(player.x, player.y, bell.x, bell.y))}m`, cx, cy + 34, 14.5, "#ffe9a8", true, "center");
}

export function drawStartCard(ctx, time) {
  ctx.fillStyle = "rgba(16,26,20,.45)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 430, 118, 860, 470, 0.94);
  text(ctx, "SHEPHERD OF THE", VIEW.w / 2, 196, 34, "#ffe9a8", true, "center");
  text(ctx, "WALKING MOUNTAINS", VIEW.w / 2, 246, 54, "#ffffff", true, "center");
  const lines = [
    "Once a year the mountains walk. Whole villages ride their shells,",
    "and the map itself migrates across the steppe.",
    "You are the shepherd: lead your mossback herd along the gold route,",
    "gather moon-grass, keep your canteen full, dodge dust devils,",
    "and ring the six season bells before the season turns.",
    "Walk, or ride your painted steppe cart. The herd follows your trail.",
  ];
  lines.forEach((l, i) => text(ctx, l, VIEW.w / 2, 300 + i * 31, 19, "#eef3da", false, "center"));
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, "▶  CLICK OR PRESS ENTER TO BEGIN THE MIGRATION", VIEW.w / 2, 528, 21, "#ffd97a", true, "center");
  ctx.restore();
}

export function drawEndCard(ctx, state, time) {
  ctx.fillStyle = state.won ? "rgba(30,40,60,.38)" : "rgba(40,24,18,.5)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 400, 150, 800, 400, 0.95);
  if (state.won) {
    text(ctx, "★ THE HERD IS HOME ★", VIEW.w / 2, 240, 44, "#ffe9a8", true, "center");
    text(ctx, "Six bells sing. Great Mother, Young Sister and Old Father", VIEW.w / 2, 300, 20, "#ffffff", false, "center");
    text(ctx, "settle into the winter snow, villages lit like lanterns.", VIEW.w / 2, 332, 20, "#ffffff", false, "center");
    const left = Math.max(0, Math.round(state.seasonLeft));
    text(ctx, `Season to spare: ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · Moon-grass gathered: ${state.grassGathered} · Canteen: ${Math.round(state.canteen)}%`,
      VIEW.w / 2, 392, 18.5, "#cfe8a8", true, "center");
    text(ctx, "Every mountain that walks needs someone who remembers the road.", VIEW.w / 2, 442, 18, "#d8e6c8", false, "center");
  } else {
    text(ctx, "THE SEASON TURNED", VIEW.w / 2, 240, 42, "#ffb59a", true, "center");
    text(ctx, state.message || "The migration scattered.", VIEW.w / 2, 310, 19, "#ffffff", false, "center");
    text(ctx, `Bells rung: ${state.bellsRung}/6 · Moon-grass gathered: ${state.grassGathered}`, VIEW.w / 2, 372, 18.5, "#d8e6c8", true, "center");
  }
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text(ctx, "PRESS R OR CLICK TO WALK THE MIGRATION AGAIN", VIEW.w / 2, 502, 20, "#ffd97a", true, "center");
  ctx.restore();
}

export function drawPauseCard(ctx) {
  ctx.fillStyle = "rgba(16,26,20,.55)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 260, 260, 520, 180, 0.95);
  text(ctx, "PAUSED", VIEW.w / 2, 340, 40, "#ffe9a8", true, "center");
  text(ctx, "The mountains wait. Press P to keep walking.", VIEW.w / 2, 392, 18, "#ffffff", false, "center");
}
