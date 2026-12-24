// Rendering: a painterly oblique valley on Canvas 2D. Ground first, then everything
// y-sorted so trees, houses, folk and the hero overlap like a place, not a diagram.
import { WORLD, BEACONS, LANDMARKS, ROADS, RIVER } from './config.js';
import { BIOME_COLOURS, biomeAt } from './world.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}
function shadow(ctx, x, y, rx, ry = rx * 0.32) { ellipse(ctx, x, y, rx, ry, 'rgba(24,32,28,0.28)'); }
function poly(ctx, pts, colour) {
  ctx.fillStyle = colour; ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fill();
}
function glow(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}

function drawGround(ctx, state, view) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  grad.addColorStop(0, '#dfe8f4'); grad.addColorStop(0.22, '#7fae72');
  grad.addColorStop(0.55, '#69b96a'); grad.addColorStop(0.85, '#5da964'); grad.addColorStop(1, '#4f9a8a');
  ctx.fillStyle = grad; ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);

  for (const p of state.world.patches) {
    if (p.x < view.x - p.r || p.x > view.x + view.w + p.r || p.y < view.y - p.r || p.y > view.y + view.h + p.r) continue;
    ctx.save(); ctx.globalAlpha = p.a;
    ellipse(ctx, p.x, p.y, p.r, p.r * 0.62, BIOME_COLOURS[p.biome][p.tone]);
    ctx.restore();
  }

  // Frostpeak massif + Ashen Caldera: the northern wall of the world.
  drawMountain(ctx, 2580, 470, 780, 430, '#eef3fb', '#b9c8e2', state.time);
  drawMountain(ctx, 4520, 450, 640, 380, '#6b5860', '#463a42', state.time, true);
  drawMountain(ctx, 700, 420, 560, 330, '#dfe9f6', '#aebfd9', state.time);
  drawMountain(ctx, 3800, 380, 520, 300, '#e6edf8', '#b4c4de', state.time);

  // Southern sea.
  const sea = ctx.createLinearGradient(0, WORLD.h - 260, 0, WORLD.h);
  sea.addColorStop(0, '#3fa7b8'); sea.addColorStop(1, '#1d6f8e');
  ctx.fillStyle = sea; ctx.fillRect(view.x - 80, WORLD.h - 240, view.w + 160, 320);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 397 + state.time * 26) % (WORLD.w + 200)) - 100;
    const wy = WORLD.h - 205 + (i % 5) * 42;
    ctx.beginPath(); ctx.arc(wx, wy, 26, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  }
  ellipse(ctx, WORLD.w / 2, WORLD.h - 238, WORLD.w / 2, 34, '#ecd9a0');

  // Glassmere Lake: a mirror with a sandy rim and moving sparkle.
  ellipse(ctx, 4050, 2750, 520, 360, '#ecd9a0');
  const lake = ctx.createRadialGradient(3900, 2620, 60, 4050, 2750, 540);
  lake.addColorStop(0, '#9fe8e0'); lake.addColorStop(0.6, '#4fb8c9'); lake.addColorStop(1, '#2b7fa3');
  ellipse(ctx, 4050, 2750, 478, 322, lake);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const a = i * 2.399, r = 90 + (i * 67) % 330;
    const x = 4050 + Math.cos(a) * r, y = 2750 + Math.sin(a) * r * 0.64 + Math.sin(state.time * 1.4 + i) * 3;
    ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.stroke();
  }

  // River.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [width, colour] of [[150, '#d9c98f'], [122, '#3f9db8'], [84, '#5fc3d4']]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath();
    RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.setLineDash([26, 44]);
  ctx.lineDashOffset = -state.time * 46; ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);

  // Farm fields + village plaza.
  const fields = [[2050, 3000, '#d9b45c'], [3050, 3050, '#8fca7e'], [1950, 2550, '#a3c585'], [3300, 2300, '#d9b45c']];
  for (const [x, y, c] of fields) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.12);
    ctx.fillStyle = c; ctx.globalAlpha = 0.5; ctx.fillRect(-150, -86, 300, 172);
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#5d7a3a'; ctx.lineWidth = 5;
    for (let i = -128; i <= 128; i += 36) { ctx.beginPath(); ctx.moveTo(i, -86); ctx.lineTo(i, 86); ctx.stroke(); }
    ctx.restore();
  }
  ellipse(ctx, 2620, 2820, 300, 205, '#e3cf9e');
  ellipse(ctx, 2620, 2820, 238, 158, '#d8bf88');

  // Roads: dark edge, warm dirt, dashed centre line — the route you can always follow home.
  for (const [width, colour, dash] of [[64, '#8a6b45', null], [50, '#d9bd85', null], [5, '#fff3d6', [30, 34]]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash); else ctx.setLineDash([]);
    for (const road of ROADS) {
      ctx.beginPath();
      road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  // Old Stone Bridge over the river.
  ctx.save(); ctx.translate(3180, 2820);
  ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-165, -52, 330, 104);
  ctx.fillStyle = '#7d8791'; ctx.fillRect(-165, -52, 330, 16); ctx.fillRect(-165, 36, 330, 16);
  ctx.strokeStyle = '#6b757f'; ctx.lineWidth = 4;
  for (let x = -150; x <= 150; x += 50) { ctx.beginPath(); ctx.moveTo(x, -52); ctx.lineTo(x, 52); ctx.stroke(); }
  ctx.restore();
}

