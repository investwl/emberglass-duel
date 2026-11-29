// The bodies. A pose is a handful of named points in a local frame (feet at 0,0, facing
// right, up is negative y); states blend between poses, and the drawing turns those points
// into limbs, cloth and steel. Kestrel is narrow and tall with a lance that doubles her
// reach; Wren is short and wide with gauntlets, so the silhouettes never blur together.

import { lerp, clamp, easeOut } from './config.js';

const BASE = {
  pelvis: [0, -92], chest: [6, -156], head: [10, -184],
  shoulderF: [14, -150], elbowF: [26, -120], handF: [32, -98],
  shoulderB: [-2, -150], elbowB: [-14, -120], handB: [-8, -96],
  hipF: [6, -90], kneeF: [12, -46], footF: [16, 0],
  hipB: [-6, -90], kneeB: [-12, -46], footB: [-18, 0],
  tip: [52, -250],
};

const P = (over) => ({ ...BASE, ...over });

const WALK_A = P({
  hipF: [10, -90], kneeF: [26, -50], footF: [34, 0],
  hipB: [-8, -90], kneeB: [-20, -48], footB: [-26, 0],
  handF: [24, -104], elbowF: [22, -122], handB: [-14, -100], tip: [44, -244],
  chest: [8, -154], head: [12, -182],
});

const WALK_B = P({
  hipF: [2, -90], kneeF: [2, -46], footF: [2, 0],
  hipB: [-2, -90], kneeB: [-4, -46], footB: [-6, 0],
  handF: [38, -100], elbowF: [28, -122], handB: [-2, -104], tip: [58, -240],
  chest: [4, -158], head: [8, -186],
});

const CROUCH = P({
  pelvis: [-2, -62], chest: [8, -118], head: [12, -144],
  shoulderF: [14, -114], elbowF: [24, -86], handF: [30, -62],
  shoulderB: [-2, -114], elbowB: [-12, -88], handB: [-6, -64],
  hipF: [10, -60], kneeF: [26, -34], footF: [22, 0],
  hipB: [-10, -60], kneeB: [-24, -32], footB: [-24, 0],
  tip: [64, -186],
});

const GUARD = P({
  chest: [-2, -154], head: [0, -182],
  shoulderF: [8, -148], elbowF: [24, -134], handF: [34, -140],
  shoulderB: [-8, -148], elbowB: [10, -132], handB: [24, -154],
  footF: [14, 0], footB: [-22, 0], kneeB: [-20, -48],
  tip: [30, -226],
});

const GUARD_LOW = P({
  ...CROUCH,
  chest: [2, -116], head: [4, -142],
  elbowF: [20, -92], handF: [34, -100],
  elbowB: [4, -94], handB: [24, -110],
  tip: [40, -196],
});

const LIGHT_WIND = P({
  chest: [-2, -154], head: [2, -182],
  shoulderF: [6, -148], elbowF: [2, -124], handF: [8, -108], tip: [24, -206],
  handB: [-16, -104],
});

const LIGHT_HIT = P({
  chest: [14, -154], head: [18, -180],
  shoulderF: [20, -148], elbowF: [44, -134], handF: [62, -118], tip: [124, -146],
  handB: [-18, -110], footF: [22, 0],
});

const HEAVY_WIND = P({
  pelvis: [-8, -90], chest: [-12, -152], head: [-8, -180],
  shoulderF: [0, -146], elbowF: [-16, -122], handF: [-18, -104], tip: [6, -212],
  handB: [-24, -110], footB: [-28, 0], kneeB: [-24, -48],
});

const HEAVY_HIT = P({
  pelvis: [14, -84], chest: [30, -146], head: [36, -172],
  shoulderF: [36, -142], elbowF: [60, -140], handF: [86, -138], tip: [186, -150],
  shoulderB: [-2, -142], elbowB: [-18, -118], handB: [-14, -96],
  hipF: [22, -82], kneeF: [34, -40], footF: [40, 0],
  hipB: [-8, -84], kneeB: [-24, -44], footB: [-26, 0],
});

const LOW_WIND = P({
  ...CROUCH,
  chest: [4, -116], head: [6, -140],
  handF: [18, -58], elbowF: [10, -84], tip: [30, -22],
});

