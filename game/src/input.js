// Keyboard and mouse, read once a frame. Movement is held; attacks are edge-triggered and
// buffered for a few frames so a press during recovery still comes out when it can, which is
// what makes the controls feel like they answer you. A direction tapped twice quickly asks
// for a dash, the way an arcade stick would read it.

const BUFFER_FRAMES = 8;
const DOUBLE_TAP_FRAMES = 13;

export const KEYMAP = [
  { left: ['KeyA'], right: ['KeyD'], down: ['KeyS'], light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], down: ['ArrowDown'], light: ['KeyK'], heavy: ['KeyL'], special: ['KeyM', 'Semicolon'] },
];

export class Input {
  constructor(target = window) {
    this.held = new Set();
    this.fresh = new Set();          // actions that went down since the last poll
    this.frame = 0;
    this.lastTap = [{ left: -999, right: -999 }, { left: -999, right: -999 }];
    this.dashAsk = [{ dir: 0, frame: -999 }, { dir: 0, frame: -999 }];
    this.buffered = [
      { light: -999, heavy: -999, special: -999 },
      { light: -999, heavy: -999, special: -999 },
    ];
    this.system = { enter: -999, mute: -999, pause: -999 };
    this.mouseLight = -999;
    this.mouseHeavy = -999;
    this.started = false;            // first input unlocks WebAudio
    this.onFirstInput = null;
    this._bind(target);
  }

  _note(action, player) {
    this.fresh.add(`${player}:${action}`);
    if (!this.started) {
      this.started = true;
      if (this.onFirstInput) this.onFirstInput();
    }
  }

  _bind(target) {
    target.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space', 'Semicolon', 'Slash'].includes(code)) e.preventDefault();
      this.held.add(code);
      if (code === 'Enter') { this.system.enter = this.frame; this._note('enter', 'sys'); return; }
      if (code === 'KeyM') { this.system.mute = this.frame; this._note('mute', 'sys'); return; }
      if (code === 'Escape' || code === 'KeyP') { this.system.pause = this.frame; this._note('pause', 'sys'); return; }
      KEYMAP.forEach((map, player) => {
        for (const action of ['left', 'right', 'down', 'light', 'heavy', 'special']) {
          if (map[action].includes(code)) this._note(action, player);
        }
      });
    });
    target.addEventListener('keyup', (e) => { this.held.delete(e.code); });
    target.addEventListener('blur', () => this.held.clear());
    target.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouseLight = this.frame; this._note('light', 0); }
      if (e.button === 2) { this.mouseHeavy = this.frame; this._note('heavy', 0); }
      this._note('enter', 'sys');
      this.system.enter = this.frame;
    });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _isHeld(player, action) {
    return KEYMAP[player][action].some((code) => this.held.has(code));
  }

  /**
   * Advance one frame and return what each player asked for. `consumed` marks attack
   * presses the fighter actually used, so a buffered press is not spent twice.
   */
  poll(frame) {
    this.frame = frame;
    const players = [0, 1].map((p) => {
      const left = this._isHeld(p, 'left');
      const right = this._isHeld(p, 'right');
      const down = this._isHeld(p, 'down');
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      for (const side of ['left', 'right']) {
        if (this.fresh.has(`${p}:${side}`)) {
          const tap = this.lastTap[p][side];
          if (frame - tap <= DOUBLE_TAP_FRAMES) {
            this.dashAsk[p] = { dir: side === 'right' ? 1 : -1, frame };
          }
          this.lastTap[p][side] = frame;
        }
      }
      for (const action of ['light', 'heavy', 'special']) {
        if (this.fresh.has(`${p}:${action}`)) this.buffered[p][action] = frame;
      }
      const dash = this.dashAsk[p];
      return {
        dir,
        down,
        light: frame - this.buffered[p].light <= BUFFER_FRAMES,
        heavy: frame - this.buffered[p].heavy <= BUFFER_FRAMES,
        special: frame - this.buffered[p].special <= BUFFER_FRAMES,
        dashDir: frame - dash.frame <= 2 ? dash.dir : 0,
      };
    });
    this.fresh.clear();
    return {
      players,
      enter: frame - this.system.enter <= 2,
      mute: frame - this.system.mute <= 2,
      pause: frame - this.system.pause <= 2,
    };
  }

  /** Spend a buffered attack so the same press cannot trigger two moves. */
  consume(player, action) {
    this.buffered[player][action] = -999;
  }

  /** Spend the dash request once the fighter has started dashing. */
  consumeDash(player) {
    this.dashAsk[player].frame = -999;
  }
}