function drawMountain(ctx, x, y, w, h, light, dark, time, volcano = false) {
  shadow(ctx, x, y + h * 0.42, w * 0.52, h * 0.14);
  poly(ctx, [[x - w / 2, y + h / 2], [x - w * 0.12, y - h / 2], [x + w * 0.1, y + h / 2]], dark);
  poly(ctx, [[x - w * 0.12, y - h / 2], [x + w / 2, y + h / 2], [x + w * 0.1, y + h / 2]], light);
  if (volcano) {
    ellipse(ctx, x - w * 0.02, y - h * 0.46, w * 0.13, h * 0.07, '#ff7a3c');
    ellipse(ctx, x - w * 0.02, y - h * 0.46, w * 0.07, h * 0.04, '#ffd166');
    ctx.strokeStyle = '#ff8c4a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.42);
    ctx.quadraticCurveTo(x + w * 0.16, y, x + w * 0.1, y + h * 0.48); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = ((time * 0.12 + i / 7) % 1);
      ctx.save(); ctx.globalAlpha = 0.34 * (1 - t);
      ellipse(ctx, x + Math.sin(t * 9 + i) * 26 + t * 70, y - h * 0.5 - t * 170, 22 + t * 46, 15 + t * 30, '#cfc4cc');
      ctx.restore();
    }
  } else {
    poly(ctx, [[x - w * 0.2, y - h * 0.3], [x - w * 0.12, y - h / 2], [x - w * 0.02, y - h * 0.28], [x - w * 0.08, y - h * 0.2]], '#ffffff');
  }
}

