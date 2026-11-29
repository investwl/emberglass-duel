// The duel itself: rounds, the clock, hitstop, the KO that ends a round, and the winner
// screen. It owns the two fighters, routes every event a hit produces to sound and sparks,
// and decides when a round is over. Input only ever reaches a fighter through here.

import { RULES, clamp } from './config.js';
import { Fighter } from './fighter.js';
import { resolve } from './combat.js';
import { step as stepPhysics } from './physics.js';
import { ROSTER } from './roster.js';

const NEUTRAL = { dir: 0, down: false, light: false, heavy: false, special: false, dashDir: 0 };

export class Match {
  constructor({ audio, hud, particles }) {
    this.audio = audio;
    this.hud = hud;
    this.particles = particles;
    this.a = new Fighter(ROSTER.kestrel, 0);
    this.b = new Fighter(ROSTER.wren, 1);
    this.fighters = [this.a, this.b];
    this.world = { emit: (type, payload) => this.onEvent(type, payload) };
    this.time = 0;
    this.state = 'title';
    this.round = 1;
    this.timer = RULES.roundSeconds * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.flash = 0;
    this.koTimer = 0;
    this.introTimer = 0;
    this.banner = null;
    this.comboInfo = null;
    this.pendingKo = null;
    this.paused = false;
    this.winner = null;
    this.resetDuel();
    this.state = 'title';
  }

  resetDuel() {
    this.round = 1;
    this.a.roundWins = 0;
    this.b.roundWins = 0;
    this.winner = null;
    this.startRound(1);
    this.state = 'title';
  }

  startRound(n) {
    this.round = n;
    this.a.reset(430, 1);
    this.b.reset(850, -1);
    this.a.roundWins = this.a.roundWins ?? 0;
    this.b.roundWins = this.b.roundWins ?? 0;
    this.timer = RULES.roundSeconds * 60;
    this.introTimer = 0;
    this.koTimer = 0;
    this.hitstop = 0;
    this.comboInfo = null;
    this.pendingKo = null;
    this.state = 'intro';
    this.setBanner(`ROUND ${n}`, n === RULES.bestOf ? 'THE LAST ROUND' : 'FIRST TO TWO', 62);
    this.hud.reset();
    this.particles.items.length = 0;
    this.audio.play('round');
  }

  beginDuel() {
    this.a.roundWins = 0;
    this.b.roundWins = 0;
    this.winner = null;
    this.startRound(1);
  }

  setBanner(title, sub, life, color = '#ffe9c4') {
    this.banner = { title, sub, life, age: 0, color };
  }

  tickBanner() {
    if (!this.banner) return;
    this.banner.age += 1;
    if (this.banner.age >= this.banner.life) this.banner = null;
  }

  bannerAlpha() {
    if (!this.banner) return 0;
    const { age, life } = this.banner;
    const fadeIn = clamp(age / 6, 0, 1);
    const fadeOut = clamp((life - age) / 14, 0, 1);
    return Math.min(fadeIn, fadeOut);
  }

  onEvent(type, p) {
    switch (type) {
      case 'swing': {
        const heavy = p.move.id === 'heavy';
        const special = p.move.id === 'special';
        this.audio.play(special ? 'swingSpecial' : heavy ? 'swingHeavy' : 'swing');
        this.particles.dust(p.fighter.x, 574, p.fighter.facing, 'rgba(190,170,200,0.5)');
        break;
      }
      case 'active':
        break;
      case 'hit': {
        const heavy = p.heavy;
        this.particles.impact(p.x, p.y, heavy ? '#fff3d6' : '#ffd9a0', heavy ? 1.25 : 0.85);
        this.particles.spark(p.x, p.y, heavy ? '#ffe6b8' : '#ffd9a0', heavy ? 26 : 14, heavy ? 10 : 7);
        this.particles.text(p.x, p.y - 22, `-${p.damage}`, '#ffd9a0', heavy ? 28 : 20, 42);
        this.audio.play(heavy ? 'hitHeavy' : 'hit');
        this.flash = Math.max(this.flash, heavy ? 0.22 : 0.08);
        if (p.combo >= 2) {
          this.comboInfo = { side: p.attacker.index === 0 ? 'left' : 'right', count: p.combo, alpha: 1, hold: 48 };
        }
        break;
      }
      case 'block': {
        this.particles.blockSpark(p.x, p.y, '#c9b6ff');
        this.particles.text(p.x, p.y - 26, 'GUARD', '#c9b6ff', 16, 26);
        this.audio.play('block');
        break;
      }
      case 'guardbreak': {
        this.particles.guardBreak(p.x, p.y, '#c9b6ff');
        this.audio.play('guardbreak');
        this.shake = Math.max(this.shake, 11);
        this.flash = Math.max(this.flash, 0.3);
        break;
      }
      case 'ko': {
        this.particles.koBurst(p.x, p.y, '#ffcf9a');
        this.audio.play('ko');
        this.shake = 14;
        this.flash = 0.85;
        this.pendingKo = p.fighter;
        break;
      }
      case 'dash':
        this.particles.dust(p.fighter.x, 574, p.fighter.facing, 'rgba(200,190,220,0.45)');
        this.audio.play('dash');
        break;
      default:
        break;
    }
  }

