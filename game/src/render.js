// The renderer: every pixel of Pasar Malam Tycoon, drawn on one canvas.
// It only reads state and fills `ui.clickables` with this frame's buttons, so input
// can answer clicks without knowing how anything looks.
import {
  BUILDINGS, DAY_SECONDS, FIELD, HIRE_COST, MAX_LEVEL, MAX_STAFF_PER_STALL, PALETTE,
  SLOT_H, SLOT_W, STREET_Y,
} from './config.js';
import {
  buildingDef, dailyWages, netWorth, salePrice, staffCount, stallValue, upgradeCost,
  SCREEN_LEDGER, SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
} from './state.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const ui = { clickables: [] };
  let t = 0;

  function click(x, y, w, h, action, data) {
    ui.clickables.push({ x, y, w, h, action, data });
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.fillStyle = color;
    ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function money(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.7, PALETTE.skyBottom);
    g.addColorStop(1, PALETTE.ground);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // String lights across the market.
    for (let row = 0; row < 2; row += 1) {
      const y = 84 + row * 190;
      ctx.strokeStyle = 'rgba(242,201,76,0.35)';
      ctx.beginPath();
      ctx.moveTo(0, y - 14);
      ctx.quadraticCurveTo(FIELD.width / 2, y + 16, FIELD.width, y - 14);
      ctx.stroke();
      for (let i = 0; i < 16; i += 1) {
        const x = (i + 0.5) * (FIELD.width / 16);
        const yy = y - 14 + 30 * Math.sin((Math.PI * i) / 15) ** 2;
        ctx.fillStyle = i % 3 === 0 ? '#f2c94c' : i % 3 === 1 ? '#e74c3c' : '#58d68d';
        ctx.beginPath();
        ctx.arc(x, yy, 4 + Math.sin(t * 2 + i) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Street band.
    ctx.fillStyle = PALETTE.street;
    ctx.fillRect(0, STREET_Y - 22, FIELD.width, 44);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, STREET_Y - 1, FIELD.width, 2);
  }

  function drawStall(slot) {
    const stall = slot.stall;
    const x = slot.x - SLOT_W / 2;
    const y = slot.y - SLOT_H / 2;
    if (!stall) {
      ctx.fillStyle = PALETTE.slotEmpty;
      rr(x, y, SLOT_W, SLOT_H, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.slotEdge;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      text('EMPTY PLOT', slot.x, slot.y - 12, 17, PALETTE.muted, 'center');
      text('click to build', slot.x, slot.y + 14, 14, PALETTE.muted, 'center');
      return;
    }
    const def = buildingDef(stall.type);
    // Distinct silhouette per type: base body + a differently shaped awning.
    ctx.fillStyle = def.color;
    if (def.id === 'roti') {
      ctx.beginPath();
      ctx.moveTo(x + 10, y + SLOT_H);
      ctx.lineTo(x + 10, y + 46);
      ctx.lineTo(x + SLOT_W / 2, y + 14);
      ctx.lineTo(x + SLOT_W - 10, y + 46);
      ctx.lineTo(x + SLOT_W - 10, y + SLOT_H);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(x + SLOT_W - 52, y + 2, 18, 34);
    } else if (def.id === 'boba') {
      rr(x + 30, y + 18, SLOT_W - 60, SLOT_H - 18, 14);
      ctx.fill();
      ctx.fillStyle = def.awning;
      ctx.beginPath();
      ctx.arc(x + SLOT_W / 2, y + 26, 26, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x + SLOT_W / 2 - 4, y - 2, 8, 26);
    } else {
      rr(x + 8, y + 30, SLOT_W - 16, SLOT_H - 30, 8);
      ctx.fill();
      // Awning: scalloped for kopi, striped for mie, flat for sate.
      ctx.fillStyle = def.awning;
      if (def.id === 'kopi') {
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(x + 24 + i * 38, y + 34, 19, Math.PI, 0);
          ctx.fill();
        }
      } else if (def.id === 'mie') {
        for (let i = 0; i < 5; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? def.awning : '#f5efe0';
          ctx.fillRect(x + 10 + i * 38, y + 12, 38, 24);
        }
      } else {
        ctx.fillRect(x + 8, y + 12, SLOT_W - 16, 22);
      }
      if (def.id === 'mie') {
        ctx.fillStyle = '#2c2c2c';
        ctx.beginPath();
        ctx.arc(x + 26, y + SLOT_H - 4, 12, 0, Math.PI * 2);
        ctx.arc(x + SLOT_W - 26, y + SLOT_H - 4, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Sign with the stall's name and level stars.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(x + 14, y + SLOT_H - 34, SLOT_W - 28, 26, 6);
    ctx.fill();
    text(def.short, slot.x - 22, y + SLOT_H - 21, 16, '#fff', 'center');
    for (let s = 0; s < stall.level; s += 1) {
      text('★', slot.x + 34 + s * 16, y + SLOT_H - 21, 14, PALETTE.gold, 'center');
    }
    // Staff dots.
    for (let s = 0; s < stall.staff; s += 1) {
      ctx.fillStyle = '#58d68d';
      ctx.beginPath();
      ctx.arc(x + 24 + s * 18, y + 16, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Serving progress bar.
    if (stall.serving) {
      const total = 6;
      const frac = Math.max(0, Math.min(1, stall.serveLeft / total));
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x + 14, y + 4, SLOT_W - 28, 7);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(x + 14, y + 4, (SLOT_W - 28) * (1 - frac), 7);
    }
    // Queue dots under the stall.
    ctx.fillStyle = '#fff';
    for (let i = 0; i < stall.queue.length; i += 1) {
      ctx.beginPath();
      ctx.arc(slot.x - 70 + i * 36, slot.y + (slot.y < STREET_Y ? SLOT_H / 2 + 14 : -SLOT_H / 2 - 14), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCustomer(c) {
    const bob = Math.sin(t * 6 + c.bob) * 2;
    const angry = c.state === 'leave' && c.paid === undefined && c.wait > 0;
    ctx.fillStyle = `hsl(${c.hue}, 60%, 55%)`;
    ctx.beginPath();
    ctx.arc(c.x, c.y - 8 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `hsl(${c.hue}, 45%, 38%)`;
    ctx.beginPath();
    ctx.arc(c.x, c.y + 8 + bob, 11, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(c.x - 11, c.y + 8 + bob, 22, 10);
    if (c.state === 'queue') {
      const frac = Math.max(0, 1 - c.wait / c.patience);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(c.x - 12, c.y - 26, 24, 4);
      ctx.fillStyle = frac > 0.4 ? PALETTE.green : PALETTE.red;
      ctx.fillRect(c.x - 12, c.y - 26, 24 * frac, 4);
    }
    if (angry) text('!', c.x, c.y - 32, 16, PALETTE.red, 'center');
    if (c.paid !== undefined && c.state === 'leave') {
      text('+' + money(c.paid), c.x, c.y - 26, 13, PALETTE.gold, 'center');
    }
  }

  function drawCoins(state) {
    for (const coin of state.coins) {
      const alpha = Math.max(0, 1 - coin.t);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 10, 0, Math.PI * 2);
      ctx.fill();
      text('$', coin.x, coin.y, 13, '#7a5c00', 'center');
      ctx.globalAlpha = 1;
    }
  }

  function drawDecor() {
    // Lantern posts fill the plaza between the lower stalls and the bottom panel.
    for (let i = 0; i < 7; i += 1) {
      const x = 90 + i * 183;
      const glow = 0.6 + 0.4 * Math.sin(t * 1.5 + i * 1.3);
      ctx.fillStyle = '#241a2e';
      ctx.fillRect(x - 3, 498, 6, 52);
      ctx.fillStyle = `rgba(242,201,76,${0.25 * glow})`;
      ctx.beginPath();
      ctx.arc(x, 490, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#f2c94c' : '#e74c3c';
      ctx.beginPath();
      ctx.arc(x, 490, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    text('🎪  PASAR MALAM  •  eat • drink • repeat  🎪', FIELD.width / 2, 528, 15, 'rgba(184,168,204,0.8)', 'center');
  }

  function drawHud(state) {
    ctx.fillStyle = 'rgba(20,12,30,0.92)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 64, FIELD.width, 2);
    text('💰 ' + money(state.money), 20, 32, 26, PALETTE.gold, 'left');
    text(`Day ${state.day} / ${state.lastDay}`, 330, 24, 20, PALETTE.text, 'left');
    text(state.event.name, 330, 48, 15, PALETTE.muted, 'left');
    // Day progress bar.
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(560, 22, 220, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(560, 22, 220 * Math.min(1, state.dayTime / DAY_SECONDS), 16, 8);
    ctx.fill();
    text('today', 560, 52, 12, PALETTE.muted, 'left');
    const worth = netWorth(state);
    text(`Net worth ${money(worth)} / ${money(state.goal)}`, 820, 24, 18, PALETTE.text, 'left');
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(820, 36, 220, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.green;
    rr(820, 36, 220 * Math.min(1, worth / state.goal), 12, 6);
    ctx.fill();
    text(`Staff ${staffCount(state)}  •  Rent ${money(state.dailyRent)}/day  •  Wages ${money(dailyWages(state))}/day`, 820, 56, 12, PALETTE.muted, 'left');
  }

  function panelButton(x, y, w, h, lines, enabled, action, data) {
    ctx.fillStyle = enabled ? PALETTE.button : 'rgba(108,74,158,0.35)';
    rr(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.buttonEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    lines.forEach((line, i) => {
      text(line.text, x + w / 2, y + 22 + i * 22, line.size || 14, line.color || PALETTE.text, 'center');
    });
    if (enabled) click(x, y, w, h, action, data);
  }

  function drawPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 560, FIELD.width, 160);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 560, FIELD.width, 2);
    const sel = state.selectedSlot;
    if (sel >= 0 && !state.slots[sel].stall) {
      text('BUILD ON THIS PLOT — pick a stall (keys 1–5):', 20, 584, 16, PALETTE.text, 'left');
      BUILDINGS.forEach((def, i) => {
        const x = 20 + i * 212;
        const afford = state.money >= def.cost;
        panelButton(x, 596, 200, 108, [
          { text: def.name, size: 15 },
          { text: `Cost ${money(def.cost)}`, size: 14, color: afford ? PALETTE.gold : PALETTE.red },
          { text: `${money(def.price)} / sale • ${def.serve}s`, size: 12, color: PALETTE.muted },
          { text: def.desc, size: 11, color: PALETTE.muted },
        ], afford, 'build', { slot: sel, id: def.id });
      });
    } else if (sel >= 0 && state.slots[sel].stall) {
      const stall = state.slots[sel].stall;
      const def = buildingDef(stall.type);
      text(`${def.name} — Level ${stall.level}/${MAX_LEVEL}  •  Staff ${stall.staff}/${MAX_STAFF_PER_STALL}  •  ${money(salePrice(stall, state.event.priceMult))} per sale`, 20, 584, 16, PALETTE.text, 'left');
      text(def.desc, 20, 608, 13, PALETTE.muted, 'left');
      const up = upgradeCost(stall);
      panelButton(20, 626, 200, 70, up === null
        ? [{ text: 'MAX LEVEL', size: 15 }]
        : [{ text: '⬆ Upgrade', size: 15 }, { text: `Cost ${money(up)}`, size: 13, color: PALETTE.gold }],
        up !== null && state.money >= up, 'upgrade', { slot: sel });
      panelButton(232, 626, 200, 70, [
        { text: '👨‍🍳 Hire staff', size: 15 },
        { text: `Cost ${money(HIRE_COST)} + ${money(15)}/day`, size: 12, color: PALETTE.gold },
      ], stall.staff < MAX_STAFF_PER_STALL && state.money >= HIRE_COST, 'hire', { slot: sel });
      panelButton(444, 626, 200, 70, [
        { text: 'Sell stall', size: 15 },
        { text: `Get ${money(Math.round(stallValue(stall) * 0.7))} back`, size: 12, color: PALETTE.muted },
      ], true, 'sell', { slot: sel });
      text('Staff serve twice as fast. Queues over 3 turn customers away.', 660, 640, 13, PALETTE.muted, 'left');
      text('Impatient customers leave angry — watch the patience bars.', 660, 664, 13, PALETTE.muted, 'left');
    } else {
      text('Click an empty plot to build a stall. Click a stall to upgrade it or hire staff.', 20, 600, 16, PALETTE.text, 'left');
      text('Goal: reach $10,000 net worth by the end of Day 30. End a day early when the market is quiet.', 20, 630, 14, PALETTE.muted, 'left');
      text('Customers pay when served. Rainy nights are slow — festivals are gold.', 20, 656, 14, PALETTE.muted, 'left');
    }
    // Right-hand controls.
    panelButton(1080, 596, 180, 44, [{ text: state.paused ? '▶ Resume (Esc)' : '⏸ Pause (Esc)', size: 14 }], true, 'pause');
    panelButton(1080, 648, 86, 48, [{ text: '🌙 End Day', size: 13 }], state.screen === SCREEN_PLAY, 'endday');
    panelButton(1174, 648, 86, 48, [{ text: state.speed === 1 ? '⏩ 1×' : '⏩ 2×', size: 13 }], true, 'speed');
    text(state.muted ? '🔇 muted (M)' : '🔊 sound (M)', 1080, 584, 12, PALETTE.muted, 'left');
    if (state.muted) click(1080, 572, 180, 20, 'mute');
    else click(1080, 572, 180, 20, 'mute');
  }

  function drawLedger(state) {
    ctx.fillStyle = 'rgba(10,6,18,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 720;
    const h = 480;
    const x = (FIELD.width - w) / 2;
    const y = 110;
    ctx.fillStyle = PALETTE.panel;
    rr(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const last = state.stats.history[state.stats.history.length - 1];
    text(`DAY ${last ? last.day : state.day} — PROFIT REPORT`, x + w / 2, y + 36, 24, PALETTE.gold, 'center');
    if (last) {
      const rows = [
        ['Customers served', String(last.served), PALETTE.text],
        ['Customers lost (walked away)', String(last.lost), PALETTE.red],
        ['Revenue', money(last.revenue), PALETTE.green],
        ['Rent', '−' + money(last.rent), PALETTE.red],
        ['Staff wages', '−' + money(last.wages), PALETTE.red],
        ['PROFIT', (last.profit >= 0 ? '+' : '−') + money(Math.abs(last.profit)), last.profit >= 0 ? PALETTE.green : PALETTE.red],
      ];
      rows.forEach((row, i) => {
        const ry = y + 84 + i * 34;
        text(row[0], x + 40, ry, 17, row[2], 'left');
        text(row[1], x + w - 40, ry, 17, row[2], 'right');
        if (i === rows.length - 1) {
          ctx.fillStyle = PALETTE.panelEdge;
          ctx.fillRect(x + 40, ry - 22, w - 80, 2);
        }
      });
    }
    const totalProfit = state.stats.history.reduce((s, d) => s + d.profit, 0);
    text(`Total profit so far: ${money(totalProfit)}   •   Net worth ${money(netWorth(state))} / ${money(state.goal)}`, x + w / 2, y + 320, 16, PALETTE.text, 'center');
    text(state.day >= state.lastDay
      ? 'That was the last night of the campaign.'
      : `Tomorrow: Day ${state.day} — ${state.event.name}. Spend tonight’s profit wisely.`,
      x + w / 2, y + 352, 14, PALETTE.muted, 'center');
    panelButton(x + w / 2 - 130, y + 390, 260, 56, [{ text: '▶ Start next night  (Enter)', size: 16 }], true, 'continue');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(12,7,22,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('🌙  PASAR MALAM  🌙', FIELD.width / 2, 150, 30, PALETTE.gold, 'center');
    text('TYCOON', FIELD.width / 2, 230, 92, PALETTE.text, 'center');
    text('Build a night-market food empire, one stall at a time.', FIELD.width / 2, 300, 20, PALETTE.muted, 'center');
    text('Buy stalls • Serve hungry customers • Hire staff • Upgrade • Reach $10,000 by Day 30', FIELD.width / 2, 340, 17, PALETTE.text, 'center');
    panelButton(FIELD.width / 2 - 150, 400, 300, 64, [{ text: '▶  START YOUR MARKET', size: 18 }], true, 'start');
    text('Mouse to build and manage • Keys 1–5 build • Esc pauses • Space ends the day', FIELD.width / 2, 500, 14, PALETTE.muted, 'center');
    if (best > 0) text(`Best net worth so far: ${money(best)}`, FIELD.width / 2, 534, 15, PALETTE.gold, 'center');
    text('An original game — no borrowed names, art or music.', FIELD.width / 2, 580, 12, PALETTE.muted, 'center');
  }

  function drawEnd(state, best) {
    ctx.fillStyle = 'rgba(10,6,18,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const win = state.screen === SCREEN_WIN;
    const over = state.over || { reason: 'short', worth: netWorth(state) };
    const title = win ? '🏆  TYCOON!' : over.reason === 'bankrupt' ? '💸  BANKRUPT!' : '🌙  TIME’S UP';
    const sub = win
      ? `You built a ${money(over.worth)} night-market empire in ${state.day} nights.`
      : over.reason === 'bankrupt'
        ? 'The rent and wages ate the last of your cash. The market goes dark.'
        : `You reached ${money(over.worth)} of the ${money(state.goal)} goal. So close — the market remembers.`;
    text(title, FIELD.width / 2, 200, 64, win ? PALETTE.gold : PALETTE.red, 'center');
    text(sub, FIELD.width / 2, 270, 20, PALETTE.text, 'center');
    text(`Nights played: ${state.day}   •   Customers served: ${state.stats.served}   •   Stalls built: ${state.stats.built}`, FIELD.width / 2, 320, 16, PALETTE.muted, 'center');
    text(`Total earned: ${money(state.stats.earned)}   •   Total spent: ${money(state.stats.spent)}`, FIELD.width / 2, 350, 16, PALETTE.muted, 'center');
    if (best > 0) text(`Best net worth: ${money(best)}`, FIELD.width / 2, 384, 15, PALETTE.gold, 'center');
    panelButton(FIELD.width / 2 - 150, 430, 300, 64, [{ text: '↻  PLAY AGAIN', size: 18 }], true, 'restart');
  }

  function draw(state, best) {
    t += 1 / 60;
    ui.clickables = [];
    drawSky();
    for (let i = 0; i < state.slots.length; i += 1) {
      drawStall(state.slots[i]);
      const slot = state.slots[i];
      const x = slot.x - SLOT_W / 2;
      const y = slot.y - SLOT_H / 2;
      if (state.selectedSlot === i) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        rr(x - 4, y - 4, SLOT_W + 8, SLOT_H + 8, 12);
        ctx.stroke();
      }
      click(x, y, SLOT_W, SLOT_H, 'slot', { slot: i });
    }
    for (const c of state.customers) drawCustomer(c);
    drawCoins(state);
    drawDecor();
    drawHud(state);
    if (state.screen === SCREEN_PLAY || state.screen === SCREEN_LEDGER) drawPanel(state);
    if (state.screen === SCREEN_TITLE) drawTitle(state, best);
    else if (state.screen === SCREEN_LEDGER) drawLedger(state);
    else if (state.screen === SCREEN_WIN || state.screen === SCREEN_LOSE) drawEnd(state, best);
    if (state.paused && state.screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(10,6,18,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('⏸  PAUSED', FIELD.width / 2, 330, 48, PALETTE.text, 'center');
      text('Press Esc to keep trading', FIELD.width / 2, 380, 18, PALETTE.muted, 'center');
    }
    return ui;
  }

  return { draw, ui };
}
