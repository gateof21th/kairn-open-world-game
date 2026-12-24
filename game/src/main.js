// Emberfall Vale — game loop and rules. Cross the valley, gather ember shards,
// relight five beacons, come home for the Lantern Festival. No fail state: the
// valley is the challenge, and the wind-cart is the answer to most of it.
import { WORLD, BEACONS, LANDMARKS, PLAYER_START, SHARDS_PER_BEACON, QUEST_TEXT } from './config.js';
import { buildWorld, biomeAt, isWater, slopeSlow } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);

const state = {
  mode: 'title',
  time: 0,
  dayPhase: 0.68, // late golden afternoon; a full cycle takes four minutes
  darkness: 0, sunset: 0, raining: false,
  world: buildWorld(),
  player: { x: PLAYER_START.x, y: PLAYER_START.y, facing: -1, facingY: -0.4, walk: 0, moving: false, hop: 0, hopV: 0 },
  cam: { x: PLAYER_START.x, y: PLAYER_START.y - 60 },
  lit: new Set(), shards: 0, stamina: 1, riding: false,
  target: null, questTitle: 'Relight the Valley', questLine: QUEST_TEXT.intro,
  region: 'Emberwick Village', prompt: null, toast: null, banner: null,
  mapOpen: false, ping: null, particles: [], festival: false, finished: false,
  discovered: new Set(['Emberwick Village']),
};

const DISCOVERY_LINES = {
  'Windmill Hill': 'Windmill Hill — the blades turn slow, waiting for their flame.',
  'Glassmere Lake': 'Glassmere Lake — the water holds the sky without spilling it.',
  'Pinefall Forest': 'Pinefall Forest — quiet feet, tall pines, older stories.',
  'Sunscar Dunes': 'Sunscar Dunes — heat, hush, and an obelisk that hums.',
  Frostpeak: 'Frostpeak — the whole valley fits in one held breath.',
  'Ashen Caldera': 'Ashen Caldera — the mountain is dreaming in embers.',
  'Old Stone Bridge': 'Old Stone Bridge — every road home crosses here.',
  'Lantern Market': 'Lantern Market — gossip, plums, and spare lantern oil.',
};

let W = 1280, H = 800, DPR = 1;
function resize() {
  DPR = Math.min(1.5, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
addEventListener('resize', resize); resize();

function toast(text, who = null, seconds = 4.2) {
  state.toast = { text, who, until: state.time + seconds };
  statusEl.textContent = who ? `${who}: ${text}` : text;
}
function banner(text, sub = null, seconds = 3.6) {
  state.banner = { text, sub, from: state.time, until: state.time + seconds };
}
function burst(x, y, colour, count = 26, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      r: 2.4 + Math.random() * 3.6, colour, life: 0.9 + Math.random() * 0.7, maxLife: 1.5,
    });
  }
}

function nearestUnlit() {
  let best = null, bestD = Infinity;
  for (const b of BEACONS) {
    if (state.lit.has(b.id)) continue;
    const d = Math.hypot(b.x - state.player.x, b.y - state.player.y);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

function refreshQuest() {
  if (state.finished) {
    state.questTitle = 'The Lantern Festival';
    state.questLine = QUEST_TEXT.done;
    state.target = null;
  } else if (state.lit.size === BEACONS.length) {
    state.questTitle = 'Come Home';
    state.questLine = QUEST_TEXT.finale;
    state.target = { id: 'village', name: 'Emberwick Village', short: 'Emberwick', x: 2620, y: 2820, hue: '#ffd166' };
  } else {
    state.target = nearestUnlit();
    state.questTitle = `Relight the Valley — ${state.lit.size} of 5 beacons burning`;
    state.questLine = state.shards >= SHARDS_PER_BEACON
      ? QUEST_TEXT.relight(state.target.name)
      : QUEST_TEXT.gather(state.shards) + ` Nearest dark beacon: ${state.target.short}.`;
  }
}

function regionName(x, y) {
  let best = null, bestD = Infinity;
  for (const b of BEACONS) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestD) { bestD = d; best = { name: b.short }; }
  }
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - x, lm.y - y);
    if (d < bestD) { bestD = d; best = lm; }
  }
  if (bestD < 620) return best.name;
  return { meadow: 'Emberfall Meadows', forest: 'Pinefall Forest', desert: 'Sunscar Dunes', snow: 'Frostpeak Slopes', lake: 'Glassmere Shore', ash: 'Ashen Caldera', riverbank: 'River Ember' }[biomeAt(x, y)];
}

