// The simulation: customers arrive, walk the street, queue at a stall, pay and leave;
// the day ends, the ledger is settled, and the run is won or lost.
// The renderer never changes state; input only calls the buy/build helpers at the bottom.
import {
  BUILDINGS, DAY_SECONDS, HIRE_COST, MAX_LEVEL, MAX_STAFF_PER_STALL,
  SLOT_H, SLOT_W, STREET_Y,
} from './config.js';
import {
  buildingDef, dailyWages, netWorth, resetGame, rollEvent, salePrice, serveTime,
  stallValue, upgradeCost, SCREEN_LEDGER, SCREEN_LOSE, SCREEN_PLAY, SCREEN_WIN,
} from './state.js';

export const STEP = 1 / 60;

/** Where a customer stands while queuing at a slot (row above/below the stall). */
function queueSpot(slot, place) {
  const front = slot.y < STREET_Y ? slot.y + SLOT_H / 2 + 14 : slot.y - SLOT_H / 2 - 14;
  return { x: slot.x - 70 + place * 36, y: front };
}

function builtSlots(state) {
  return state.slots.filter((s) => s.stall);
}

function pickStall(state) {
  const open = builtSlots(state).filter((s) => s.stall.queue.length < 3);
  if (open.length === 0) return null;
  let total = 0;
  for (const s of open) total += buildingDef(s.stall.type).appeal;
  let roll = state.random.next() * total;
  for (const s of open) {
    roll -= buildingDef(s.stall.type).appeal;
    if (roll <= 0) return s;
  }
  return open[open.length - 1];
}

function spawnCustomer(state) {
  const slot = pickStall(state);
  const id = state.nextCustomerId++;
  const customer = {
    id,
    x: -20,
    y: STREET_Y + state.random.range(-8, 8),
    tx: 0, ty: 0,
    slot: slot ? state.slots.indexOf(slot) : -1,
    state: slot ? 'walk' : 'wander',
    patience: 14 + state.random.range(0, 6),
    wait: 0,
    hue: Math.floor(state.random.range(0, 360)),
    bob: state.random.range(0, 6.28),
  };
  if (slot) {
    customer.tx = slot.x;
    customer.ty = STREET_Y;
  } else {
    customer.tx = 1300;
    customer.ty = customer.y;
  }
  state.customers.push(customer);
}

function moveToward(c, tx, ty, speed, dt) {
  const dx = tx - c.x;
  const dy = ty - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return true;
  const step = Math.min(dist, speed * dt);
  c.x += (dx / dist) * step;
  c.y += (dy / dist) * step;
  return false;
}

function leaveAngry(state, c) {
  c.state = 'leave';
  c.tx = -30;
  c.ty = STREET_Y;
  state.stats.lost += 1;
  state.stats.dayLost += 1;
}

function finishServing(state, slot) {
  const stall = slot.stall;
  const c = stall.serving;
  stall.serving = null;
  const price = salePrice(stall, state.event.priceMult);
  state.money += price;
  state.stats.earned += price;
  state.stats.dayRevenue += price;
  state.stats.served += 1;
  state.stats.dayServed += 1;
  state.coins.push({ x: slot.x, y: slot.y, vy: -70, t: 0, amount: price });
  c.state = 'leave';
  c.tx = 1300;
  c.ty = STREET_Y;
  c.paid = price;
}

function stepCustomer(state, c, dt) {
  if (c.state === 'walk') {
    if (moveToward(c, c.tx, c.ty, 95, dt)) {
      const slot = state.slots[c.slot];
      if (!slot || !slot.stall) { leaveAngry(state, c); return; }
      const spot = queueSpot(slot, slot.stall.queue.length);
      c.state = 'queue';
      c.tx = spot.x;
      c.ty = spot.y;
      slot.stall.queue.push(c);
    }
  } else if (c.state === 'queue') {
    const slot = state.slots[c.slot];
    if (!slot || !slot.stall) { leaveAngry(state, c); return; }
    const place = slot.stall.queue.indexOf(c);
    if (place === -1) { c.state = 'leave'; c.tx = 1300; c.ty = STREET_Y; return; }
    const spot = queueSpot(slot, place);
    moveToward(c, spot.x, spot.y, 70, dt);
    c.wait += dt;
    if (c.wait > c.patience) {
      slot.stall.queue.splice(place, 1);
      leaveAngry(state, c);
    }
  } else if (c.state === 'leave') {
    if (moveToward(c, c.tx, c.ty, 130, dt)) c.gone = true;
  }
}

