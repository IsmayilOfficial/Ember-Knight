import type { LevelDefinition } from './types';

// Each grid row is 16px tall, 12 rows = 192px (camera shows 180px vertically).
// Tile legend:
// . empty    # top ground   = solid fill   B bridge/one-way   V crumbling bridge
// L turret   ^ spikes       C crate        D cracked          S spring
// K checkpt  G goal banner  T torch        P player           o coin
// g gem      h heart        A shield       F fireball         R relic
// e slime    b bat          r beetle       w flame wisp       M mini-boss  X boss

export const LEVELS: LevelDefinition[] = [
  {
    id: 1,
    name: 'Meadow Ruins',
    subtitle: 'Sunlit Foothills',
    parTime: 48,
    relicName: 'Sunleaf Medallion',
    theme: {
      id: 'meadow',
      skyTop: '#3e89c9',
      skyMid: '#76c4e8',
      skyBottom: '#d8f1fa',
      sunColor: '#fff5b8',
      sunGlow: '#ffe07a',
      mountainFar: '#70a9b8',
      mountainNear: '#4d8c78',
      cloudColor: '#f7fbff',
      cloudShadow: '#c7dff0',
      topTileMain: '#3ca35a',
      topTileHi: '#7ee072',
      topTileDark: '#266b43',
      fillMain: '#a66d42',
      fillAlt: '#8c5733',
      fillDark: '#593622',
      bridgeMain: '#d49a57',
      bridgeDark: '#875529',
      hasStars: false,
      starColor: '#ffffff',
      weather: 'pollen',
      musicIndex: 0,
      accentColor: '#fee761',
    },
    grid: [
      //01234567890123456789012345678901234567890123456789012345678901234567890123456789
      '................................................................................', // 0
      '................................................................................', // 1
      '................................................................#####...........', // 2
      '.............................F..................................D.R.=...........', // 3
      '..........................o..o..o...............................BBBBBBB.........', // 4
      '...........o.o.o..........BBBBBBB............o.g.o..............................', // 5
      '..........BBBBBBB........................o..#######........o.o..A...............', // 6
      '......................C..o.o.o...o......###.........C.....#####...g....M....G...', // 7
      '....P....o.o.o..e...###..#####..####........K...r..###..........###############.', // 8
      '######..#######.###..==...===...===...####.###.###.===....####..===============.', // 9
      '======..=======.===..==...===...===...====.===.===.===....====..===============.', // 10
      '======..=======.===..==...===...===...====.===.===.===....====..===============.', // 11
    ],
    movingPlatforms: [
      // Bridges the gap between col 54 and col 58
      { tx: 54, ty: 8, endTx: 57, endTy: 7, widthTiles: 2, speed: 0.72 },
    ],
  },
  {
    id: 2,
    name: 'Amber Canyon',
    subtitle: 'Golden Ridge',
    parTime: 55,
    relicName: 'Canyon Compass',
    theme: {
      id: 'canyon',
      skyTop: '#d46341',
      skyMid: '#f29f4b',
      skyBottom: '#ffe3a3',
      sunColor: '#fff6c4',
      sunGlow: '#ffd166',
      mountainFar: '#c46c50',
      mountainNear: '#8f4637',
      cloudColor: '#ffecc7',
      cloudShadow: '#e6b17e',
      topTileMain: '#d98a3c',
      topTileHi: '#f7c56a',
      topTileDark: '#9e5423',
      fillMain: '#9e472f',
      fillAlt: '#823624',
      fillDark: '#521e18',
      bridgeMain: '#e0a96d',
      bridgeDark: '#874c24',
      hasStars: false,
      starColor: '#fff6c4',
      weather: 'dust',
      musicIndex: 1,
      accentColor: '#ff9f40',
    },
    grid: [
      //01234567890123456789012345678901234567890123456789012345678901234567890123456789
      '................................................................................', // 0
      '................................................................................', // 1
      '.......................................g.............#######....................', // 2
      '........................F...o.o.o.....###............D..R..D....................', // 3
      '..............o..o.o.......BBBBBBB...................BBBBBBB........o.g.o.......', // 4
      '.............#######..b.......................b..A.................#######......', // 5
      '.......o.o...............C...........S...o.o.###..C....o..o.....................', // 6
      '...P..#####..C..r..###..###...^.^...###..###.===.###..#####...r...C....M...G....', // 7
      '#####..===..#####..===..===..#####..===..===.===..K...====...###.#############..', // 8
      '=====..===..=====..===..===..=====..===..===.===.###..====...===.=============..', // 9
      '=====..===..=====..===..===..=====..===..===.===.===..====...===.=============..', // 10
      '=====..===..=====..===..===..=====..===..===.===.===..====...===.=============..', // 11
    ],
    movingPlatforms: [
      // Optional lift up to the high canyon coin shelf
      { tx: 22, ty: 6, endTx: 25, endTy: 5, widthTiles: 2, speed: 0.7 },
    ],
  },
  {
    id: 3,
    name: 'Starlight Spire',
    subtitle: 'Midnight Belfry',
    parTime: 62,
    relicName: 'Astral Prism',
    theme: {
      id: 'spire',
      skyTop: '#161b38',
      skyMid: '#262f5c',
      skyBottom: '#43508a',
      sunColor: '#e8efff',
      sunGlow: '#9cb5ff',
      mountainFar: '#273159',
      mountainNear: '#1b2242',
      cloudColor: '#3f4b7a',
      cloudShadow: '#2b345c',
      topTileMain: '#52628f',
      topTileHi: '#8a9fd1',
      topTileDark: '#303b5e',
      fillMain: '#383e5e',
      fillAlt: '#2a2f4a',
      fillDark: '#1b1f33',
      bridgeMain: '#7d8ab5',
      bridgeDark: '#414c70',
      hasStars: true,
      starColor: '#eef2ff',
      weather: 'snow_squall',
      musicIndex: 2,
      accentColor: '#78b7ff',
    },
    grid: [
      //01234567890123456789012345678901234567890123456789012345678901234567890123456789
      '................................................................................', // 0
      '................................................................................', // 1
      '......................F........................g...........#######..............', // 2
      '....................o.g.o.....................###..........D..R..=..............', // 3
      '...........o..o....#######....w..o..o.....................#######......T........', // 4
      '..........######..............######...b...o.o..C..T...................M....G...', // 5
      '....T..o.........C..T...S..........A.......###.###...###....w..o..############..', // 6
      '..P..###..e..^..###.###.##..^..###...K.###.===.===...===...#######============..', // 7
      '####..==..####..===.===.==.###.===..######.===.===...===...===================..', // 8
      '====..==..====..===.===.==.===.===..======.===.===...===...===================..', // 9
      '====..==..====..===.===.==.===.===..======.===.===...===...===================..', // 10
      '====..==..====..===.===.==.===.===..======.===.===...===...===================..', // 11
    ],
    movingPlatforms: [
      { tx: 49, ty: 7, endTx: 52, endTy: 6, widthTiles: 2, speed: 0.72 },
      { tx: 55, ty: 7, endTx: 58, endTy: 7, widthTiles: 2, speed: 0.85 },
    ],
  },
  {
    id: 4,
    name: 'Citadel Keep',
    subtitle: 'Crown Golem Hall',
    parTime: 70,
    relicName: 'Golem Heartstone',
    theme: {
      id: 'citadel',
      skyTop: '#26142e',
      skyMid: '#592338',
      skyBottom: '#a63f38',
      sunColor: '#ffbe6b',
      sunGlow: '#ff6e4a',
      mountainFar: '#471e30',
      mountainNear: '#2e1421',
      cloudColor: '#7a303c',
      cloudShadow: '#4d1c29',
      topTileMain: '#6e5c6b',
      topTileHi: '#a693a1',
      topTileDark: '#423542',
      fillMain: '#473642',
      fillAlt: '#362733',
      fillDark: '#21161f',
      bridgeMain: '#b87646',
      bridgeDark: '#6b3e22',
      hasStars: true,
      starColor: '#ffd9b3',
      weather: 'rain',
      musicIndex: 3,
      accentColor: '#ffca3a',
    },
    grid: [
      //0123456789012345678901234567890123456789012345678901234567890123
      '................................................................', // 0
      '................................................................', // 1
      '................................................................', // 2
      '...............######...........................................', // 3
      '...............D..R.=.........................A.................', // 4
      '..............BBBBBBB........F......T.......BVVB...BVVB......T..', // 5
      '.....o..o..................T...o.o..L...o.o..............g...#..', // 6
      '..P..####..r..C..^..h..K..###..###..=...###..S...X...S..###..G..', // 7
      '####..==..####.###.###.##.###..===..=...===.#############==.###.', // 8
      '====..==..====.===.===.==.===..===..=...===.===============.===.', // 9
      '====..==..====.===.===.==.===..===..=...===.===============.===.', // 10
      '====..==..====.===.===.==.===..===..=...===.===============.===.', // 11
    ],
    // We place the Crown Golem in the boss arena via code-verified position (col 49, row 6.5)
  },
  {
    id: 5,
    name: 'Obsidian Caldera',
    subtitle: 'Volcanic Finale',
    parTime: 76,
    relicName: 'Phoenix Crest',
    theme: {
      id: 'volcano',
      skyTop: '#1f0b14',
      skyMid: '#4f161d',
      skyBottom: '#a8321e',
      sunColor: '#ff9f40',
      sunGlow: '#ff4f2b',
      mountainFar: '#3d141c',
      mountainNear: '#260b12',
      cloudColor: '#6b2226',
      cloudShadow: '#3b1118',
      topTileMain: '#52404a',
      topTileHi: '#ff6e4a',
      topTileDark: '#2e2129',
      fillMain: '#382933',
      fillAlt: '#2b1e26',
      fillDark: '#181017',
      bridgeMain: '#d96b38',
      bridgeDark: '#782d1a',
      hasStars: true,
      starColor: '#ffb878',
      weather: 'ash_embers',
      musicIndex: 4,
      accentColor: '#ff5e3a',
    },
    grid: [
      //01234567890123456789012345678901234567890123456789012345678901234567890123456789
      '................................................................................', // 0
      '................................................................................', // 1
      '..............................#######...........................................', // 2
      '..............................D..R..=...........................................', // 3
      '.......................F......BBBBBBB....g...A..................................', // 4
      '................VVV...BBB...............w...BBB..............BBBB....BBBB.......', // 5
      '......oo..o.o............................o............T.....T.............T.....', // 6
      '..P........r.....^^^..C...L.S......K..........r..L....h....S.......X......S..G..', // 7
      '######VV#####..######.########..#####....#########.VV.#.VV.###################..', // 8
      '======..=====..======.========..=====....=========.==.=.==.===================..', // 9
      '======..=====..======.========..=====....=========.==.=.==.===================..', // 10
      '======..=====..======.========..=====....=========.==.=.==.===================..', // 11
    ],
    movingPlatforms: [
      { tx: 37, ty: 8, endTx: 39, endTy: 7, widthTiles: 2, speed: 0.78 },
    ],
  },
  {
    id: 6,
    name: 'Frostpeak Keep',
    subtitle: 'Glacial Citadel',
    parTime: 80,
    relicName: 'Glacial Crown',
    theme: {
      id: 'frost',
      skyTop: '#142642',
      skyMid: '#274f78',
      skyBottom: '#91c6e8',
      sunColor: '#e8f9ff',
      sunGlow: '#7ce8ff',
      mountainFar: '#456b96',
      mountainNear: '#2c486e',
      cloudColor: '#e8f6ff',
      cloudShadow: '#a5cbe6',
      topTileMain: '#64e3ff',
      topTileHi: '#d6faff',
      topTileDark: '#2c7da0',
      fillMain: '#3d5978',
      fillAlt: '#2a3f59',
      fillDark: '#182436',
      bridgeMain: '#8ad6f5',
      bridgeDark: '#40759c',
      hasStars: true,
      starColor: '#d6faff',
      weather: 'snow_squall',
      musicIndex: 7,
      accentColor: '#64e3ff',
    },
    grid: [
      //01234567890123456789012345678901234567890123456789012345678901234567890123456789
      '................................................................................', // 0
      '................................................................................', // 1
      '.....................................#######....................................', // 2
      '.....................................D..R..=....................................', // 3
      '.......................g...........BBBBBBBBB...........A........................', // 4
      '...............VVV..F.###...b..BBBB...............o.o..BBBB......BBBB...........', // 5
      '......o.o..w................o........T...............T..............T...........', // 6
      '..P.........r....^..C...S...K....L..r..h............S........X..........S...G...', // 7
      '######VV#####..########.#####..##########........#############################..', // 8
      '======..=====..========.=====..==========........=============================..', // 9
      '======..=====..========.=====..==========........=============================..', // 10
      '======..=====..========.=====..==========........=============================..', // 11
    ],
    movingPlatforms: [
      { tx: 42, ty: 8, endTx: 46, endTy: 7, widthTiles: 2, speed: 0.78 },
    ],
  },
];

