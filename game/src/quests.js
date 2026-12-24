// quests.js — season bells, moon-grass, canteen, dust devils and the herd
import { SEASON_BELLS, WELLS, RIVER, seededRandom, distance, distanceToPolyline, clamp } from "./world-data.js";
import { playBell, playGather, playHurt, playWin } from "./audio.js";

export function createQuestState() {
  const rnd = seededRandom(424242);
  const grass = [];
  const anchors = [[620, 1620], [900, 1380], [1200, 1180], [1520, 980], [1760, 1180], [2050, 1080],
    [2260, 900], [2520, 980], [2700, 1020], [2920, 700], [700, 1900], [1500, 1350], [2150, 1450], [3000, 900]];
  for (const [ax, ay] of anchors)
    for (let i = 0; i < 3; i++)
      grass.push({ x: ax + (rnd() - 0.5) * 260, y: ay + (rnd() - 0.5) * 220, taken: false, sway: rnd() * 7 });
  return {
    bellIndex: 0, lit: SEASON_BELLS.map(() => false), grass,
    moonGrass: 2, canteen: 100, seasonLeft: 9 * 60, won: false, lost: false,
    message: "", messageT: 0, bellsRung: 0, grassGathered: 0,
    devils: [
      { x: 1980, y: 1180, vx: 40, vy: 18, r: 46 }, { x: 2280, y: 720, vx: -34, vy: 26, r: 52 },
      { x: 2620, y: 1300, vx: 28, vy: -30, r: 44 }, { x: 1560, y: 1420, vx: -26, vy: -20, r: 40 },
    ],
  };
}

export function currentBell(q) { return SEASON_BELLS[Math.min(q.bellIndex, SEASON_BELLS.length - 1)]; }

export function say(q, text, seconds = 4) { q.message = text; q.messageT = seconds; }

export function updateQuest(q, player, dt, events) {
  if (q.won || q.lost) return;
  q.seasonLeft -= dt;
  q.canteen = clamp(q.canteen - dt * (player.inCart ? 0.55 : 0.85), 0, 100);
  if (q.messageT > 0) q.messageT -= dt;
  if (q.seasonLeft <= 0) { q.lost = true; say(q, "The season turned without you. Press R to walk the migration again.", 99); return; }
  if (q.canteen <= 0) { q.lost = true; say(q, "Your canteen ran dry on the steppe. Press R and refill at wells and the river.", 99); return; }
  // refill at wells and river banks
  let refilling = distanceToPolyline(player.x, player.y, RIVER) < 96;
  for (const w of WELLS) if (distance(player.x, player.y, w.x, w.y) < 78) refilling = true;
  if (refilling && q.canteen < 100) {
    q.canteen = clamp(q.canteen + dt * 26, 0, 100);
    if (q.canteen > 98 && q.messageT <= 0) say(q, "Canteen full. The herd drinks, the road waits.", 2.5);
  }
  // gather moon-grass on foot or from the cart
  for (const g of q.grass) {
    if (!g.taken && distance(player.x, player.y, g.x, g.y) < 44) {
      g.taken = true; q.moonGrass++; q.grassGathered++; playGather();
      say(q, `Moon-grass gathered (${q.moonGrass}). Two bundles feed a season bell.`, 2.6);
      events.push({ type: "sparkle", x: g.x, y: g.y, color: "#cfe8a8" });
    }
  }
  // dust devils wander and shove the shepherd
  for (const d of q.devils) {
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.x < 1500 || d.x > 3050) d.vx *= -1;
    if (d.y < 420 || d.y > 1650) d.vy *= -1;
    const dist = distance(player.x, player.y, d.x, d.y);
    if (dist < d.r + 18 && player.hurtCooldown <= 0) {
      const a = Math.atan2(player.y - d.y, player.x - d.x);
      player.x += Math.cos(a) * 90; player.y += Math.sin(a) * 90;
      q.canteen = clamp(q.canteen - 7, 0, 100); player.hurtCooldown = 1.2;
      playHurt(); say(q, "A dust devil stole your breath and your water!", 3);
      events.push({ type: "burst", x: player.x, y: player.y, color: "#d9b878" });
    }
  }
}

export function tryRingBell(q, player, herdNear, events) {
  const bell = currentBell(q);
  if (q.won) return false;
  if (distance(player.x, player.y, bell.x, bell.y) > 105) return false;
  if (player.inCart) { say(q, "Step down from the cart to ring the bell by hand. (F)", 3); return true; }
  if (q.moonGrass < 2) { say(q, `The ${bell.name} needs 2 moon-grass bundles — you carry ${q.moonGrass}. Glowing tufts grow near the road.`, 4); return true; }
  if (herdNear < 4) { say(q, `The herd is scattered (${herdNear}/9 near). Press SPACE to call them in, then ring.`, 4); return true; }
  q.moonGrass -= 2; q.lit[q.bellIndex] = true; q.bellsRung++;
  playBell(q.bellIndex * 2);
  events.push({ type: "bellwave", x: bell.x, y: bell.y, color: "#ffd97a" });
  q.bellIndex++;
  if (q.bellIndex >= SEASON_BELLS.length) {
    q.won = true; playWin();
    say(q, "The Winter Gate sings. Every walking mountain turns for home.", 99);
  } else {
    const next = currentBell(q);
    say(q, `${bell.name} rings across the steppe! Next: ${next.name} — ${next.note}.`, 5);
  }
  return true;
}

export function createHerd(startX, startY) {
  const rnd = seededRandom(9911); const herd = [];
  for (let i = 0; i < 9; i++)
    herd.push({ x: startX - 60 - i * 34, y: startY + (rnd() - 0.5) * 130, vx: 0, vy: 0, a: 0, s: 0.8 + rnd() * 0.45, phase: rnd() * 7, graze: rnd() * 4 });
  return herd;
}

export function updateHerd(herd, trail, dt, called) {
  herd.forEach((m, i) => {
    const target = trail[Math.min(trail.length - 1, 14 + i * 11)] || trail[trail.length - 1];
    if (!target) return;
    const dx = target.x - m.x, dy = target.y - m.y, d = Math.hypot(dx, dy);
    const speed = called ? 300 : d > 260 ? 265 : d > 90 ? 185 : 60;
    if (d > 26) {
      m.vx += (dx / d * speed - m.vx) * Math.min(1, dt * 2.2);
      m.vy += (dy / d * speed - m.vy) * Math.min(1, dt * 2.2);
      m.a = Math.atan2(m.vy, m.vx); m.graze = 0;
    } else { m.vx *= 0.9; m.vy *= 0.9; m.graze += dt; }
    m.x += m.vx * dt; m.y += m.vy * dt;
  });
}

export function herdMood(herd, x, y) {
  const near = herdNearCount(herd, x, y);
  return near >= 7 ? "content" : near >= 4 ? "gathered" : "scattered";
}
export function herdNearCount(herd, x, y, radius = 340) {
  return herd.filter(m => distance(m.x, m.y, x, y) < radius).length;
}
