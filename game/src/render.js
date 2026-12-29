// All of Aurora House is drawn here: a lantern-lit outdoor sheet under
// aurora ribbons, painted house, granite stones, sweepers at work, and the
// scoreboard a skip would chalk up. No images, no fonts fetched.
import { SHEET, TEAMS, distToButton } from './physics.js';

export const W = 1280, H = 720;
export const UI = {
  start:    { x: 490, y: 470, w: 300, h: 58, label: 'Slide out — start match' },
  level:    { x: 490, y: 540, w: 144, h: 40 },
  mode:     { x: 646, y: 540, w: 144, h: 40 },
  next:     { x: 515, y: 468, w: 250, h: 54, label: 'Next end' },
  again:    { x: 515, y: 468, w: 250, h: 54, label: 'Play again' },
};

const rand = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const pebbles = (() => { const r = rand(20261229); return Array.from({ length: 900 }, () => ({
  x: SHEET.left + r() * (SHEET.right - SHEET.left), y: SHEET.top + r() * (SHEET.bottom - SHEET.top),
  r: 0.8 + r() * 1.9, a: 0.05 + r() * 0.13 })); })();
const stars = (() => { const r = rand(777); return Array.from({ length: 130 }, () => ({
  x: r() * W, y: r() * 132, r: 0.7 + r() * 1.5, a: 0.35 + r() * 0.6 })); })();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, colour, align = 'left', weight = 700) {
  ctx.fillStyle = colour; ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function sans(ctx, s, x, y, size, colour, align = 'left', weight = 600) {
  ctx.fillStyle = colour; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

function sky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#071426'); g.addColorStop(0.22, '#0d2440');
  g.addColorStop(0.8, '#0d2440'); g.addColorStop(1, '#071426');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { ctx.globalAlpha = s.a; ctx.fillStyle = '#dcefff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // Aurora ribbons drifting over the far boards.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 34 + band * 22 + Math.sin(x / 190 + t * 0.24 + band * 1.7) * 15 + Math.sin(x / 61 - t * 0.13) * 5;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 16) {
      const y = 74 + band * 22 + Math.sin(x / 190 + t * 0.24 + band * 1.7) * 15;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = ['rgba(64,224,178,0.20)', 'rgba(88,180,255,0.14)', 'rgba(190,120,255,0.10)'][band];
    ctx.fill();
  }
  // Pine silhouettes along both banks.
  ctx.fillStyle = '#0a1d30';
  const r = rand(42);
  for (let x = -10; x < W + 20; x += 34) {
    const hgt = 34 + r() * 30;
    for (const base of [140, 580]) {
      const dir = base < 300 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(x, base); ctx.lineTo(x + 15, base + dir * hgt); ctx.lineTo(x + 30, base); ctx.closePath(); ctx.fill();
    }
  }
}

function lantern(ctx, x, y, t, i) {
  const flicker = 0.82 + Math.sin(t * 7 + i * 2.4) * 0.12;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 44);
  glow.addColorStop(0, `rgba(255,196,96,${0.5 * flicker})`); glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 7); ctx.stroke();
  rr(ctx, x - 7, y - 7, 14, 18, 4); ctx.fillStyle = '#ffd98a'; ctx.fill();
  ctx.strokeStyle = '#54371c'; ctx.lineWidth = 2; ctx.stroke();
}

