// The Emberglass bridge, painted once into an offscreen canvas and then reused every frame,
// plus the per-frame pass that lays the fighters and their sparks on top of it. The stage is
// deliberately quiet where the fight happens: dark deck, low contrast, no busy pattern behind
// the silhouettes, with the warm horizon and the broken Gate kept high and to the edges.

import { VIEW, STAGE, INK } from './config.js';
import { drawFighter, poseFor } from './rig.js';

function ridge(ctx, baseY, amplitude, step, color, seedPhase) {
  ctx.beginPath();
  ctx.moveTo(-40, VIEW.h);
  ctx.lineTo(-40, baseY);
  for (let x = -40; x <= VIEW.w + 40; x += step) {
    const y = baseY - amplitude * (0.45 + 0.55 * Math.sin(x * 0.013 + seedPhase) * Math.cos(x * 0.004 - seedPhase));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w + 40, VIEW.h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function gate(ctx) {
  const cx = 640;
  const cy = 286;
  const r = 250;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r * 1.45);
  glow.addColorStop(0, 'rgba(255,140,80,0.10)');
  glow.addColorStop(0.5, 'rgba(255,120,70,0.05)');
  glow.addColorStop(1, 'rgba(255,120,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,170,110,0.20)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.55, Math.PI * 2 - 0.75);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,160,0.10)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 14, 0.6, Math.PI * 2 - 0.8);
  ctx.stroke();
  // Broken teeth on the rim.
  for (let i = 0; i < 11; i += 1) {
    const a = 0.75 + i * 0.46;
    const x1 = cx + Math.cos(a) * (r - 9);
    const y1 = cy + Math.sin(a) * (r - 9);
    const x2 = cx + Math.cos(a + 0.03) * (r + 22);
    const y2 = cy + Math.sin(a + 0.03) * (r + 22);
    ctx.strokeStyle = 'rgba(255,150,90,0.13)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function deck(ctx) {
  const g = ctx.createLinearGradient(0, STAGE.floor - 6, 0, VIEW.h);
  g.addColorStop(0, '#5a4757');
  g.addColorStop(0.08, '#3b2f44');
  g.addColorStop(0.55, '#241c30');
  g.addColorStop(1, '#120d18');
  ctx.fillStyle = g;
  ctx.fillRect(0, STAGE.floor - 4, VIEW.w, VIEW.h - STAGE.floor + 4);

  // Plank seams, tighter near the horizon line.
  for (let i = 0; i < 9; i += 1) {
    const y = STAGE.floor + 6 + i * i * 2.4 + i * 14;
    ctx.strokeStyle = `rgba(10,7,14,${0.55 - i * 0.04})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.w, y);
    ctx.stroke();
  }
  // Warm rim where the lanterns spill on the boards.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const lx of STAGE.lanterns) {
    const lg = ctx.createRadialGradient(lx, STAGE.floor + 40, 10, lx, STAGE.floor + 40, 300);
    lg.addColorStop(0, 'rgba(255,160,90,0.18)');
    lg.addColorStop(1, 'rgba(255,160,90,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 300, STAGE.floor - 30, 600, 190);
  }
  ctx.restore();

  // Edge highlight of the bridge lip.
  ctx.strokeStyle = 'rgba(255,190,140,0.20)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, STAGE.floor - 3);
  ctx.lineTo(VIEW.w, STAGE.floor - 3);
  ctx.stroke();
}

function railing(ctx) {
  ctx.fillStyle = '#120d18';
  ctx.fillRect(0, STAGE.floor - 96, VIEW.w, 8);
  for (let x = 40; x < VIEW.w; x += 118) {
    ctx.fillRect(x, STAGE.floor - 92, 7, 90);
    ctx.fillStyle = '#1c1524';
    ctx.fillRect(x + 3, STAGE.floor - 88, 2, 84);
    ctx.fillStyle = '#120d18';
  }
  ctx.fillStyle = 'rgba(255,170,110,0.10)';
  ctx.fillRect(0, STAGE.floor - 96, VIEW.w, 2);
}

function lantern(ctx, x, y) {
  ctx.strokeStyle = '#0f0b14';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, STAGE.floor - 6);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 26, y + 4);
  ctx.stroke();
  const lx = x + 26;
  const ly = y + 26;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 130);
  glow.addColorStop(0, 'rgba(255,190,120,0.55)');
  glow.addColorStop(0.25, 'rgba(255,150,80,0.22)');
  glow.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1220';
  ctx.fillRect(lx - 11, ly - 18, 22, 34);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(lx - 7, ly - 14, 14, 26);
  ctx.strokeStyle = '#0f0b14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx - 7, ly);
  ctx.lineTo(lx + 7, ly);
  ctx.stroke();
}

function buildStage() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.horizon + 90);
  sky.addColorStop(0, '#0a0817');
  sky.addColorStop(0.42, '#221838');
  sky.addColorStop(0.72, '#4a2a3c');
  sky.addColorStop(1, '#7b4038');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, STAGE.horizon + 120);

  const sun = ctx.createRadialGradient(812, 392, 6, 812, 392, 300);
  sun.addColorStop(0, 'rgba(255,205,150,0.85)');
  sun.addColorStop(0.16, 'rgba(255,150,90,0.35)');
  sun.addColorStop(1, 'rgba(255,120,70,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 60, VIEW.w, 420);

  gate(ctx);
  ridge(ctx, 430, 42, 22, '#1d1428', 1.4);
  ridge(ctx, 466, 26, 18, '#150f1e', 3.1);
  ridge(ctx, 492, 12, 14, '#100b17', 5.2);

  // A few tower silhouettes for depth.
  for (const [tx, tw, th] of [[120, 46, 96], [252, 30, 64], [980, 52, 108], [1108, 34, 72], [760, 26, 54]]) {
    ctx.fillStyle = '#120d1a';
    ctx.fillRect(tx, 494 - th, tw, th + 10);
    ctx.fillStyle = 'rgba(255,170,110,0.30)';
    ctx.fillRect(tx + tw * 0.3, 494 - th + 14, 3, 5);
  }

  deck(ctx);
  railing(ctx);
  lantern(ctx, STAGE.lanterns[0], 402);
  lantern(ctx, STAGE.lanterns[1], 402);

  // Vignette: darken the corners so the eye stays on the middle of the bridge.
  const vig = ctx.createRadialGradient(640, 420, 260, 640, 420, 760);
  vig.addColorStop(0, 'rgba(6,4,10,0)');
  vig.addColorStop(1, 'rgba(6,4,10,0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Foreground sill, bottom edge.
  const sill = ctx.createLinearGradient(0, VIEW.h - 44, 0, VIEW.h);
  sill.addColorStop(0, 'rgba(8,6,12,0)');
  sill.addColorStop(1, 'rgba(8,6,12,0.9)');
  ctx.fillStyle = sill;
  ctx.fillRect(0, VIEW.h - 44, VIEW.w, 44);
  return canvas;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stage = buildStage();
    this.ctx.imageSmoothingEnabled = true;
  }

  clear() {
    this.ctx.fillStyle = INK.void;
    this.ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  draw(scene) {
    const ctx = this.ctx;
    const { fighters, particles, shake = 0, time = 0, flash = 0, dim = 0 } = scene;
    ctx.save();
    if (shake > 0.2) {
      const ox = Math.sin(time * 1.7) * shake + Math.sin(time * 3.1) * shake * 0.4;
      const oy = Math.cos(time * 2.3) * shake * 0.6;
      ctx.translate(ox, oy);
    }
    ctx.drawImage(this.stage, 0, 0);
    particles.drawAmbient(ctx);

    // Fighters are sorted so the one further back is drawn first.
    const order = [...fighters].sort((a, b) => b.x - a.x * 0.001);
    for (const f of order) {
      const pose = poseFor(f, time);
      drawFighter(ctx, f, pose, time);
      if (f.state === 'dash' && f.dashTrail > 0) this.dashTrail(ctx, f);
    }
    particles.draw(ctx);
    ctx.restore();

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,236,210,${Math.min(0.75, flash)})`;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    if (dim > 0) {
      ctx.fillStyle = `rgba(6,4,10,${Math.min(0.6, dim)})`;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
  }

  dashTrail(ctx, f) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 4; i += 1) {
      ctx.globalAlpha = 0.06 * (5 - i);
      ctx.fillStyle = f.def.palette.glow;
      ctx.beginPath();
      ctx.ellipse(f.x - f.facing * i * 18, STAGE.floor - 70, 24, 62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