function drawProp(ctx, p, time) {
  const { x, y, s } = p;
  const sway = Math.sin(time * 1.3 + p.seed) * 2.2;
  switch (p.kind) {
    case 'pine': case 'snowpine': case 'charred': {
      shadow(ctx, x, y + 6, 30 * s);
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 30 * s);
      const greens = p.kind === 'snowpine' ? ['#3e6b5e', '#4c7f6e', '#e9eef7']
        : p.kind === 'charred' ? ['#3a3238', '#463c42', '#55464e'] : ['#2f6b3e', '#3a7d4a', '#4c9159'];
      for (let i = 0; i < 3; i++) {
        const wTier = (58 - i * 14) * s, yTier = y - (18 + i * 30) * s;
        poly(ctx, [[x - wTier / 2 + sway * i * 0.4, yTier], [x + sway * (i + 1) * 0.5, yTier - 52 * s], [x + wTier / 2 + sway * i * 0.4, yTier]], greens[i]);
      }
      break;
    }
    case 'tree': {
      shadow(ctx, x, y + 8, 38 * s);
      ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 10 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway, y - 34 * s, x + sway * 1.6, y - 58 * s); ctx.stroke();
      const autumn = p.seed > 72;
      const cols = autumn ? ['#e2725b', '#f2994a', '#f2c14e'] : ['#3a7d4a', '#4c9159', '#69b96a'];
      ellipse(ctx, x + sway * 1.6, y - 78 * s, 46 * s, 38 * s, cols[0]);
      ellipse(ctx, x - 26 * s + sway, y - 60 * s, 32 * s, 26 * s, cols[1]);
      ellipse(ctx, x + 28 * s + sway, y - 62 * s, 30 * s, 25 * s, cols[2]);
      ellipse(ctx, x + sway * 1.6, y - 94 * s, 26 * s, 20 * s, cols[2]);
      break;
    }
    case 'bush': case 'drybush': {
      shadow(ctx, x, y + 4, 22 * s);
      const c = p.kind === 'drybush' ? ['#c9a35c', '#b8934a'] : ['#4c9159', '#69b96a'];
      ellipse(ctx, x, y - 12 * s, 24 * s, 17 * s, c[0]);
      ellipse(ctx, x - 14 * s, y - 6 * s, 16 * s, 12 * s, c[1]);
      ellipse(ctx, x + 15 * s, y - 7 * s, 15 * s, 11 * s, c[1]);
      break;
    }
    case 'cactus': {
      shadow(ctx, x, y + 5, 20 * s);
      ctx.fillStyle = '#3f8a5a';
      ctx.beginPath(); ctx.roundRect(x - 9 * s, y - 66 * s, 18 * s, 70 * s, 9 * s); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 30 * s, y - 48 * s, 12 * s, 30 * s, 6 * s); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x + 18 * s, y - 56 * s, 12 * s, 36 * s, 6 * s); ctx.fill();
      ellipse(ctx, x, y - 70 * s, 7 * s, 6 * s, '#ff8fab');
      break;
    }
    case 'rock': case 'emberrock': {
      shadow(ctx, x, y + 5, 26 * s);
      poly(ctx, [[x - 28 * s, y], [x - 12 * s, y - 30 * s], [x + 14 * s, y - 36 * s], [x + 30 * s, y]], p.kind === 'emberrock' ? '#5a4a52' : '#9aa3ad');
      poly(ctx, [[x - 12 * s, y - 30 * s], [x + 14 * s, y - 36 * s], [x + 8 * s, y]], p.kind === 'emberrock' ? '#6b5860' : '#b7bfc9');
      if (p.kind === 'emberrock') glow(ctx, x, y - 14 * s, 34 * s, '#ff7a3c', 0.5 + Math.sin(time * 3 + p.seed) * 0.18);
      break;
    }
    case 'flower': {
      const cols = ['#ff8fab', '#ffd166', '#c98bb9', '#ffffff', '#ff9e5e'];
      ctx.strokeStyle = '#3a7d4a'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const fx = x + Math.sin(p.seed + i * 2.4) * 14, fy = y + Math.cos(p.seed + i * 1.7) * 8;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + sway * 0.5, fy - 13); ctx.stroke();
        ellipse(ctx, fx + sway * 0.5, fy - 16, 5.5, 5.5, cols[(Math.floor(p.seed) + i) % cols.length]);
        ellipse(ctx, fx + sway * 0.5, fy - 16, 2.2, 2.2, '#fff3d6');
      }
      break;
    }
    case 'grass': {
      ctx.strokeStyle = '#4c9159'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 6, y);
        ctx.quadraticCurveTo(x + i * 7 + sway, y - 14, x + i * 9 + sway * 1.6, y - 22 - Math.abs(i) * -3); ctx.stroke();
      }
      break;
    }
    case 'mushroom': {
      ellipse(ctx, x, y - 4, 6, 8, '#f6ead2');
      ctx.fillStyle = '#e2725b'; ctx.beginPath(); ctx.arc(x, y - 8, 13, Math.PI, TAU); ctx.fill();
      ellipse(ctx, x - 5, y - 14, 2.6, 2.6, '#fff'); ellipse(ctx, x + 5, y - 11, 2, 2, '#fff');
      break;
    }
    case 'lamp': {
      shadow(ctx, x, y + 3, 12);
      ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62); ctx.stroke();
      glow(ctx, x, y - 70, 52, '#ffd166', 0.55 + Math.sin(time * 4 + p.seed) * 0.1);
      ellipse(ctx, x, y - 70, 10, 13, '#ffe9a8');
      ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 11, y - 82); ctx.lineTo(x + 11, y - 82); ctx.lineTo(x, y - 94); ctx.closePath(); ctx.stroke();
      break;
    }
    case 'house': {
      shadow(ctx, x, y + 26, 86, 24);
      ctx.fillStyle = '#f6ead2'; ctx.fillRect(x - 62, y - 58, 124, 84);
      ctx.fillStyle = '#e8d5b0'; ctx.fillRect(x - 62, y + 12, 124, 14);
      poly(ctx, [[x - 78, y - 56], [x, y - 118], [x + 78, y - 56]], p.roof);
      poly(ctx, [[x, y - 118], [x + 78, y - 56], [x + 20, y - 56]], 'rgba(0,0,0,0.14)');
      ctx.fillStyle = '#8a6b45'; ctx.fillRect(x + 34, y - 112, 18, 34);
      for (let i = 0; i < 3; i++) {
        const t = ((time * 0.14 + i / 3 + p.seed * 0.01) % 1);
        ctx.save(); ctx.globalAlpha = 0.4 * (1 - t);
        ellipse(ctx, x + 44 + t * 26, y - 120 - t * 52, 9 + t * 15, 7 + t * 11, '#ffffff'); ctx.restore();
      }
      ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.roundRect(x - 14, y - 26, 28, 52, 12); ctx.fill();
      ellipse(ctx, x + 7, y + 2, 3, 3, '#ffd166');
      for (const wx of [-42, 42]) {
        glow(ctx, x + wx, y - 30, 30, '#ffd166', 0.4);
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x + wx - 11, y - 42, 22, 24);
        ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 3; ctx.strokeRect(x + wx - 11, y - 42, 22, 24);
        ctx.beginPath(); ctx.moveTo(x + wx, y - 42); ctx.lineTo(x + wx, y - 18); ctx.stroke();
      }
      break;
    }
  }
}

