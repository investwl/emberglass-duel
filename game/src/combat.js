// Where the two bodies meet: live hitboxes against hurtboxes, the guard rules, chip damage,
// guard break, pushback and the freeze frames that make a landed hit feel like a landed hit.
// Bands are the mix-up: 'high' passes over a duck, 'low' passes under a standing guard, 'mid'
// is stopped either way. A guard that eats too much breaks and leaves its owner wide open.

import { RULES, STAGE, clamp } from './config.js';
import { hitbox, hurtbox, boxesOverlap, bandConnects } from './physics.js';

function overlapPoint(hb, hu) {
  const x1 = Math.max(hb.x1, hu.x1);
  const x2 = Math.min(hb.x2, hu.x2);
  const y1 = Math.max(hb.y1, hu.y1);
  const y2 = Math.min(hb.y2, hu.y2);
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

function isBlocked(move, defender) {
  if (!defender.blocking) return false;
  if (move.band === 'mid') return true;
  if (move.band === 'low') return defender.blockLow;
  if (move.band === 'high') return !defender.blockLow;
  return false;
}

function shove(fighter, amount) {
  fighter.x = clamp(fighter.x + amount, STAGE.left, STAGE.right);
}

function applyHit(attacker, defender, move, world, blocked) {
  const point = overlapPoint(hitbox(attacker), hurtbox(defender));
  attacker.hasHit = true;
  attacker.vx = -attacker.facing * Math.min(2.4, move.push * 0.12);

  if (blocked) {
    const chip = Math.max(0.5, move.chip * RULES.chipScale);
    defender.hp = Math.max(0, defender.hp - chip);
    defender.guard = Math.max(0, defender.guard - move.guardCost);
    defender.takeHit('blockstun', move.blockstun);
    shove(defender, attacker.facing * move.push * 0.55);
    shove(attacker, -attacker.facing * move.push * 0.18);
    world.emit('block', { x: point.x, y: point.y, move, fighter: defender, attacker });
    let hitstop = Math.max(2, Math.round(move.hitstop * 0.6));
    if (defender.guard <= 0) {
      defender.guard = RULES.guardBreakReset;
      defender.takeHit('stagger', RULES.guardBreakStun);
      defender.guard = RULES.guardBreakReset;
      world.emit('guardbreak', { x: point.x, y: point.y, fighter: defender });
      hitstop += 10;
    }
    if (defender.hp <= 0) {
      defender.knockOut();
      world.emit('ko', { fighter: defender, point });
    }
    return { hitstop, shake: blocked ? 2 : 3, blocked: true, point };
  }

  const wasStunned = defender.state === 'hitstun';
  defender.combo = wasStunned ? defender.combo + 1 : 1;
  defender.hp = Math.max(0, defender.hp - move.damage);
  const stun = move.knockdown ? Math.round(move.hitstun * 1.6) : move.hitstun;
  defender.takeHit('hitstun', stun);
  shove(defender, attacker.facing * move.push);
  shove(attacker, -attacker.facing * move.push * 0.12);
  world.emit('hit', {
    x: point.x, y: point.y, move, damage: move.damage,
    combo: defender.combo, heavy: move.damage >= 12, attacker, fighter: defender,
  });
  if (defender.hp <= 0) {
    defender.knockOut();
    world.emit('ko', { fighter: defender, point });
  }
  return { hitstop: move.hitstop, shake: move.damage >= 12 ? 7 : 3, blocked: false, point };
}

/**
 * Resolve both fighters' live hitboxes this frame. Returns the freeze frames the caller
 * should hold and how hard the screen should shake; everything else is emitted as events.
 */
export function resolve(a, b, world) {
  const hits = [];
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (!attacker.moveLive || attacker.hasHit) continue;
    const hb = hitbox(attacker);
    if (!hb) continue;
    const hu = hurtbox(defender);
    if (!boxesOverlap(hb, hu)) continue;
    if (!bandConnects(hb.band, defender)) {
      world.emit('whiff', { x: (hb.x1 + hb.x2) / 2, y: (hb.y1 + hb.y2) / 2, band: hb.band, attacker });
      continue;
    }
    const blocked = isBlocked(hb.move, defender) && defender.state !== 'ko';
    hits.push({ attacker, defender, move: hb.move, blocked });
  }
  if (hits.length === 0) return { hitstop: 0, shake: 0 };

  const clash = hits.length === 2;
  let hitstop = 0;
  let shake = 0;
  for (const hit of hits) {
    const r = applyHit(hit.attacker, hit.defender, hit.move, world, hit.blocked);
    hitstop = Math.max(hitstop, r.hitstop);
    shake = Math.max(shake, r.shake);
  }
  if (clash) {
    hitstop += 3;
    shake += 3;
    world.emit('clash', { a, b });
  }
  return { hitstop, shake };
}
