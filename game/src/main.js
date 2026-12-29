// Aurora House — a complete curling match on one lantern-lit sheet.
// Ember (you, or player one) against Aurora over four ends: aim, weight,
// curl, sweep, guards, takeouts, hammer and house scoring, all offline.
import { SHEET, TEAMS, makeStone, stepStones, anyMoving, settle, scoreEnd, lying, previewPath } from './physics.js';
import { planShot, suggestCall } from './ai.js';
import { draw, UI, W, H } from './render.js';
import { sfx, unlockAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const STONES_PER_END = 8, ENDS = 4;

const st = {
  mode: 'title', paused: false, stones: [], thrown: null, brushTrail: [],
  end: 1, hammer: 0, scores: [0, 0], endScores: [], remaining: [8, 8],
  turnTeam: 1, thrownCount: 0, aimAngle: 0, power: 0.5, spin: 1,
  charging: false, chargeDir: 1, sweeping: false, vigor: 1,
  message: 'Welcome to Aurora House', callText: 'Four ends under the northern lights',
  difficulty: 'club', twoPlayer: false, particles: [], countingIds: [],
  lastEnd: { team: -1, points: 0 }, aiTimer: 0, aiPlan: null, preview: null,
  sweepSoundAt: 0,
};
const keys = new Set();
let mouse = { x: SHEET.teeX, y: SHEET.centreY, down: false };

function say(message, call) {
  st.message = message;
  if (call) st.callText = call;
  statusEl.textContent = `${message}. ${st.callText}`;
}
const humanTurn = () => st.twoPlayer || st.turnTeam === 0;
const throwSpeed = () => 150 + st.power * 330; // guard ~0.35, draw ~0.50, takeout ~0.74

function refreshPicture() {
  const r = scoreEnd(st.stones);
  st.countingIds = r.counting.map((s) => s.id);
  return r;
}

function startMatch() {
  st.end = 1; st.hammer = 1; st.scores = [0, 0]; st.endScores = [];
  startEnd();
  say('End 1 — Aurora holds the hammer', 'Ember throws first: draw to the button');
}
function startEnd() {
  st.stones = []; st.thrown = null; st.brushTrail = []; st.countingIds = [];
  st.remaining = [STONES_PER_END, STONES_PER_END];
  st.thrownCount = 0;
  st.turnTeam = 1 - st.hammer;
  st.vigor = 1; st.power = 0.5; st.aimAngle = 0; st.spin = 1;
  beginTurn();
}
function beginTurn() {
  st.thrown = null; st.sweeping = false; st.charging = false;
  st.power = 0.5; st.aimAngle = 0;
  refreshPicture();
  const left = st.remaining[st.turnTeam];
  if (humanTurn()) {
    st.mode = 'aim';
    say(`${TEAMS[st.turnTeam].name} to throw — stone ${STONES_PER_END - left + 1} of ${STONES_PER_END}`,
        suggestCall(st.stones, st.turnTeam, left));
  } else {
    st.mode = 'aiWait';
    st.aiTimer = 1.15;
    st.aiPlan = planShot(st.stones, st.turnTeam, left, st.difficulty);
    st.aimAngle = st.aiPlan.angle; st.spin = st.aiPlan.spin;
    st.power = Math.max(0, Math.min(1, (st.aiPlan.speed - 150) / 330));
    say(`Aurora's skip calls: ${st.aiPlan.call}`, 'Watch the line — you will sweep your own stones');
  }
  updatePreview();
}
function updatePreview() {
  st.preview = (st.mode === 'aim' || st.mode === 'charge')
    ? previewPath(st.stones, st.aimAngle, throwSpeed(), st.spin) : null;
}

function throwStone(angle, speed, spin) {
  const s = makeStone(st.turnTeam, SHEET.hackX, SHEET.centreY);
  s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
  s.spin = spin; s.moving = true;
  st.stones.push(s); st.thrown = s;
  st.remaining[st.turnTeam]--; st.thrownCount++;
  st.mode = 'slide'; st.charging = false; st.preview = null;
  say(`${TEAMS[st.turnTeam].name} slides out…`,
      humanTurn() ? 'Hold mouse / SPACE / S to sweep — farther, straighter' : 'Aurora sweeps it down the sheet');
  sfx.release();
}

function finishThrow() {
  const before = st.stones.length;
  st.stones = settle(st.stones);
  if (st.stones.length < before) sfx.board();
  st.brushTrail = st.thrown ? st.thrown.trail.slice() : st.brushTrail;
  const picture = lying(st.stones);
  refreshPicture();
  if (st.thrownCount >= STONES_PER_END * 2) return finishEnd();
  st.turnTeam = 1 - st.turnTeam;
  beginTurn();
  if (picture) say(`${st.message} · ${TEAMS[picture.team].name} lies ${picture.points}`, st.callText);
}
function finishEnd() {
  const r = refreshPicture();
  st.lastEnd = { team: r.team, points: r.points };
  const line = [0, 0];
  if (r.team >= 0) { st.scores[r.team] += r.points; line[r.team] = r.points; }
  st.endScores.push(line);
  st.thrown = null; st.sweeping = false;
  const tied = st.scores[0] === st.scores[1];
  if (st.end >= ENDS && !tied) {
    st.mode = 'matchEnd';
    say(`${TEAMS[st.scores[0] > st.scores[1] ? 0 : 1].name} wins ${st.scores[0]}–${st.scores[1]}`,
        'Final score under the aurora');
    sfx.score(st.scores[0] > st.scores[1]);
    return;
  }
  if (r.team >= 0) st.hammer = 1 - r.team; // scorer gives up the hammer
  st.mode = 'endSummary';
  say(r.team < 0 ? `End ${st.end} blanked` : `${TEAMS[r.team].name} scores ${r.points}`,
      tied && st.end >= ENDS ? 'Tied — an extra end decides it' : `Hammer to ${TEAMS[st.hammer].name}`);
  sfx.score(r.team === 0);
}
function nextEnd() {
  st.end++;
  startEnd();
  say(st.end > ENDS ? 'Extra end — winner takes the match' : `End ${st.end} of ${ENDS}`,
      `${TEAMS[st.hammer].name} holds the hammer and throws last`);
}

// ---- staged screenshots: real game states, posed for the dossier ----
function stagedStones(list) {
  st.stones = list.map(([team, x, y]) => { const s = makeStone(team, x, y); s.angle = x / 90; return s; });
}
function stagedTrail(x0, y0, x1, y1, bend) {
  st.brushTrail = Array.from({ length: 46 }, (_, i) => {
    const k = i / 45;
    return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * bend, swept: true };
  });
}
function stageShot(name) {
  st.end = 2; st.hammer = 0; st.scores = [2, 1]; st.endScores = [[2, 0]];
  st.remaining = [5, 5]; st.turnTeam = 0; st.power = 0.52; st.spin = 1;
  if (name === 'aim') {
    stagedStones([[1, 1018, 344], [0, 972, 402], [1, 918, 318], [0, 792, 352], [1, 1064, 398], [0, 1046, 300]]);
    stagedTrail(SHEET.hackX, 360, 792, 352, -26);
    st.mode = 'aim'; st.aimAngle = 0.08; st.spin = -1;
    say('Ember to throw — End 2, hammer in hand', 'They lie shot: draw around the guard');
    updatePreview();
  } else if (name === 'sweep') {
    stagedStones([[1, 1006, 372], [0, 1062, 322], [1, 946, 306], [0, 880, 420]]);
    const s = makeStone(0, 668, 338); s.vx = 190; s.vy = -8; s.moving = true; s.spin = 1;
    s.trail = Array.from({ length: 40 }, (_, i) => ({ x: 300 + i * 9.4, y: 362 - i * 0.62 + Math.sin(i / 6) * 3, swept: true }));
    st.stones.push(s); st.thrown = s; st.mode = 'slide'; st.sweeping = true; st.vigor = 0.72;
    st.remaining = [4, 5];
    say('Sweep! Ember stone running for the house', 'Brushed ice: farther and straighter');
  } else if (name === 'house') {
    st.end = 3; st.hammer = 1; st.scores = [2, 3]; st.endScores = [[2, 0], [0, 3]];
    stagedStones([[0, 1002, 352], [1, 1060, 410], [0, 962, 318], [1, 1088, 330], [0, 918, 404],
                  [1, 806, 344], [0, 1016, 438], [1, 966, 452], [0, 1108, 412]]);
    stagedTrail(SHEET.hackX, 360, 918, 404, 30);
    st.mode = 'aim'; st.aimAngle = 0.08; st.spin = -1; st.remaining = [3, 4];
    refreshPicture();
    say('Ember lies two in a crowded house', 'Guard the front or draw for three');
    updatePreview();
  } else if (name === 'score') {
    st.end = 3; st.hammer = 1; st.scores = [5, 2]; st.endScores = [[2, 0], [0, 2], [3, 0]];
    st.lastEnd = { team: 0, points: 3 }; st.remaining = [0, 0];
    stagedStones([[0, 1004, 350], [0, 962, 392], [0, 1048, 402], [1, 1096, 318], [1, 916, 300], [0, 800, 366], [1, 1066, 452]]);
    stagedTrail(SHEET.hackX, 360, 962, 392, 24);
    st.mode = 'endSummary';
    refreshPicture();
    say('Ember scores 3 in End 3', 'Hammer passes to Aurora');
  }
}