function drawBeacon(ctx, b, lit, time, isTarget) {
  const { x, y } = b;
  shadow(ctx, x, y + 30, 92, 26);
  ellipse(ctx, x, y + 24, 96, 34, 'rgba(246,234,210,0.85)');
  ellipse(ctx, x, y + 24, 76, 26, 'rgba(217,191,136,0.9)');
  if (isTarget) {
    ctx.save(); ctx.strokeStyle = b.hue; ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
    ctx.lineDashOffset = -time * 40;
    ctx.beginPath(); ctx.ellipse(x, y + 24, 118, 44, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  let flameY = y - 150;
  if (b.id === 'windmill') {
    poly(ctx, [[x - 52, y + 24], [x - 34, y - 150], [x + 34, y - 150], [x + 52, y + 24]], '#f6ead2');
    poly(ctx, [[x - 44, y - 148], [x, y - 196], [x + 44, y - 148]], '#e2725b');
    ctx.fillStyle = '#6b4a2f'; ctx.beginPath(); ctx.roundRect(x - 15, y - 28, 30, 52, 13); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 10, y - 118, 20, 24);
    ctx.save(); ctx.translate(x, y - 168); ctx.rotate(time * (lit ? 0.85 : 0.28));
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      poly(ctx, [[0, 0], [-13, -104], [17, -104]], 'rgba(255,248,230,0.94)');
      ctx.strokeStyle = '#8a6b45'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2, -108); ctx.stroke();
    }
    ctx.restore();
    ellipse(ctx, x, y - 168, 11, 11, '#6b4a2f');
    flameY = y - 208;
  } else if (b.id === 'lighthouse') {
    for (let i = 0; i < 5; i++) {
      const wBot = 54 - i * 5, wTop = 49 - i * 5, yBot = y + 24 - i * 42, yTop = yBot - 42;
      poly(ctx, [[x - wBot, yBot], [x - wTop, yTop], [x + wTop, yTop], [x + wBot, yBot]], i % 2 ? '#f6ead2' : '#e2725b');
    }
    ctx.fillStyle = '#4a3a2c'; ctx.fillRect(x - 34, y - 208, 68, 14);
    ctx.fillStyle = lit ? '#ffe9a8' : '#8d99a6'; ctx.fillRect(x - 22, y - 240, 44, 34);
    poly(ctx, [[x - 32, y - 240], [x, y - 276], [x + 32, y - 240]], '#31556e');
    if (lit) {
      const a = time * 0.55;
      ctx.save(); ctx.globalAlpha = 0.2; ctx.globalCompositeOperation = 'lighter';
      poly(ctx, [[x, y - 224], [x + Math.cos(a) * 560, y - 224 + Math.sin(a) * 190 - 60], [x + Math.cos(a) * 560, y - 224 + Math.sin(a) * 190 + 60]], '#ffe9a8');
      ctx.restore();
    }
    flameY = y - 224;
  } else if (b.id === 'shrine') {
    for (const dx of [-62, 62]) { ctx.fillStyle = '#8a4a3a'; ctx.fillRect(x + dx - 11, y - 132, 22, 156); }
    ctx.fillStyle = '#a85a44'; ctx.beginPath(); ctx.roundRect(x - 102, y - 162, 204, 24, 10); ctx.fill();
    ctx.fillStyle = '#8a4a3a'; ctx.beginPath(); ctx.roundRect(x - 80, y - 108, 160, 17, 8); ctx.fill();
    for (const dx of [-96, -34, 34, 96]) {
      ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x + dx - 13, y - 34, 26, 58);
      glow(ctx, x + dx, y - 22, 30, '#ffd166', lit ? 0.65 : 0.18);
      ellipse(ctx, x + dx, y - 24, 7, 9, lit ? '#ffe9a8' : '#c8cfd6');
    }
    flameY = y - 178;
  } else if (b.id === 'obelisk') {
    poly(ctx, [[x - 40, y + 24], [x - 20, y - 216], [x + 20, y - 216], [x + 40, y + 24]], '#e8c07a');
    poly(ctx, [[x, y - 216], [x + 20, y - 216], [x + 40, y + 24], [x, y + 24]], '#d3a85e');
    poly(ctx, [[x - 20, y - 216], [x, y - 262], [x + 20, y - 216]], '#f2d08e');
    ctx.strokeStyle = lit ? '#ff9e5e' : 'rgba(138,107,69,0.7)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const yy = y - 60 - i * 42;
      ctx.beginPath(); ctx.moveTo(x - 16, yy); ctx.lineTo(x + 16, yy - 12); ctx.stroke();
      ellipse(ctx, x, yy - 22, 5, 5, lit ? '#ffd166' : 'rgba(138,107,69,0.8)');
    }
    flameY = y - 272;
  } else { // frostpeak crystal beacon
    for (const [dx, h, w, c] of [[-58, 96, 30, '#a8c8ec'], [58, 118, 34, '#b8d4f2'], [0, 196, 46, '#d6e8ff']]) {
      poly(ctx, [[x + dx - w, y + 24], [x + dx, y + 24 - h], [x + dx + w, y + 24]], c);
      poly(ctx, [[x + dx, y + 24 - h], [x + dx + w, y + 24], [x + dx + 6, y + 24]], 'rgba(255,255,255,0.65)');
    }
    flameY = y - 190;
  }
  // The flame itself: a living ember when lit, a grey wisp when dark.
  if (lit) {
    glow(ctx, x, flameY, 150, b.hue, 0.75);
    for (let i = 0; i < 3; i++) {
      const flick = Math.sin(time * 7 + i * 2.1) * 5;
      ellipse(ctx, x + flick * 0.4, flameY - i * 13, 20 - i * 5, 30 - i * 6, ['#ff8c4a', '#ffb35c', '#ffe9a8'][i]);
    }
    for (let i = 0; i < 10; i++) {
      const t = ((time * 0.35 + i / 10) % 1);
      ellipse(ctx, x + Math.sin(t * 12 + i * 2.4) * 30 * t, flameY - t * 150, 3.4 * (1 - t) + 1, 3.4 * (1 - t) + 1, b.hue);
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const t = ((time * 0.16 + i / 4) % 1);
      ctx.save(); ctx.globalAlpha = 0.32 * (1 - t);
      ellipse(ctx, x + t * 34, flameY - t * 92, 12 + t * 24, 9 + t * 17, '#8d99a6');
      ctx.restore();
    }
    ellipse(ctx, x, flameY, 9, 12, '#5d6a76');
  }
}

