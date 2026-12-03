// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between five screens: title, play, day ledger, win and lose.
//
// ?seed=N fixes the night's random flow. ?shot=title|build|play|profit (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD } from './config.js';
import { createGame, netWorth } from './state.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createSound } from './sound.js';
import { stepWorld, STEP } from './sim.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound(state);
createInput(canvas, state, renderer.ui, sound);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce() {
  const worth = netWorth(state);
  status.textContent = `Day ${state.day} of ${state.lastDay}, ${state.event.name}. `
    + `Money $${Math.round(state.money)}, net worth $${Math.round(worth)} of $${state.goal}. `
    + `${state.stats.served} customers served.`;
}

function runShot(name) {
  const scene = stageShot(name, state);
  // Paint synchronously right away (not only inside requestAnimationFrame): under a
  // headless virtual-time budget the compositor may never present a later rAF frame,
  // so the first presented frame must already hold the scene.
  renderer.draw(state, readBest());
  window.__shotReady = true;
  document.title = 'shot-ready';
  let painted = 0;
  function paint() {
    renderer.draw(state, readBest());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let announcedAt = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed * state.speed;
    while (accumulator >= STEP) {
      stepWorld(state, STEP);
      accumulator -= STEP;
    }
    const worth = netWorth(state);
    if (worth > best) { best = worth; saveBest(best); }
    if (now - announcedAt > 2000) { announce(); announcedAt = now; }
    renderer.draw(state, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

if (shot) runShot(shot);
else runGame();