function tryMove(entity, dx, dy, isCart = false) {
  const nx = Math.max(70, Math.min(WORLD.w - 70, entity.x + dx));
  const ny = Math.max(150, Math.min(WORLD.h - 300, entity.y + dy));
  // Water blocks feet and wheels alike — except the bridge, which isWater already spares.
  if (!isWater(nx, entity.y)) entity.x = nx;
  if (!isWater(entity.x, ny)) entity.y = ny;
  void isCart;
}

function interact() {
  const p = state.player;
  // Beacon first: it is usually why you came.
  for (const b of BEACONS) {
    if (Math.hypot(b.x - p.x, b.y - p.y) < 175) {
      if (state.lit.has(b.id)) { toast(`The ${b.name} burns steady. The valley feels warmer already.`); audio.talk(); }
      else if (state.shards >= SHARDS_PER_BEACON) {
        state.shards -= SHARDS_PER_BEACON;
        state.lit.add(b.id);
        burst(b.x, b.y - 170, b.hue, 70, 300);
        burst(b.x, b.y - 170, '#ffe9a8', 40, 210);
        audio.beacon();
        banner(`${b.short} relit!`, state.lit.size === 5 ? 'Every beacon burns — come home to Emberwick.' : `${state.lit.size} of 5 beacons burning`);
        refreshQuest();
      } else {
        toast(`The ${b.name} is cold. It needs ${SHARDS_PER_BEACON} ember shards — you carry ${state.shards}. Look for ◆ on the map.`);
        audio.talk();
      }
      return;
    }
  }
  // Wind-cart mount / dismount.
  const cart = state.world.cart;
  if (state.riding) {
    state.riding = false;
    p.x = cart.x + 86; p.y = cart.y + 26;
    toast('You hop off. The cart sighs in the wind, ready when you are.');
    audio.cart(); return;
  }
  if (Math.hypot(cart.x - p.x, cart.y - p.y) < 150) {
    state.riding = true;
    toast('Aboard the wind-cart! W A S D to sail the roads, E to hop off. Hills fear you now.');
    audio.cart(); return;
  }
  // Folk.
  for (const f of state.world.folk) {
    if (Math.hypot(f.x - p.x, f.y - p.y) < 130) { toast(f.line, f.name); audio.talk(); return; }
  }
  toast('Nothing to do here but enjoy the view. (It is a good view.)');
}

