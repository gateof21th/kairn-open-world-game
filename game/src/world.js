// World generation: seeded, deterministic, and shared by render + minimap so the map matches.
import { WORLD, BEACONS, ROADS, RIVER } from './config.js';

export function makeRng(seed = 20261224) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const distToSegment = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
};

export function distToRoad(x, y) {
  let d = Infinity;
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++)
    d = Math.min(d, distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
  return d;
}

export function distToRiver(x, y) {
  let d = Infinity;
  for (let i = 0; i < RIVER.length - 1; i++)
    d = Math.min(d, distToSegment(x, y, RIVER[i][0], RIVER[i][1], RIVER[i + 1][0], RIVER[i + 1][1]));
  return d;
}

// Biomes by geography: snow north, forest west, desert east, lake south-east, meadow heart.
export function biomeAt(x, y) {
  if (Math.hypot(x - 4520, y - 420) < 620) return 'ash';
  if (y < 820 || Math.hypot(x - 2580, y - 430) < 760) return 'snow';
  if (Math.hypot(x - 4240, y - 1120) < 980) return 'desert';
  if (Math.hypot(x - 4050, y - 2750) < 640) return 'lake';
  if (x < 1900 && y < 2100) return 'forest';
  if (distToRiver(x, y) < 95) return 'riverbank';
  return 'meadow';
}

export const BIOME_COLOURS = {
  meadow: ['#69b96a', '#57a75e', '#7cc47a'],
  forest: ['#3f7d4e', '#356b43', '#4c8a58'],
  desert: ['#e8c07a', '#dcb068', '#f2d08e'],
  snow: ['#e9eef7', '#dbe4f2', '#f6f9ff'],
  lake: ['#8fd0c2', '#79c2b2', '#a5dccf'],
  ash: ['#5a4a52', '#4c3e46', '#6b5860'],
  riverbank: ['#8fca7e', '#7dbc6e', '#a3d892'],
};

