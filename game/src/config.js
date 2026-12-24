// Emberfall Vale — world data: one valley, five dark beacons, every road worth taking.
// The whole map is data here so render, HUD, minimap and quests all agree on where things are.

export const WORLD = { w: 5200, h: 3800, name: 'Emberfall Vale' };

export const PLAYER_START = { x: 2620, y: 3180 };

// Beacons are the spine of the game: cross the valley, gather ember shards, relight all five.
export const BEACONS = [
  { id: 'windmill', name: 'Windmill Hill Beacon', short: 'Windmill Hill', x: 1480, y: 2380, hue: '#ffd166', biome: 'meadow' },
  { id: 'lighthouse', name: 'Glassmere Lighthouse', short: 'Glassmere Light', x: 3980, y: 2380, hue: '#7fe7dc', biome: 'lake' },
  { id: 'shrine', name: 'Pinefall Shrine', short: 'Pinefall Shrine', x: 1120, y: 1180, hue: '#9be15d', biome: 'forest' },
  { id: 'obelisk', name: 'Sunscar Obelisk', short: 'Sunscar Obelisk', x: 4240, y: 1120, hue: '#ff9e5e', biome: 'desert' },
  { id: 'frostpeak', name: 'Frostpeak Beacon', short: 'Frostpeak', x: 2580, y: 430, hue: '#b8c6ff', biome: 'snow' },
];

export const LANDMARKS = [
  { name: 'Emberwick Village', x: 2620, y: 2820, kind: 'village' },
  { name: 'Windmill Hill', x: 1480, y: 2380, kind: 'windmill' },
  { name: 'Glassmere Lake', x: 3980, y: 2620, kind: 'lake' },
  { name: 'Pinefall Forest', x: 1120, y: 1180, kind: 'forest' },
  { name: 'Sunscar Dunes', x: 4240, y: 1120, kind: 'desert' },
  { name: 'Frostpeak', x: 2580, y: 430, kind: 'peak' },
  { name: 'Ashen Caldera', x: 4520, y: 420, kind: 'volcano' },
  { name: 'Old Stone Bridge', x: 3180, y: 2820, kind: 'bridge' },
  { name: 'Lantern Market', x: 2380, y: 2680, kind: 'market' },
];

// Roads: the route network. Every beacon is reachable by road, but shards hide off-road.
export const ROADS = [
  [[2620, 3300], [2620, 2820], [2380, 2680], [1980, 2560], [1480, 2380], [1280, 1900], [1120, 1180], [1500, 760], [2580, 430]],
  [[2620, 2820], [3180, 2820], [3620, 2680], [3980, 2380], [4140, 1800], [4240, 1120], [4480, 700], [4520, 420]],
  [[1120, 1180], [1900, 980], [2580, 430], [3400, 760], [4240, 1120]],
  [[1480, 2380], [2100, 2100], [2620, 1900], [3300, 2050], [3980, 2380]],
  [[2620, 1900], [2600, 1300], [2580, 430]],
];

// The river runs from Frostpeak meltwater, under the Old Stone Bridge, to the southern sea.
export const RIVER = [[2580, 430], [2720, 900], [2620, 1400], [2860, 1950], [3180, 2820], [3260, 3400], [3180, 3800]];

export const SHARDS_PER_BEACON = 2;

export const QUEST_TEXT = {
  intro: 'The five beacons went dark at dusk. Gather ember shards and relight them all.',
  gather: (n) => `Gather ember shards (${n} carried) — each beacon needs ${SHARDS_PER_BEACON}.`,
  relight: (name) => `Relight the ${name}. Press E at its flame.`,
  finale: 'Every beacon burns. Return to Emberwick Village for the Lantern Festival!',
  done: 'The valley glows again. Free-roam the Vale — the wind-cart is yours.',
};

export const CONTROLS = [
  ['W A S D', 'Walk / drive'],
  ['Shift', 'Sprint'],
  ['E', 'Interact / ride cart'],
  ['Space', 'Hop'],
  ['M', 'Full map'],
  ['Mouse', 'Aim lantern · click to ping a route'],
  ['N', 'Toggle day / night'],
];
