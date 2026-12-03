// The game state: money, day, stalls, customers, staff and the ledger.
// Everything the simulation and the renderer read lives here; nothing here draws or listens.
import {
  BUILDINGS, DAILY_RENT, DAY_EVENTS, GOAL_WORTH, LAST_DAY, MAX_LEVEL,
  SLOT_POSITIONS, STAFF_WAGE, START_MONEY,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LEDGER = 'ledger';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export function buildingDef(id) {
  return BUILDINGS.find((b) => b.id === id);
}

/** Price of one sale at a stall of this level, on a day with this price multiplier. */
export function salePrice(stall, priceMult) {
  const def = buildingDef(stall.type);
  return Math.round(def.price * (1 + 0.5 * (stall.level - 1)) * priceMult);
}

/** Seconds to serve one customer at this stall (staff speed it up). */
export function serveTime(stall) {
  const def = buildingDef(stall.type);
  const levelFactor = Math.pow(0.85, stall.level - 1);
  const staffFactor = stall.staff > 0 ? 0.55 : 1;
  return def.serve * levelFactor * staffFactor;
}

/** Cost to raise a stall one level (false when already maxed). */
export function upgradeCost(stall) {
  if (stall.level >= MAX_LEVEL) return null;
  return Math.round(buildingDef(stall.type).cost * 0.8 * stall.level);
}

/** What a stall is worth when sold, and what it adds to net worth. */
export function stallValue(stall) {
  return Math.round(buildingDef(stall.type).cost * 0.7 * (1 + 0.4 * (stall.level - 1)));
}

/** Net worth: cash plus what the stalls would sell for. */
export function netWorth(state) {
  let worth = state.money;
  for (const slot of state.slots) if (slot.stall) worth += stallValue(slot.stall);
  return worth;
}

export function staffCount(state) {
  return state.slots.reduce((n, s) => n + (s.stall ? s.stall.staff : 0), 0);
}

export function dailyWages(state) {
  return staffCount(state) * STAFF_WAGE;
}

export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    money: START_MONEY,
    day: 1,
    dayTime: 0,
    event: DAY_EVENTS[1],
    slots: SLOT_POSITIONS.map((pos) => ({ x: pos.x, y: pos.y, stall: null })),
    customers: [],
    coins: [],
    spawnTimer: 2,
    nextCustomerId: 1,
    selectedSlot: -1,
    selectedStall: -1,
    paused: false,
    speed: 1,
    muted: false,
    over: null,
    stats: {
      earned: 0, spent: 0, served: 0, lost: 0, built: 0,
      dayRevenue: 0, dayServed: 0, dayLost: 0,
      history: [],
    },
    goal: GOAL_WORTH,
    lastDay: LAST_DAY,
    dailyRent: DAILY_RENT,
  };
}

/** Start a fresh run, keeping nothing from the old one. */
export function resetGame(state) {
  const fresh = createGame(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** Roll tonight's event from the seeded random. */
export function rollEvent(state) {
  state.event = state.random.pick(DAY_EVENTS);
}