  update(input, frame) {
    this.time += 1;
    if (this.state === 'title') {
      if (input.enter) {
        this.audio.play('ui');
        this.beginDuel();
      }
    } else if (this.state === 'intro') {
      this.introStep();
    } else if (this.state === 'fight') {
      this.fightStep(input);
    } else if (this.state === 'ko') {
      this.koStep();
    } else if (this.state === 'matchEnd') {
      if (input.enter) {
        this.audio.play('ui');
        this.beginDuel();
      }
    }
    this.tickBanner();
    this.particles.update();
    this.shake *= 0.87;
    if (this.shake < 0.15) this.shake = 0;
    this.flash *= 0.84;
    if (this.comboInfo) {
      this.comboInfo.hold -= 1;
      if (this.comboInfo.hold < 0) this.comboInfo.alpha -= 0.05;
      if (this.comboInfo.alpha <= 0) this.comboInfo = null;
    }
    this.hud.update(this.fighters);
  }

  introStep() {
    this.introTimer += 1;
    if (this.introTimer === 54) this.setBanner('FIGHT', 'READ THE REACH', 48, '#ffd9a0');
    if (this.introTimer === 54) this.audio.play('bell');
    if (this.introTimer >= RULES.introFrames) {
      this.state = 'fight';
      this.banner = null;
    }
    this.a.update(NEUTRAL, this.b, this.world);
    this.b.update(NEUTRAL, this.a, this.world);
    stepPhysics(this.fighters);
  }

  fightStep(input) {
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      return;
    }
    this.a.update(input.players[0], this.b, this.world);
    this.b.update(input.players[1], this.a, this.world);
    stepPhysics(this.fighters);
    const r = resolve(this.a, this.b, this.world);
    if (r.hitstop > 0) this.hitstop = r.hitstop;
    if (r.shake > this.shake) this.shake = r.shake;
    this.timer -= 1;
    if (this.pendingKo) {
      this.enterKo();
      return;
    }
    if (this.timer <= 0) this.timeOut();
  }

  enterKo() {
    this.state = 'ko';
    this.koTimer = 0;
    this.koLoser = this.pendingKo;
    this.pendingKo = null;
    this.setBanner('K.O.', '', 96, '#ff8a4c');
    this.audio.play('bell');
  }

  timeOut() {
    this.timer = 0;
    this.state = 'ko';
    this.koTimer = 0;
    this.koLoser = null;
    const byHp = this.a.hp === this.b.hp ? null : this.a.hp > this.b.hp ? this.b : this.a;
    this.setBanner('TIME', byHp ? `${byHp.def.name} HOLDS THE BRIDGE` : 'NEITHER YIELDS', 90, '#ffd9a0');
    this.audio.play('bell');
    this.timeoutWinner = byHp;
  }

  koStep() {
    this.koTimer += 1;
    this.a.update(NEUTRAL, this.b, this.world);
    this.b.update(NEUTRAL, this.a, this.world);
    stepPhysics(this.fighters);
    if (this.koTimer === 76) {
      const winner = this.roundWinner();
      if (winner) {
        this.setBanner(`${winner.def.name} TAKES ROUND ${this.round}`, '', 78, winner.def.palette.trim);
      } else {
        this.setBanner('ROUND DRAWN', 'NO ONE SCORES', 78, '#ffe9c4');
      }
      this.audio.play('round');
    }
    if (this.koTimer >= RULES.koHold) this.finishRound();
  }

  roundWinner() {
    if (this.koLoser) return this.koLoser === this.a ? this.b : this.a;
    if (this.timeoutWinner !== undefined) return this.timeoutWinner;
    return null;
  }

  finishRound() {
    const winner = this.roundWinner();
    this.timeoutWinner = undefined;
    if (winner) winner.roundWins = (winner.roundWins ?? 0) + 1;
    if (winner && winner.roundWins >= 2) {
      this.winner = winner;
      this.state = 'matchEnd';
      winner.setState('win');
      this.audio.play('bell');
      return;
    }
    this.startRound(this.round + 1);
  }

  /** Everything the renderer and HUD need for one frame. */
  scene() {
    return {
      fighters: this.fighters,
      particles: this.particles,
      shake: this.shake,
      flash: this.flash,
      time: this.time,
      state: this.state,
      banner: this.banner ? {
        title: this.banner.title,
        sub: this.banner.sub,
        alpha: this.bannerAlpha(),
        scale: 1 + 0.06 * Math.exp(-this.banner.age / 7),
        color: this.banner.color,
      } : null,
      comboInfo: this.comboInfo,
      timer: this.timer / 60,
      winner: this.winner,
    };
  }
}