export function buildWorld() {
  const rng = makeRng();
  const props = [];   // trees, pines, cacti, rocks, flowers, lamps — y-sorted at draw time
  const patches = []; // soft ground colour blobs, drawn under everything

  for (let i = 0; i < 900; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    patches.push({ x, y, r: 90 + rng() * 240, biome: biomeAt(x, y), tone: Math.floor(rng() * 3), a: 0.16 + rng() * 0.2 });
  }

  const scatter = (count, kinds, accept) => {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < count * 30) {
      const x = 80 + rng() * (WORLD.w - 160), y = 120 + rng() * (WORLD.h - 200);
      const biome = biomeAt(x, y);
      if (!accept(biome, x, y)) continue;
      if (distToRoad(x, y) < 78 || distToRiver(x, y) < 105) continue;
      if (BEACONS.some((b) => Math.hypot(b.x - x, b.y - y) < 190)) continue;
      if (Math.hypot(2620 - x, 2820 - y) < 430) continue; // keep the village clear
      props.push({ kind: kinds[Math.floor(rng() * kinds.length)], x, y, s: 0.75 + rng() * 0.7, seed: rng() * 100, biome });
      placed++;
    }
  };

  scatter(520, ['pine', 'pine', 'tree'], (b) => b === 'forest');
  scatter(300, ['tree', 'tree', 'pine', 'bush'], (b) => b === 'meadow' || b === 'riverbank' || b === 'lake');
  scatter(120, ['cactus', 'rock', 'drybush'], (b) => b === 'desert');
  scatter(150, ['snowpine', 'rock'], (b) => b === 'snow');
  scatter(70, ['charred', 'rock', 'emberrock'], (b) => b === 'ash');
  scatter(650, ['flower', 'grass', 'mushroom'], (b) => b === 'meadow' || b === 'forest' || b === 'riverbank');
  scatter(140, ['rock', 'bush'], () => true);

  // Village houses around Emberwick + market stalls + a few farmsteads on the roads.
  const houses = [];
  const houseSpots = [
    [2380, 2680, '#e2725b'], [2520, 2620, '#f2b880'], [2760, 2640, '#7fb3d5'], [2900, 2740, '#e2725b'],
    [2440, 2920, '#a3c585'], [2820, 2960, '#f2d08e'], [2620, 2520, '#c98bb9'], [2280, 2820, '#7fb3d5'],
    [1760, 2220, '#f2b880'], [3500, 2520, '#e2725b'], [2050, 2050, '#a3c585'], [3720, 1500, '#f2d08e'],
  ];
  for (const [x, y, roof] of houseSpots) houses.push({ kind: 'house', x, y, s: 1, roof, seed: rng() * 10 });

  // Lamp posts line the roads so routes read at night.
  const lamps = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay), steps = Math.floor(len / 340);
      for (let sIdx = 1; sIdx < steps; sIdx++) {
        const t = sIdx / steps;
        lamps.push({ kind: 'lamp', x: ax + (bx - ax) * t + 46, y: ay + (by - ay) * t + 30, s: 1, seed: rng() * 10 });
      }
    }
  }

  // Ember shards: some near roads (easy), some deep in biomes (worth the detour).
  const shards = [];
  const shardSpots = [
    [2620, 3050], [2380, 2560], [2050, 2400], [1700, 2150], [3020, 2540], [3600, 2500],
    [1300, 1600], [900, 900], [2100, 1200], [3300, 1000], [3900, 1500], [4550, 1450],
    [2350, 700], [2900, 650], [4520, 850], [1150, 2750], [3400, 3100], [1900, 3050],
  ];
  shardSpots.forEach(([x, y], i) => shards.push({ id: i, x, y, taken: false, phase: rng() * 6.28 }));

  // Villagers with names and one-line stories; they wander their home patch.
  const folk = [
    ['Mira the Lamplighter', 2560, 2760, '#e2725b', 'Five beacons dark, and the moths are furious.'],
    ['Old Tam', 2720, 2880, '#7fb3d5', 'Roads first, heroics second. That is the Vale way.'],
    ['Pip', 2440, 2800, '#f2d08e', 'I hid a shard by the bridge. Probably. Maybe.'],
    ['Sella', 3660, 2560, '#7fe7dc', 'Glassmere mirrors the sky at dawn. Worth the walk.'],
    ['Bram', 1560, 2300, '#a3c585', 'Windmill turns, valley earns.'],
    ['Noor', 4160, 1240, '#ff9e5e', 'The obelisk hums when shards are near.'],
    ['Fenn', 1200, 1280, '#9be15d', 'Pinefall shrine likes quiet feet.'],
    ['Wren', 2660, 560, '#b8c6ff', 'Frostpeak is cold, but the view pays rent.'],
  ].map(([name, x, y, colour, line]) => ({
    name, homeX: x, homeY: y, x, y, colour, line, angle: rng() * 6.28, t: rng() * 10, speed: 22 + rng() * 18,
  }));

  // Creatures: deer in the meadow, foxes in the forest, goats near Frostpeak, crabs by the lake.
  const creatures = [];
  const creatureSpots = [
    ['deer', 2100, 2300], ['deer', 3000, 2200], ['deer', 1800, 2900], ['fox', 1300, 1500],
    ['fox', 900, 1700], ['goat', 2400, 650], ['goat', 2850, 700], ['crab', 3850, 2900],
    ['crab', 4200, 2600], ['deer', 3400, 1800], ['fox', 1600, 900], ['goat', 2200, 500],
  ];
  for (const [kind, x, y] of creatureSpots)
    creatures.push({ kind, homeX: x, homeY: y, x, y, angle: rng() * 6.28, t: rng() * 10, flee: 0 });

  // The wind-cart: the Vale's beloved vehicle. Parked by the village green.
  const cart = { x: 2760, y: 3060, angle: -0.4, speed: 0 };

  return { props: [...props, ...houses, ...lamps], patches, shards, folk, creatures, cart };
}

export function isWater(x, y) {
  if (Math.hypot(x - 4050, y - 2750) < 470) return true;      // Glassmere Lake
  if (distToRiver(x, y) < 62 && Math.hypot(x - 3180, y - 2820) > 150) return true; // river, except the bridge
  return false;
}

export function slopeSlow(x, y) {
  // Frostpeak and the caldera are steep: slower on foot, which is why the cart exists.
  const peak = Math.hypot(x - 2580, y - 430), caldera = Math.hypot(x - 4520, y - 420);
  if (peak < 520 || caldera < 460) return 0.62;
  if (biomeAt(x, y) === 'desert') return 0.85;
  return 1;
}
