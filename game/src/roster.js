// The two duelists, as data: who they are, how tall they stand, how fast they walk,
// and every colour the rig paints them with. Kestrel is a tall narrow silhouette with
// a long glass lance; Wren is short and wide with anchor gauntlets, so the two read
// apart even as flat black shapes.

export const ROSTER = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'Keeper of the Ember Lance',
    side: 'warm',
    height: 198,
    bodyHalf: 26,          // half the width of the pushbox
    hurtStand: 198,
    hurtCrouch: 128,
    walkForward: 2.35,
    walkBack: 1.85,
    dashSpeed: 7.4,
    dashFrames: 10,
    backdashSpeed: 6.2,
    backdashFrames: 13,
    hp: 100,
    weapon: 'lance',
    palette: {
      skin: '#f0c6a2',
      skinShade: '#c99574',
      cloth: '#3a1f33',
      clothLit: '#5c2c46',
      trim: '#ff8a3d',
      accent: '#ffd9a0',
      glow: '#ffb15c',
      glowHot: '#ffe9c4',
      metal: '#c8a86a',
      eye: '#ffd27a',
      aura: 'rgba(255,150,70,0.30)',
    },
  },
  wren: {
    id: 'wren',
    name: 'WREN',
    title: 'Warden of the Undercurrent',
    side: 'cold',
    height: 168,
    bodyHalf: 32,
    hurtStand: 168,
    hurtCrouch: 112,
    walkForward: 3.35,
    walkBack: 2.75,
    dashSpeed: 9.2,
    dashFrames: 9,
    backdashSpeed: 7.0,
    backdashFrames: 12,
    hp: 100,
    weapon: 'gauntlets',
    palette: {
      skin: '#d9b9a6',
      skinShade: '#a88377',
      cloth: '#173742',
      clothLit: '#235260',
      trim: '#63d6d0',
      accent: '#c9fff6',
      glow: '#7fe3dd',
      glowHot: '#e6fffb',
      metal: '#8fb9bd',
      eye: '#a8fff4',
      aura: 'rgba(90,200,210,0.28)',
    },
  },
};

export const FIGHTER_IDS = ['kestrel', 'wren'];

export function fighterDef(id) {
  const def = ROSTER[id];
  if (!def) throw new Error(`unknown fighter: ${id}`);
  return def;
}
