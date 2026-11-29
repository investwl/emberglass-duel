// Scripted frames for the screenshots: each scenario places both fighters, feeds a fixed
// input tape into the real match loop and stops on a chosen frame, so the picture is the
// game's own code rendering a real moment, not a posed mock-up.

const N = { dir: 0, down: false, light: false, heavy: false, special: false, dashDir: 0 };
const frame = (p1 = N, p2 = N) => ({ players: [p1, p2], enter: false, mute: false, pause: false });

function freshFight(match, opts) {
  match.state = 'fight';
  match.banner = null;
  match.paused = false;
  match.round = opts.round ?? 2;
  match.a.reset(opts.aX, 1);
  match.b.reset(opts.bX, -1);
  match.a.roundWins = opts.winsA ?? 0;
  match.b.roundWins = opts.winsB ?? 0;
  match.a.hp = opts.hpA ?? 100;
  match.b.hp = opts.hpB ?? 100;
  match.a.guard = opts.guardA ?? 100;
  match.b.guard = opts.guardB ?? 100;
  match.timer = (opts.seconds ?? 57) * 60;
  match.hitstop = 0;
  match.comboInfo = null;
  match.winner = null;
  match.particles.items.length = 0;
  match.hud.reset();
  match.hud.hpShown = [match.a.hp, match.b.hp];
}

function advance(match, n, make = () => frame()) {
  for (let i = 0; i < n; i += 1) match.update(make(i), 1000 + i);
}

function until(match, predicate, limit, make = () => frame()) {
  for (let i = 0; i < limit; i += 1) {
    match.update(make(i), 1000 + i);
    if (predicate(match)) return i;
  }
  return -1;
}

/** Kestrel's lance lands on Wren at the end of a heavy thrust: the cover frame. */
function cover(match) {
  freshFight(match, { aX: 508, bX: 700, hpA: 76, hpB: 54, winsA: 1, winsB: 1, round: 3, seconds: 41, guardB: 62 });
  advance(match, 24);
  const hit = until(match, (m) => m.hitstop > 0, 80, (i) => frame(i < 2 ? { ...N, heavy: true } : N, { ...N, dir: -1 }));
  advance(match, hit >= 0 ? 3 : 0);
  match.comboInfo = null;
}

/** The full length of the Comet Lance, landed from outside a gauntlet's reach. */
function reach(match) {
  freshFight(match, { aX: 452, bX: 712, hpA: 88, hpB: 38, winsA: 1, winsB: 0, round: 2, seconds: 33, guardB: 74 });
  advance(match, 18);
  until(match, (m) => m.hitstop > 0, 90, (i) => frame(i < 2 ? { ...N, special: true } : N, { ...N, dir: -1 }));
  advance(match, 2);
  match.comboInfo = null;
}

/** Wren reads the thrust and guards: violet sparks, a guard bar taking the strain. */
function block(match) {
  freshFight(match, { aX: 528, bX: 690, hpA: 64, hpB: 82, winsA: 0, winsB: 1, round: 2, seconds: 48, guardB: 34 });
  advance(match, 16);
  until(match, (m) => m.hitstop > 0, 90, (i) => frame(i < 2 ? { ...N, heavy: true } : N, { ...N, dir: 1 }));
  advance(match, 2);
}

/** The round that ends it: Wren's health runs out and the K.O. lands. */
function ko(match) {
  freshFight(match, { aX: 520, bX: 682, hpA: 41, hpB: 9, winsA: 1, winsB: 0, round: 2, seconds: 26, guardB: 100 });
  advance(match, 20);
  until(match, (m) => m.state === 'ko', 120, (i) => frame(i < 2 ? { ...N, heavy: true } : N, N));
  advance(match, 20);
  match.comboInfo = null;
}

/** The title card, with both duelists named and the controls spelled out. */
function title(match) {
  match.state = 'title';
  match.banner = null;
  match.a.reset(430, 1);
  match.b.reset(850, -1);
  advance(match, 40);
}

export const SHOTS = { cover, reach, block, ko, title };

export function runShot(name, match) {
  const scenario = SHOTS[name] ?? cover;
  scenario(match);
  return match;
}