function drawFigure(ctx, x, y, opts) {
  const { cloak, skin = '#f2c49b', hair = '#4a3226', scale = 1, walk = 0, moving = false, hop = 0, facing = 1, lantern = false, time = 0 } = opts;
  shadow(ctx, x, y + 4, 24 * scale, 9 * scale);
  const bob = moving ? Math.abs(Math.sin(walk)) * 5 : Math.sin(time * 2 + x * 0.01) * 1.6;
  const lift = hop * 34;
  const yy = y - bob - lift;
  // Legs + boots.
  const step = moving ? Math.sin(walk) * 13 : 0;
  ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 8 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 7 * scale, yy - 18 * scale); ctx.lineTo(x - 8 * scale + step * scale, yy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 7 * scale, yy - 18 * scale); ctx.lineTo(x + 8 * scale - step * scale, yy); ctx.stroke();
  // Cloak body with a swinging hem.
  const hem = moving ? Math.sin(walk) * 5 : 0;
  poly(ctx, [
    [x - 19 * scale, yy - 14 * scale], [x - 14 * scale, yy - 52 * scale], [x + 14 * scale, yy - 52 * scale],
    [x + 19 * scale + hem, yy - 14 * scale], [x + 8 * scale, yy - 20 * scale], [x, yy - 13 * scale], [x - 9 * scale, yy - 20 * scale],
  ], cloak);
  poly(ctx, [[x, yy - 52 * scale], [x + 14 * scale, yy - 52 * scale], [x + 19 * scale + hem, yy - 14 * scale], [x + 4 * scale, yy - 18 * scale]], 'rgba(0,0,0,0.16)');
  // Belt + satchel.
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 14 * scale, yy - 34 * scale, 28 * scale, 6 * scale);
  ellipse(ctx, x + 15 * scale * facing, yy - 26 * scale, 8 * scale, 9 * scale, '#a8763e');
  // Arms.
  ctx.strokeStyle = cloak; ctx.lineWidth = 9 * scale;
  const armSwing = moving ? Math.sin(walk) * 9 : 0;
  ctx.beginPath(); ctx.moveTo(x - 13 * scale, yy - 48 * scale); ctx.lineTo(x - 20 * scale - armSwing * 0.4, yy - 26 * scale); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 13 * scale, yy - 48 * scale); ctx.lineTo(x + 21 * scale + armSwing * 0.4, yy - 27 * scale); ctx.stroke();
  // Head, hair, face.
  ellipse(ctx, x, yy - 66 * scale, 15 * scale, 16 * scale, skin);
  ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(x, yy - 70 * scale, 15.5 * scale, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(x - 15.5 * scale, yy - 70 * scale, 6 * scale, 20 * scale);
  ctx.fillRect(x + 9.5 * scale, yy - 70 * scale, 6 * scale, 20 * scale);
  ellipse(ctx, x - 5 * scale + facing * 2, yy - 64 * scale, 2 * scale, 2.8 * scale, '#33241c');
  ellipse(ctx, x + 5 * scale + facing * 2, yy - 64 * scale, 2 * scale, 2.8 * scale, '#33241c');
  ctx.strokeStyle = '#b4654a'; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.arc(x + facing * 2, yy - 58 * scale, 4.5 * scale, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ellipse(ctx, x - 10 * scale, yy - 59 * scale, 4 * scale, 2.6 * scale, 'rgba(255,138,128,0.55)');
  ellipse(ctx, x + 10 * scale, yy - 59 * scale, 4 * scale, 2.6 * scale, 'rgba(255,138,128,0.55)');
  if (lantern) {
    const lx = x + 30 * scale * facing, ly = yy - 14 * scale + Math.sin(time * 3.2) * 2.5;
    glow(ctx, lx, ly, 86, '#ffd166', 0.8);
    ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 21 * scale * facing, yy - 27 * scale); ctx.lineTo(lx, ly - 13); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.roundRect(lx - 8, ly - 12, 16, 22, 5); ctx.fill();
    ctx.strokeStyle = '#6b4a2f'; ctx.strokeRect(lx - 8, ly - 12, 16, 22);
    ellipse(ctx, lx, ly - 1, 4.5, 7, '#ff9e5e');
  }
}

