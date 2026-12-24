// main.js — game loop, shepherd & cart movement, camera, input and shot staging
import { WORLD, VIEW, MIGRATION_ROUTE, RIVER, WALKING_MOUNTAINS, CAMPS, mountainPosition, distance, distanceToPolyline, clamp, lerp, angleLerp, seededRandom } from "./world-data.js";
import { buildTerrainCanvas, scatterDecor } from "./terrain.js";
import { createQuestState, updateQuest, tryRingBell, createHerd, updateHerd, herdNearCount, currentBell, say } from "./quests.js";
import { drawAllMountains, drawAllCamps, drawAllBells, drawAllWells, drawTree, drawPine, drawRock, drawBush, drawMoonGrass, drawDustDevil, drawMossback, drawCart, drawShepherd, drawNpc, drawStandingStones, drawWinterGate, drawRouteSignposts, roundRect } from "./render-world.js";
import { drawHud, drawMinimap, drawStartCard, drawEndCard, drawPauseCard } from "./render-hud-map.js";
import { initAudio, setWind, playCall, playCart, playStep, playWaypoint } from "./audio.js";

const canvas = document.getElementById("world");
const ctx = canvas.getContext("2d");
const terrain = buildTerrainCanvas();
const decor = scatterDecor();
const keys = new Set();
const params = new URLSearchParams(location.search);
const shot = params.get("shot") || "";

let state, player, cart, herd, trail, particles, npcs, birds, clouds;
let started = false, paused = false, mapOpen = false, time = 0, last = performance.now();
let cam = { x: 0, y: 0 }, shotCam = null, waypoint = null, callTimer = 0, stepTimer = 0, fireworkTimer = 0;
let mouse = { x: VIEW.w / 2, y: VIEW.h / 2 };

const NPC_LINES = [
  "The mountains walked past at dawn!", "Two moon-grass per bell, shepherd.",
  "Refill your canteen at the river.", "Space calls the herd in close.",
  "Dust devils hate a steady staff.", "Ride the cart across the salt pan.",
  "Great Mother carries nine villages!", "Winter Gate is past the stones.",
];

function resetGame() {
  state = createQuestState();
  player = { x: 470, y: 1740, vx: 0, vy: 0, a: -0.5, face: 1, inCart: false, hurtCooldown: 0 };
  cart = { x: 560, y: 1680, vx: 0, vy: 0, a: -0.5, wheel: 0 };
  herd = createHerd(player.x, player.y);
  trail = Array.from({ length: 240 }, (_, i) => ({ x: player.x - i * 4, y: player.y + Math.sin(i * 0.2) * 22 }));
  particles = []; waypoint = null; callTimer = 0; paused = false; mapOpen = false;
  const rnd = seededRandom(60606);
  npcs = CAMPS.flatMap((c, ci) => [0, 1].map(k => ({
    x: c.x + (rnd() - 0.5) * 190, y: c.y + 60 + rnd() * 70, phase: rnd() * 7,
    color: ["#8a5fa0", "#4f7f8f", "#c8553d", "#7d9b4a"][(ci + k) % 4],
    line: NPC_LINES[(ci * 2 + k) % NPC_LINES.length],
  })));
  birds = Array.from({ length: 14 }, (_, i) => ({ x: rnd() * WORLD.w, y: rnd() * 900, s: 0.7 + rnd() * 0.7, phase: i * 1.3 }));
  clouds = Array.from({ length: 9 }, () => ({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, r: 180 + rnd() * 260, v: 9 + rnd() * 12 }));
  cam.x = clamp(player.x - VIEW.w / 2, 0, WORLD.w - VIEW.w);
  cam.y = clamp(player.y - VIEW.h / 2, 0, WORLD.h - VIEW.h);
  say(state, "Lead the herd north-east. First bell: River Ford — follow the gold route.", 6);
}

