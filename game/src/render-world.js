// render-world.js — walking mountains, villages, camps, herd, shepherd and cart
import { WALKING_MOUNTAINS, CAMPS, SEASON_BELLS, WELLS, mountainPosition, seededRandom } from "./world-data.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function shadow(ctx, x, y, rx, ry, alpha = 0.22) {
  ctx.save(); ctx.fillStyle = `rgba(30,40,25,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.restore();
}
function label(ctx, text, x, y, size = 17, color = "#fff7dd") {
  ctx.save(); ctx.font = `700 ${size}px Georgia, serif`; ctx.textAlign = "center";
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(35,45,30,.75)";
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}

export function drawWalkingMountain(ctx, m, time, cam) {
  const p = mountainPosition(m, time);
  if (p.x + m.r * 1.5 < cam.x || p.x - m.r * 1.5 > cam.x + 1400 || p.y + m.r < cam.y || p.y - m.r > cam.y + 840) return;
  const step = Math.sin(time * 0.55 + m.phase);
  shadow(ctx, p.x + 26, p.y + m.r * 0.52, m.r * 1.12, m.r * 0.34, 0.3);
  // four pillar legs, lifting in a slow migrating stride
  for (const [lx, ly, ph] of [[-0.72, 0.34, 0], [0.72, 0.34, Math.PI], [-0.6, 0.58, Math.PI], [0.6, 0.58, 0]]) {
    const lift = Math.max(0, Math.sin(time * 0.55 + m.phase + ph)) * 14;
    const fx = p.x + lx * m.r, fy = p.y + ly * m.r - lift;
    ctx.fillStyle = "#6d7a58";
    roundRect(ctx, fx - m.r * 0.11, fy - m.r * 0.3, m.r * 0.22, m.r * 0.42, m.r * 0.08); ctx.fill();
    ctx.fillStyle = "#59664a";
    ctx.beginPath(); ctx.ellipse(fx, fy + m.r * 0.13, m.r * 0.15, m.r * 0.07, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(240,235,205,.85)";
    for (let t = -1; t <= 1; t++) { ctx.beginPath(); ctx.ellipse(fx + t * m.r * 0.08, fy + m.r * 0.19, m.r * 0.028, m.r * 0.045, 0, 0, 7); ctx.fill(); }
  }
  // tail
  ctx.strokeStyle = "#66754f"; ctx.lineWidth = m.r * 0.09; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - m.r * 0.95, p.y + m.r * 0.18);
  ctx.quadraticCurveTo(p.x - m.r * 1.22, p.y + m.r * 0.3 + step * 8, p.x - m.r * 1.3, p.y + m.r * 0.48); ctx.stroke();
  // shell mountain: layered dome with scute plates
  const dome = ctx.createRadialGradient(p.x - m.r * 0.3, p.y - m.r * 0.55, m.r * 0.15, p.x, p.y, m.r * 1.12);
  dome.addColorStop(0, "#a9ba7d"); dome.addColorStop(0.55, m.shell); dome.addColorStop(1, "#4f6440");
  ctx.fillStyle = dome;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, m.r * 1.08, m.r * 0.82, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(52,72,42,.55)"; ctx.lineWidth = 4;
  for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(p.x, p.y - m.r * 0.04, m.r * 1.08 * i / 4.6, m.r * 0.82 * i / 4.6, 0, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * m.r * 0.2, p.y - m.r * 0.04 + Math.sin(a) * m.r * 0.15);
    ctx.lineTo(p.x + Math.cos(a) * m.r * 1.04, p.y + Math.sin(a) * m.r * 0.79); ctx.stroke();
  }
  // grass, pines and a stream on the shell
  const rnd = seededRandom(m.r * 10 | 0);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.88;
    const x = p.x + Math.cos(a) * m.r * rr, y = p.y + Math.sin(a) * m.r * 0.74 * rr - m.r * 0.03;
    ctx.fillStyle = rnd() > 0.6 ? "#4d7a45" : "#7fa35c";
    ctx.beginPath(); ctx.arc(x, y, 7 + rnd() * 15, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = "rgba(120,190,205,.8)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - m.r * 0.45, p.y - m.r * 0.42);
  ctx.quadraticCurveTo(p.x - m.r * 0.1, p.y - m.r * 0.1, p.x + m.r * 0.34, p.y + m.r * 0.34); ctx.stroke();
  // the village that rides the shell: yurts, roofs, banners, chimney smoke
  const vrnd = seededRandom(m.houses * 331 + 17);
  for (let i = 0; i < m.houses; i++) {
    const a = vrnd() * Math.PI * 2, rr = 0.18 + vrnd() * 0.58;
    const hx = p.x + Math.cos(a) * m.r * rr, hy = p.y - m.r * 0.08 + Math.sin(a) * m.r * 0.6 * rr;
    drawYurt(ctx, hx, hy, 0.62 + vrnd() * 0.4, ["#c8553d", "#d9a441", "#4f7f8f", "#8a5fa0"][i % 4]);
    if (i % 3 === 0) {
      ctx.fillStyle = "rgba(255,255,255,.5)";
      for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.arc(hx + 8 + s * 7 + Math.sin(time + s) * 3, hy - 34 - s * 13, 6 + s * 4, 0, 7); ctx.fill(); }
    }
  }
  // prayer banners strung across the summit
  const bx = p.x - m.r * 0.52, by = p.y - m.r * 0.52, cx2 = p.x + m.r * 0.55, cy2 = p.y - m.r * 0.38;
  ctx.strokeStyle = "rgba(70,50,30,.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(p.x, p.y - m.r * 0.34, cx2, cy2); ctx.stroke();
  const flagCols = ["#e4572e", "#f2c14e", "#4f9d8f", "#e86a92", "#5b8dd9"];
  for (let i = 0; i < 13; i++) {
    const t = i / 12, fx = bx + (cx2 - bx) * t, fy = by + (cy2 - by) * t + Math.sin(t * Math.PI) * m.r * 0.1;
    ctx.fillStyle = flagCols[i % 5];
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 17, fy + 3 + Math.sin(time * 3 + i) * 2); ctx.lineTo(fx + 3, fy + 17); ctx.closePath(); ctx.fill();
  }
  // ancient head, turned toward the migration
  const hx = p.x + m.r * 1.12, hy = p.y + m.r * 0.12 + Math.sin(time * 0.4 + m.phase) * 6;
  ctx.strokeStyle = "#75855c"; ctx.lineWidth = m.r * 0.2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x + m.r * 0.85, p.y + m.r * 0.16); ctx.quadraticCurveTo(p.x + m.r * 1.05, hy, hx, hy); ctx.stroke();
  ctx.fillStyle = "#82936a"; ctx.beginPath(); ctx.ellipse(hx + m.r * 0.1, hy, m.r * 0.2, m.r * 0.15, 0.15, 0, 7); ctx.fill();
  ctx.fillStyle = "#2e3a28"; ctx.beginPath(); ctx.arc(hx + m.r * 0.16, hy - m.r * 0.05, Math.max(4, m.r * 0.022), 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx + m.r * 0.17, hy - m.r * 0.06, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(46,58,40,.7)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hx + m.r * 0.2, hy + m.r * 0.06, m.r * 0.07, 0.2, 1.7); ctx.stroke();
  label(ctx, m.name, p.x, p.y + m.r * 0.66, m.r > 300 ? 26 : 19, "#fff3cf");
}

export function drawYurt(ctx, x, y, s = 1, roof = "#c8553d") {
  shadow(ctx, x + 5, y + 16 * s, 34 * s, 11 * s, 0.25);
  ctx.fillStyle = "#f0e4c8"; ctx.beginPath(); ctx.ellipse(x, y, 32 * s, 24 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = roof; ctx.beginPath(); ctx.ellipse(x, y - 8 * s, 30 * s, 19 * s, 0, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 8 * s); ctx.lineTo(x, y - 40 * s); ctx.lineTo(x + 30 * s, y - 8 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a4a2b"; roundRect(ctx, x - 7 * s, y - 2 * s, 14 * s, 20 * s, 5 * s); ctx.fill();
  ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(x, y - 40 * s, 4.5 * s, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(122,74,43,.6)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 31 * s, 21 * s, 0, 0.15, Math.PI - 0.15); ctx.stroke();
}

export function drawTree(ctx, t, time) {
  shadow(ctx, t.x + 8, t.y + 12, 30 * t.s, 10 * t.s);
  ctx.fillStyle = "#6e4c2c"; ctx.fillRect(t.x - 4 * t.s, t.y - 6 * t.s, 8 * t.s, 20 * t.s);
  const sway = Math.sin(time * 1.1 + t.x * 0.02) * 2;
  const cols = t.hue > 0.66 ? ["#7fae4e", "#9cc25e", "#c2d06a"] : t.hue > 0.33 ? ["#4d7a45", "#639153", "#83ad63"] : ["#3f6d4a", "#54845a", "#74a06e"];
  cols.forEach((col, i) => {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.arc(t.x + sway * i * 0.4 + (i - 1) * 13 * t.s, t.y - (24 + i * 12) * t.s, (27 - i * 5) * t.s, 0, 7); ctx.fill();
  });
}
export function drawPine(ctx, t, time) {
  shadow(ctx, t.x + 7, t.y + 11, 24 * t.s, 9 * t.s);
  ctx.fillStyle = "#5d4028"; ctx.fillRect(t.x - 3.5 * t.s, t.y - 4 * t.s, 7 * t.s, 17 * t.s);
  const sway = Math.sin(time + t.y * 0.03) * 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = ["#2f5d43", "#3a6e4e", "#47825c"][i];
    const w = (30 - i * 7) * t.s, y = t.y - (10 + i * 20) * t.s;
    ctx.beginPath(); ctx.moveTo(t.x - w + sway * i * 0.3, y); ctx.lineTo(t.x + sway, y - 34 * t.s); ctx.lineTo(t.x + w + sway * i * 0.3, y); ctx.closePath(); ctx.fill();
    if (t.snow) { ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.moveTo(t.x - w * 0.45, y - 17 * t.s); ctx.lineTo(t.x + sway, y - 34 * t.s); ctx.lineTo(t.x + w * 0.45, y - 17 * t.s); ctx.closePath(); ctx.fill(); }
  }
}
export function drawRock(ctx, r) {
  shadow(ctx, r.x + 6, r.y + 9, 26 * r.s, 9 * r.s);
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a);
  ctx.fillStyle = "#9a7a63"; ctx.beginPath();
  ctx.moveTo(-26 * r.s, 10 * r.s); ctx.lineTo(-14 * r.s, -18 * r.s); ctx.lineTo(8 * r.s, -26 * r.s);
  ctx.lineTo(26 * r.s, -4 * r.s); ctx.lineTo(18 * r.s, 12 * r.s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#b58f6f"; ctx.beginPath();
  ctx.moveTo(-14 * r.s, -18 * r.s); ctx.lineTo(8 * r.s, -26 * r.s); ctx.lineTo(10 * r.s, 2 * r.s); ctx.lineTo(-6 * r.s, 6 * r.s); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawBush(ctx, b, time) {
  ctx.fillStyle = "#5d8a4c";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(b.x + (i - 1.5) * 11 * b.s, b.y - 8 * b.s + Math.sin(time * 2 + i + b.x) * 1.2, 13 * b.s, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#e86a92";
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(b.x + Math.sin(i * 2.4 + b.x) * 20 * b.s, b.y - 12 * b.s + Math.cos(i * 1.7) * 7 * b.s, 2.6, 0, 7); ctx.fill(); }
}

export function drawCamp(ctx, camp, time) {
  const rnd = seededRandom(camp.x + camp.y);
  for (let i = 0; i < camp.yurts; i++) {
    const a = (i / camp.yurts) * Math.PI * 2 + rnd();
    drawYurt(ctx, camp.x + Math.cos(a) * (70 + rnd() * 55), camp.y + Math.sin(a) * (48 + rnd() * 40), 0.95 + rnd() * 0.35,
      ["#c8553d", "#d9a441", "#4f7f8f", "#7d9b4a"][i % 4]);
  }
  // campfire + fence arc
  ctx.fillStyle = "#6e4c2c";
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 1.5 + 2.4; ctx.fillRect(camp.x + Math.cos(a) * 150 - 3, camp.y + Math.sin(a) * 96 - 14, 6, 26); }
  const fl = 1 + Math.sin(time * 9 + camp.x) * 0.18;
  ctx.fillStyle = "#e4572e"; ctx.beginPath(); ctx.ellipse(camp.x, camp.y, 15 * fl, 20 * fl, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.ellipse(camp.x, camp.y + 3, 8 * fl, 12 * fl, 0, 0, 7); ctx.fill();
  label(ctx, camp.name, camp.x, camp.y - 118, 16, "#fff7dd");
}

export function drawSeasonBell(ctx, bell, index, state, time) {
  const { x, y } = bell; const lit = state.lit[index]; const active = state.bellIndex === index && !state.won;
  shadow(ctx, x + 8, y + 34, 62, 15, 0.28);
  if (active) {
    const pulse = 0.5 + Math.sin(time * 3) * 0.18;
    ctx.save(); ctx.globalAlpha = pulse;
    const beam = ctx.createLinearGradient(x, y - 340, x, y);
    beam.addColorStop(0, "rgba(255,217,122,0)"); beam.addColorStop(1, "rgba(255,217,122,.75)");
    ctx.fillStyle = beam; ctx.beginPath();
    ctx.moveTo(x - 13, y - 40); ctx.lineTo(x + 13, y - 40); ctx.lineTo(x + 52, y - 350); ctx.lineTo(x - 52, y - 350); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#ffd97a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y + 26, 86 + Math.sin(time * 3) * 9, 26, 0, 0, 7); ctx.stroke();
    ctx.restore();
  }
  // twin stone pillars + lintel
  for (const sx of [-46, 46]) {
    ctx.fillStyle = "#8d8574"; roundRect(ctx, x + sx - 15, y - 96, 30, 128, 7); ctx.fill();
    ctx.fillStyle = "#a49a84"; roundRect(ctx, x + sx - 15, y - 96, 13, 128, 7); ctx.fill();
    ctx.fillStyle = lit ? "#ffd97a" : "#6e675a"; ctx.beginPath(); ctx.arc(x + sx, y - 62, 6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#7a7263"; roundRect(ctx, x - 72, y - 118, 144, 26, 8); ctx.fill();
  ctx.fillStyle = "#948b76"; roundRect(ctx, x - 72, y - 118, 144, 10, 8); ctx.fill();
  // the great bell, swinging when lit or active
  const swing = Math.sin(time * (lit ? 1.6 : 0.7) + index) * (lit ? 0.16 : 0.05);
  ctx.save(); ctx.translate(x, y - 92); ctx.rotate(swing);
  ctx.strokeStyle = "#5d4a30"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 16); ctx.stroke();
  const bg = ctx.createLinearGradient(-30, 14, 30, 70);
  bg.addColorStop(0, "#f2d492"); bg.addColorStop(0.5, lit ? "#e8a83e" : "#c99a4a"); bg.addColorStop(1, "#9a6c28");
  ctx.fillStyle = bg; ctx.beginPath();
  ctx.moveTo(-12, 16); ctx.quadraticCurveTo(-30, 34, -34, 62); ctx.lineTo(34, 62);
  ctx.quadraticCurveTo(30, 34, 12, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a551f"; ctx.fillRect(-36, 60, 72, 8);
  ctx.beginPath(); ctx.arc(0, 76, 8, 0, 7); ctx.fill();
  ctx.restore();
  // offering stones + banners
  ctx.fillStyle = "#a49a84";
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(x - 66 + i * 22, y + 40, 10, 6, 0, 0, 7); ctx.fill(); }
  label(ctx, bell.name, x, y - 138, 19, active ? "#ffe9a8" : "#fff7dd");
  if (lit) label(ctx, "✓ rung", x, y + 68, 16, "#ffe9a8");
}

export function drawWell(ctx, w, time) {
  shadow(ctx, w.x + 4, w.y + 16, 34, 10);
  ctx.fillStyle = "#8d8574"; ctx.beginPath(); ctx.ellipse(w.x, w.y, 32, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#4f8fa8"; ctx.beginPath(); ctx.ellipse(w.x, w.y - 3, 24, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.fillRect(w.x - 14 + Math.sin(time * 2 + w.x) * 4, w.y - 6, 16, 3);
  ctx.strokeStyle = "#6e4c2c"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(w.x - 30, w.y + 6); ctx.lineTo(w.x - 30, w.y - 44); ctx.moveTo(w.x + 30, w.y + 6); ctx.lineTo(w.x + 30, w.y - 44); ctx.moveTo(w.x - 34, w.y - 44); ctx.lineTo(w.x + 34, w.y - 44); ctx.stroke();
  label(ctx, w.name, w.x, w.y - 56, 14, "#dff2f5");
}

export function drawMoonGrass(ctx, g, time) {
  if (g.taken) return;
  const sway = Math.sin(time * 2.2 + g.sway) * 4;
  ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(time * 3 + g.sway) * 0.12;
  ctx.fillStyle = "#e8ffb0"; ctx.beginPath(); ctx.arc(g.x, g.y - 12, 30, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = "#bfe38a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(g.x + i * 6, g.y + 8);
    ctx.quadraticCurveTo(g.x + i * 8 + sway, g.y - 16, g.x + i * 11 + sway * 1.6, g.y - 34 - Math.abs(i) * -3); ctx.stroke();
  }
  ctx.fillStyle = "#fff6c8";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(g.x + Math.sin(time * 2 + i * 1.7 + g.sway) * 18, g.y - 22 - i * 7, 3.2, 0, 7); ctx.fill(); }
}

export function drawDustDevil(ctx, d, time) {
  shadow(ctx, d.x, d.y + 12, d.r, d.r * 0.3, 0.18);
  for (let i = 0; i < 6; i++) {
    const t = i / 5, w = d.r * (1 - t * 0.55);
    ctx.save(); ctx.globalAlpha = 0.34 - t * 0.1; ctx.fillStyle = "#d9b878";
    ctx.beginPath(); ctx.ellipse(d.x + Math.sin(time * 7 + i * 1.4) * 12 * t, d.y - i * 26, w, w * 0.34, Math.sin(time * 5 + i) * 0.3, 0, 7); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = "#a97c46";
  for (let i = 0; i < 8; i++) {
    const a = time * 6 + i * 0.8;
    ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * d.r * 0.8, d.y - 14 - (i % 4) * 26, 3, 0, 7); ctx.fill();
  }
}

export function drawMossback(ctx, m, time) {
  const moving = Math.hypot(m.vx, m.vy) > 18;
  const bob = moving ? Math.abs(Math.sin(time * 7 + m.phase)) * 4 : Math.sin(time * 1.6 + m.phase) * 1.2;
  shadow(ctx, m.x + 4, m.y + 15 * m.s, 30 * m.s, 10 * m.s);
  ctx.save(); ctx.translate(m.x, m.y - bob); ctx.scale(Math.cos(m.a) < 0 ? -1 : 1, 1);
  ctx.fillStyle = "#5d4a38";
  for (const lx of [-16, 14]) ctx.fillRect(lx * m.s - 4, 6 * m.s, 8, 15 * m.s);
  ctx.fillStyle = "#e9dfc6"; ctx.beginPath(); ctx.ellipse(0, -8 * m.s, 32 * m.s, 23 * m.s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#d8c9a8";
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc((-24 + i * 8) * m.s, (-20 + (i % 2) * 9) * m.s, 11 * m.s, 0, 7); ctx.fill(); }
  // mossy back garden: the herd carries the steppe with it
  ctx.fillStyle = "#6d9a52"; ctx.beginPath(); ctx.ellipse(-4 * m.s, -27 * m.s, 20 * m.s, 9 * m.s, -0.08, 0, 7); ctx.fill();
  ctx.fillStyle = "#e86a92"; ctx.beginPath(); ctx.arc(4 * m.s, -32 * m.s, 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(-13 * m.s, -30 * m.s, 3, 0, 7); ctx.fill();
  const headY = m.graze > 1.2 ? 8 * m.s : -12 * m.s;
  ctx.fillStyle = "#8a6f52"; ctx.beginPath(); ctx.ellipse(34 * m.s, headY, 13 * m.s, 10 * m.s, 0.3, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e9dfc6"; ctx.lineWidth = 4 * m.s;
  ctx.beginPath(); ctx.arc(28 * m.s, headY - 10 * m.s, 8 * m.s, 2.6, 5.6); ctx.stroke();
  ctx.fillStyle = "#2e2a24"; ctx.beginPath(); ctx.arc(38 * m.s, headY - 3 * m.s, 2.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawCart(ctx, cart, time, occupied) {
  shadow(ctx, cart.x + 8, cart.y + 26, 72, 18, 0.3);
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.a);
  const speed = Math.hypot(cart.vx, cart.vy);
  // big spoked wheels
  for (const wy of [-34, 34]) {
    ctx.save(); ctx.translate(-6, wy);
    ctx.strokeStyle = "#6e4c2c"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, 7); ctx.stroke();
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) { const a = cart.wheel + i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); ctx.stroke(); }
    ctx.fillStyle = "#d9a441"; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill();
    ctx.restore();
  }
  // yurt wagon body with painted sun
  ctx.fillStyle = "#a67a48"; roundRect(ctx, -58, -34, 116, 68, 14); ctx.fill();
  ctx.fillStyle = "#f0e4c8"; ctx.beginPath(); ctx.ellipse(-8, 0, 52, 31, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#c8553d"; ctx.beginPath(); ctx.ellipse(-8, -4, 50, 28, 0, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(-8, -6, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(-8 + Math.cos(a) * 16, -6 + Math.sin(a) * 16); ctx.lineTo(-8 + Math.cos(a) * 23, -6 + Math.sin(a) * 23); ctx.stroke(); }
  // bench, lanterns, banner mast
  ctx.fillStyle = "#7a4a2b"; roundRect(ctx, 42, -24, 22, 48, 7); ctx.fill();
  ctx.strokeStyle = "#6e4c2c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(-48, -64); ctx.stroke();
  ctx.fillStyle = "#4f9d8f";
  ctx.beginPath(); ctx.moveTo(-48, -64); ctx.lineTo(-48 - 34 - speed * 0.05, -56 + Math.sin(time * 6) * 3); ctx.lineTo(-48, -46); ctx.closePath(); ctx.fill();
  for (const ly of [-38, 38]) {
    ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(56, ly, 7 + Math.sin(time * 5 + ly) * 1.2, 0, 7); ctx.fill();
    ctx.strokeStyle = "#7a551f"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
  if (!occupied) label(ctx, "Steppe Cart — F to ride", cart.x, cart.y - 74, 16, "#ffe9a8");
}

export function drawShepherd(ctx, p, time) {
  const moving = Math.hypot(p.vx, p.vy) > 14;
  const bob = moving ? Math.abs(Math.sin(time * 9)) * 4.5 : Math.sin(time * 2) * 1.2;
  shadow(ctx, p.x + 4, p.y + 24, 24, 8, 0.3);
  ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 23, 27, 9.5, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(228,87,46,.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 23, 33, 12, 0, 0, 7); ctx.stroke();
  ctx.save(); ctx.translate(p.x, p.y - bob); ctx.scale(p.face < 0 ? -1 : 1, 1);
  // legs in stride
  ctx.strokeStyle = "#4a3a5c"; ctx.lineWidth = 9; ctx.lineCap = "round";
  const stride = moving ? Math.sin(time * 9) * 13 : 4;
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(stride, 24); ctx.moveTo(0, 4); ctx.lineTo(-stride, 24); ctx.stroke();
  // teal deel robe with orange sash
  const robe = ctx.createLinearGradient(0, -38, 0, 14);
  robe.addColorStop(0, "#2e7f86"); robe.addColorStop(1, "#1f5a66");
  ctx.fillStyle = robe; ctx.beginPath();
  ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-17, -22, -8, -34); ctx.lineTo(10, -34);
  ctx.quadraticCurveTo(18, -18, 15, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e4572e"; ctx.fillRect(-14, -8, 29, 8);
  ctx.fillStyle = "#f2c14e"; ctx.fillRect(-14, -8, 29, 2.5);
  // arm + tall shepherd staff with bell
  ctx.strokeStyle = "#2e7f86"; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(8, -26); ctx.lineTo(24, -10 + (moving ? Math.sin(time * 9) * 3 : 0)); ctx.stroke();
  ctx.strokeStyle = "#7a4a2b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(27, 22); ctx.lineTo(27, -58); ctx.stroke();
  ctx.beginPath(); ctx.arc(20, -58, 9, Math.PI * 0.9, Math.PI * 2.15); ctx.stroke();
  ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(27, -44 + Math.sin(time * 4) * 2, 5.5, 0, 7); ctx.fill();
  // head, fur hat, scarf
  ctx.fillStyle = "#e8b48c"; ctx.beginPath(); ctx.arc(1, -44, 12.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#c8553d"; ctx.beginPath(); ctx.ellipse(1, -53, 15, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillRect(-14, -54, 30, 6);
  ctx.fillStyle = "#f2c14e"; ctx.beginPath(); ctx.arc(1, -62, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#e86a92"; ctx.beginPath(); ctx.ellipse(-4, -33, 11, 5.5, 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = "#2e2a24"; ctx.beginPath(); ctx.arc(6, -44, 2.1, 0, 7); ctx.fill();
  ctx.restore();
  label(ctx, "You — the Shepherd", p.x, p.y - 86, 15, "#ffffff");
}

export function drawNpc(ctx, npc, time) {
  const bob = Math.sin(time * 2 + npc.phase) * 1.5;
  shadow(ctx, npc.x + 3, npc.y + 18, 17, 6, 0.25);
  ctx.save(); ctx.translate(npc.x, npc.y - bob);
  ctx.fillStyle = npc.color; ctx.beginPath();
  ctx.moveTo(-11, 14); ctx.quadraticCurveTo(-13, -16, -6, -26); ctx.lineTo(8, -26);
  ctx.quadraticCurveTo(14, -12, 12, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8b48c"; ctx.beginPath(); ctx.arc(1, -34, 10, 0, 7); ctx.fill();
  ctx.fillStyle = "#5d4a38"; ctx.beginPath(); ctx.ellipse(1, -41, 12, 7, 0, Math.PI, 0); ctx.fill();
  ctx.restore();
  if (npc.line) {
    ctx.save(); ctx.font = "600 14.5px Georgia, serif";
    const w = ctx.measureText(npc.line).width + 22;
    ctx.fillStyle = "rgba(255,250,232,.94)"; roundRect(ctx, npc.x - w / 2, npc.y - 86, w, 30, 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(npc.x - 6, npc.y - 56); ctx.lineTo(npc.x + 6, npc.y - 56); ctx.lineTo(npc.x, npc.y - 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#3a4632"; ctx.textAlign = "center"; ctx.fillText(npc.line, npc.x, npc.y - 66);
    ctx.restore();
  }
}

export function drawStandingStones(ctx, time) {
  const rnd = seededRandom(5150);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, x = 2780 + Math.cos(a) * 150, y = 1140 + Math.sin(a) * 105;
    const h = 62 + rnd() * 46;
    shadow(ctx, x + 6, y + 12, 24, 8);
    ctx.fillStyle = "#8d8574"; roundRect(ctx, x - 16, y - h, 32, h + 12, 9); ctx.fill();
    ctx.fillStyle = "#a49a84"; roundRect(ctx, x - 16, y - h, 13, h + 12, 9); ctx.fill();
    ctx.fillStyle = "rgba(255,217,122,.85)"; ctx.beginPath(); ctx.arc(x, y - h + 22, 4.5, 0, 7); ctx.fill();
  }
}

export function drawWinterGate(ctx, time, won) {
  const x = 3020, y = 520;
  for (const sx of [-120, 120]) {
    ctx.fillStyle = "#7d7466"; roundRect(ctx, x + sx - 24, y - 190, 48, 220, 10); ctx.fill();
    ctx.fillStyle = "#eef4f2"; roundRect(ctx, x + sx - 28, y - 202, 56, 24, 10); ctx.fill();
  }
  ctx.fillStyle = "#8a5a3b"; roundRect(ctx, x - 150, y - 216, 300, 34, 12); ctx.fill();
  ctx.fillStyle = "#eef4f2"; roundRect(ctx, x - 150, y - 226, 300, 18, 9); ctx.fill();
  const cols = ["#e4572e", "#f2c14e", "#4f9d8f", "#e86a92", "#5b8dd9"];
  for (let i = 0; i < 15; i++) {
    const t = i / 14, fx = x - 140 + t * 280, fy = y - 182 + Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = cols[i % 5];
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 18, fy + 3 + Math.sin(time * 3 + i) * 2.5); ctx.lineTo(fx + 4, fy + 20); ctx.closePath(); ctx.fill();
  }
  if (won) label(ctx, "WINTER GATE — HOME", x, y - 248, 26, "#ffffff");
}

export function drawRouteSignposts(ctx, cam) {
  const posts = [
    { x: 700, y: 1560, text: "River Ford →" }, { x: 1210, y: 1210, text: "Pine Hollow →" },
    { x: 2210, y: 940, text: "Canyon Gate →" },
    { x: 2620, y: 1030, text: "Standing Stones →" }, { x: 2890, y: 760, text: "Winter Gate ↑" },
  ];
  for (const p of posts) {
    if (p.x < cam.x - 180 || p.x > cam.x + 1460 || p.y < cam.y - 120 || p.y > cam.y + 840) continue;
    shadow(ctx, p.x + 4, p.y + 20, 30, 8);
    ctx.fillStyle = "#6e4c2c"; ctx.fillRect(p.x - 4, p.y - 46, 8, 66);
    ctx.fillStyle = "#a67a48"; roundRect(ctx, p.x - 74, p.y - 78, 148, 34, 8); ctx.fill();
    ctx.strokeStyle = "#6e4c2c"; ctx.lineWidth = 3; roundRect(ctx, p.x - 74, p.y - 78, 148, 34, 8); ctx.stroke();
    label(ctx, p.text, p.x, p.y - 55, 16.5, "#fff7dd");
  }
}
export function drawAllMountains(ctx, time, cam) {
  for (const m of WALKING_MOUNTAINS) drawWalkingMountain(ctx, m, time, cam);
}
export function drawAllCamps(ctx, time, cam) {
  for (const c of CAMPS) if (c.x > cam.x - 320 && c.x < cam.x + 1600 && c.y > cam.y - 320 && c.y < cam.y + 1040) drawCamp(ctx, c, time);
}
export function drawAllBells(ctx, state, time, cam) {
  SEASON_BELLS.forEach((b, i) => { if (b.x > cam.x - 300 && b.x < cam.x + 1580 && b.y > cam.y - 460 && b.y < cam.y + 1000) drawSeasonBell(ctx, b, i, state, time); });
}
export function drawAllWells(ctx, time, cam) {
  for (const w of WELLS) if (w.x > cam.x - 160 && w.x < cam.x + 1440 && w.y > cam.y - 160 && w.y < cam.y + 880) drawWell(ctx, w, time);
}
