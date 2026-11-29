// Boot: one canvas, a fixed 60 Hz simulation, and a render pass that draws the scene then
// the readout. `?shot=<name>` swaps the live loop for a scripted frame from shots.js so the
// screenshots are the game's own render of a real moment.

import { VIEW } from './config.js';
import { Renderer } from './renderer.js';
import { Hud } from './hud.js';
import { Audio } from './audio.js';
import { Particles } from './particles.js';
import { Match } from './match.js';
import { Input } from './input.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('stage');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const renderer = new Renderer(canvas);
const hud = new Hud();
const audio = new Audio();
const particles = new Particles(11);
const match = new Match({ audio, hud, particles });
const input = new Input(window);
input.onFirstInput = () => audio.unlock();

function draw() {
  const scene = match.scene();
  renderer.clear();
  renderer.draw(scene);
  if (match.state === 'title') {
    hud.drawTitle(renderer.ctx, match.time);
  } else {
    hud.drawFight(renderer.ctx, scene);
    if (match.state === 'matchEnd' && match.winner) hud.drawResult(renderer.ctx, scene);
    if (match.paused) hud.drawPause(renderer.ctx);
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  runShot(shot, match);
  draw();
  window.__shotReady = true;
} else {
  let frame = 0;
  let last = performance.now();
  let acc = 0;
  const step = 1 / 60;
  const loop = (now) => {
    acc += Math.min(0.12, (now - last) / 1000);
    last = now;
    while (acc >= step) {
      const polled = input.poll(frame);
      if (polled.pause) match.paused = !match.paused;
      if (polled.mute) audio.setMuted(!audio.muted);
      if (!match.paused) match.update(polled, frame);
      frame += 1;
      acc -= step;
    }
    draw();
    window.requestAnimationFrame(loop);
  };
  window.requestAnimationFrame(loop);
}

window.__game = { match, hud, renderer, particles, input, draw };