function stepStalls(state, dt) {
  for (const slot of state.slots) {
    const stall = slot.stall;
    if (!stall) continue;
    if (stall.serving) {
      stall.serveLeft -= dt;
      if (stall.serveLeft <= 0) finishServing(state, slot);
    } else if (stall.queue.length > 0) {
      stall.serving = stall.queue.shift();
      stall.serving.state = 'served';
      stall.serving.tx = slot.x;
      stall.serving.ty = slot.y + (slot.y < STREET_Y ? SLOT_H / 2 : -SLOT_H / 2);
      stall.serveLeft = serveTime(stall);
    }
  }
}

function stepSpawning(state, dt) {
  if (builtSlots(state).length === 0) return;
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.customers.length < 24) {
    spawnCustomer(state);
    const crowd = 0.6 + 0.2 * builtSlots(state).length;
    state.spawnTimer = 1.7 / (state.event.mult * crowd) * state.random.range(0.7, 1.3);
  }
}

function endDay(state) {
  const wages = dailyWages(state);
  const costs = state.dailyRent + wages;
  state.money -= costs;
  state.stats.spent += costs;
  const profit = state.stats.dayRevenue - costs;
  state.stats.history.push({
    day: state.day, revenue: state.stats.dayRevenue, rent: state.dailyRent,
    wages, profit, served: state.stats.dayServed, lost: state.stats.dayLost,
  });
  state.stats.dayRevenue = 0;
  state.stats.dayServed = 0;
  state.stats.dayLost = 0;
  state.customers = [];
  for (const slot of state.slots) {
    if (slot.stall) { slot.stall.queue = []; slot.stall.serving = null; }
  }
  if (state.money < 0) {
    state.screen = SCREEN_LOSE;
    state.over = { reason: 'bankrupt', worth: netWorth(state) };
    return;
  }
  if (state.day >= state.lastDay) {
    const worth = netWorth(state);
    state.screen = worth >= state.goal ? SCREEN_WIN : SCREEN_LOSE;
    state.over = {
      reason: worth >= state.goal ? 'tycoon' : 'short',
      worth,
    };
    return;
  }
  state.day += 1;
  state.dayTime = 0;
  rollEvent(state);
  state.screen = SCREEN_LEDGER;
}

/** Advance the world by dt seconds. Only runs while the play screen is live. */
export function stepWorld(state, dt) {
  if (state.screen !== SCREEN_PLAY || state.paused) return;
  state.dayTime += dt;
  stepSpawning(state, dt);
  stepStalls(state, dt);
  for (const c of state.customers) stepCustomer(state, c, dt);
  state.customers = state.customers.filter((c) => !c.gone);
  for (const coin of state.coins) {
    coin.t += dt;
    coin.y += coin.vy * dt;
    coin.vy += 160 * dt;
  }
  state.coins = state.coins.filter((coin) => coin.t < 0.9);
  if (state.dayTime >= DAY_SECONDS) endDay(state);
}

// ---- Player actions (called from input) ----

export function tryBuild(state, slotIndex, buildingId) {
  const slot = state.slots[slotIndex];
  if (!slot || slot.stall) return false;
  const def = buildingDef(buildingId);
  if (!def || state.money < def.cost) return false;
  state.money -= def.cost;
  state.stats.spent += def.cost;
  state.stats.built += 1;
  slot.stall = { type: buildingId, level: 1, staff: 0, queue: [], serving: null, serveLeft: 0 };
  return true;
}

export function tryUpgrade(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot || !slot.stall) return false;
  const cost = upgradeCost(slot.stall);
  if (cost === null || state.money < cost) return false;
  state.money -= cost;
  state.stats.spent += cost;
  slot.stall.level += 1;
  return true;
}

export function tryHire(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot || !slot.stall) return false;
  if (slot.stall.staff >= MAX_STAFF_PER_STALL || state.money < HIRE_COST) return false;
  state.money -= HIRE_COST;
  state.stats.spent += HIRE_COST;
  slot.stall.staff += 1;
  return true;
}

export function trySell(state, slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot || !slot.stall) return false;
  state.money += Math.round(stallValue(slot.stall) * 0.7);
  slot.stall = null;
  state.selectedStall = -1;
  return true;
}

/** Close the day early: settle the ledger now instead of waiting out the clock. */
export function endDayEarly(state) {
  if (state.screen === SCREEN_PLAY) endDay(state);
}

/** Back to the title screen and start over. */
export function restart(state) {
  resetGame(state);
  state.screen = SCREEN_PLAY;
  rollEvent(state);
}

export { BUILDINGS, MAX_LEVEL };