const LOW_HIT = P({
  ...CROUCH,
  pelvis: [4, -58], chest: [18, -108], head: [22, -134],
  shoulderF: [24, -104], elbowF: [40, -78], handF: [58, -50], tip: [148, -26],
  footF: [30, 0], footB: [-22, 0],
});

const SPECIAL_WIND = P({
  pelvis: [-12, -88], chest: [-16, -150], head: [-12, -178],
  shoulderF: [-2, -146], elbowF: [-18, -120], handF: [-16, -104], tip: [22, -272],
  handB: [-30, -108], footB: [-32, 0], kneeB: [-28, -50],
});

const SPECIAL_HIT = P({
  pelvis: [22, -82], chest: [44, -144], head: [50, -170],
  shoulderF: [52, -140], elbowF: [76, -144], handF: [100, -148], tip: [240, -152],
  shoulderB: [0, -140], elbowB: [-20, -116], handB: [-16, -92],
  hipF: [30, -80], kneeF: [46, -38], footF: [54, 0],
  hipB: [-10, -82], kneeB: [-28, -42], footB: [-30, 0],
});

const HURT = P({
  pelvis: [-6, -90], chest: [-14, -150], head: [-22, -176],
  shoulderF: [4, -144], elbowF: [8, -116], handF: [2, -92], tip: [18, -190],
  shoulderB: [-22, -144], elbowB: [-38, -120], handB: [-36, -96],
  footF: [10, 0], footB: [-26, 0], kneeF: [6, -46], kneeB: [-22, -48],
});

const STAGGER = P({
  pelvis: [-4, -84], chest: [-10, -146], head: [-6, -174],
  shoulderF: [12, -140], elbowF: [40, -136], handF: [56, -122], tip: [96, -168],
  shoulderB: [-14, -140], elbowB: [-44, -132], handB: [-60, -118],
  hipF: [8, -82], kneeF: [20, -40], footF: [22, 0],
  hipB: [-12, -82], kneeB: [-30, -40], footB: [-34, 0],
});

const KO = P({
  pelvis: [-42, -20], chest: [-84, -22], head: [-108, -26],
  shoulderF: [-78, -30], elbowF: [-62, -14], handF: [-44, -8], tip: [-20, -6],
  shoulderB: [-90, -18], elbowB: [-74, -6], handB: [-58, -4],
  hipF: [-36, -18], kneeF: [-14, -12], footF: [6, -4],
  hipB: [-46, -16], kneeB: [-30, -6], footB: [-16, -2],
});

const WIN = P({
  chest: [2, -158], head: [6, -188],
  shoulderF: [12, -154], elbowF: [22, -178], handF: [26, -200], tip: [46, -330],
  handB: [-14, -112], footF: [18, 0], footB: [-24, 0],
});

const DASH = P({
  pelvis: [6, -84], chest: [24, -146], head: [32, -172],
  shoulderF: [34, -140], elbowF: [50, -124], handF: [58, -104], tip: [120, -150],
  shoulderB: [-6, -140], elbowB: [-26, -120], handB: [-30, -96],
  hipF: [14, -80], kneeF: [34, -44], footF: [44, 0],
  hipB: [-12, -82], kneeB: [-34, -48], footB: [-42, 0],
});

const MIXABLE = Object.keys(BASE);

export function mixPose(a, b, t) {
  const k = clamp(t, 0, 1);
  const out = {};
  for (const key of MIXABLE) {
    const pa = a[key] ?? BASE[key];
    const pb = b[key] ?? BASE[key];
    out[key] = [lerp(pa[0], pb[0], k), lerp(pa[1], pb[1], k)];
  }
  return out;
}

