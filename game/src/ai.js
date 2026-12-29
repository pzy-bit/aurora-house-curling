// The Aurora skip: reads the house the way a club curler would and calls a
// shot — draw behind cover, guard the front, freeze, or take the shot stone
// out — then throws it with honest, difficulty-scaled error.
import { SHEET, distToButton, inHouse, lying, speedFor } from './physics.js';

const gauss = (rng) => (rng() + rng() + rng() - 1.5) / 1.5; // -1..1, centred

// Plan one throw. Returns {angle, speed, spin, call} from the hack.
export function planShot(stones, team, stonesLeft, difficulty, rng = Math.random) {
  const live = stones.filter((s) => !s.out);
  const mine = live.filter((s) => s.team === team);
  const theirs = live.filter((s) => s.team !== team);
  const picture = lying(live);
  const shotStone = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const err = difficulty === 'pro' ? 0.45 : 1; // pro skip, steadier hand

  let target, arrival, call;
  const late = stonesLeft <= 2;
  if (shotStone && picture && picture.team !== team && (late || distToButton(shotStone) < 74)) {
    // Takeout: arrive with pace, aim at the shot stone's near edge.
    target = { x: shotStone.x, y: shotStone.y };
    arrival = 210 + rng() * 70;
    call = 'Takeout — clear the shot stone';
  } else if (myBest && picture && picture.team === team && distToButton(myBest) < 96 && stonesLeft > 2) {
    // Sitting shot: put a guard in front of it.
    target = { x: SHEET.teeX - 235 - rng() * 40, y: myBest.y + gauss(rng) * 26 };
    arrival = 0;
    call = 'Guard — cover the shot stone';
  } else if (shotStone && myBest && picture && picture.team !== team && rng() < 0.4) {
    // Freeze onto their stone and steal the count.
    target = { x: shotStone.x - 40, y: shotStone.y + gauss(rng) * 14 };
    arrival = 26;
    call = 'Freeze — snuggle up to theirs';
  } else {
    // Draw to the button, or behind an existing guard when one stands.
    const guard = live.filter((s) => s.x > SHEET.hogX && s.x < SHEET.teeX - 170)
      .sort((a, b) => Math.abs(a.y - SHEET.centreY) - Math.abs(b.y - SHEET.centreY))[0];
    target = guard && rng() < 0.65
      ? { x: SHEET.teeX - 28 + gauss(rng) * 30, y: guard.y + gauss(rng) * 20 }
      : { x: SHEET.teeX + gauss(rng) * 34, y: SHEET.centreY + gauss(rng) * 40 };
    arrival = 0;
    call = guard ? 'Draw behind the guard' : 'Draw to the button';
  }

  const spin = target.y >= SHEET.centreY ? -1 : 1;
  // Curl bends the stone toward its spin side as it slows; aim off to allow.
  const drift = spin * (arrival > 120 ? 16 : 52);
  const aimY = target.y - drift;
  const dx = target.x - SHEET.hackX, dy = aimY - SHEET.centreY;
  const distance = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) + gauss(rng) * 0.0062 * err;
  const speed = speedFor(distance, arrival) * (1 + gauss(rng) * 0.021 * err);
  return { angle, speed, spin, call, sweep: rng() < 0.75 };
}

// A suggested call for the human, shown beside the power meter.
export function suggestCall(stones, team, stonesLeft) {
  const picture = lying(stones);
  if (!stones.some((s) => !s.out)) return 'Lead stone: draw to the button';
  if (picture && picture.team !== team)
    return stonesLeft <= 2 ? 'You are down: takeout or a draw for shot' : 'They lie shot: draw around or hit it';
  if (picture && picture.team === team)
    return `You lie ${picture.points}: guard it or add another`;
  return 'House is open: draw to the button';
}
