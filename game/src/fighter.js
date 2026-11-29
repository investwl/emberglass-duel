// One duelist's body and state machine. A fighter knows nothing about the other except
// where it stands; it reads a frame of input, decides whether it is idle, walking,
// ducking, guarding, dashing or committed to an attack, and moves its own frame counters.
// Everything that hurts somebody lives in combat.js, so the states here stay readable.

import { RULES, clamp } from './config.js';
import { moveOf, moveLength, isActiveFrame } from './moves.js';

const STUN_STATES = new Set(['hitstun', 'blockstun', 'stagger']);

export class Fighter {
  constructor(def, index) {
    this.def = def;
    this.index = index;
    this.reset(0, 1);
  }

  reset(x, facing) {
    this.x = x;
    this.facing = facing;
    this.vx = 0;
    this.hp = this.def.hp;
    this.guard = RULES.guardMax;
    this.state = 'idle';
    this.stateFrame = 0;
    this.stateTotal = 0;
    this.move = null;
    this.moveFrame = 0;
    this.moveLive = false;
    this.hasHit = false;
    this.cooldown = 0;
    this.cooldownMax = 1;
    this.flash = 0;
    this.blocking = false;
    this.blockLow = false;
    this.combo = 0;
    this.comboShown = 0;
    this.walkPhase = 0;
    this.bob = 0;
    this.lastMove = '';
    this.hitTaken = 0;
    this.dashTrail = 0;
  }

  get crouched() {
    return this.state === 'crouch' || (this.state === 'attack' && this.move && this.move.band === 'low');
  }

  get grounded() {
    return true;
  }

  get stunned() {
    return STUN_STATES.has(this.state);
  }

  get attacking() {
    return this.state === 'attack';
  }

  get alive() {
    return this.state !== 'ko';
  }

  get specialReady() {
    return this.cooldown <= 0;
  }

  setState(state, frames = 0) {
    this.state = state;
    this.stateFrame = 0;
    this.stateTotal = frames;
  }

  startMove(moveId, world) {
    const move = moveOf(this.def.id, moveId);
    this.move = move;
    this.moveFrame = 0;
    this.moveLive = false;
    this.hasHit = false;
    this.lastMove = moveId;
    this.state = 'attack';
    this.stateFrame = 0;
    this.stateTotal = moveLength(move);
    this.vx = 0;
    if (move.cooldown) {
      this.cooldown = move.cooldown;
      this.cooldownMax = move.cooldown;
    }
    if (world) world.emit('swing', { fighter: this, move });
  }

  advanceMove(world) {
    const move = this.move;
    this.moveFrame += 1;
    this.stateFrame += 1;
    if (move.advance && this.moveFrame <= move.startup) {
      this.vx = this.facing * (move.advance / move.startup);
    } else {
      this.vx *= 0.55;
      if (Math.abs(this.vx) < 0.05) this.vx = 0;
    }
    const wasLive = this.moveLive;
    this.moveLive = isActiveFrame(move, this.moveFrame);
    if (this.moveLive && !wasLive && world) world.emit('active', { fighter: this, move });
    if (this.moveFrame >= moveLength(move)) {
      this.move = null;
      this.moveLive = false;
      this.setState('idle');
    }
  }

  /** Free movement and attacks: only reachable when not committed to anything. */
  think(input, foe, world) {
    const dir = input.dir;
    const away = dir === -this.facing;
    this.facing = foe.x >= this.x ? 1 : -1;

    if (input.special && this.specialReady && this.cooldown <= 0) {
      this.startMove('special', world);
      return;
    }
    if (input.heavy) {
      this.startMove('heavy', world);
      return;
    }
    if (input.light) {
      this.startMove(input.down ? 'low' : 'light', world);
      return;
    }
    if (input.dashDir !== 0) {
      const forward = input.dashDir === this.facing;
      this.vx = input.dashDir * (forward ? this.def.dashSpeed : this.def.backdashSpeed);
      this.setState('dash', forward ? this.def.dashFrames : this.def.backdashFrames);
      this.dashTrail = this.stateTotal;
      if (world) world.emit('dash', { fighter: this, forward });
      return;
    }
    if (input.down) {
      this.vx = 0;
      this.setState('crouch');
      return;
    }
    if (dir !== 0) {
      const forward = dir === this.facing;
      this.vx = dir * (forward ? this.def.walkForward : this.def.walkBack);
      this.walkPhase += 0.22 * (forward ? 1 : -1);
      this.setState('walk');
      return;
    }
    this.vx = 0;
    this.setState('idle');
  }

  update(input, foe, world) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.09);
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - 1);

    if (this.state === 'ko' || this.state === 'win') {
      this.stateFrame += 1;
      this.vx *= 0.86;
      return;
    }
    if (this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'stagger') {
      this.stateFrame += 1;
      this.vx *= 0.82;
      if (this.stateFrame >= this.stateTotal) {
        this.setState('idle');
        this.combo = 0;
      }
      return;
    }
    if (this.state === 'attack') {
      this.advanceMove(world);
      return;
    }
    if (this.state === 'dash') {
      this.stateFrame += 1;
      this.vx *= 0.87;
      if (this.stateFrame >= this.stateTotal) this.setState('idle');
      return;
    }

    this.bob += 0.045;
    this.think(input, foe, world);

    // Guarding is holding away from the opponent; ducking while guarding guards low.
    const away = input.dir === -this.facing;
    this.blocking = away && (this.state === 'walk' || this.state === 'crouch');
    this.blockLow = this.blocking && input.down;

    if (!this.blocking && this.state !== 'crouch') {
      this.guard = clamp(this.guard + RULES.guardRegen, 0, RULES.guardMax);
    }
  }

  /** The frame the body takes a hit: state and counters are set by combat.js. */
  takeHit(kind, frames) {
    this.setState(kind, frames);
    this.move = null;
    this.moveLive = false;
    this.blocking = false;
    this.flash = 1;
    this.hitTaken += 1;
  }

  knockOut() {
    this.setState('ko');
    this.vx = -this.facing * 2.2;
    this.move = null;
    this.moveLive = false;
    this.blocking = false;
  }
}