function stageShot(name) {
  if (!name) return;
  started = true;
  const placeHerd = (x, y, dx, dy) => {
    trail = Array.from({ length: 240 }, (_, i) => ({ x: x + dx * i * 4.2, y: y + dy * i * 4.2 + Math.sin(i * 0.22) * 26 }));
    herd.forEach((m, i) => { const t = trail[16 + i * 11]; m.x = t.x; m.y = t.y; m.a = Math.atan2(-dy, -dx); m.graze = 0; });
  };
  if (name === "cover") {
    state.lit[0] = true; state.bellIndex = 1; state.bellsRung = 1; state.moonGrass = 4; state.canteen = 86;
    player.x = 1505; player.y = 975; player.a = -0.45; player.face = 1;
    cart.x = 1625; cart.y = 1005; cart.a = -0.45;
    placeHerd(player.x, player.y, -0.82, 0.57);
    herd.forEach((m, i) => { m.x = 1690 + (i % 5) * 72; m.y = 1018 + Math.floor(i / 5) * 56 + (i % 2) * 16; m.a = -0.5; });
    shotCam = { x: 950, y: 400 };
    say(state, "Great Mother is on the move — her village rides with her.", 99);
  } else if (name === "drive") {
    state.lit[0] = state.lit[1] = true; state.bellIndex = 2; state.bellsRung = 2; state.moonGrass = 3; state.canteen = 74;
    player.inCart = true; cart.x = 1740; cart.y = 1325; cart.a = -0.28; cart.vx = 300; cart.vy = -86;
    player.x = cart.x + 46; player.y = cart.y - 13; player.a = cart.a;
    placeHerd(cart.x, cart.y, -0.96, 0.28);
    shotCam = { x: 1240, y: 905 };
    say(state, "Salt Pan crossing — the cart eats the white miles, herd behind.", 99);
  } else if (name === "map") {
    state.lit[0] = true; state.bellIndex = 1; state.bellsRung = 1; state.moonGrass = 5; state.canteen = 92;
    player.x = 1210; player.y = 1130; player.a = -0.7;
    cart.x = 1120; cart.y = 1210; cart.a = -0.7;
    placeHerd(player.x, player.y, -0.7, 0.7);
    mapOpen = true;
    say(state, "The map migrates too: shell domes are walking mountains.", 99);
  } else if (name === "win") {
    state.lit = state.lit.map(() => true); state.bellIndex = 6; state.bellsRung = 6;
    state.won = true; state.moonGrass = 2; state.canteen = 68; state.seasonLeft = 214; state.grassGathered = 17;
    player.x = 2960; player.y = 705; player.a = -Math.PI / 2; player.face = 1;
    cart.x = 2805; cart.y = 770; cart.a = -0.4;
    placeHerd(player.x, player.y, -0.55, 0.83);
    herd.forEach((m, i) => { m.x = 2960 + Math.cos(i / 9 * Math.PI * 2) * 175; m.y = 745 + Math.sin(i / 9 * Math.PI * 2) * 66; m.graze = 2; });
    for (let i = 0; i < 90; i++) spawnFirework();
    shotCam = { x: 2120, y: 295 };
    say(state, "Six bells sing — the herd is home at the Winter Gate!", 99);
  }
  cam.x = shotCam ? shotCam.x : clamp(player.x - VIEW.w / 2, 0, WORLD.w - VIEW.w);
  cam.y = shotCam ? shotCam.y : clamp(player.y - VIEW.h / 2, 0, WORLD.h - VIEW.h);
}

function spawnFirework() {
  const x = player.x + (Math.random() - 0.5) * 760, y = player.y - 190 - Math.random() * 190;
  const color = ["#ffd97a", "#e86a92", "#7fd4c1", "#f2c14e", "#9b7ede"][(Math.random() * 5) | 0];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, sp = 90 + Math.random() * 130;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 2 + Math.random() * 1.4, max: 3.2, color, r: 4.6, grav: 42 });
  }
}

function inputVector() {
  let x = 0, y = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}

