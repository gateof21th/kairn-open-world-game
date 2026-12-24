// HUD: title, quest tracker, compass, minimap, full map, toasts. Everything the
// player needs to read the valley at a glance — and everything a screenshot needs to prove it.
import { WORLD, BEACONS, LANDMARKS, ROADS, RIVER, CONTROLS } from './config.js';

const TAU = Math.PI * 2;

function panel(ctx, x, y, w, h, r = 18, alpha = 0.78) {
  ctx.save();
  ctx.fillStyle = `rgba(27,16,38,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size = 20, colour = '#fff6e0', align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.save(); ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align;
  ctx.shadowColor = 'rgba(27,16,38,0.65)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
  ctx.fillStyle = colour; ctx.fillText(str, x, y); ctx.restore();
}
function shardIcon(ctx, x, y, s = 1, lit = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = lit ? '#ffb35c' : 'rgba(255,246,224,0.25)';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 13); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
  if (lit) { ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function flameIcon(ctx, x, y, s = 1, colour = '#ffb35c', lit = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = lit ? colour : 'rgba(255,246,224,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 0, 8, 13, 0, 0, TAU); ctx.fill();
  if (lit) { ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(0, 3, 3.6, 6.4, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}

export function drawMinimap(ctx, state, x, y, w, h, full = false) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const mx = (wx) => x + wx * sx, my = (wy) => y + wy * sy;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, full ? 24 : 18); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#dfe8f4'); g.addColorStop(0.3, '#69b96a'); g.addColorStop(0.8, '#57a75e'); g.addColorStop(1, '#2b7fa3');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // Biome tints.
  const tint = (wx, wy, r, colour) => {
    ctx.fillStyle = colour; ctx.beginPath();
    ctx.ellipse(mx(wx), my(wy), r * sx, r * sy, 0, 0, TAU); ctx.fill();
  };
  tint(1120, 1180, 820, 'rgba(47,107,62,0.38)');
  tint(4240, 1120, 880, 'rgba(232,192,122,0.55)');
  tint(4520, 420, 560, 'rgba(90,74,82,0.55)');
  tint(2580, 430, 680, 'rgba(255,255,255,0.55)');
  tint(4050, 2750, 520, '#4fb8c9');
  // River + roads.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#5fc3d4'; ctx.lineWidth = full ? 9 : 5; ctx.beginPath();
  RIVER.forEach(([wx, wy], i) => (i ? ctx.lineTo(mx(wx), my(wy)) : ctx.moveTo(mx(wx), my(wy)))); ctx.stroke();
  ctx.strokeStyle = '#e8d5a8'; ctx.lineWidth = full ? 6 : 3.4;
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([wx, wy], i) => (i ? ctx.lineTo(mx(wx), my(wy)) : ctx.moveTo(mx(wx), my(wy))));
    ctx.stroke();
  }
  // Shards still out there.
  for (const s of state.world.shards) if (!s.taken) shardIcon(ctx, mx(s.x), my(s.y), full ? 0.8 : 0.5);
  // Beacons.
  for (const b of BEACONS) {
    const lit = state.lit.has(b.id);
    if (state.target?.id === b.id) {
      ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), (full ? 26 : 15) + Math.sin(state.time * 5) * 3, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(27,16,38,0.8)';
    ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), full ? 17 : 11, 0, TAU); ctx.fill();
    flameIcon(ctx, mx(b.x), my(b.y), full ? 1.05 : 0.72, b.hue, lit);
    if (full) text(ctx, b.short, mx(b.x), my(b.y) - 28, 21, '#fff6e0', 'center');
  }
  // Village + cart.
  ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(mx(2620), my(2820), full ? 8 : 5, 0, TAU); ctx.fill();
  if (full) text(ctx, 'Emberwick Village', mx(2620), my(2820) + 34, 21, '#fff6e0', 'center');
  ctx.fillStyle = '#7fe7dc'; ctx.fillRect(mx(state.world.cart.x) - 5, my(state.world.cart.y) - 5, 10, 10);
  if (state.ping) {
    ctx.strokeStyle = '#7fe7dc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx(state.ping.x), my(state.ping.y), 12 + Math.sin(state.time * 5) * 3, 0, TAU); ctx.stroke();
  }
  // Player arrow.
  ctx.save(); ctx.translate(mx(state.player.x), my(state.player.y));
  ctx.rotate(Math.atan2(state.player.facingY, state.player.facing) + Math.PI / 2);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1b1026'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, full ? -17 : -12); ctx.lineTo(full ? 11 : 8, full ? 13 : 9);
  ctx.lineTo(0, full ? 6 : 4); ctx.lineTo(full ? -11 : -8, full ? 13 : 9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, full ? 24 : 18); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state, w, h) {
  const t = state.time;
  if (state.mode === 'title') { drawTitle(ctx, state, w, h); return; }
  if (state.mapOpen) { drawFullMap(ctx, state, w, h); return; }
  // Top-left: title chip + beacon/shard counters.
  panel(ctx, 18, 16, 332, 92);
  text(ctx, 'EMBERFALL VALE', 38, 50, 26, '#ffd166');
  BEACONS.forEach((b, i) => flameIcon(ctx, 50 + i * 32, 82, 0.95, b.hue, state.lit.has(b.id)));
  text(ctx, `${state.lit.size} / 5 lit`, 218, 90, 18, '#fff6e0');
  shardIcon(ctx, 302, 82, 0.95);
  text(ctx, `${state.shards}`, 316, 90, 19, '#ffb35c');

  // Quest tracker fills the rest of the top bar, clear of the title chip.
  const questX = 366, questW = w - questX - 18;
  panel(ctx, questX, 16, questW, 92);
  text(ctx, '✦  ' + state.questTitle, questX + questW / 2, 50, 21, '#7fe7dc', 'center');
  text(ctx, state.questLine, questX + questW / 2, 82, 18, '#fff6e0', 'center', 400);

  // Compass strip under the quest.
  const compassY = 124;
  panel(ctx, w / 2 - 190, compassY, 380, 34, 17, 0.55);
  const heading = Math.atan2(state.player.facingY, state.player.facing);
  const dirs = [['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4], ['N', -Math.PI / 2], ['NE', -Math.PI / 4]];
  for (const [name, ang] of dirs) {
    let d = ang - heading;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    if (Math.abs(d) < 1.15) text(ctx, name, w / 2 + d * 150, compassY + 24, name.length > 1 ? 15 : 18, name === 'N' ? '#ff8fab' : '#fff6e0', 'center');
  }
  if (state.target) {
    let d = Math.atan2(state.target.y - state.player.y, state.target.x - state.player.x) - heading;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    const cx = w / 2 + Math.max(-1.15, Math.min(1.15, d)) * 150;
    flameIcon(ctx, cx, compassY + 17, 0.85, state.target.hue, true);
    const dist = Math.round(Math.hypot(state.target.x - state.player.x, state.target.y - state.player.y) / 10);
    text(ctx, `${dist}m`, cx, compassY + 52, 16, state.target.hue, 'center');
  }

  // Minimap, bottom-right, with the current region named above it.
  const mapW = 252, mapH = 184;
  text(ctx, state.region, w - mapW - 18 + mapW / 2, h - mapH - 58, 20, '#fff6e0', 'center');
  drawMinimap(ctx, state, w - mapW - 18, h - mapH - 46, mapW, mapH);
  text(ctx, 'M — full map', w - mapW - 18 + mapW / 2, h - 24, 15, 'rgba(255,246,224,0.85)', 'center', 400);

  // Bottom-left: controls + stamina / speed.
  panel(ctx, 18, h - 118, 372, 100, 18, 0.62);
  text(ctx, state.riding ? 'Wind-cart: WASD drive · E hop off' : 'WASD walk · Shift sprint · E interact', 36, h - 84, 17, '#fff6e0', 'left', 400);
  text(ctx, 'Space hop · M map · N night · click: ping', 36, h - 58, 17, 'rgba(255,246,224,0.85)', 'left', 400);
  ctx.fillStyle = 'rgba(255,246,224,0.2)';
  ctx.beginPath(); ctx.roundRect(36, h - 44, 336, 11, 6); ctx.fill();
  ctx.fillStyle = state.riding ? '#7fe7dc' : '#9be15d';
  ctx.beginPath(); ctx.roundRect(36, h - 44, 336 * (state.riding ? Math.min(1, Math.abs(state.world.cart.speed) / 560) : state.stamina), 11, 6); ctx.fill();

  // Interact prompt.
  if (state.prompt) {
    const pw = ctx.measureText(state.prompt).width;
    ctx.save(); ctx.font = '700 22px Georgia, serif';
    const width = ctx.measureText(state.prompt).width + 56; ctx.restore();
    panel(ctx, (w - width) / 2, h - 196, width, 54, 27, 0.88);
    text(ctx, state.prompt, w / 2, h - 161, 22, '#ffd166', 'center');
    void pw;
  }

  // Toast / dialogue.
  if (state.toast && t < state.toast.until) {
    const alpha = Math.min(1, (state.toast.until - t) / 0.5);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = '400 21px Georgia, serif';
    const width = Math.min(w - 120, ctx.measureText(state.toast.text).width + 64);
    panel(ctx, (w - width) / 2, h - 286, width, state.toast.who ? 86 : 58, 20, 0.9);
    if (state.toast.who) {
      text(ctx, state.toast.who, w / 2, h - 252, 19, '#7fe7dc', 'center');
      text(ctx, state.toast.text, w / 2, h - 222, 21, '#fff6e0', 'center', 400);
    } else text(ctx, state.toast.text, w / 2, h - 249, 21, '#fff6e0', 'center', 400);
    ctx.restore();
  }

  if (state.banner && t < state.banner.until) {
    const a = Math.min(1, (state.banner.until - t) / 0.6, (t - state.banner.from) / 0.4 + 0.2);
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    text(ctx, state.banner.text, w / 2, h * 0.3, 54, '#ffd166', 'center');
    if (state.banner.sub) text(ctx, state.banner.sub, w / 2, h * 0.3 + 44, 24, '#fff6e0', 'center', 400);
    ctx.restore();
  }
}

function drawFullMap(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(16,10,28,0.72)'; ctx.fillRect(0, 0, w, h);
  const mapW = Math.min(w - 140, (h - 190) * (WORLD.w / WORLD.h));
  const mapH = mapW * (WORLD.h / WORLD.w);
  const x = (w - mapW) / 2, y = (h - mapH) / 2 + 24;
  text(ctx, 'EMBERFALL VALE — the whole valley, one walk (or one very good cart)', w / 2, y - 34, 28, '#ffd166', 'center');
  drawMinimap(ctx, state, x, y, mapW, mapH, true);
  for (const lm of LANDMARKS) {
    if (lm.kind === 'village' || BEACONS.some((b) => Math.hypot(b.x - lm.x, b.y - lm.y) < 60)) continue;
    text(ctx, lm.name, x + (lm.x / WORLD.w) * mapW, y + (lm.y / WORLD.h) * mapH - 14, 18, 'rgba(255,246,224,0.92)', 'center', 400);
  }
  text(ctx, 'Flames: beacons · ◆ ember shards · teal square: wind-cart · M or Esc to close', w / 2, y + mapH + 42, 19, '#fff6e0', 'center', 400);
}

function drawTitle(ctx, state, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(27,16,38,0.55)'); g.addColorStop(0.45, 'rgba(27,16,38,0.12)');
  g.addColorStop(1, 'rgba(27,16,38,0.62)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, top = h * 0.13;
  text(ctx, '✦  A N   O P E N   W O R L D   I N   O N E   V A L L E Y  ✦', cx, top, 19, '#7fe7dc', 'center');
  ctx.save();
  ctx.shadowColor = 'rgba(255,140,74,0.85)'; ctx.shadowBlur = 34;
  text(ctx, 'EMBERFALL VALE', cx, top + 92, Math.min(96, w / 11), '#fff6e0', 'center');
  ctx.restore();
  text(ctx, 'Relight the Valley', cx, top + 142, 38, '#ffd166', 'center', 400);
  text(ctx, 'Five beacons went dark at dusk. Cross meadow, pinewood, dunes and snow —', cx, top + 190, 22, '#fff6e0', 'center', 400);
  text(ctx, 'on foot or by wind-cart — gather ember shards, and bring the light home.', cx, top + 220, 22, '#fff6e0', 'center', 400);

  const pulse = 0.82 + Math.sin(state.time * 3.4) * 0.18;
  ctx.save(); ctx.globalAlpha = pulse;
  panel(ctx, cx - 240, h - 238, 480, 66, 33, 0.9);
  text(ctx, 'Press Enter or click to begin', cx, h - 196, 27, '#ffd166', 'center');
  ctx.restore();

  // Controls card.
  const cardW = 580, cardX = cx - cardW / 2, cardY = h - 158;
  panel(ctx, cardX, cardY, cardW, 132, 18, 0.66);
  CONTROLS.slice(0, 4).forEach(([key, does], i) => {
    const colX = cardX + 28 + (i % 2) * 292, rowY = cardY + 38 + Math.floor(i / 2) * 34;
    text(ctx, key, colX, rowY, 16, '#7fe7dc');
    text(ctx, does, colX + 148, rowY, 16, '#fff6e0', 'left', 400);
  });
  text(ctx, 'M full map · N day/night · click anywhere to ping a route', cx, cardY + 112, 16, 'rgba(255,246,224,0.85)', 'center', 400);
}
