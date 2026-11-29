// Sparks, dust, embers and floating numbers. Every random draw comes from a seeded
// generator, so a scripted frame looks the same on every run and a screenshot is repeatable.

export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

export class Particles {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.items = [];
    this.ambient = [];
    this.seedAmbient();
  }

  seedAmbient() {
    for (let i = 0; i < 46; i += 1) {
      this.ambient.push({
        x: this.rng() * 1280,
        y: 380 + this.rng() * 340,
        vy: -0.25 - this.rng() * 0.7,
        vx: (this.rng() - 0.5) * 0.35,
        size: 0.8 + this.rng() * 2.1,
        phase: this.rng() * TAU,
        warm: this.rng() > 0.45,
      });
    }
  }

  add(item) {
    this.items.push(item);
    if (this.items.length > 520) this.items.splice(0, this.items.length - 520);
  }

  /** The star that snaps open where a strike lands: the frame's loudest read. */
  impact(x, y, color, scale = 1) {
    this.add({ kind: 'star', x, y, size: 34 * scale, life: 10, age: 0, color, rot: this.rng() * 0.6 });
    this.add({ kind: 'ring', x, y, r: 5, max: 44 * scale, life: 12, age: 0, color, width: 3 });
  }

  spark(x, y, color, count = 12, power = 6) {
    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI / 2 + (this.rng() - 0.5) * 2.6;
      const speed = power * (0.35 + this.rng());
      this.add({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 14 + this.rng() * 12, age: 0,
        len: 8 + this.rng() * 18, color, gravity: 0.34, width: 1.4 + this.rng() * 1.6,
      });
    }
    this.add({ kind: 'flash', x, y, r: 6, max: 26 + power * 2.4, life: 9, age: 0, color });
  }

  blockSpark(x, y, color) {
    for (let i = 0; i < 9; i += 1) {
      const angle = -Math.PI / 2 + (this.rng() - 0.5) * 3.4;
      const speed = 2.4 + this.rng() * 4.2;
      this.add({
        kind: 'shard', x, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 12 + this.rng() * 8, age: 0,
        size: 2 + this.rng() * 3.4, color, gravity: 0.22, spin: (this.rng() - 0.5) * 0.4, rot: this.rng() * TAU,
      });
    }
    this.add({ kind: 'ring', x, y, r: 4, max: 30, life: 11, age: 0, color, width: 2.4 });
  }

  guardBreak(x, y, color) {
    this.blockSpark(x, y, color);
    this.add({ kind: 'ring', x, y, r: 8, max: 78, life: 20, age: 0, color: '#ffe9c4', width: 5 });
    this.text(x, y - 46, 'GUARD BREAK', '#ffe9c4', 22, 62);
    for (let i = 0; i < 18; i += 1) {
      const angle = this.rng() * TAU;
      const speed = 2 + this.rng() * 5;
      this.add({
        kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.6,
        life: 18 + this.rng() * 14, age: 0, len: 10 + this.rng() * 20, color, gravity: 0.26, width: 1.2 + this.rng(),
      });
    }
  }

  dust(x, y, dir, color) {
    for (let i = 0; i < 5; i += 1) {
      this.add({
        kind: 'dust', x: x + (this.rng() - 0.5) * 16, y,
        vx: -dir * (0.6 + this.rng() * 1.8), vy: -0.3 - this.rng() * 0.9,
        life: 18 + this.rng() * 14, age: 0, size: 4 + this.rng() * 9, color,
      });
    }
  }

  text(x, y, value, color, size = 20, life = 40) {
    this.add({ kind: 'text', x, y, vy: -1.15, life, age: 0, value, color, size });
  }

  koBurst(x, y, color) {
    this.add({ kind: 'ring', x, y, r: 10, max: 160, life: 30, age: 0, color: '#ffe9c4', width: 7 });
    for (let i = 0; i < 34; i += 1) {
      const angle = -Math.PI / 2 + (this.rng() - 0.5) * 3.2;
      const speed = 3 + this.rng() * 9;
      this.add({
        kind: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 24 + this.rng() * 26, age: 0, len: 12 + this.rng() * 26, color, gravity: 0.3, width: 1.4 + this.rng() * 2,
      });
    }
  }

  update() {
    for (const p of this.items) {
      p.age += 1;
      if (p.kind === 'spark' || p.kind === 'shard' || p.kind === 'dust') {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity ?? 0;
        if (p.kind !== 'dust') p.vx *= 0.97;
        if (p.kind === 'shard') p.rot += p.spin;
        if (p.kind === 'dust') p.size *= 1.015;
      } else if (p.kind === 'text') {
        p.y += p.vy;
        p.vy *= 0.94;
      } else if (p.kind === 'ring' || p.kind === 'flash') {
        const t = p.age / p.life;
        p.r = p.r + (p.max - p.r) * 0.22;
        if (t >= 1) p.r = p.max;
      }
    }
    this.items = this.items.filter((p) => p.age < p.life);

    for (const e of this.ambient) {
      e.y += e.vy;
      e.x += e.vx + Math.sin(e.phase + e.y * 0.02) * 0.18;
      if (e.y < 330) {
        e.y = 700 + this.rng() * 40;
        e.x = this.rng() * 1280;
      }
    }
  }

  drawAmbient(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.ambient) {
      const alpha = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(e.phase + e.y * 0.05));
      ctx.fillStyle = e.warm ? `rgba(255,170,90,${alpha})` : `rgba(140,225,225,${alpha * 0.8})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.items) {
      const t = p.age / p.life;
      const alpha = Math.max(0, 1 - t);
      if (p.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = p.width * (1 - t * 0.6);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * (p.len / 10), p.y - p.vy * (p.len / 10));
        ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.7, p.size * 0.6);
        ctx.lineTo(-p.size * 0.6, p.size * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width * (1 - t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.stroke();
      } else if (p.kind === 'flash') {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, p.color);
        g.addColorStop(0.45, 'rgba(255,220,180,0.55)');
        g.addColorStop(1, 'rgba(255,140,60,0)');
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        const grow = 1 + (p.age / p.life) * 0.9;
        ctx.globalAlpha = Math.max(0, 1 - t * 1.15);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const R = p.size * grow;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * TAU;
          const r = i % 2 === 0 ? R : R * 0.22;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r * 0.9;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'text') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(1, alpha * 1.6);
        ctx.font = `800 ${p.size}px "Trebuchet MS", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(8,6,12,0.85)';
        ctx.strokeText(p.value, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.value, p.x, p.y);
      }
    }
    ctx.restore();
  }
}