function attackPose(f) {
  const m = f.move;
  const frame = f.moveFrame;
  const low = m.band === 'low';
  const wind = low ? LOW_WIND : m.id === 'special' ? SPECIAL_WIND : m.id === 'heavy' ? HEAVY_WIND : LIGHT_WIND;
  const hit = low ? LOW_HIT : m.id === 'special' ? SPECIAL_HIT : m.id === 'heavy' ? HEAVY_HIT : LIGHT_HIT;
  if (frame < m.startup) {
    const t = m.startup === 0 ? 1 : frame / m.startup;
    return mixPose(BASE, wind, easeOut(t) * 0.9);
  }
  if (frame < m.startup + m.active) {
    // The strike snaps out on the first live frame: a hit should already look like a hit.
    const t = (frame - m.startup) / Math.max(1, m.active);
    return mixPose(wind, hit, clamp(0.72 + t * 0.28, 0, 1));
  }
  const t = (frame - m.startup - m.active) / Math.max(1, m.recovery);
  return mixPose(hit, BASE, easeOut(t));
}

/** The pose a fighter is in this frame, with idle breathing and walk swing folded in. */
export function poseFor(f, time) {
  let pose;
  switch (f.state) {
    case 'walk': {
      const swing = (Math.sin(f.walkPhase) + 1) / 2;
      pose = mixPose(WALK_B, WALK_A, swing);
      break;
    }
    case 'crouch':
      pose = f.blocking ? GUARD_LOW : CROUCH;
      break;
    case 'attack':
      pose = attackPose(f);
      break;
    case 'hitstun':
      pose = mixPose(HURT, BASE, 0.12 * Math.sin(f.stateFrame * 0.8));
      break;
    case 'blockstun':
      pose = f.blockLow ? GUARD_LOW : GUARD;
      break;
    case 'stagger':
      pose = mixPose(STAGGER, HURT, 0.2 + 0.2 * Math.sin(f.stateFrame * 0.5));
      break;
    case 'ko':
      pose = mixPose(HURT, KO, clamp(f.stateFrame / 24, 0, 1));
      break;
    case 'win':
      pose = WIN;
      break;
    case 'dash':
      pose = DASH;
      break;
    default:
      pose = f.blocking && f.state !== 'idle' ? GUARD : BASE;
      break;
  }
  if (f.state === 'idle') {
    const breath = Math.sin(time * 0.045 + f.index) * 1.6;
    pose = mixPose(pose, P({ chest: [pose.chest[0], pose.chest[1] - breath], head: [pose.head[0], pose.head[1] - breath * 1.4] }), 1);
  }
  return pose;
}

function scalePose(pose, s, xs) {
  const out = {};
  for (const key of MIXABLE) {
    out[key] = [pose[key][0] * s * xs, pose[key][1] * s];
  }
  return out;
}

