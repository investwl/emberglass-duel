// Frame data: every attack either duelist owns, written as the numbers the simulation
// reads. Reach is measured in pixels past the fighter's own body edge, so a long thrust
// visibly lands from further away than a gauntlet hook. Recovery is the price of that
// reach: Kestrel's lance is the longest and slowest move in the game and the easiest to
// punish, Wren's fists are short but come back fast enough to keep pressing.
//
// band: 'high' passes over a crouching fighter, 'low' passes under a standing block,
//       'mid' is blocked either way. That is the whole mix-up triangle.

export const MOVES = {
  kestrel: {
    light: {
      id: 'light', name: 'Glass Jab', key: 'LIGHT',
      startup: 6, active: 3, recovery: 11,
      damage: 6, chip: 1, reach: 86, height: 108, band: 'mid',
      hitstun: 15, blockstun: 9, push: 6, hitstop: 5, guardCost: 7,
      sfx: 'swipe', trail: 'thin', knockdown: false,
    },
    heavy: {
      id: 'heavy', name: 'Long Thrust', key: 'HEAVY',
      startup: 16, active: 5, recovery: 27,
      damage: 14, chip: 3, reach: 152, height: 142, band: 'high',
      hitstun: 24, blockstun: 16, push: 22, hitstop: 9, guardCost: 15,
      sfx: 'thrust', trail: 'long', knockdown: false,
    },
    low: {
      id: 'low', name: 'Sweeping Cut', key: 'CROUCH + LIGHT',
      startup: 9, active: 3, recovery: 17,
      damage: 8, chip: 2, reach: 118, height: 30, band: 'low',
      hitstun: 18, blockstun: 11, push: 10, hitstop: 6, guardCost: 9,
      sfx: 'sweep', trail: 'arc', knockdown: false,
    },
    special: {
      id: 'special', name: 'Comet Lance', key: 'SPECIAL',
      startup: 20, active: 6, recovery: 35,
      damage: 18, chip: 5, reach: 210, height: 146, band: 'high',
      hitstun: 30, blockstun: 20, push: 34, hitstop: 12, guardCost: 22,
      sfx: 'comet', trail: 'beam', knockdown: true, cooldown: 420, advance: 34,
    },
  },
  wren: {
    light: {
      id: 'light', name: 'Tide Jab', key: 'LIGHT',
      startup: 4, active: 3, recovery: 8,
      damage: 5, chip: 1, reach: 60, height: 100, band: 'mid',
      hitstun: 13, blockstun: 8, push: 5, hitstop: 4, guardCost: 6,
      sfx: 'swipe', trail: 'thin', knockdown: false,
    },
    heavy: {
      id: 'heavy', name: 'Anchor Hook', key: 'HEAVY',
      startup: 10, active: 4, recovery: 19,
      damage: 12, chip: 3, reach: 84, height: 132, band: 'high',
      hitstun: 22, blockstun: 14, push: 16, hitstop: 8, guardCost: 14,
      sfx: 'hook', trail: 'arc', knockdown: false,
    },
    low: {
      id: 'low', name: 'Undertow', key: 'CROUCH + LIGHT',
      startup: 6, active: 3, recovery: 12,
      damage: 7, chip: 2, reach: 74, height: 28, band: 'low',
      hitstun: 16, blockstun: 10, push: 8, hitstop: 5, guardCost: 8,
      sfx: 'sweep', trail: 'arc', knockdown: false,
    },
    special: {
      id: 'special', name: 'Breakwater', key: 'SPECIAL',
      startup: 12, active: 5, recovery: 23,
      damage: 15, chip: 4, reach: 76, height: 118, band: 'mid',
      hitstun: 26, blockstun: 18, push: 26, hitstop: 11, guardCost: 20,
      sfx: 'surge', trail: 'burst', knockdown: true, cooldown: 300, advance: 128,
    },
  },
};

export function moveOf(fighterId, moveId) {
  const set = MOVES[fighterId];
  if (!set) throw new Error(`unknown fighter moves: ${fighterId}`);
  const move = set[moveId];
  if (!move) throw new Error(`unknown move: ${fighterId}.${moveId}`);
  return move;
}

/** Total frames a move occupies, startup through recovery. */
export function moveLength(move) {
  return move.startup + move.active + move.recovery;
}

/** True on the frames the hitbox is live. */
export function isActiveFrame(move, frame) {
  return frame >= move.startup && frame < move.startup + move.active;
}