function collide(p, radius) {
  p.x = clamp(p.x, 46, WORLD.w - 46); p.y = clamp(p.y, 46, WORLD.h - 46);
  for (const m of WALKING_MOUNTAINS) {
    const mp = mountainPosition(m, time);
    const d = distance(p.x, p.y, mp.x, mp.y), min = m.r * 0.98 + radius;
    if (d < min && d > 0.01) { p.x = mp.x + (p.x - mp.x) / d * min; p.y = mp.y + (p.y - mp.y) / d * min; }
  }
  if (distanceToPolyline(p.x, p.y, RIVER) < 50 && distance(p.x, p.y, 960, 1500) > 128) {
    // push back from the water toward the nearer bank
    let best = null, bd = Infinity;
    for (let i = 0; i < RIVER.length - 1; i++) {
      for (let t = 0; t <= 1; t += 0.05) {
        const x = lerp(RIVER[i][0], RIVER[i + 1][0], t), y = lerp(RIVER[i][1], RIVER[i + 1][1], t);
        const d = distance(p.x, p.y, x, y); if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    if (best && bd > 0.01) { p.x = best.x + (p.x - best.x) / bd * 52; p.y = best.y + (p.y - best.y) / bd * 52; }
  }
  for (const list of [decor.trees, decor.pines, decor.rocks]) {
    for (const o of list) {
      if (Math.abs(o.x - p.x) > 70 || Math.abs(o.y - p.y) > 70) continue;
      const d = distance(p.x, p.y, o.x, o.y), min = 20 * o.s + radius;
      if (d < min && d > 0.01) { p.x = o.x + (p.x - o.x) / d * min; p.y = o.y + (p.y - o.y) / d * min; }
    }
  }
}

function update(dt) {
  time += dt;
  for (const b of birds) { b.x += 34 * b.s * dt; b.y += Math.sin(time + b.phase) * 9 * dt; if (b.x > WORLD.w + 80) b.x = -80; }
  for (const c of clouds) { c.x += c.v * dt; if (c.x - c.r > WORLD.w) c.x = -c.r; }
  particles = particles.filter(p => (p.life -= dt) > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt; p.vx *= 0.985; }
  if (shot) { if (state.won) { fireworkTimer -= dt; if (fireworkTimer <= 0) { spawnFirework(); fireworkTimer = 0.5; } } return; }
  if (!started || paused || mapOpen) return;
  if (player.hurtCooldown > 0) player.hurtCooldown -= dt;
  if (callTimer > 0) callTimer -= dt;
  const iv = inputVector();
  const hurry = keys.has("shift");
  if (player.inCart) {
    const top = hurry ? 455 : 335;
    cart.vx = lerp(cart.vx, iv.x * top, Math.min(1, dt * (iv.x || iv.y ? 1.7 : 2.6)));
    cart.vy = lerp(cart.vy, iv.y * top, Math.min(1, dt * (iv.x || iv.y ? 1.7 : 2.6)));
    cart.x += cart.vx * dt; cart.y += cart.vy * dt;
    collide(cart, 42);
    const sp = Math.hypot(cart.vx, cart.vy);
    if (sp > 24) cart.a = angleLerp(cart.a, Math.atan2(cart.vy, cart.vx), Math.min(1, dt * 4.2));
    cart.wheel += sp * dt / 25;
    player.x = cart.x + Math.cos(cart.a) * 48; player.y = cart.y + Math.sin(cart.a) * 48;
    player.vx = cart.vx; player.vy = cart.vy; player.a = cart.a; player.face = Math.cos(cart.a) < 0 ? -1 : 1;
    if (sp > 120 && Math.random() < dt * 22)
      particles.push({ x: cart.x - Math.cos(cart.a) * 58, y: cart.y - Math.sin(cart.a) * 58 + 18, vx: -cart.vx * 0.25, vy: -18, life: 0.8, max: 0.8, color: "#d9c49a", r: 6, grav: -14 });
    setWind(sp / 455);
  } else {
    const top = hurry ? 262 : 182;
    player.vx = lerp(player.vx, iv.x * top, Math.min(1, dt * 9));
    player.vy = lerp(player.vy, iv.y * top, Math.min(1, dt * 9));
    player.x += player.vx * dt; player.y += player.vy * dt;
    collide(player, 16);
    const sp = Math.hypot(player.vx, player.vy);
    if (sp > 16) { player.a = Math.atan2(player.vy, player.vx); player.face = player.vx < -8 ? -1 : player.vx > 8 ? 1 : player.face; }
    stepTimer -= dt * sp;
    if (sp > 60 && stepTimer <= 0) { playStep(); stepTimer = 95; }
    setWind(0.12);
  }
  if (!trail.length || distance(player.x, player.y, trail[0].x, trail[0].y) > 7) {
    trail.unshift({ x: player.x, y: player.y });
    if (trail.length > 260) trail.pop();
  }
  updateHerd(herd, trail, dt, callTimer > 0);
  const events = [];
  updateQuest(state, player, dt, events);
  for (const e of events) {
    const n = e.type === "bellwave" ? 70 : 22;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * (e.type === "bellwave" ? 260 : 120);
      particles.push({ x: e.x, y: e.y - 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 1.1 + Math.random() * 0.8, max: 1.9, color: e.color, r: 3.6, grav: 70 });
    }
  }
  if (waypoint && distance(player.x, player.y, waypoint.x, waypoint.y) < 46) waypoint = null;
  if (state.won) { fireworkTimer -= dt; if (fireworkTimer <= 0) { spawnFirework(); fireworkTimer = 0.55; } }
  const lookX = player.x + player.vx * 0.32, lookY = player.y + player.vy * 0.32;
  cam.x = clamp(lerp(cam.x, lookX - VIEW.w / 2, Math.min(1, dt * 3.4)), 0, WORLD.w - VIEW.w);
  cam.y = clamp(lerp(cam.y, lookY - VIEW.h / 2, Math.min(1, dt * 3.4)), 0, WORLD.h - VIEW.h);
}

function drawRouteInWorld() {
  ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(255,243,207,.9)"; ctx.lineWidth = 7; ctx.setLineDash([3, 26]); ctx.lineDashOffset = -time * 26;
  ctx.beginPath(); MIGRATION_ROUTE.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.setLineDash([]); ctx.strokeStyle = "rgba(228,87,46,.85)"; ctx.lineWidth = 4;
  ctx.beginPath();
  MIGRATION_ROUTE.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else if (i <= state.bellIndex + 1) ctx.lineTo(x, y); });
  ctx.stroke(); ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  ctx.save(); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  ctx.drawImage(terrain, 0, 0);
  drawRouteInWorld();
  // cloud shadows drifting over the steppe
  for (const c of clouds) {
    ctx.fillStyle = "rgba(40,60,50,.13)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.42, 0.2, 0, 7); ctx.fill();
  }
  drawAllMountains(ctx, time, cam);
  drawAllCamps(ctx, time, cam);
  drawAllWells(ctx, time, cam);
  drawStandingStones(ctx, time);
  drawRouteSignposts(ctx, cam);
  drawWinterGate(ctx, time, state.won);
  for (const g of state.grass) if (g.x > cam.x - 80 && g.x < cam.x + VIEW.w + 80 && g.y > cam.y - 80 && g.y < cam.y + VIEW.h + 80) drawMoonGrass(ctx, g, time);
  // y-sorted living layer
  const layer = [];
  const inView = (x, y, m = 130) => x > cam.x - m && x < cam.x + VIEW.w + m && y > cam.y - m && y < cam.y + VIEW.h + m;
  for (const t of decor.trees) if (inView(t.x, t.y)) layer.push({ y: t.y, f: () => drawTree(ctx, t, time) });
  for (const t of decor.pines) if (inView(t.x, t.y)) layer.push({ y: t.y, f: () => drawPine(ctx, t, time) });
  for (const r of decor.rocks) if (inView(r.x, r.y)) layer.push({ y: r.y, f: () => drawRock(ctx, r) });
  for (const b of decor.bushes) if (inView(b.x, b.y)) layer.push({ y: b.y, f: () => drawBush(ctx, b, time) });
  for (const n of npcs) if (inView(n.x, n.y, 260)) layer.push({ y: n.y, f: () => drawNpc(ctx, distance(n.x, n.y, player.x, player.y) < 170 ? n : { ...n, line: "" }, time) });
  for (const d of state.devils) if (inView(d.x, d.y, 220)) layer.push({ y: d.y, f: () => drawDustDevil(ctx, d, time) });
  for (const m of herd) layer.push({ y: m.y, f: () => drawMossback(ctx, m, time) });
  layer.push({ y: cart.y + 10, f: () => drawCart(ctx, cart, time, player.inCart) });
  if (!player.inCart) layer.push({ y: player.y + 12, f: () => drawShepherd(ctx, player, time) });
  else layer.push({ y: cart.y + 26, f: () => drawShepherd(ctx, { ...player, x: cart.x + Math.cos(cart.a) * 48, y: cart.y + Math.sin(cart.a) * 48 - 16, vx: 0, vy: 0 }, time) });
  layer.sort((a, b) => a.y - b.y).forEach(o => o.f());
  drawAllBells(ctx, state, time, cam);
  if (waypoint) {
    const bob = Math.sin(time * 4) * 5;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(waypoint.x, waypoint.y, 30, 11, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.moveTo(waypoint.x, waypoint.y - 14 + bob); ctx.lineTo(waypoint.x - 11, waypoint.y - 40 + bob); ctx.lineTo(waypoint.x + 11, waypoint.y - 40 + bob); ctx.closePath(); ctx.fill();
  }
  if (callTimer > 0) {
    ctx.strokeStyle = `rgba(255,217,122,${callTimer / 4 * 0.8})`; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(player.x, player.y - 30, (4 - callTimer) * 130 + 30, 0, 7); ctx.stroke();
  }
  for (const p of particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.restore();
  }
  // birds crossing the horizon light
  ctx.strokeStyle = "rgba(40,50,45,.8)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  for (const b of birds) {
    if (!inView(b.x, b.y, 60)) continue;
    const flap = Math.sin(time * 7 + b.phase) * 6 * b.s;
    ctx.beginPath();
    ctx.moveTo(b.x - 13 * b.s, b.y - flap); ctx.quadraticCurveTo(b.x, b.y + 4, b.x + 2, b.y);
    ctx.quadraticCurveTo(b.x + 6, b.y + 4, b.x + 15 * b.s, b.y - flap); ctx.stroke();
  }
  ctx.restore();
  // dawn-to-dusk season light + vignette
  const frac = clamp(state.seasonLeft / 540, 0, 1);
  const warm = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  warm.addColorStop(0, `rgba(255,170,90,${0.05 + (1 - frac) * 0.13})`);
  warm.addColorStop(1, `rgba(50,40,90,${(1 - frac) * 0.16})`);
  ctx.fillStyle = warm; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const vig = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(18,28,20,.34)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawHud(ctx, state, player, herd, time);
  drawMinimap(ctx, state, player, herd, time, mapOpen);
  if (!started) drawStartCard(ctx, time);
  else if (paused) drawPauseCard(ctx);
  else if ((state.won || state.lost) && shot !== "win") drawEndCard(ctx, state, time);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}