function limb(ctx, a, b, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function poly(ctx, pts, fill, stroke, width = 2) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function drawLance(ctx, pose, pal, glow) {
  const [hx, hy] = pose.handF;
  const [tx, ty] = pose.tip;
  const dx = tx - hx;
  const dy = ty - hy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;
  const buttX = hx - nx * 46;
  const buttY = hy - ny * 46;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1a1220';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.strokeStyle = pal.metal;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(tx - nx * 26, ty - ny * 26);
  ctx.stroke();
  const bladeX = tx - nx * 44;
  const bladeY = ty - ny * 44;
  const grad = ctx.createLinearGradient(bladeX, bladeY, tx, ty);
  grad.addColorStop(0, pal.glow);
  grad.addColorStop(0.55, pal.accent);
  grad.addColorStop(1, '#fff8ec');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(bladeX, bladeY);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  if (glow > 0.5) {
    // The lance's wake: a wide, low-alpha streak that shows exactly how far it reaches.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wake = ctx.createLinearGradient(hx, hy, tx, ty);
    wake.addColorStop(0, 'rgba(255,150,70,0)');
    wake.addColorStop(0.55, 'rgba(255,170,90,0.16)');
    wake.addColorStop(1, 'rgba(255,240,210,0.42)');
    ctx.strokeStyle = wake;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 18 + glow * 26;
  ctx.fillStyle = pal.glowHot;
  ctx.beginPath();
  ctx.arc(tx, ty, 5.5 + glow * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Cross guard near the grip.
  const gx = hx - nx * 12;
  const gy = hy - ny * 12;
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx - ny * 12, gy + nx * 12);
  ctx.lineTo(gx + ny * 12, gy - nx * 12);
  ctx.stroke();
}

function drawGauntlet(ctx, at, pal, r, glow) {
  const [x, y] = at;
  ctx.save();
  ctx.translate(x, y);
  // Wrist wrap behind the fist.
  ctx.fillStyle = pal.clothLit;
  ctx.beginPath();
  ctx.roundRect(-r * 1.75, -r * 0.62, r * 0.85, r * 1.24, r * 0.3);
  ctx.fill();
  // The fist itself: a heavy block of metal, not a round shield.
  ctx.fillStyle = '#141018';
  ctx.beginPath();
  ctx.roundRect(-r * 1.05, -r * 0.95, r * 2.0, r * 1.9, r * 0.55);
  ctx.fill();
  ctx.fillStyle = pal.metal;
  ctx.beginPath();
  ctx.roundRect(-r * 0.95, -r * 0.85, r * 1.82, r * 1.7, r * 0.48);
  ctx.fill();
  // Knuckle plates on the striking edge.
  for (let i = -1; i <= 1; i += 1) {
    ctx.fillStyle = pal.trim;
    ctx.beginPath();
    ctx.arc(r * 0.62, i * r * 0.52, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,8,14,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.8);
  ctx.lineTo(-r * 0.2, r * 0.8);
  ctx.stroke();
  if (glow > 0.05) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pal.glow;
    ctx.globalAlpha = 0.5 * glow;
    ctx.beginPath();
    ctx.arc(r * 0.6, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Draw one fighter. `pose` is already scaled into local pixels. */
export function drawFighter(ctx, f, pose, time) {
  const def = f.def;
  const pal = def.palette;
  const s = def.height / 198;
  const xs = def.id === 'wren' ? 1.2 : 1;
  const p = scalePose(pose, s, xs);
  const kestrel = def.id === 'kestrel';
  const glow = f.move && f.moveLive ? 1 : f.state === 'attack' ? 0.45 : 0;
  const heavyFlash = f.flash;

  ctx.save();
  ctx.translate(f.x, 574);
  ctx.scale(f.facing, 1);

  // Floor shadow, wider when ducking.
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = '#08060c';
  ctx.beginPath();
  ctx.ellipse(0, 2, (f.crouched ? 46 : 34) * xs * s, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const clothDark = pal.cloth;
  const clothLit = pal.clothLit;
  const skin = pal.skin;
  const skinDark = pal.skinShade;

  // Back leg, then back arm: darker so the front side reads.
  limb(ctx, p.hipB, p.kneeB, 15 * s * xs, clothDark);
  limb(ctx, p.kneeB, p.footB, 12 * s * xs, '#1a1220');
  limb(ctx, p.shoulderB, p.elbowB, 10 * s * xs, skinDark);
  limb(ctx, p.elbowB, p.handB, 9 * s * xs, skinDark);
  if (!kestrel) drawGauntlet(ctx, p.handB, pal, 12 * s * xs, 0);

  // Cloak: Kestrel wears a long split coat, Wren a short storm cape.
  const flap = Math.sin(time * 0.06 + f.index * 2) * 6 + clamp(-f.vx * 4, -14, 14);
  if (kestrel) {
    poly(ctx, [
      [p.chest[0] - 12, p.chest[1] - 6],
      [p.pelvis[0] - 14, p.pelvis[1]],
      [p.pelvis[0] - 34 - flap, p.pelvis[1] + 44],
      [p.pelvis[0] - 16 - flap * 0.6, p.pelvis[1] + 76],
      [p.pelvis[0] + 4, p.pelvis[1] + 30],
    ], clothDark, '#120c18', 2);
  } else {
    poly(ctx, [
      [p.chest[0] - 20 * xs, p.chest[1] - 4],
      [p.chest[0] + 14 * xs, p.chest[1] + 2],
      [p.pelvis[0] + 18 * xs, p.pelvis[1] + 22],
      [p.pelvis[0] - 24 * xs - flap * 0.5, p.pelvis[1] + 26],
    ], clothDark, '#0f1116', 2);
  }

  // Torso.
  poly(ctx, [
    [p.shoulderB[0] - 6 * xs, p.shoulderB[1] - 4],
    [p.shoulderF[0] + 6 * xs, p.shoulderF[1] - 4],
    [p.hipF[0] + 7 * xs, p.hipF[1] + 2],
    [p.hipB[0] - 7 * xs, p.hipB[1] + 2],
  ], clothLit, '#120c18', 2);
  // Chest trim: a bright seam that reads as the fighter's side colour.
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.shoulderF[0] + 2, p.shoulderF[1] + 8);
  ctx.quadraticCurveTo(p.chest[0] + 10 * xs, p.chest[1] + 26, p.hipF[0] + 2, p.hipF[1] - 4);
  ctx.stroke();
  // Belt.
  ctx.strokeStyle = pal.metal;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.hipB[0] - 6, p.hipB[1]);
  ctx.lineTo(p.hipF[0] + 6, p.hipF[1]);
  ctx.stroke();

  // Front leg.
  limb(ctx, p.hipF, p.kneeF, 17 * s * xs, clothLit);
  limb(ctx, p.kneeF, p.footF, 13 * s * xs, '#241a2c');
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.kneeF[0], p.kneeF[1]);
  ctx.lineTo(p.footF[0], p.footF[1]);
  ctx.stroke();

  // Neck and head.
  limb(ctx, [p.chest[0], p.chest[1] - 4], [p.head[0], p.head[1] + 12 * s], 8 * s, skinDark);
  const hr = (kestrel ? 15 : 18) * s * (def.id === 'wren' ? 1.1 : 1);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(p.head[0], p.head[1], hr, 0, Math.PI * 2);
  ctx.fill();
  // Hood: Kestrel's pointed crest, Wren's round brim.
  ctx.fillStyle = pal.cloth;
  if (kestrel) {
    poly(ctx, [
      [p.head[0] - hr * 1.1, p.head[1] + hr * 0.4],
      [p.head[0] - hr * 0.2, p.head[1] - hr * 1.5],
      [p.head[0] + hr * 0.9, p.head[1] - hr * 0.7],
      [p.head[0] + hr * 0.6, p.head[1] + hr * 0.9],
    ], pal.cloth, '#120c18', 2);
    poly(ctx, [
      [p.head[0] - hr * 0.4, p.head[1] - hr * 1.2],
      [p.head[0] - hr * 2.4, p.head[1] - hr * 2.1],
      [p.head[0] - hr * 0.9, p.head[1] - hr * 0.5],
    ], pal.trim, null);
  } else {
    ctx.beginPath();
    ctx.ellipse(p.head[0], p.head[1] - hr * 0.25, hr * 1.25, hr * 0.95, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.clothLit;
    ctx.beginPath();
    ctx.ellipse(p.head[0] - hr * 0.2, p.head[1] - hr * 0.5, hr * 1.05, hr * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Face mask and eyes.
  ctx.fillStyle = '#120c18';
  ctx.beginPath();
  ctx.ellipse(p.head[0] + hr * 0.35, p.head[1] + hr * 0.12, hr * 0.62, hr * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = pal.eye;
  ctx.beginPath();
  ctx.ellipse(p.head[0] + hr * 0.55, p.head[1] + hr * 0.02, hr * 0.22, hr * 0.12, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Front arm.
  limb(ctx, p.shoulderF, p.elbowF, 12 * s * xs, skin);
  limb(ctx, p.elbowF, p.handF, 10 * s * xs, skin);
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(p.elbowF[0], p.elbowF[1]);
  ctx.lineTo(p.handF[0], p.handF[1]);
  ctx.stroke();

  if (kestrel) drawLance(ctx, p, pal, glow);
  else {
    drawGauntlet(ctx, p.handF, pal, 14 * s * xs, glow);
    if (glow > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(140,235,225,0.30)';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.elbowF[0] - 26, p.elbowF[1] - 10);
      ctx.lineTo(p.handF[0], p.handF[1]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // A hit flare: the body catches the light for a few frames, without hiding the silhouette.
  if (heavyFlash > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = heavyFlash * 0.3;
    const g = ctx.createRadialGradient(p.chest[0], p.chest[1] + 20, 6, p.chest[0], p.chest[1] + 20, 90 * s);
    g.addColorStop(0, '#fff2d8');
    g.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.chest[0], p.chest[1] + 20, 90 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