function drawCreature(ctx, c, time) {
  const { x, y, kind } = c;
  const hop = Math.abs(Math.sin(time * 6 + c.t)) * (c.flee > 0 ? 9 : 3);
  shadow(ctx, x, y + 4, kind === 'crab' ? 18 : 26, 8);
  const yy = y - hop;
  const dir = Math.cos(c.angle) >= 0 ? 1 : -1;
  if (kind === 'deer') {
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const dx of [-16, -8, 12, 19]) { ctx.beginPath(); ctx.moveTo(x + dx, yy - 20); ctx.lineTo(x + dx, yy); ctx.stroke(); }
    ellipse(ctx, x, yy - 30, 30, 17, '#b07a4a');
    ellipse(ctx, x - 6, yy - 34, 4, 3, '#f6ead2'); ellipse(ctx, x + 8, yy - 28, 4, 3, '#f6ead2');
    ctx.strokeStyle = '#b07a4a'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(x + 24 * dir, yy - 36); ctx.lineTo(x + 38 * dir, yy - 56); ctx.stroke();
    ellipse(ctx, x + 42 * dir, yy - 58, 11, 8, '#c08a54');
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3.4;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + 40 * dir, yy - 64);
      ctx.quadraticCurveTo(x + (40 + 8 * s) * dir, yy - 82, x + (34 + 14 * s) * dir, yy - 88); ctx.stroke();
    }
    ellipse(ctx, x + 46 * dir, yy - 60, 2.4, 2.4, '#33241c');
  } else if (kind === 'fox') {
    ellipse(ctx, x, yy - 16, 24, 12, '#e07b39');
    poly(ctx, [[x - 20 * dir, yy - 18], [x - 46 * dir, yy - 26], [x - 38 * dir, yy - 6]], '#e07b39');
    ellipse(ctx, x - 42 * dir, yy - 18, 8, 7, '#fff3e2');
    ellipse(ctx, x + 26 * dir, yy - 24, 11, 9, '#e88a47');
    poly(ctx, [[x + 20 * dir, yy - 30], [x + 24 * dir, yy - 44], [x + 29 * dir, yy - 30]], '#c9642c');
    poly(ctx, [[x + 29 * dir, yy - 30], [x + 34 * dir, yy - 43], [x + 37 * dir, yy - 29]], '#c9642c');
    ellipse(ctx, x + 31 * dir, yy - 25, 2.2, 2.2, '#33241c');
    ctx.strokeStyle = '#a85424'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    for (const dx of [-13, 13]) { ctx.beginPath(); ctx.moveTo(x + dx, yy - 9); ctx.lineTo(x + dx, yy); ctx.stroke(); }
  } else if (kind === 'goat') {
    ctx.strokeStyle = '#8d99a6'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
    for (const dx of [-13, 13]) { ctx.beginPath(); ctx.moveTo(x + dx, yy - 16); ctx.lineTo(x + dx, yy); ctx.stroke(); }
    ellipse(ctx, x, yy - 26, 25, 15, '#eef2f6');
    ellipse(ctx, x + 28 * dir, yy - 38, 10, 8, '#dfe7ef');
    ctx.strokeStyle = '#b8c2cc'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(x + 24 * dir, yy - 48, 9, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    ellipse(ctx, x + 31 * dir, yy - 40, 2.2, 2.2, '#33241c');
  } else { // crab
    ellipse(ctx, x, yy - 9, 19, 11, '#e2725b');
    for (const s of [-1, 1]) {
      ellipse(ctx, x + 24 * s, yy - 16, 9, 7, '#ef8a70');
      ctx.strokeStyle = '#c95f4a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + 14 * s, yy - 6);
        ctx.lineTo(x + (26 + i * 4) * s, yy + 2 - i * 2); ctx.stroke();
      }
    }
    ellipse(ctx, x - 6, yy - 20, 3, 3, '#33241c'); ellipse(ctx, x + 6, yy - 20, 3, 3, '#33241c');
  }
}