function update(dt) {
  state.time += dt;
  // Day cycle: phase 0 dawn, 0.5 noon-ish, 0.75 dusk, 1 midnight.
  if (!params.has('shot')) state.dayPhase = (state.dayPhase + dt / 240) % 1;
  const sun = Math.sin(state.dayPhase * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5; // 1 at midday
  state.darkness = Math.max(0, Math.min(1, (0.42 - sun) / 0.42));
  state.sunset = Math.max(0, 1 - Math.abs(sun - 0.42) / 0.2) * (state.dayPhase > 0.4 ? 1 : 0.55);
  state.raining = !params.has('shot') && (state.time % 150) > 118 && biomeAt(state.player.x, state.player.y) !== 'desert';

  if (state.mode === 'title') {
    // Slow cinematic pan over the village behind the title.
    state.cam.x = 2620 + Math.sin(state.time * 0.07) * 260;
    state.cam.y = 2720 + Math.cos(state.time * 0.05) * 130;
    if (input.wasPressed('Enter') || input.wasPressed(' ') || input.mouse.clicked) {
      state.mode = 'play'; audio.unlock();
      toast('Mira pressed a lantern into your hand. "Five beacons, love. Start with the windmill."');
      banner('Relight the Valley', 'Gather ember shards ◆ · relight 5 beacons · come home');
      refreshQuest();
    }
  }

  if (input.wasPressed('m')) state.mapOpen = !state.mapOpen;
  if (input.wasPressed('Escape')) state.mapOpen = false;
  if (input.wasPressed('n')) {
    state.dayPhase = state.darkness > 0.4 ? 0.5 : 0.98;
    toast(state.darkness > 0.4 ? 'Dawn breaks over the Vale.' : 'Night falls. Lanterns on, everyone.');
  }

  const p = state.player, cart = state.world.cart;
  if (state.mode === 'play' && !state.mapOpen) {
    const axis = input.axis();
    const moving = Math.hypot(axis.x, axis.y) > 0.08;
    if (moving) { p.facing = axis.x !== 0 ? Math.sign(axis.x) : p.facing; p.facingY = axis.y; }

    if (state.riding) {
      const targetSpeed = moving ? 560 : 0;
      cart.speed += (targetSpeed - cart.speed) * Math.min(1, dt * (moving ? 1.6 : 2.6));
      if (moving) cart.angle = Math.atan2(axis.y, axis.x);
      const vx = Math.cos(cart.angle) * cart.speed * dt;
      const vy = Math.sin(cart.angle) * cart.speed * dt * 0.92;
      tryMove(cart, vx, vy, true);
      cart.wheel = (cart.wheel || 0) + cart.speed * dt / 19;
      p.x = cart.x; p.y = cart.y - 10;
      p.moving = cart.speed > 40; p.walk += dt * cart.speed / 26;
      if (cart.speed > 300 && Math.random() < 0.5)
        state.particles.push({ x: cart.x - Math.cos(cart.angle) * 70, y: cart.y + 16, vx: -Math.cos(cart.angle) * 60, vy: -30, r: 4, colour: 'rgba(246,234,210,0.8)', life: 0.6, maxLife: 0.6 });
    } else {
      const sprint = input.sprinting() && state.stamina > 0.02;
      state.stamina = Math.max(0, Math.min(1, state.stamina + (sprint && moving ? -dt * 0.3 : dt * 0.22)));
      const speed = (sprint ? 372 : 238) * slopeSlow(p.x, p.y) * (state.raining ? 0.94 : 1);
      tryMove(p, axis.x * speed * dt, axis.y * speed * dt * 0.92);
      p.moving = moving;
      if (moving) p.walk += dt * (sprint ? 13.5 : 10);
      if (input.wasPressed(' ') && p.hop === 0) { p.hopV = 3.4; audio.hop(); }
    }
    if (p.hopV !== 0 || p.hop > 0) {
      p.hop += p.hopV * dt; p.hopV -= dt * 9;
      if (p.hop <= 0) { p.hop = 0; p.hopV = 0; burst(p.x, p.y + 4, 'rgba(246,234,210,0.9)', 7, 80); }
    }
    if (input.wasPressed('e')) { audio.unlock(); interact(); }
    if (input.mouse.clicked) {
      audio.unlock();
      state.ping = { x: state.cam.x + (input.mouse.x - W / 2) / ZOOM, y: state.cam.y + (input.mouse.y - H / 2) / ZOOM };
      toast('Route pinged. Follow the teal dashes — or ignore them beautifully.');
    }
    if (state.ping && Math.hypot(state.ping.x - p.x, state.ping.y - p.y) < 70) state.ping = null;

    // Shard pickup.
    for (const s of state.world.shards) {
      if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < (state.riding ? 92 : 62)) {
        s.taken = true; state.shards++;
        burst(s.x, s.y - 26, '#ffb35c', 30, 200);
        audio.shard();
        toast(`Ember shard gathered (${state.shards} carried). ${state.shards >= SHARDS_PER_BEACON ? 'Enough for a beacon!' : `One more makes a beacon's worth.`}`);
        refreshQuest();
      }
    }

    // Finale: all lit + home = festival.
    if (!state.finished && state.lit.size === BEACONS.length && Math.hypot(p.x - 2620, p.y - 2820) < 330) {
      state.finished = true; state.festival = true;
      audio.festival();
      banner('✦ The Lantern Festival ✦', 'Every beacon burns. The Vale glows because you walked it.');
      burst(p.x, p.y - 120, '#ffd166', 90, 340);
      refreshQuest();
    }
  }

  // Folk wander their patch; creatures graze and flee.
  for (const f of state.world.folk) {
    f.t += dt;
    if (Math.sin(f.t * 0.35 + f.homeX) > 0.15) {
      f.moving = true;
      f.x += Math.cos(f.angle) * f.speed * dt;
      f.y += Math.sin(f.angle) * f.speed * dt * 0.8;
      if (Math.hypot(f.x - f.homeX, f.y - f.homeY) > 190) f.angle = Math.atan2(f.homeY - f.y, f.homeX - f.x);
      if (Math.random() < dt * 0.12) f.angle += (Math.random() - 0.5) * 1.6;
    } else f.moving = false;
  }
  for (const c of state.world.creatures) {
    c.t += dt;
    const dPlayer = Math.hypot(c.x - p.x, c.y - p.y);
    c.flee = dPlayer < 210 ? 1 : Math.max(0, c.flee - dt);
    if (c.flee > 0) c.angle = Math.atan2(c.y - p.y, c.x - p.x);
    else if (Math.random() < dt * 0.2) c.angle += (Math.random() - 0.5) * 1.8;
    const speed = c.flee > 0 ? 215 : 34;
    const nx = c.x + Math.cos(c.angle) * speed * dt;
    const ny = c.y + Math.sin(c.angle) * speed * dt * 0.85;
    if (!isWater(nx, ny) && Math.hypot(nx - c.homeX, ny - c.homeY) < 620) { c.x = nx; c.y = ny; }
    else c.angle += Math.PI * 0.7;
  }

  // Particles.
  for (const pt of state.particles) {
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 130 * dt; pt.vx *= 0.985;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // Camera: smooth follow with a little lookahead toward travel.
  if (state.mode === 'play') {
    const lookX = p.x + p.facing * 60, lookY = p.y - 40 + p.facingY * 44;
    state.cam.x += (lookX - state.cam.x) * Math.min(1, dt * 3.4);
    state.cam.y += (lookY - state.cam.y) * Math.min(1, dt * 3.4);
  }
  state.cam.x = Math.max(W / (2 * ZOOM) - 80, Math.min(WORLD.w - W / (2 * ZOOM) + 80, state.cam.x));
  state.cam.y = Math.max(H / (2 * ZOOM) - 220, Math.min(WORLD.h - H / (2 * ZOOM) + 60, state.cam.y));

  state.region = regionName(p.x, p.y);
  // Discovery: first arrival at a landmark earns its one-line story.
  if (state.mode === 'play' && DISCOVERY_LINES[state.region] && !state.discovered.has(state.region)) {
    const lm = LANDMARKS.find((l) => l.name === state.region);
    if (lm && Math.hypot(lm.x - p.x, lm.y - p.y) < 460) {
      state.discovered.add(state.region);
      toast(DISCOVERY_LINES[state.region]);
      burst(p.x, p.y - 90, '#7fe7dc', 22, 150);
    }
  }
  // Interact prompt: the nearest useful thing.
  state.prompt = null;
  if (state.mode === 'play' && !state.mapOpen) {
    if (state.riding) state.prompt = 'E — hop off the wind-cart';
    else {
      const b = BEACONS.find((bb) => Math.hypot(bb.x - p.x, bb.y - p.y) < 175);
      const f = state.world.folk.find((ff) => Math.hypot(ff.x - p.x, ff.y - p.y) < 130);
      if (b) state.prompt = state.lit.has(b.id) ? `E — admire the ${b.short}` : `E — relight the ${b.name} (${SHARDS_PER_BEACON} ◆)`;
      else if (Math.hypot(cart.x - p.x, cart.y - p.y) < 150) state.prompt = 'E — ride the wind-cart (fast!)';
      else if (f) state.prompt = `E — talk to ${f.name}`;
    }
  }
  audio.update(dt, state.mode === 'play');
  input.endFrame();
}

const ZOOM = 0.8; // pull back: landmarks, roads and weather in one frame
function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1b1026'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(ZOOM, ZOOM); ctx.translate(-state.cam.x, -state.cam.y);
  drawWorld(ctx, state, { x: state.cam.x - W / (2 * ZOOM), y: state.cam.y - H / (2 * ZOOM), w: W / ZOOM, h: H / ZOOM });
  ctx.restore();
  drawHud(ctx, state, W, H);
}

// Screenshot staging (?shot=...): real game states, posed so each frame shows a
// different promise — village + route, the cart at the lake, the full map, the festival.
function stageShot(name) {
  const p = state.player, cart = state.world.cart;
  state.mode = 'play';
  state.discovered = new Set(LANDMARKS.map((l) => l.name)); // staged frames keep their toast
  if (name === 'cover') {
    // On the road to Windmill Hill: beacon ahead, wind-cart beside you, village behind.
    p.x = 1960; p.y = 2540; p.facing = -1; p.facingY = -0.35;
    cart.x = 2090; cart.y = 2545; cart.angle = -0.5;
    state.shards = 2; state.dayPhase = 0.66;
    state.discovered.add('Windmill Hill');
    toast('Mira pressed a lantern into your hand. "Five beacons, love. Start with the windmill."', null, 999);
  } else if (name === 'lake') {
    state.lit.add('windmill'); state.shards = 3; state.dayPhase = 0.52;
    cart.x = 3460; cart.y = 2640; cart.angle = 0.25; cart.speed = 420;
    state.riding = true; p.x = cart.x; p.y = cart.y - 10; p.facing = 1; p.facingY = 0.2;
    toast('Aboard the wind-cart! Glassmere Lighthouse ahead — shards ready.', null, 999);
  } else if (name === 'map') {
    state.lit.add('windmill'); state.lit.add('lighthouse'); state.shards = 2; state.dayPhase = 0.55;
    p.x = 2620; p.y = 2820; state.mapOpen = true;
  } else if (name === 'festival') {
    for (const b of BEACONS) state.lit.add(b.id);
    state.finished = true; state.festival = true; state.shards = 4; state.dayPhase = 0.97;
    p.x = 2620; p.y = 2960; p.facing = 1; p.facingY = -0.3;
    banner('✦ The Lantern Festival ✦', 'Every beacon burns. The Vale glows because you walked it.', 999);
  } else if (name === 'title') {
    state.mode = 'title'; state.dayPhase = 0.7;
  }
  state.cam.x = p.x; state.cam.y = p.y - 60;
  refreshQuest();
  // Settle one update so darkness/region/prompt are correct in the still.
  update(0.016);
  if (name === 'cover') { state.cam.x = 1780; state.cam.y = 2420; }
  if (name === 'lake') { state.cam.x = 3650; state.cam.y = 2470; }
  if (name === 'festival') { state.cam.x = 2620; state.cam.y = 2820; }
}

if (params.has('shot')) stageShot(params.get('shot'));
else refreshQuest();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
