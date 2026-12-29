// Aurora House physics: a stone slides on pebbled ice, curls as it slows,
// and trades momentum with whatever it meets. All units are canvas pixels
// and seconds; the sheet geometry lives here so render and AI agree on it.

export const SHEET = {
  left: 64, right: 1216, top: 148, bottom: 572, centreY: 360,
  hackX: 158, hogX: 438, backX: 1162, teeX: 1010,
  houseR: 148, stoneR: 17,
};
export const FRICTION = 58;          // px/s^2 of plain sliding deceleration
export const TEAMS = [
  { id: 0, name: 'Ember',  colour: '#e2543e', dark: '#8f2a1c', light: '#ffb59d' },
  { id: 1, name: 'Aurora', colour: '#1fa8a0', dark: '#0d5f5c', light: '#a7ece4' },
];

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 1, angle: 0,
           moving: false, out: false, fade: 1, trail: [] };
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);

// One physics step. `sweeping` is true while the brush works in front of the
// thrown stone: swept ice is slicker, so the stone runs farther and curls
// less. Returns collision events for sound and sparks.
export function stepStones(stones, dt, thrown, sweeping) {
  const events = [];
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = speedOf(s);
    if (sp <= 0) { s.moving = false; continue; }
    const swept = sweeping && s === thrown;
    const decel = FRICTION * (swept ? 0.55 : 1);
    // Curl grows as the stone slows: lateral push across the velocity.
    const curl = s.spin * 15 * (150 / (sp + 90)) * (swept ? 0.32 : 1);
    const px = -s.vy / sp, py = s.vx / sp;
    s.vx += px * curl * dt;
    s.vy += py * curl * dt;
    const ns = Math.max(0, sp - decel * dt);
    if (ns === 0) { s.vx = 0; s.vy = 0; s.moving = false; }
    else { const k = ns / speedOf(s); s.vx *= k; s.vy *= k; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * (0.6 + sp / 220);
    if (s === thrown && sp > 30) {
      s.trail.push({ x: s.x, y: s.y, swept });
      if (s.trail.length > 260) s.trail.shift();
    }
    // Side boards and the back line end a stone's day.
    if (s.y < SHEET.top - 6 || s.y > SHEET.bottom + 6 || s.x > SHEET.backX + 26) {
      if (!s.out) events.push({ type: 'out', stone: s });
      s.out = true; s.moving = false;
    }
  }
  // Equal-mass elastic collisions, a touch lossy, with separation so stones
  // never interpenetrate and jitter.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along < 0) {
        const impulse = -along * 0.94;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        a.moving = speedOf(a) > 4; b.moving = speedOf(b) > 4;
        if (-along > 26) events.push({ type: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: -along });
      }
    }
  }
  for (const s of stones) if (s.moving && speedOf(s) < 5) { s.vx = 0; s.vy = 0; s.moving = false; }
  return events;
}

export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);
export const distToButton = (s) => Math.hypot(s.x - SHEET.teeX, s.y - SHEET.centreY);
export const inHouse = (s) => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR - 2;

// After everything stops: stones that never crossed the far hog line (and
// were not knocked there) leave play, as do stones past the back line.
export function settle(stones) {
  for (const s of stones) {
    if (s.out) continue;
    if (s.x < SHEET.hogX || s.x - SHEET.stoneR > SHEET.backX) s.out = true;
  }
  return stones.filter((s) => !s.out);
}

// House scoring: only the team with the closest stone scores, one point for
// each of its stones nearer the button than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter((s) => inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const winner = live[0].team;
  const bestOther = live.find((s) => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const counting = live.filter((s) => s.team === winner && distToButton(s) < limit);
  return { team: winner, points: counting.length, counting };
}

// Current shot picture, for the "lying" readout during an end.
export function lying(stones) {
  const r = scoreEnd(stones);
  return r.team < 0 ? null : { team: r.team, points: r.points };
}

// Simulate a throw on a cloned sheet for the dotted aim preview. Stops at
// the first contact so the preview never promises a takeout it cannot see.
export function previewPath(stones, angle, speed, spin) {
  const ghost = makeStone(-1, SHEET.hackX, SHEET.centreY);
  ghost.vx = Math.cos(angle) * speed; ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin; ghost.moving = true;
  const field = [...stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0, moving: false, trail: [] })), ghost];
  const pts = [];
  for (let t = 0; t < 9 && ghost.moving && !ghost.out; t += 1 / 60) {
    const ev = stepStones(field, 1 / 60, ghost, false);
    if (Math.round(t * 60) % 7 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (ev.some((e) => e.type === 'hit')) break;
  }
  pts.push({ x: ghost.x, y: ghost.y, end: true });
  return pts;
}

// Speed that arrives at `distance` still travelling at `arrival` px/s.
export const speedFor = (distance, arrival) =>
  Math.sqrt(Math.max(0, arrival * arrival + 2 * FRICTION * distance));
