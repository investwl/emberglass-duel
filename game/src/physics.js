// The bridge is a line, not a plane: fighters have one x, stand on STAGE.floor, and can
// never pass each other. This module owns the boxes and the separation that keeps two
// bodies from occupying the same square of bridge.

import { STAGE, clamp } from './config.js';

export const CROUCH_HEIGHT = 92;
export const HIT_BAND = 46;      // thickness of an attack's hitbox

export function pushbox(f) {
  const half = f.def.bodyHalf;
  return { x1: f.x - half, x2: f.x + half };
}

export function hurtbox(f) {
  const height = f.crouched ? CROUCH_HEIGHT : f.def.height;
  return { x1: f.x - f.def.bodyHalf, x2: f.x + f.def.bodyHalf, y1: STAGE.floor - height, y2: STAGE.floor };
}

/** The live hitbox of a fighter's attack, or null when nothing is out. */
export function hitbox(f) {
  if (!f.move || !f.moveLive) return null;
  const m = f.move;
  const near = f.x + f.facing * (f.def.bodyHalf - 6);
  const far = f.x + f.facing * (f.def.bodyHalf + m.reach);
  const x1 = Math.min(near, far);
  const x2 = Math.max(near, far);
  const y1 = STAGE.floor - m.height - HIT_BAND / 2;
  const y2 = STAGE.floor - m.height + HIT_BAND / 2;
  return { x1, x2, y1, y2, band: m.band, move: m };
}

export function boxesOverlap(a, b) {
  return a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;
}

/** True when a move of this band connects with a body crouched or standing this way. */
export function bandConnects(band, defender) {
  const h = defender.crouched ? CROUCH_HEIGHT : defender.def.height;
  if (band === 'high') return h > 110;     // a high cut passes over a ducked head
  return true;
}

/** Apply a fighter's velocity, keep it on the bridge, then push overlapping bodies apart. */
export function step(fighters) {
  for (const f of fighters) {
    f.x += f.vx;
    f.x = clamp(f.x, STAGE.left, STAGE.right);
  }
  if (fighters.length < 2) return;
  const [a, b] = fighters;
  const gap = Math.abs(a.x - b.x);
  const minGap = a.def.bodyHalf + b.def.bodyHalf;
  if (gap < minGap) {
    const push = (minGap - gap) / 2;
    const sign = a.x <= b.x ? 1 : -1;
    a.x -= push * sign;
    b.x += push * sign;
    a.x = clamp(a.x, STAGE.left, STAGE.right);
    b.x = clamp(b.x, STAGE.left, STAGE.right);
    const still = Math.abs(a.x - b.x);
    if (still < minGap) {
      // One body is against a wall: the other yields the rest of the gap.
      const rest = minGap - still;
      if (a.x <= STAGE.left + 0.5) b.x += rest * sign;
      else if (b.x >= STAGE.right - 0.5) a.x -= rest * sign;
    }
  }
}

/** Distance between two fighters' body edges (negative when overlapping). */
export function gapBetween(a, b) {
  return Math.abs(a.x - b.x) - (a.def.bodyHalf + b.def.bodyHalf);
}
