// Input: mouse clicks on the renderer's clickables, and keyboard shortcuts.
// Input never touches the simulation except through the sim's try* helpers and the
// small screen changes below, so a click can never corrupt the economy.
import { FIELD } from './config.js';
import {
  endDayEarly, restart, tryBuild, tryHire, trySell, tryUpgrade,
} from './sim.js';
import {
  SCREEN_LEDGER, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
} from './state.js';
import { BUILDINGS } from './config.js';

export function createInput(canvas, state, ui, sound) {
  function scale() {
    const rect = canvas.getBoundingClientRect();
    return { x: FIELD.width / rect.width, y: FIELD.height / rect.height, left: rect.left, top: rect.top };
  }

  function doAction(action, data) {
    if (action === 'start') {
      state.screen = SCREEN_PLAY;
      sound.unlock();
      return;
    }
    if (action === 'restart') { restart(state); sound.unlock(); return; }
    if (action === 'continue') { state.screen = SCREEN_PLAY; return; }
    if (action === 'slot') {
      state.selectedSlot = data.slot;
      state.selectedStall = data.slot;
      sound.click();
      return;
    }
    if (action === 'build') {
      if (tryBuild(state, data.slot, data.id)) sound.build();
      else sound.deny();
      return;
    }
    if (action === 'upgrade') {
      if (tryUpgrade(state, data.slot)) sound.build();
      else sound.deny();
      return;
    }
    if (action === 'hire') {
      if (tryHire(state, data.slot)) sound.build();
      else sound.deny();
      return;
    }
    if (action === 'sell') { trySell(state, data.slot); sound.click(); return; }
    if (action === 'pause') { state.paused = !state.paused; sound.click(); return; }
    if (action === 'speed') { state.speed = state.speed === 1 ? 2 : 1; sound.click(); return; }
    if (action === 'mute') { state.muted = !state.muted; return; }
    if (action === 'endday') { endDayEarly(state); sound.click(); }
  }

  function onClick(event) {
    const s = scale();
    const px = (event.clientX - s.left) * s.x;
    const py = (event.clientY - s.top) * s.y;
    const list = ui.clickables;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const c = list[i];
      if (px >= c.x && px <= c.x + c.w && py >= c.y && py <= c.y + c.h) {
        doAction(c.action, c.data);
        return;
      }
    }
    // A click on empty ground closes the build menu.
    if (state.screen === SCREEN_PLAY) state.selectedSlot = -1;
  }

  function onKey(event) {
    const key = event.key;
    if (state.screen === SCREEN_TITLE && (key === 'Enter' || key === ' ')) {
      state.screen = SCREEN_PLAY;
      sound.unlock();
      return;
    }
    if ((state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE) && key === 'Enter') {
      restart(state);
      return;
    }
    if (state.screen === SCREEN_LEDGER && key === 'Enter') {
      state.screen = SCREEN_PLAY;
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    if (key === 'Escape' || key === 'p' || key === 'P') { state.paused = !state.paused; return; }
    if (key === ' ') { event.preventDefault(); endDayEarly(state); return; }
    if (key === 'm' || key === 'M') { state.muted = !state.muted; return; }
    if (key >= '1' && key <= '5' && state.selectedSlot >= 0) {
      const def = BUILDINGS[Number(key) - 1];
      const slot = state.slots[state.selectedSlot];
      if (slot && !slot.stall && def) {
        if (tryBuild(state, state.selectedSlot, def.id)) sound.build();
        else sound.deny();
      }
    }
  }

  canvas.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey);
}
