// Every tuning number the duel uses, in one place: the canvas, the bridge it is fought on,
// the round rules, and the shared colour ramps the renderer and the HUD both draw from.

export const VIEW = { w: 1280, h: 720 };

// The bridge is a flat plane: fighters stand on `floor` and never leave [left, right].
export const STAGE = {
  floor: 574,
  left: 104,
  right: 1176,
  horizon: 372,
  lanterns: [186, 1094],
};

export const RULES = {
  bestOf: 3,            // first to two rounds takes the duel
  roundSeconds: 99,
  introFrames: 108,     // "ROUND 1" then "FIGHT"
  koHold: 156,          // frames the KO / round banner stays before the next round
  matchHold: 999999,    // the winner screen waits for ENTER
  guardMax: 100,
  guardRegen: 0.045,    // per frame, only while not blocking
  guardBreakStun: 54,
  guardBreakReset: 46,
  chipScale: 0.55,      // chip damage as a share of the move's damage
  hitstopScale: 1,      // frames of freeze per point of a move's hitstop
  wallBounce: 0.35,
};

// Shared palette. Warm side (Kestrel) against cold side (Wren), on a neutral dusk bridge.
export const INK = {
  void: '#07060c',
  skyTop: '#131029',
  skyMid: '#2b1f3d',
  skyLow: '#6b3a3f',
  sun: '#ff9a5a',
  ridge: '#1b1426',
  ridgeFar: '#241a33',
  bridge: '#2a2233',
  bridgeLit: '#4a3b4d',
  plank: '#332839',
  rail: '#181320',
  ember: '#ffb15c',
  emberHot: '#ffe6b8',
  tide: '#7fd7d1',
  tideDeep: '#2f8f9a',
  bone: '#f4ead8',
  text: '#f6f0e4',
  dim: '#a294b4',
  hpWarm: '#ff8a4c',
  hpCold: '#59c9d6',
  guard: '#c9b6ff',
  danger: '#ff4d5e',
};

export const FONT = {
  display: '"Trebuchet MS", "Gill Sans", ui-sans-serif, system-ui, sans-serif',
  body: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif',
};

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeIn = (t) => t * t;