function drawCart(ctx, cart, time, rider) {
  const { x, y, angle } = cart;
  shadow(ctx, x, y + 16, 72, 20);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(angle) * 0.06);
  // Wheels.
  for (const dx of [-44, 44]) {
    ctx.save(); ctx.translate(dx, 8); ctx.rotate(cart.wheel || 0);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.stroke(); }
    ctx.restore();
    ellipse(ctx, dx, 8, 6, 6, '#a8763e');
  }
  // Hull + bench + cargo lanterns.
  poly(ctx, [[-72, -6], [72, -6], [56, 22], [-56, 22]], '#a8763e');
  poly(ctx, [[-72, -6], [72, -6], [64, 6], [-64, 6]], '#c08a4e');
  ctx.fillStyle = '#8a5f30'; ctx.fillRect(-58, -20, 116, 15);
  for (const dx of [-40, 0, 40]) {
    glow(ctx, dx, -14, 34, '#ffd166', 0.5);
    ellipse(ctx, dx, -14, 7, 9, '#ffe9a8');
  }
  // Mast + sail: this cart is pushed by the valley wind, and proud of it.
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -158); ctx.stroke();
  const billow = Math.sin(time * 2.2) * 7;
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(4, -154);
  ctx.quadraticCurveTo(76 + billow, -112, 58 + billow, -34);
  ctx.lineTo(4, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2725b';
  ctx.beginPath();
  ctx.moveTo(4, -154); ctx.quadraticCurveTo(48 + billow * 0.7, -128, 42 + billow * 0.6, -96);
  ctx.lineTo(4, -96); ctx.closePath(); ctx.fill();
  ellipse(ctx, 26 + billow * 0.5, -72, 13, 13, '#ffd166');
  // Pennant.
  poly(ctx, [[0, -158], [40 + billow, -150], [0, -140]], '#7fe7dc');
  ctx.restore();
  if (rider) drawFigure(ctx, x - 6, y - 26, { cloak: '#1f7a7d', scale: 0.98, facing: 1, lantern: true, time });
}

function drawShard(ctx, s, time) {
  const bob = Math.sin(time * 2.6 + s.phase) * 7;
  glow(ctx, s.x, s.y - 26 + bob, 64, '#ffb35c', 0.75);
  shadow(ctx, s.x, s.y + 8, 17, 6);
  const yy = s.y - 28 + bob, spin = Math.sin(time * 2.2 + s.phase) * 0.35;
  poly(ctx, [[s.x, yy - 24], [s.x + 14 + spin * 8, yy], [s.x, yy + 24], [s.x - 14 + spin * 8, yy]], '#ffb35c');
  poly(ctx, [[s.x, yy - 24], [s.x + 14 + spin * 8, yy], [s.x, yy + 6]], '#ffe9a8');
  ellipse(ctx, s.x, yy - 2, 4, 6, '#fff6e0');
}

function label(ctx, x, y, text, accent = '#ffd166') {
  ctx.save();
  ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(27,16,38,0.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 19, w, 34, 17); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6e0'; ctx.fillText(text, x, y + 5);
  ctx.restore();
}

export function drawWorld(ctx, state, view) {
  const { time } = state;
  drawGround(ctx, state, view);

  // Route ping: a dotted trail to wherever the player clicked.
  if (state.ping) {
    ctx.save(); ctx.strokeStyle = '#7fe7dc'; ctx.lineWidth = 5; ctx.setLineDash([4, 18]);
    ctx.lineCap = 'round'; ctx.lineDashOffset = -time * 60;
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y); ctx.lineTo(state.ping.x, state.ping.y); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 16 + Math.sin(time * 5) * 5;
    ctx.strokeStyle = '#7fe7dc'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(state.ping.x, state.ping.y, pulse, pulse * 0.5, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // Quest route: golden dashes from the hero to the current beacon.
  if (state.target && state.mode === 'play') {
    ctx.save(); ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 5;
    ctx.setLineDash([16, 20]); ctx.lineDashOffset = -time * 55; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y - 10);
    ctx.quadraticCurveTo((state.player.x + state.target.x) / 2, (state.player.y + state.target.y) / 2 - 130, state.target.x, state.target.y);
    ctx.stroke(); ctx.restore();
  }

  const drawables = [];
  for (const p of state.world.props) {
    if (p.x < view.x - 160 || p.x > view.x + view.w + 160 || p.y < view.y - 220 || p.y > view.y + view.h + 120) continue;
    drawables.push({ y: p.y, draw: () => drawProp(ctx, p, time) });
  }
  for (const b of BEACONS) {
    if (b.x < view.x - 320 || b.x > view.x + view.w + 320 || b.y < view.y - 420 || b.y > view.y + view.h + 160) continue;
    drawables.push({ y: b.y + 26, draw: () => drawBeacon(ctx, b, state.lit.has(b.id), time, state.target?.id === b.id) });
  }
  for (const s of state.world.shards) if (!s.taken)
    drawables.push({ y: s.y, draw: () => drawShard(ctx, s, time) });
  for (const f of state.world.folk)
    drawables.push({ y: f.y, draw: () => {
      drawFigure(ctx, f.x, f.y, { cloak: f.colour, scale: 0.92, walk: f.t * 7, moving: f.moving, facing: Math.cos(f.angle) >= 0 ? 1 : -1, time });
      if (state.mode === 'play' && Math.hypot(f.x - state.player.x, f.y - state.player.y) < 340) label(ctx, f.x, f.y - 108, f.name, f.colour);
    } });
  for (const c of state.world.creatures)
    drawables.push({ y: c.y, draw: () => drawCreature(ctx, c, time) });
  drawables.push({ y: state.world.cart.y + 14, draw: () => drawCart(ctx, state.world.cart, time, state.riding) });
  if (!state.riding) drawables.push({ y: state.player.y, draw: () => drawFigure(ctx, state.player.x, state.player.y, {
    cloak: '#1f7a7d', scale: 1.12, walk: state.player.walk, moving: state.player.moving,
    hop: state.player.hop, facing: state.player.facing, lantern: true, time,
  }) });
  // Festival lanterns rise over the village once every beacon burns.
  if (state.festival) {
    for (let i = 0; i < 42; i++) {
      const t = ((time * 0.045 + i / 42) % 1);
      const x = 2620 + ((i * 389) % 1250) - 625 + Math.sin(time * 0.8 + i * 1.7) * 30;
      const y = 3050 - t * 980;
      drawables.push({ y: 9999, draw: () => {
        glow(ctx, x, y, 36, i % 3 ? '#ffb35c' : '#7fe7dc', 0.55 * (1 - t * 0.5));
        ellipse(ctx, x, y, 11, 14, i % 3 ? '#ffe9a8' : '#bff5ee');
      } });
    }
  }
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  // Landmark nameplates: readable at a glance, which is the point of a landmark.
  for (const lm of LANDMARKS) {
    if (state.mode !== 'play') break;
    if (lm.x < view.x - 200 || lm.x > view.x + view.w + 200 || lm.y < view.y - 200 || lm.y > view.y + view.h + 200) continue;
    const dy = { village: -210, peak: -340, volcano: -320, lake: 330, bridge: -104, market: -150 }[lm.kind] ?? -262;
    label(ctx, lm.x, lm.y + dy, lm.name);
  }

  drawWeather(ctx, state, view);
  drawDayNight(ctx, state, view);
}

