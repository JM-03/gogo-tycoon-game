// Pasar Malam Tycoon — every tuning number, building definition and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// One in-game day lasts this many real seconds of play.
export const DAY_SECONDS = 60;
// The campaign lasts this many days; reach the goal by the end of the last day to win.
export const LAST_DAY = 30;
export const GOAL_WORTH = 10000;

export const START_MONEY = 1000;
export const DAILY_RENT = 40;
export const HIRE_COST = 50;
export const STAFF_WAGE = 15;
export const MAX_STAFF_PER_STALL = 2;
export const MAX_LEVEL = 3;

// Eight buildable slots: two rows of four on the night-market street.
export const SLOT_POSITIONS = [
  { x: 150, y: 145 }, { x: 430, y: 145 }, { x: 710, y: 145 }, { x: 990, y: 145 },
  { x: 150, y: 385 }, { x: 430, y: 385 }, { x: 710, y: 385 }, { x: 990, y: 385 },
];
export const SLOT_W = 210;
export const SLOT_H = 120;
// The street customers walk along, between the two rows of stalls.
export const STREET_Y = 268;

// Five original stall types. cost: build price. price: money per sale at level 1.
// serve: seconds to serve one customer at level 1. appeal: how much the stall draws a crowd.
export const BUILDINGS = [
  {
    id: 'kopi', name: 'Warung Kopi', short: 'KOPI', cost: 150, price: 4, serve: 3.0, appeal: 1.0,
    color: '#8b5a2b', awning: '#f2c94c', desc: 'Cheap and steady.',
  },
  {
    id: 'mie', name: 'Gerobak Mie', short: 'MIE', cost: 350, price: 7, serve: 3.5, appeal: 1.2,
    color: '#c0392b', awning: '#e74c3c', desc: 'Quick bowls, good margins.',
  },
  {
    id: 'sate', name: 'Sate Grill', short: 'SATE', cost: 700, price: 12, serve: 4.0, appeal: 1.5,
    color: '#7d3c98', awning: '#af7ac5', desc: 'Smoky, pricey, loved.',
  },
  {
    id: 'roti', name: 'Toko Roti', short: 'ROTI', cost: 1200, price: 20, serve: 4.5, appeal: 1.8,
    color: '#2e86c1', awning: '#5dade2', desc: 'Warm bread. Slow but rich.',
  },
  {
    id: 'boba', name: 'Boba Bar', short: 'BOBA', cost: 2000, price: 30, serve: 4.0, appeal: 2.4,
    color: '#16a085', awning: '#48c9b0', desc: 'Bubble tea. Crowd magnet.',
  },
];

// One day's mood: name, customer multiplier, and a price multiplier.
export const DAY_EVENTS = [
  { name: 'Quiet Night', mult: 0.85, priceMult: 1.0 },
  { name: 'Normal Night', mult: 1.0, priceMult: 1.0 },
  { name: 'Festival Night', mult: 1.6, priceMult: 1.0 },
  { name: 'Rainy Night', mult: 0.6, priceMult: 1.0 },
  { name: 'Food Critic Visit', mult: 1.25, priceMult: 1.25 },
  { name: 'Rush Hour', mult: 1.4, priceMult: 1.0 },
];

export const PALETTE = {
  skyTop: '#1a1033', skyBottom: '#3b1d4d', ground: '#241a2e', street: '#3a2c44',
  panel: '#241d31', panelEdge: '#4a3b5e', text: '#f5efe0', muted: '#b8a8cc',
  gold: '#f2c94c', green: '#58d68d', red: '#e74c3c', button: '#6c4a9e', buttonEdge: '#8e6cc0',
  slotEmpty: '#3d2f52', slotEdge: '#6b5687',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best net worth is kept between visits (this browser only). */
export const BEST_KEY = 'pasar-malam-tycoon-best';
