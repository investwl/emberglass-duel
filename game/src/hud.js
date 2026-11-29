// The readout: two health bars that lean toward the middle, a guard bar under each, round
// pips, the clock, the special-recovery ring, the control strip along the bottom, and the
// banners that call a round. Nothing here touches the simulation; it only draws what match.js
// hands it.

import { VIEW, INK, FONT, clamp, lerp } from './config.js';

const BAR = { left: 52, right: VIEW.w - 52, top: 44, height: 30, skew: 16 };

function plate(ctx, x0, x1, y, h, skew, color, alpha = 1) {
  ctx.beginPath();
  ctx.moveTo(x0 + skew, y);
  ctx.lineTo(x1, y);
  ctx.lineTo(x1 - skew, y + h);
  ctx.lineTo(x0, y + h);
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function spaced(ctx, text, x, y, spacing, align = 'left') {
  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((s, w) => s + w, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const previous = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + spacing;
  }
  ctx.textAlign = previous;
  return total;
}

function diamond(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function healthBar(ctx, f, side, hpShown) {
  const pal = f.def.palette;
  const isLeft = side === 'left';
  const x0 = isLeft ? BAR.left : VIEW.w / 2 + 88;
  const x1 = isLeft ? VIEW.w / 2 - 88 : BAR.right;
  const y = BAR.top;
  const w = Math.abs(x1 - x0);
  const pct = clamp(f.hp / f.def.hp, 0, 1);
  const ghost = clamp(hpShown / f.def.hp, 0, 1);

  // Frame and empty track.
  plate(ctx, x0 - 3, x1 + 3, y - 3, BAR.height + 6, BAR.skew, 'rgba(8,6,12,0.85)');
  plate(ctx, x0, x1, y, BAR.height, BAR.skew, '#2a2130');

  // Recent damage stays pale for a moment, then drains.
  const drawFill = (fraction, color, alpha) => {
    const fw = w * fraction;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 + BAR.skew, y);
    ctx.lineTo(x1, y);
    ctx.lineTo(x1 - BAR.skew, y + BAR.height);
    ctx.lineTo(x0, y + BAR.height);
    ctx.closePath();
    ctx.clip();
    const grad = ctx.createLinearGradient(0, y, 0, y + BAR.height);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(255,255,255,0.05)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    if (isLeft) ctx.fillRect(x1 - fw, y, fw, BAR.height);
    else ctx.fillRect(x1 - fw, y, fw, BAR.height);
    ctx.restore();
  };
  drawFill(ghost, '#f6e6c8', 0.55);
  drawFill(pct, pal.trim, 0.95);
  drawFill(pct, '#ffffff', 0.18);
  // Tick marks every quarter.
  ctx.strokeStyle = 'rgba(8,6,12,0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const t = i / 4;
    const tx = isLeft ? x1 - w * t : x0 + w * t;
    ctx.beginPath();
    ctx.moveTo(tx + BAR.skew * 0.5, y);
    ctx.lineTo(tx - BAR.skew * 0.5, y + BAR.height);
    ctx.stroke();
  }

  // Guard bar.
  const gy = y + BAR.height + 9;
  const gw = w * 0.62;
  const gx = isLeft ? x0 + 4 : x1 - 4 - gw;
  ctx.fillStyle = 'rgba(8,6,12,0.75)';
  ctx.fillRect(gx, gy, gw, 9);
  const gp = clamp(f.guard / 100, 0, 1);
  ctx.fillStyle = gp > 0.35 ? '#b9a6ff' : INK.danger;
  if (isLeft) ctx.fillRect(gx, gy, gw * gp, 9);
  else ctx.fillRect(gx + gw * (1 - gp), gy, gw * gp, 9);
  ctx.strokeStyle = 'rgba(210,195,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, 8);

  // Name plate.
  ctx.save();
  ctx.font = `800 25px ${FONT.display}`;
  ctx.fillStyle = INK.text;
  ctx.textAlign = isLeft ? 'left' : 'right';
  const nx = isLeft ? x0 + 6 : x1 - 6;
  spaced(ctx, f.def.name, nx, y - 14, 4, isLeft ? 'left' : 'right');
  ctx.font = `600 12px ${FONT.body}`;
  ctx.fillStyle = pal.trim;
  ctx.globalAlpha = 0.9;
  spaced(ctx, `P${f.index + 1} · ${f.def.title.toUpperCase()}`, isLeft ? nx + 2 : x1 - 8, y + BAR.height + 30, 1.6, isLeft ? 'left' : 'right');
  ctx.restore();

  // Round pips sit at the outer end of each bar.
  const px = isLeft ? x0 + 2 : x1 - 2;
  const wins = f.roundWins ?? 0;
  for (let i = 0; i < 2; i += 1) {
    diamond(ctx, px + (isLeft ? i * 18 : -i * 18), gy + 30, 6,
      i < wins ? pal.trim : 'rgba(255,255,255,0.10)',
      i < wins ? '#0b0810' : 'rgba(255,255,255,0.22)');
  }

  // Special readiness: a ring that fills as the move comes back.
  const cx = isLeft ? x0 + 26 : x1 - 26;
  const cy = gy + 32;
  const ready = f.cooldown <= 0;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,6,12,0.8)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f.cooldown / Math.max(1, f.cooldownMax)));
  ctx.strokeStyle = ready ? pal.glow : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `800 11px ${FONT.display}`;
  ctx.fillStyle = ready ? pal.glow : 'rgba(255,255,255,0.35)';
  ctx.textAlign = 'center';
  ctx.fillText('S', cx, cy + 4);
  if (ready) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(performance.now() * 0.004);
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = pal.glow;
    ctx.fill();
    ctx.restore();
  }
}