export const TITLE_SHOWCASE_LEVEL = LEVELS[0];

export const BOSS_RUSH_LEVELS: LevelDefinition[] = [
  {
    id: 101,
    name: 'Moss Titan',
    subtitle: 'Boss Rush · Round 1',
    relicName: '',
    parTime: 25,
    theme: LEVELS[0].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.......BBBB..BBBB.......',
      '.....F............A.....',
      '........................',
      '..P........M.........G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
  {
    id: 102,
    name: 'Canyon Brute',
    subtitle: 'Boss Rush · Round 2',
    relicName: '',
    parTime: 28,
    theme: LEVELS[1].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.....BBBB......BBBB.....',
      '.....h............A.....',
      '........................',
      '..P...S....M.....S...G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
  {
    id: 103,
    name: 'Astral Sentinel',
    subtitle: 'Boss Rush · Round 3',
    relicName: '',
    parTime: 32,
    theme: LEVELS[2].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '....BBBB..BBBB..BBBB....',
      '....F.......h......A....',
      '..T..................T..',
      '..P........M.........G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
  {
    id: 104,
    name: 'Crown Golem',
    subtitle: 'Boss Rush · Round 4',
    relicName: '',
    parTime: 36,
    theme: LEVELS[3].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '....BBBB........BBBB....',
      '....h..............F....',
      '..T..................T..',
      '..P...S....X.....S...G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
  {
    id: 105,
    name: 'Ember Wyrm',
    subtitle: 'Boss Rush · Round 5',
    relicName: '',
    parTime: 42,
    theme: LEVELS[4].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '....BVVB........BVVB....',
      '....A..............h....',
      '..T..................T..',
      '..P...S....X.....S...G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
  {
    id: 106,
    name: 'Apex Frost Sovereign',
    subtitle: 'Boss Rush · Final Round',
    relicName: '',
    parTime: 40,
    theme: LEVELS[5].theme,
    grid: [
      '........................',
      '........................',
      '........................',
      '........................',
      '....BBBB........BBBB....',
      '....F..............h....',
      '..T..................T..',
      '..P...S....X.....S...G..',
      '########################',
      '========================',
      '========================',
      '========================',
    ],
  },
];

export function generateEndlessFloor(floor: number): LevelDefinition {
  const themeLevel = LEVELS[(floor - 1) % LEVELS.length];
  const isBossFloor = floor % 5 === 0;
  const cols = isBossFloor ? 26 : 44;

  // Seeded pseudo-random for deterministic reproducible floor feel
  let seed = floor * 7919 + 137;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const rows: string[][] = Array.from({ length: 12 }, () => Array(cols).fill('.'));

  if (isBossFloor) {
    for (let x = 0; x < cols; x++) {
      rows[8][x] = '#';
      rows[9][x] = '=';
      rows[10][x] = '=';
      rows[11][x] = '=';
    }
    for (let x = 5; x <= 9; x++) rows[5][x] = 'B';
    for (let x = cols - 10; x <= cols - 6; x++) rows[5][x] = 'B';
    rows[7][2] = 'P';
    rows[7][5] = 'S';
    rows[7][cols - 6] = 'S';
    rows[4][7] = floor % 2 === 0 ? 'A' : 'F';
    rows[4][cols - 8] = 'h';
    rows[7][13] =
      themeLevel.theme.id === 'volcano' || themeLevel.theme.id === 'citadel' || themeLevel.theme.id === 'frost'
        ? 'X'
        : 'M';
    rows[7][cols - 3] = 'G';
    rows[6][2] = 'T';
    rows[6][cols - 3] = 'T';
  } else {
    // Solid start ledge (0..5) and goal ledge (cols-6..cols-1)
    for (let x = 0; x < 6; x++) {
      rows[8][x] = '#';
      rows[9][x] = '=';
      rows[10][x] = '=';
      rows[11][x] = '=';
    }
    for (let x = cols - 6; x < cols; x++) {
      rows[8][x] = '#';
      rows[9][x] = '=';
      rows[10][x] = '=';
      rows[11][x] = '=';
    }
    rows[7][2] = 'P';
    rows[7][cols - 3] = 'G';

    let cursor = 6;
    while (cursor < cols - 7) {
      const gap = rand() < 0.42 ? 2 : 1;
      cursor += gap;
      if (cursor >= cols - 7) break;

      const segLen = Math.min(cols - 7 - cursor, 3 + Math.floor(rand() * 4));
      const height = rand() < 0.35 ? 7 : 8;

      for (let sx = cursor; sx < cursor + segLen; sx++) {
        rows[height][sx] = '#';
        for (let r = height + 1; r < 12; r++) rows[r][sx] = '=';
      }

      // Coins along the ground segment
      for (let sx = cursor; sx < cursor + segLen; sx += 2) {
        if (rand() < 0.75) rows[height - 1][sx] = 'o';
      }

      // Optional upper bridge shelf
      if (segLen >= 3 && rand() < 0.65) {
        const bRow = height - 3;
        for (let sx = cursor; sx < cursor + segLen - 1; sx++) {
          rows[bRow][sx] = 'B';
          if (rand() < 0.55) rows[bRow - 1][sx] = 'o';
        }
        if (rand() < 0.28) {
          rows[bRow - 1][cursor + 1] = rand() < 0.5 ? 'A' : 'F';
        } else if (rand() < 0.28) {
          rows[bRow - 1][cursor + 1] = 'g';
        }
      }

      // Enemy or hazard placement scaled by floor depth
      const mid = cursor + Math.floor(segLen / 2);
      const roll = rand();
      const enemyChance = Math.min(0.8, 0.45 + floor * 0.04);
      if (segLen >= 3 && roll < enemyChance) {
        const enemyTypes = ['e', 'r', 'b', 'w'] as const;
        const pick = enemyTypes[Math.floor(rand() * Math.min(enemyTypes.length, 2 + Math.floor(floor / 2)))];
        if (pick === 'b' || pick === 'w') {
          rows[height - 3][mid] = pick;
        } else {
          rows[height - 1][mid] = pick;
        }
      } else if (segLen >= 4 && floor >= 2 && rand() < 0.28) {
        rows[height - 1][mid] = 'L';
      } else if (segLen >= 4 && rand() < 0.45) {
        rows[height - 1][mid] = 'C';
      } else if (segLen >= 4 && floor >= 2 && rand() < 0.35) {
        rows[height - 1][mid] = '^';
      }

      if (floor >= 2 && segLen >= 3 && rand() < 0.25) {
        rows[height][cursor] = 'V';
      }

      if (height === 8 && rand() < 0.22) {
        rows[7][cursor] = 'S';
      }

      cursor += segLen;
    }

    // Occasional heart pedestal mid-tower
    if (floor % 3 === 0) {
      rows[5][Math.floor(cols / 2)] = 'h';
    }
  }

  return {
    id: 200 + floor,
    name: `Floor ${floor}`,
    subtitle: isBossFloor ? 'Tower Guardian Arena' : `${themeLevel.name} Ascent`,
    relicName: '',
    parTime: isBossFloor ? 30 : 35,
    theme: themeLevel.theme,
    grid: rows.map((r) => r.join('')),
  };
}