function begin() { initAudio(); if (!started) started = true; }
function toggleCart() {
  if (player.inCart) {
    player.inCart = false;
    player.x = cart.x + Math.cos(cart.a + Math.PI / 2) * 62;
    player.y = cart.y + Math.sin(cart.a + Math.PI / 2) * 62;
    collide(player, 16); playCart(); say(state, "On foot again. The herd keeps your trail.", 2.4);
  } else if (distance(player.x, player.y, cart.x, cart.y) < 105) {
    player.inCart = true; playCart();
    say(state, "Aboard the steppe cart — WASD drives, SHIFT gallops the wind.", 3);
  } else say(state, "Your cart is too far. Follow the route back to it.", 2.6);
}

window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k === " " ? "space" : k);
  if (k === "enter") begin();
  if (!started) return;
  if (k === "r") { const was = started; resetGame(); started = was; begin(); }
  if (k === "p") paused = !paused;
  if (k === "m") mapOpen = !mapOpen;
  if (paused || mapOpen) return;
  if (k === "f") toggleCart();
  if (k === "e") {
    const bell = currentBell(state);
    const events = [];
    const before = state.bellsRung;
    tryRingBell(state, player, herdNearCount(herd, bell.x, bell.y), events);
    if (state.bellsRung > before) {
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 250;
        particles.push({ x: bell.x, y: bell.y - 60, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 1.6, max: 1.6, color: "#ffd97a", r: 3.8, grav: 70 });
      }
      if (state.won) for (let i = 0; i < 40; i++) spawnFirework();
    }
  }
  if (k === " " || k === "space") { callTimer = 4; playCall(); say(state, "You call — the mossbacks hurry to your trail.", 2.2); }
});
window.addEventListener("keyup", e => keys.delete(e.key.toLowerCase() === " " ? "space" : e.key.toLowerCase()));
canvas.addEventListener("pointermove", e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) / r.width * VIEW.w;
  mouse.y = (e.clientY - r.top) / r.height * VIEW.h;
});
canvas.addEventListener("pointerdown", e => {
  begin();
  if (state.won || state.lost) { resetGame(); started = true; return; }
  const r = canvas.getBoundingClientRect();
  const sx = (e.clientX - r.left) / r.width * VIEW.w, sy = (e.clientY - r.top) / r.height * VIEW.h;
  waypoint = { x: clamp(cam.x + sx, 40, WORLD.w - 40), y: clamp(cam.y + sy, 40, WORLD.h - 40) };
  playWaypoint();
  say(state, "Waypoint set — the gold route still leads to the bell.", 2.2);
});

resetGame();
stageShot(shot);
window.__shepherd = { get state() { return state; }, get player() { return player; }, get cart() { return cart; }, get herd() { return herd; }, resetGame, stageShot };
requestAnimationFrame(frame);