function sheet(ctx, t) {
  // Wooden boards framing the ice.
  rr(ctx, SHEET.left - 18, SHEET.top - 20, SHEET.right - SHEET.left + 36, SHEET.bottom - SHEET.top + 40, 18);
  ctx.fillStyle = '#4a3220'; ctx.fill();
  rr(ctx, SHEET.left - 10, SHEET.top - 12, SHEET.right - SHEET.left + 20, SHEET.bottom - SHEET.top + 24, 13);
  ctx.fillStyle = '#6b4a2c'; ctx.fill();
  const ice = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.5, '#eef7fb'); ice.addColorStop(1, '#d4e8f2');
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 8);
  ctx.fillStyle = ice; ctx.fill();
  ctx.save(); rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 8); ctx.clip();
  for (const p of pebbles) { ctx.globalAlpha = p.a; ctx.fillStyle = '#8fb8cc'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  // House rings, painted under the ice.
  const rings = [[SHEET.houseR, '#2e6fb7'], [SHEET.houseR * 0.66, '#f4f8fa'], [SHEET.houseR * 0.36, '#c93b30'], [16, '#f4f8fa']];
  for (const [r, c] of rings) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.centreY, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(30,70,100,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(SHEET.teeX, SHEET.centreY, SHEET.houseR, 0, 7); ctx.stroke();
  // Lines: centre, tee, hog, back.
  ctx.strokeStyle = 'rgba(46,111,183,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.centreY); ctx.lineTo(SHEET.right, SHEET.centreY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, SHEET.top); ctx.lineTo(SHEET.teeX, SHEET.bottom); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,59,48,0.8)'; ctx.lineWidth = 7;
  for (const x of [SHEET.hogX, SHEET.backX]) { ctx.beginPath(); ctx.moveTo(x, SHEET.top); ctx.lineTo(x, SHEET.bottom); ctx.stroke(); }
  sans(ctx, 'HOG LINE', SHEET.hogX, SHEET.top + 16, 12, 'rgba(140,40,32,0.85)', 'center', 800);
  sans(ctx, 'BACK LINE', SHEET.backX, SHEET.top + 16, 12, 'rgba(140,40,32,0.85)', 'center', 800);
  sans(ctx, 'THE HOUSE', SHEET.teeX, SHEET.bottom - 18, 13, 'rgba(30,70,100,0.75)', 'center', 800);
  // Hack footholds.
  for (const dy of [-22, 22]) {
    rr(ctx, SHEET.hackX - 30, SHEET.centreY + dy - 7, 34, 14, 5);
    ctx.fillStyle = '#31536e'; ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 8; i++) {
    lantern(ctx, 110 + i * 152, SHEET.top - 34, t, i);
    lantern(ctx, 110 + i * 152, SHEET.bottom + 34, t, i + 8);
  }
}

function brushTrail(ctx, trail) {
  if (!trail || trail.length < 2) return;
  for (const pass of [[26, 'rgba(255,255,255,0.20)'], [15, 'rgba(255,255,255,0.30)'], [6, 'rgba(190,225,245,0.55)']]) {
    ctx.beginPath();
    trail.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0]; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  // Bristle ticks across the swept path.
  ctx.strokeStyle = 'rgba(120,170,200,0.5)'; ctx.lineWidth = 2;
  for (let i = 4; i < trail.length; i += 5) {
    const p = trail[i], q = trail[i - 3];
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1;
    ctx.beginPath();
    ctx.moveTo(p.x - dy / d * 13, p.y + dx / d * 13);
    ctx.lineTo(p.x + dy / d * 13, p.y - dx / d * 13);
    ctx.stroke();
  }
}

function stone(ctx, s, counting) {
  ctx.save();
  ctx.globalAlpha = s.fade;
  ctx.fillStyle = 'rgba(20,45,70,0.28)';
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 7, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, SHEET.stoneR + 2);
  g.addColorStop(0, '#9fb2bd'); g.addColorStop(0.55, '#5d707c'); g.addColorStop(1, '#33424c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(15,30,42,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  // Granite speckle, fixed to the stone as it turns.
  const r = rand(s.id * 131 + 7);
  ctx.fillStyle = 'rgba(230,240,245,0.5)';
  for (let i = 0; i < 14; i++) {
    const a = r() * 6.28 + s.angle, d = 4 + r() * 11;
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 1.1, 0, 7); ctx.fill();
  }
  // Running band and team handle.
  ctx.strokeStyle = 'rgba(240,248,252,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR - 4, 0, 7); ctx.stroke();
  const team = TEAMS[s.team];
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  rr(ctx, -11, -5, 22, 10, 5); ctx.fillStyle = team.colour; ctx.fill();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, 7); ctx.fillStyle = team.light; ctx.fill();
  ctx.restore();
  if (counting) {
    ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 6, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

function curler(ctx, x, y, team, pose, t, flip = 1) {
  const c = TEAMS[team];
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.fillStyle = 'rgba(20,45,70,0.25)';
  ctx.beginPath(); ctx.ellipse(2, 26, 17, 6, 0, 0, 7); ctx.fill();
  const lean = pose === 'throw' ? 0.5 : pose === 'sweep' ? 0.34 : 0.08;
  ctx.rotate(lean);
  // Legs and boots.
  ctx.strokeStyle = '#26313c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(pose === 'throw' ? 20 : 9, 25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(pose === 'throw' ? -18 : -8, 25); ctx.stroke();
  // Coat.
  rr(ctx, -11, -22, 22, 32, 9); ctx.fillStyle = c.colour; ctx.fill();
  ctx.strokeStyle = c.dark; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, -11, -4, 22, 7, 3); ctx.fillStyle = c.light; ctx.fill();
  // Head and bobble hat.
  ctx.beginPath(); ctx.arc(2, -31, 9.5, 0, 7); ctx.fillStyle = '#f2c49b'; ctx.fill();
  ctx.beginPath(); ctx.arc(2, -35, 9.5, Math.PI, 0); ctx.fillStyle = c.dark; ctx.fill();
  ctx.beginPath(); ctx.arc(2, -45, 4, 0, 7); ctx.fillStyle = '#fff6e8'; ctx.fill();
  // Arms and broom.
  const sweepSwing = pose === 'sweep' ? Math.sin(t * 16) * 13 : 0;
  ctx.strokeStyle = c.dark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(24, 2 + sweepSwing * 0.4); ctx.stroke();
  if (pose !== 'throw') {
    ctx.strokeStyle = '#7a5326'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(42, 24 + sweepSwing); ctx.stroke();
    rr(ctx, 34, 20 + sweepSwing, 22, 9, 3); ctx.fillStyle = '#d9a441'; ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,20,0.7)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(37 + i * 4.5, 29 + sweepSwing); ctx.lineTo(37 + i * 4.5, 34 + sweepSwing); ctx.stroke(); }
  } else {
    ctx.strokeStyle = c.dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(30, 10); ctx.stroke();
  }
  ctx.restore();
}