function drawWeather(ctx, state, view) {
  const { time } = state;
  const biome = biomeAt(state.player.x, state.player.y);
  // Fireflies / drifting embers everywhere at dusk; snow on the peak; petals in the meadow.
  for (let i = 0; i < 70; i++) {
    const seed = i * 127.1;
    const x = view.x + ((seed * 13.7 + time * (14 + (i % 5) * 5)) % (view.w + 80)) - 40;
    const y = view.y + ((seed * 7.3 + Math.sin(time * 0.9 + i) * 36 + time * (biome === 'snow' ? 46 : 9)) % (view.h + 60)) - 30;
    if (biome === 'snow') ellipse(ctx, x, y, 3.2, 3.2, 'rgba(255,255,255,0.9)');
    else if (state.darkness > 0.25) glow(ctx, x, y, 15, '#ffd166', 0.5 + Math.sin(time * 3 + i * 2) * 0.3);
    else ellipse(ctx, x, y, 3.4, 2.4, i % 3 ? 'rgba(255,182,213,0.8)' : 'rgba(255,243,214,0.9)');
  }
  if (state.raining) {
    ctx.strokeStyle = 'rgba(174,214,241,0.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = view.x + ((i * 173.3 + time * 420) % (view.w + 120)) - 60;
      const y = view.y + ((i * 311.7 + time * 780) % (view.h + 80)) - 40;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  }
  // Burst particles: shard sparkles, beacon flares, festival confetti.
  for (const p of state.particles) {
    ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ellipse(ctx, p.x, p.y, p.r, p.r, p.colour); ctx.restore();
  }
}

function drawDayNight(ctx, state, view) {
  if (state.darkness <= 0.02) return;
  ctx.save();
  ctx.fillStyle = `rgba(14,16,52,${state.darkness * 0.62})`;
  ctx.fillRect(view.x - 90, view.y - 90, view.w + 180, view.h + 180);
  // Warm pools of light punch back through the dark.
  glow(ctx, state.player.x, state.player.y - 30, 300, '#ffb35c', state.darkness * 0.34);
  for (const b of BEACONS) if (state.lit.has(b.id)) glow(ctx, b.x, b.y - 160, 420, b.hue, state.darkness * 0.55);
  ctx.restore();
  // Sunset / dawn tint band.
  if (state.sunset > 0.02) {
    const g = ctx.createLinearGradient(0, view.y, 0, view.y + view.h);
    g.addColorStop(0, `rgba(255,122,89,${state.sunset * 0.22})`);
    g.addColorStop(1, `rgba(90,40,110,${state.sunset * 0.2})`);
    ctx.fillStyle = g; ctx.fillRect(view.x - 90, view.y - 90, view.w + 180, view.h + 180);
  }
}

export { label, glow, ellipse, clamp };