function clock(ctx, seconds, low) {
  const cx = VIEW.w / 2;
  const cy = 70;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,6,12,0.9)';
  ctx.fill();
  ctx.strokeStyle = low ? INK.danger : 'rgba(255,220,180,0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `800 44px ${FONT.display}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = low ? INK.danger : INK.text;
  ctx.fillText(String(Math.max(0, Math.ceil(seconds))).padStart(2, '0'), cx, cy + 16);
  ctx.font = `700 10px ${FONT.body}`;
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  spaced(ctx, 'TIME', cx, cy + 32, 3, 'center');
  ctx.restore();
}

function combo(ctx, side, count, alpha) {
  if (count < 2 || alpha <= 0.01) return;
  const x = side === 'left' ? 300 : VIEW.w - 300;
  const y = 190;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.font = `800 46px ${FONT.display}`;
  ctx.fillStyle = INK.text;
  ctx.strokeStyle = 'rgba(8,6,12,0.8)';
  ctx.lineWidth = 6;
  const label = `${count}`;
  ctx.strokeText(label, x, y);
  ctx.fillText(label, x, y);
  ctx.font = `800 16px ${FONT.body}`;
  spaced(ctx, 'HIT COMBO', x + (side === 'left' ? 34 : -34), y - 4, 3, side === 'left' ? 'left' : 'right');
  ctx.restore();
}

function banner(ctx, text, sub, alpha, scale = 1, color = INK.text) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(VIEW.w / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = `900 76px ${FONT.display}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(8,6,12,0.85)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -50, 0, 30);
  grad.addColorStop(0, '#fff6e2');
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `700 20px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.85)';
    spaced(ctx, sub, 0, 42, 4, 'center');
  }
  ctx.restore();
}

function keycap(ctx, label, x, y, color) {
  ctx.font = `800 11px ${FONT.body}`;
  const w = Math.max(18, ctx.measureText(label).width + 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y - 12, w, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 1);
  return w;
}