function hud(ctx, st) {
  rr(ctx, 26, 14, 1228, 86, 16);
  ctx.fillStyle = 'rgba(7,22,38,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,235,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'AURORA HOUSE', 48, 44, 27, '#f4e9d4');
  sans(ctx, 'curling on the frozen fjord', 48, 74, 14, '#9fc6dd');
  // End, hammer, score.
  const mid = [
    [`END ${Math.min(st.end, 4)} / 4`, `hammer: ${TEAMS[st.hammer].name}`],
  ];
  text(ctx, mid[0][0], 430, 44, 26, '#ffffff', 'center');
  sans(ctx, `🔨 ${mid[0][1]} throws last`, 430, 74, 15, '#ffd98a', 'center', 700);
  for (let i = 0; i < 2; i++) {
    const x = 610 + i * 230;
    ctx.beginPath(); ctx.arc(x, 42, 13, 0, 7); ctx.fillStyle = TEAMS[i].colour; ctx.fill();
    ctx.strokeStyle = TEAMS[i].light; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, TEAMS[i].name.toUpperCase(), x + 24, 42, 22, '#ffffff');
    text(ctx, String(st.scores[i]), x + 150, 42, 36, '#ffcf4d', 'center');
    // Stones still to throw this end.
    for (let k = 0; k < 8; k++) {
      ctx.beginPath(); ctx.arc(x + 24 + k * 19, 74, 7, 0, 7);
      ctx.fillStyle = k < st.remaining[i] ? TEAMS[i].colour : 'rgba(255,255,255,0.16)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (st.turnTeam === i && st.mode !== 'title')
      sans(ctx, 'to throw', x + 168, 74, 13, '#a7ece4', 'left', 800);
  }
  // End-by-end chalk.
  sans(ctx, st.endScores.map((e, i) => `E${i + 1} ${e[0]}–${e[1]}`).join('   ') || 'first end under the lights',
       640, 112, 13, 'rgba(220,240,252,0.85)', 'center');
}

