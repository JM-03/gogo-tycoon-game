// The screenshot scenes behind ?shot=title|build|play|profit. Each one plays the real rules
// forward from a fresh game for a fixed number of steps, steered by a simple autopilot
// (build the next stall when affordable, hire staff, upgrade when rich), so every frame is
// what a real game looks like and the same seed always gives the same frame.
import { DAY_SECONDS } from './config.js';
import { createGame, rollEvent, SCREEN_LEDGER, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { stepWorld, STEP, tryBuild, tryHire, tryUpgrade } from './sim.js';

const BUILD_ORDER = ['kopi', 'mie', 'sate', 'roti', 'boba'];

/** One autopilot decision: spend spare cash the way a sensible player would. */
function autopilot(state) {
  // Build the next stall in the order, keeping a $100 reserve.
  for (let i = 0; i < state.slots.length; i += 1) {
    if (state.slots[i].stall) continue;
    const built = state.slots.filter((s) => s.stall).length;
    const next = BUILD_ORDER[Math.min(built, BUILD_ORDER.length - 1)];
    const cost = { kopi: 150, mie: 350, sate: 700, roti: 1200, boba: 2000 }[next];
    if (state.money - cost >= 100) tryBuild(state, i, next);
    break;
  }
  // Hire one cook per stall once there is cash to spare.
  if (state.money > 800) {
    for (let i = 0; i < state.slots.length; i += 1) {
      const stall = state.slots[i].stall;
      if (stall && stall.staff === 0) { tryHire(state, i); break; }
    }
  }
  // Upgrade the cheapest stall when rich.
  if (state.money > 1500) {
    for (let i = 0; i < state.slots.length; i += 1) {
      const stall = state.slots[i].stall;
      if (stall && stall.level < 3) { if (tryUpgrade(state, i)) break; }
    }
  }
}

/** Run the simulation forward `seconds`, one autopilot decision per second. */
function runFor(state, seconds, stopAtLedger) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (i % 60 === 0) autopilot(state);
    if (state.screen === SCREEN_LEDGER) {
      if (stopAtLedger) return;
      state.screen = SCREEN_PLAY;
    }
    stepWorld(state, STEP);
    if (state.screen !== SCREEN_PLAY && state.screen !== SCREEN_LEDGER) break;
  }
}

/**
 * Set `state` to the named scene (title, build, play or profit; any other name is title)
 * and return the screen to draw over it.
 */
export function stageShot(name, state) {
  const fresh = createGame(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  rollEvent(state);
  if (name === 'build') {
    tryBuild(state, 0, 'kopi');
    state.screen = SCREEN_PLAY;
    runFor(state, 9);
    // Show the build menu: pick a slot that is still empty after the autopilot ran.
    const empty = state.slots.findIndex((s) => !s.stall);
    state.selectedSlot = empty >= 0 ? empty : 1;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'play') {
    state.screen = SCREEN_PLAY;
    runFor(state, DAY_SECONDS * 3 + 30);
    state.selectedSlot = 2;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'profit') {
    state.screen = SCREEN_PLAY;
    // Run until a day ends and the ledger opens (at most four nights).
    runFor(state, DAY_SECONDS * 4, true);
    return { screen: state.screen === SCREEN_LEDGER ? SCREEN_LEDGER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