function controlLine(ctx, x, y, tag, keys, align) {
  // A small keycap strip: [tag] [key] label · [key] label ...
  const parts = keys.map(([k, label]) => ({ k, label }));
  const widths = [];
  ctx.font = `800 11px ${FONT.body}`;
  for (const p of parts) widths.push(Math.max(18, ctx.measureText(p.k).width + 12));
  ctx.font = `700 11px ${FONT.body}`;
  const labelWidths = parts.map((p) => ctx.measureText(p.label).width);
  const total = widths.reduce((s, w) => s + w, 0) + labelWidths.reduce((s, w) => s + w, 0) + parts.length * 26 + 34;
  let cx = align === 'right' ? x - total : x;
  ctx.textAlign = 'left';
  ctx.font = `800 12px ${FONT.body}`;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText(tag, cx, y + 1);
  cx += 34;
  parts.forEach((p, i) => {
    cx += keycap(ctx, p.k, cx, y, '#f6f0e4');
    ctx.font = `700 11px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.6)';
    ctx.textAlign = 'left';
    ctx.fillText(p.label, cx + 5, y + 1);
    cx += 5 + labelWidths[i] + 14;
  });
}

function controls(ctx, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,12,0.62)';
  ctx.fillRect(0, VIEW.h - 62, VIEW.w, 62);
  ctx.fillStyle = 'rgba(255,190,140,0.14)';
  ctx.fillRect(0, VIEW.h - 62, VIEW.w, 1);
  controlLine(ctx, 40, VIEW.h - 38, 'P1', [['A D', 'MOVE'], ['S', 'DUCK'], ['F', 'LIGHT'], ['G', 'HEAVY'], ['H', 'SPECIAL']], 'left');
  controlLine(ctx, VIEW.w - 40, VIEW.h - 38, 'P2', [['← →', 'MOVE'], ['↓', 'DUCK'], ['K', 'LIGHT'], ['L', 'HEAVY'], ['M', 'SPECIAL']], 'right');
  ctx.textAlign = 'center';
  ctx.font = `600 10px ${FONT.body}`;
  ctx.fillStyle = 'rgba(246,240,228,0.46)';
  spaced(ctx, 'HOLD BACK TO GUARD · DUCK-BACK GUARDS LOW · DOUBLE-TAP TO DASH', VIEW.w / 2, VIEW.h - 21, 1.1, 'center');
  ctx.font = `600 10px ${FONT.body}`;
  ctx.fillStyle = 'rgba(201,182,255,0.62)';
  spaced(ctx, 'GUARD BREAKS WHEN THE VIOLET BAR EMPTIES', VIEW.w / 2, VIEW.h - 8, 1.1, 'center');
  ctx.restore();
}

export class Hud {
  constructor() {
    this.hpShown = [100, 100];
  }

  reset() {
    this.hpShown = [100, 100];
  }

  update(fighters) {
    fighters.forEach((f, i) => {
      if (f.hp < this.hpShown[i]) this.hpShown[i] = lerp(this.hpShown[i], f.hp, 0.12);
      else this.hpShown[i] = f.hp;
      if (this.hpShown[i] - f.hp < 0.4) this.hpShown[i] = f.hp;
    });
  }

  drawFight(ctx, scene) {
    const { fighters, timer, banner: b, comboInfo, time } = scene;
    ctx.save();
    healthBar(ctx, fighters[0], 'left', this.hpShown[0]);
    healthBar(ctx, fighters[1], 'right', this.hpShown[1]);
    clock(ctx, timer, timer <= 10);
    controls(ctx, time);
    if (comboInfo) combo(ctx, comboInfo.side, comboInfo.count, comboInfo.alpha);
    if (b) banner(ctx, b.title, b.sub, b.alpha, b.scale, b.color);
    ctx.restore();
  }

  drawTitle(ctx, time) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 150, 0, 250);
    g.addColorStop(0, '#fff6e2');
    g.addColorStop(0.55, '#ffcf9a');
    g.addColorStop(1, '#ff8a4c');
    ctx.textAlign = 'center';
    ctx.font = `900 88px ${FONT.display}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(8,6,12,0.9)';
    ctx.strokeText('EMBERGLASS', VIEW.w / 2, 214);
    ctx.fillStyle = g;
    ctx.fillText('EMBERGLASS', VIEW.w / 2, 214);
    ctx.font = `900 46px ${FONT.display}`;
    ctx.strokeText('D U E L', VIEW.w / 2, 268);
    ctx.fillStyle = '#e9f6ff';
    ctx.fillText('D U E L', VIEW.w / 2, 268);
    ctx.font = `600 16px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.72)';
    spaced(ctx, 'TWO KEEPERS · ONE BRIDGE · FIRST TO TWO ROUNDS', VIEW.w / 2, 306, 3.2, 'center');

    const pulse = 0.6 + 0.4 * Math.sin(time * 0.06);
    ctx.globalAlpha = pulse;
    ctx.font = `800 22px ${FONT.display}`;
    ctx.fillStyle = '#ffe2b8';
    spaced(ctx, 'PRESS ENTER TO FIGHT', VIEW.w / 2, 372, 4, 'center');
    ctx.globalAlpha = 1;

    const cards = [
      { x: 250, name: 'KESTREL', role: 'EMBER LANCE', lines: ['LONG REACH · SLOW RECOVERY', 'P1: A D MOVE · F G H'], color: '#ff8a4c' },
      { x: 1030, name: 'WREN', role: 'TIDE GAUNTLETS', lines: ['SHORT REACH · FAST RECOVERY', 'P2: ← → MOVE · K L M'], color: '#63d6d0' },
    ];
    for (const card of cards) {
      ctx.save();
      ctx.translate(card.x, 470);
      ctx.textAlign = 'center';
      ctx.font = `800 30px ${FONT.display}`;
      ctx.fillStyle = card.color;
      spaced(ctx, card.name, 0, 0, 4, 'center');
      ctx.font = `700 12px ${FONT.body}`;
      ctx.fillStyle = 'rgba(246,240,228,0.8)';
      spaced(ctx, card.role, 0, 24, 3, 'center');
      ctx.font = `500 12px ${FONT.body}`;
      ctx.fillStyle = 'rgba(246,240,228,0.55)';
      card.lines.forEach((line, i) => spaced(ctx, line, 0, 52 + i * 18, 1.4, 'center'));
      ctx.restore();
    }
    ctx.font = `500 13px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.45)';
    spaced(ctx, 'HOLD BACK TO GUARD · DUCK-BACK GUARDS LOW · DOUBLE-TAP TO DASH · SPECIAL RECHARGES', VIEW.w / 2, 596, 1.4, 'center');
    ctx.restore();
  }

  drawResult(ctx, scene) {
    const { winner, time } = scene;
    ctx.save();
    ctx.fillStyle = 'rgba(6,4,10,0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const pal = winner.def.palette;
    ctx.textAlign = 'center';
    ctx.font = `800 18px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.65)';
    spaced(ctx, 'THE DUEL IS SETTLED', VIEW.w / 2, 214, 6, 'center');
    ctx.font = `900 92px ${FONT.display}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(8,6,12,0.9)';
    ctx.strokeText(winner.def.name, VIEW.w / 2, 306);
    const g = ctx.createLinearGradient(0, 230, 0, 320);
    g.addColorStop(0, '#fff6e2');
    g.addColorStop(1, pal.trim);
    ctx.fillStyle = g;
    ctx.fillText(winner.def.name, VIEW.w / 2, 306);
    ctx.font = `700 20px ${FONT.body}`;
    ctx.fillStyle = pal.accent;
    spaced(ctx, `${winner.def.title.toUpperCase()} · ${winner.roundWins} ROUNDS TAKEN`, VIEW.w / 2, 346, 2.6, 'center');
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 0.07);
    ctx.font = `800 20px ${FONT.display}`;
    ctx.fillStyle = '#ffe2b8';
    spaced(ctx, 'PRESS ENTER TO REMATCH', VIEW.w / 2, 430, 4, 'center');
    ctx.restore();
  }

  drawPause(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(6,4,10,0.62)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.font = `900 54px ${FONT.display}`;
    ctx.fillStyle = '#f6f0e4';
    ctx.fillText('PAUSED', VIEW.w / 2, 340);
    ctx.font = `600 15px ${FONT.body}`;
    ctx.fillStyle = 'rgba(246,240,228,0.65)';
    spaced(ctx, 'P OR ESC TO RESUME · M TO MUTE', VIEW.w / 2, 376, 2.4, 'center');
    ctx.restore();
  }
}