function bottomBar(ctx, st) {
  rr(ctx, 26, 612, 1228, 92, 16);
  ctx.fillStyle = 'rgba(7,22,38,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,235,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, st.message, 48, 640, 21, '#fff6e8');
  sans(ctx, st.callText, 48, 672, 15, '#a7ece4');
  sans(ctx, 'Mouse / ↑↓ aim · hold SPACE or mouse, release to throw · Q/E curl · hold to sweep · P pause · M mute · R restart',
       48, 690, 12.5, 'rgba(200,228,245,0.8)', 'left');
  // Power meter with draw / takeout zones.
  const x = 830, y = 628, w = 380;
  sans(ctx, 'WEIGHT', x, y - 2, 12, '#9fc6dd', 'left', 800);
  rr(ctx, x, y + 10, w, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const zones = [[0, 0.42, '#3fa7d6'], [0.42, 0.64, '#57c98a'], [0.64, 1, '#e2543e']];
  for (const [a, b, c] of zones) { ctx.fillStyle = c; ctx.globalAlpha = 0.55; ctx.fillRect(x + a * w, y + 10, (b - a) * w, 18); }
  ctx.globalAlpha = 1;
  if (st.power > 0) { rr(ctx, x, y + 10, w * st.power, 18, 9); ctx.fillStyle = '#ffcf4d'; ctx.fill(); }
  sans(ctx, 'guard', x + 40, y + 42, 12, '#cfe9f7', 'center');
  sans(ctx, 'draw', x + 245, y + 42, 12, '#cfe9f7', 'center');
  sans(ctx, 'takeout', x + 345, y + 42, 12, '#ffc4b8', 'center');
  // Curl direction and sweeping vigor.
  sans(ctx, `curl ${st.spin > 0 ? '↷ in-turn' : '↶ out-turn'}`, x, y + 66, 14, '#ffd98a', 'left', 800);
  rr(ctx, x + 150, y + 58, 150, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(ctx, x + 150, y + 58, 150 * st.vigor, 12, 6); ctx.fillStyle = st.sweeping ? '#7df0d4' : '#3fa7d6'; ctx.fill();
  sans(ctx, st.sweeping ? 'SWEEPING!' : 'brush vigor', x + 312, y + 65, 13, '#cfe9f7', 'left', 700);
}

function button(ctx, b, label, hot) {
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = hot ? '#e2543e' : 'rgba(20,52,80,0.95)'; ctx.fill();
  ctx.strokeStyle = hot ? '#ffb59d' : 'rgba(140,200,235,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.h > 48 ? 23 : 17, '#ffffff', 'center');
}

function overlay(ctx, st) {
  if (st.mode === 'title') {
    rr(ctx, 330, 168, 620, 430, 24);
    ctx.fillStyle = 'rgba(6,20,36,0.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.75)'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'Aurora House', 640, 232, 58, '#fff6e8', 'center');
    sans(ctx, 'C U R L I N G   O N   T H E   F R O Z E N   F J O R D', 640, 272, 15, '#a7ece4', 'center', 800);
    const lines = [
      'Four ends, eight stones a side. Closest to the button scores;',
      'only one team scores an end, and the hammer changes hands.',
      'Aim, charge your weight, pick a curl — then sweep the stone home:',
      'brushing makes ice slicker, so it runs farther and bends less.',
    ];
    lines.forEach((l, i) => sans(ctx, l, 640, 316 + i * 27, 17, '#dceef7', 'center'));
    text(ctx, 'Ember (you)  vs  Aurora', 640, 438, 22, '#ffd98a', 'center');
    button(ctx, UI.start, UI.start.label, true);
    button(ctx, UI.level, `Skip: ${st.difficulty === 'pro' ? 'Pro' : 'Club'}`, false);
    button(ctx, UI.mode, st.twoPlayer ? '2 players' : 'vs Aurora AI', false);
  } else if (st.mode === 'endSummary' || st.mode === 'matchEnd') {
    rr(ctx, 390, 196, 500, 340, 24);
    ctx.fillStyle = 'rgba(6,20,36,0.93)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.75)'; ctx.lineWidth = 3; ctx.stroke();
    const title = st.mode === 'matchEnd'
      ? (st.scores[0] === st.scores[1] ? 'An honourable draw' : `${TEAMS[st.scores[0] > st.scores[1] ? 0 : 1].name} takes the match`)
      : st.lastEnd.team < 0 ? `End ${st.end} blanked` : `${TEAMS[st.lastEnd.team].name} scores ${st.lastEnd.points}`;
    text(ctx, title, 640, 252, 38, '#fff6e8', 'center');
    sans(ctx, st.mode === 'matchEnd' ? 'The lanterns burn low over the fjord.' :
      st.lastEnd.team < 0 ? 'No score — the hammer stays put.' :
      `Hammer passes to ${TEAMS[st.hammer].name} for the next end.`, 640, 292, 17, '#a7ece4', 'center');
    text(ctx, `Ember ${st.scores[0]}  —  ${st.scores[1]} Aurora`, 640, 348, 34, '#ffcf4d', 'center');
    sans(ctx, st.endScores.map((e, i) => `End ${i + 1}: ${e[0]}–${e[1]}`).join('    '), 640, 396, 16, '#dceef7', 'center');
    sans(ctx, `End ${Math.min(st.end, 4)} of 4 · hammer ${TEAMS[st.hammer].name}`, 640, 430, 15, '#9fc6dd', 'center', 800);
    button(ctx, st.mode === 'matchEnd' ? UI.again : UI.next,
           st.mode === 'matchEnd' ? UI.again.label : UI.next.label, true);
  } else if (st.paused) {
    rr(ctx, 490, 300, 300, 110, 20);
    ctx.fillStyle = 'rgba(6,20,36,0.92)'; ctx.fill();
    text(ctx, 'Paused', 640, 340, 36, '#fff6e8', 'center');
    sans(ctx, 'press P to slide on', 640, 380, 16, '#a7ece4', 'center');
  }
}

export function draw(ctx, st, t) {
  sky(ctx, t);
  sheet(ctx, t);
  brushTrail(ctx, st.brushTrail);
  if (st.thrown) brushTrail(ctx, st.thrown.trail);
  // Aim preview and the skip's broom target.
  if ((st.mode === 'aim' || st.mode === 'charge') && st.preview) {
    ctx.fillStyle = 'rgba(20,80,120,0.65)';
    for (const p of st.preview) { ctx.beginPath(); ctx.arc(p.x, p.y, p.end ? 8 : 4.5, 0, 7); ctx.fill(); }
    const end = st.preview[st.preview.length - 1];
    ctx.strokeStyle = TEAMS[st.turnTeam].colour; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR, 0, 7); ctx.stroke();
  }
  const counting = new Set(st.countingIds || []);
  for (const s of [...st.stones].sort((a, b) => a.y - b.y)) if (!s.out) stone(ctx, s, counting.has(s.id));
  if (st.thrown && !st.stones.includes(st.thrown)) stone(ctx, st.thrown, false);
  // People: thrower in the hack, sweepers with the running stone, skip at
  // the house calling the line.
  if (st.mode === 'aim' || st.mode === 'charge')
    curler(ctx, SHEET.hackX - 44, SHEET.centreY + 6, st.turnTeam, 'throw', t);
  if (st.mode === 'slide' && st.thrown && !st.thrown.out) {
    const s = st.thrown;
    curler(ctx, s.x + 20, s.y - 48, s.team, st.sweeping ? 'sweep' : 'stand', t);
    curler(ctx, s.x + 20, s.y + 48, s.team, st.sweeping ? 'sweep' : 'stand', t, 1);
  }
  curler(ctx, SHEET.teeX + 168, SHEET.centreY - 132, st.turnTeam, 'stand', t, -1);
  // Impact sparks and ice spray.
  for (const p of st.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  hud(ctx, st);
  bottomBar(ctx, st);
  overlay(ctx, st);
}

export { distToButton };