// ---- input ----
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
const inButton = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

canvas.addEventListener('pointermove', (e) => {
  mouse = { ...toGame(e), down: mouse.down };
  if (st.mode === 'aim' || st.mode === 'charge') {
    const a = Math.atan2(mouse.y - SHEET.centreY, Math.max(80, mouse.x - SHEET.hackX));
    st.aimAngle = Math.max(-0.17, Math.min(0.17, a));
    updatePreview();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const p = toGame(e); mouse = { ...p, down: true };
  if (st.mode === 'title') {
    if (inButton(p, UI.start)) { sfx.ui(); startMatch(); }
    else if (inButton(p, UI.level)) { st.difficulty = st.difficulty === 'pro' ? 'club' : 'pro'; sfx.ui(); }
    else if (inButton(p, UI.mode)) { st.twoPlayer = !st.twoPlayer; sfx.ui(); }
    return;
  }
  if (st.mode === 'endSummary' && inButton(p, UI.next)) { sfx.ui(); nextEnd(); return; }
  if (st.mode === 'matchEnd' && inButton(p, UI.again)) { sfx.ui(); startMatch(); return; }
  if (st.mode === 'aim' && humanTurn()) beginCharge();
});
window.addEventListener('pointerup', () => {
  mouse.down = false;
  if (st.mode === 'charge') releaseThrow();
});
function beginCharge() {
  st.mode = 'charge'; st.charging = true; st.power = 0.12; st.chargeDir = 1;
  say('Charging weight… release to throw', 'Guard low · draw middle · takeout high');
}
function releaseThrow() { throwStone(st.aimAngle, throwSpeed(), st.spin); }

window.addEventListener('keydown', (e) => {
  unlockAudio();
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (keys.has(k)) return;
  keys.add(k);
  if (k === 'm') say(isMuted() || toggleMute() ? 'Sound off' : 'Sound on', st.callText);
  if (k === 'p' && st.mode !== 'title') st.paused = !st.paused;
  if (k === 'r') { st.mode = 'title'; st.stones = []; st.thrown = null; say('Back to the clubhouse', 'Start a fresh match when ready'); }
  if ((k === 'q' || k === 'e') && (st.mode === 'aim' || st.mode === 'charge')) {
    st.spin = k === 'q' ? -1 : 1; updatePreview(); sfx.ui();
  }
  if (k === ' ' && st.mode === 'aim' && humanTurn()) beginCharge();
  if (k === 'enter') {
    if (st.mode === 'title') startMatch();
    else if (st.mode === 'endSummary') nextEnd();
    else if (st.mode === 'matchEnd') startMatch();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ' && st.mode === 'charge') releaseThrow();
});

// ---- main loop ----
let last = performance.now(), clock = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now; clock += dt;
  if (!st.paused && !params.has('shot')) update(dt);
  draw(ctx, st, clock);
  requestAnimationFrame(frame);
}
function update(dt) {
  if (keys.has('arrowup') || keys.has('w')) { st.aimAngle = Math.max(-0.17, st.aimAngle - dt * 0.14); updatePreview(); }
  if (keys.has('arrowdown')) { st.aimAngle = Math.min(0.17, st.aimAngle + dt * 0.14); updatePreview(); }
  if (st.mode === 'charge') {
    st.power += st.chargeDir * dt * 0.85;
    if (st.power >= 1) { st.power = 1; st.chargeDir = -1; }
    if (st.power <= 0.08) { st.power = 0.08; st.chargeDir = 1; }
    updatePreview();
  }
  if (st.mode === 'aiWait') {
    st.aiTimer -= dt;
    if (st.aiTimer <= 0) throwStone(st.aiPlan.angle, st.aiPlan.speed, st.aiPlan.spin);
  }
  if (st.mode === 'slide') {
    const wantSweep = humanTurn()
      ? (mouse.down || keys.has(' ') || keys.has('s'))
      : (st.aiPlan && st.aiPlan.sweep && st.thrown && st.thrown.x > SHEET.hogX - 60);
    st.sweeping = Boolean(wantSweep && st.vigor > 0.02 && st.thrown && st.thrown.moving);
    st.vigor = Math.max(0, Math.min(1, st.vigor + (st.sweeping ? -dt * 0.30 : dt * 0.16)));
    if (st.sweeping && clock - st.sweepSoundAt > 0.22) { st.sweepSoundAt = clock; sfx.sweep(); }
    if (st.sweeping && st.thrown) spray(st.thrown.x + 26, st.thrown.y, '#dff3fc', 2);
    // Sub-step so fast takeouts never tunnel through a stone.
    let events = [];
    for (let i = 0; i < 3; i++) events = events.concat(stepStones(st.stones, dt / 3, st.thrown, st.sweeping));
    for (const ev of events) {
      if (ev.type === 'hit') { sfx.click(ev.force); spray(ev.x, ev.y, '#ffffff', 10); }
      if (ev.type === 'out') sfx.board();
    }
    if (!anyMoving(st.stones)) finishThrow();
  } else {
    st.sweeping = false;
    st.vigor = Math.min(1, st.vigor + dt * 0.25);
  }
  for (const p of st.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; p.life -= dt * 1.6; }
  st.particles = st.particles.filter((p) => p.life > 0);
}
function spray(x, y, colour, n) {
  for (let i = 0; i < n; i++) st.particles.push({
    x, y, vx: (Math.random() - 0.3) * 130, vy: (Math.random() - 0.8) * 110,
    r: 1.6 + Math.random() * 2.6, life: 0.5 + Math.random() * 0.5, colour });
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', resize);
resize();

if (params.has('shot')) stageShot(params.get('shot'));
else say('Welcome to Aurora House', 'Four ends, eight stones a side, hammer to the loser');
requestAnimationFrame(frame);
