// Hand-crafted pixel art sprite matrices cached to offscreen canvases.

const PALETTE: Record<string, string> = {
  '.': 'transparent',
  // Shared outline & whites
  'k': '#181425',
  'w': '#f4f0e8',
  's': '#cfd4e6',
  // Hero (Ember Knight)
  'r': '#d9483b', // crimson cloak & plume
  'R': '#9e2835', // dark crimson
  'o': '#f79617', // ember trim / gold
  'y': '#fee761', // bright gold
  'f': '#f4cca1', // warm skin
  'a': '#b8c0d8', // armor light steel
  'A': '#6c7a96', // armor shadow steel
  'b': '#3e2d34', // boots/leather
  'e': '#181425', // eyes
  // Slime
  'g': '#38b764',
  'G': '#257179',
  'l': '#a7f070',
  // Bat
  'p': '#7d4ca8',
  'P': '#462869',
  'm': '#d978c4',
  // Beetle
  'c': '#e86a17',
  'C': '#a1391c',
  'n': '#4f3a36',
  // Wisp
  'q': '#ff5e3a',
  'Q': '#b8252b',
  // Heart / Gem
  'h': '#e43b44',
  'H': '#ff99a1',
  'd': '#3acbe8',
  'D': '#1e78b5',
  // Crate / Wood
  'u': '#b8763e',
  'U': '#784421',
  'v': '#e0a96d',
  // Goal & boss
  'z': '#5a6988',
  'Z': '#3a4466',
  'x': '#ffca3a',
  'X': '#d48a1e',
};

const SPRITES: Record<string, string[]> = {
  // 14x16 Hero Idle 1
  hero_idle_0: [
    '.....rrr......',
    '....rrRrr.....',
    '....rroor.....',
    '...kkkkkkk....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '...kaaaaak....',
    '..rRkoyokRr...',
    '.rrRkaaaakRr..',
    '.rrkAAaaAAk...',
    '..kAAk..kAAk..',
    '...kbk..kbk...',
    '...kbk..kbk...',
    '...kk....kk...',
    '..............',
  ],
  hero_idle_1: [
    '..............',
    '.....rrr......',
    '....rrRrr.....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '...kaaaaak....',
    '..rRkoyokRr...',
    '.rrRkaaaakRr..',
    '.rrkAAaaAAk...',
    '..kAAk..kAAk..',
    '...kbk..kbk...',
    '...kbk..kbk...',
    '...kk....kk...',
    '..............',
  ],
  hero_run_0: [
    '.....rrr......',
    '...rrrRrr.....',
    '...krroork....',
    '...kkaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '...kaaaaak....',
    '.rrRkoyokR....',
    'rrRRkaaaakR...',
    '.rrkAAaaAAk...',
    '...kAA..kAk...',
    '..kbk....kbk..',
    '..kk......kk..',
    '..............',
    '..............',
    '..............',
  ],
  hero_run_1: [
    '.....rrr......',
    '....rrRrr.....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '...kaaaaak....',
    '..rRkoyokRr...',
    '.rrRkaaaakRr..',
    '..rkAAaaAAk...',
    '...kAAkAAk....',
    '...kbkkbk.....',
    '....kkkk......',
    '..............',
    '..............',
    '..............',
  ],
  hero_run_2: [
    '.....rrr......',
    '....rrRrr.....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '...kaaaaak....',
    '.rrRkoyokR....',
    '.rrRkaaaakR...',
    '..rkAAaaAAk...',
    '..kAk..kAAk...',
    '.kbk....kbk...',
    '.kk......kk...',
    '..............',
    '..............',
    '..............',
  ],
  hero_jump: [
    '.....rrr......',
    '....rrRrr.....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '..rkaaaaakr...',
    '.rrRkoyokRr...',
    'rrRRkaaaakR...',
    '.r.kAAaaAAk...',
    '..kbk...kbk...',
    '..kk....kk....',
    '..............',
    '..............',
    '..............',
    '..............',
  ],
  hero_fall: [
    '...rrr..rr....',
    '..rrrRrrRr....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '.rrkaaaaakrr..',
    'rrRRkoyokRRr..',
    '..rkAAaaAAk...',
    '...kAA..kAk...',
    '...kbk..kbk...',
    '...kk....kk...',
    '..............',
    '..............',
    '..............',
    '..............',
  ],
  hero_attack: [
    '.....rrr......',
    '....rrRrr.....',
    '...krroork....',
    '..kaaaawwak...',
    '..kAkeeeeAk...',
    '..kAffeffAk...',
    '..rkaaaaak....',
    '.rrRkoyokRww..',
    'rrRRkaaaakoyw.',
    '.rrkAAaaAAk...',
    '..kAAk..kAAk..',
    '..kbk....kbk..',
    '..kk......kk..',
    '..............',
    '..............',
    '..............',
  ],
  // 14x12 Slime
  slime_0: [
    '..............',
    '....kkkkkk....',
    '..kkllllllkk..',
    '.klgggggggglk.',
    '.kggwkggwkggk.',
    'kgggkkggkkgggk',
    'kggggggggggggk',
    'kGGGGggggGGGGk',
    '.kGGGGGGGGGGk.',
    '..kkkkkkkkkk..',
    '..............',
    '..............',
  ],
  slime_1: [
    '..............',
    '..............',
    '...kkkkkkkk...',
    '.kkllllllllkk.',
    'klgggggggggglk',
    'kggwkggggwkggk',
    'kgggkkggkkgggk',
    'kGGGGggggGGGGk',
    '.kGGGGGGGGGGk.',
    '..kkkkkkkkkk..',
    '..............',
    '..............',
  ],
  // 16x12 Bat
  bat_0: [
    'kk............kk',
    'kpk..kkkkkk..kpk',
    'kppkkpmmmmpkkppk',
    'kppkpmmmmmmpkppk',
    '.kpkpkwppwkpkwk.',
    '..kkppkppkppkk..',
    '...kkppppppkk...',
    '.....kPkPkP.....',
    '......k..k......',
    '................',
    '................',
    '................',
  ],
  bat_1: [
    '................',
    '.....kkkkkk.....',
    '....kpmmmmpk....',
    '...kpmmmmmmpk...',
    '..kppkwppwkpkk..',
    '.kPPkppkppkPPpk.',
    'kPPkkppppppkkPPk',
    'kPk..kPkPkP..kPk',
    'k.....k..k.....k',
    '................',
    '................',
    '................',
  ],
  // 16x12 Armored Beetle
  beetle_0: [
    '................',
    '....kkkkkkkk....',
    '..kkccccccCckk..',
    '.kccoyccccocCck.',
    'kcCCCCCCccCCCCck',
    'kCCnnnnnnnnnCCwk',
    'knnCCCCCCnnnnnkk',
    '.kkknnk..knnk...',
    '..kk..kk..kk..k.',
    '................',
    '................',
    '................',
  ],
  beetle_1: [
    '................',
    '....kkkkkkkk....',
    '..kkccccccCckk..',
    '.kccoyccccocCck.',
    'kcCCCCCCccCCCCck',
    'kCCnnnnnnnnnCCwk',
    'knnCCCCCCnnnnnkk',
    '..knnk..knnk....',
    '.k..kk..kk..kk..',
    '................',
    '................',
    '................',
  ],
  // 12x14 Flame Wisp
  wisp_0: [
    '.....yy.....',
    '....yyoy....',
    '...yoqqoy...',
    '..yoqyyqoy..',
    '.yqQqqqqQqy.',
    '.yQqkwkwqQy.',
    'kQqQkkkkQqQk',
    'kQqqqooqqqQk',
    '.kQQooooQQk.',
    '..kQQQQQQk..',
    '...kQkkQk...',
    '....k..k....',
  ],
  wisp_1: [
    '....yy......',
    '...yooy..y..',
    '..yoqqoyoy..',
    '..yoqyyqoy..',
    '.yqQqqqqQqy.',
    '.yQqkwkwqQy.',
    'kQqQkkkkQqQk',
    'kQqqqooqqqQk',
    '.kQQooooQQk.',
    '..kQQQQQQk..',
    '...kQkkQk...',
    '.....k..k...',
  ],
  // 24x24 Crown Golem Boss
  boss_0: [
    '......kk..kkkk..kk......',
    '.....kxxkkxxxxkkxxk.....',
    '.....kxyxxyyyyxxyxk.....',
    '.....kXXXXXXXXXXXXk.....',
    '....kkzzzzzzzzzzzzkk....',
    '...kzzsssssssssssszzk...',
    '..kzzszZZzzzzZZzszszzk..',
    '..kzZZZkkkzzzzkkkZZZzk..',
    '..kzZZkqqkzzzzkqqkZZzk..',
    '..kzZZZkkzzzzzzkkZZZzk..',
    '..kzzzzzzzzoozzzzzzzzk..',
    '.kZzzZZZZkkkkkkZZZZzzZk.',
    'kZZzzZzzZkoooookZzzZzzZk',
    'kZZzZzzzzZkkkkkZzzzzZzZk',
    'kZZzZzzZZZZZZZZZZzzZzZZk',
    'kZZkZzzZzzsssszzZzzZkZZk',
    'kZZkZzzZzzZZZZzzZzzZkZZk',
    '.kk.kZZZZZZZZZZZZZZk.kk.',
    '....kZZzzk....kzzZZk....',
    '....kZZZZk....kZZZZk....',
    '...kZZZZZk....kZZZZZk...',
    '...kZZZZZk....kZZZZZk...',
    '...kkkkkkk....kkkkkkk...',
    '........................',
  ],
  boss_1: [
    '........................',
    '......kk..kkkk..kk......',
    '.....kxxkkxxxxkkxxk.....',
    '.....kxyxxyyyyxxyxk.....',
    '.....kXXXXXXXXXXXXk.....',
    '....kkzzzzzzzzzzzzkk....',
    '...kzzsssssssssssszzk...',
    '..kzzszZZzzzzZZzszszzk..',
    '..kzZZZkkkzzzzkkkZZZzk..',
    '..kzZZkqqkzzzzkqqkZZzk..',
    '..kzZZZkkzzzzzzkkZZZzk..',
    '.kZzzzzzzzzoozzzzzzzzZk.',
    'kZZzzZZZZkkkkkkZZZZzzZZk',
    'kZZzzZzzZkoooookZzzZzzZk',
    'kZZzZzzzzZkkkkkZzzzzZzZk',
    'kZZzZzzZZZZZZZZZZzzZzZZk',
    'kZZkZzzZzzsssszzZzzZkZZk',
    '.kk.kZZZZZZZZZZZZZZk.kk.',
    '....kZZzzk....kzzZZk....',
    '....kZZZZk....kZZZZk....',
    '...kZZZZZk....kZZZZZk...',
    '...kZZZZZk....kZZZZZk...',
    '...kkkkkkk....kkkkkkk...',
    '........................',
  ],
  // 8x10 Gold Coin
  coin_0: [
    '..kkkk..',
    '.kyyyyk.',
    'kyyooyyk',
    'kyowoyyk',
    'kyowoyyk',
    'kyyooyyk',
    'kyyooyyk',
    '.koyyok.',
    '..kkkk..',
  ],
  coin_1: [
    '...kk...',
    '..kyyk..',
    '.kywwyk.',
    '.kyoyyk.',
    '.kyoyyk.',
    '.kyoyyk.',
    '.koyyok.',
    '..kook..',
    '...kk...',
  ],
  coin_2: [
    '...kk...',
    '...kyk..',
    '...kwk..',
    '...kok..',
    '...kok..',
    '...kok..',
    '...kok..',
    '...kok..',
    '...kk...',
  ],
  // 10x10 Ruby/Sky Gem
  gem: [
    '...kkkk...',
    '..kdwwdk..',
    '.kdwddDDk.',
    'kdwwdddDDk',
    'kddddddDDk',
    'kDDDDDDDDk',
    '.kDDDDDDk.',
    '..kDDDDk..',
    '...kDDk...',
    '....kk....',
  ],
  // 10x10 Heart
  heart: [
    '.kkk..kkk.',
    'kHHHkkhhhk',
    'kHwwhhhhhk',
    'kHhhhhhhhk',
    'khhhhhhhhk',
    '.khhhhhhk.',
    '..khhhhk..',
    '...khhk...',
    '....kk....',
    '..........',
  ],
  // 16x16 Wooden Crate
  crate: [
    'kkkkkkkkkkkkkkkk',
    'kuuvvvvvvvvvvuuk',
    'kuUUuuuuuuuuUUuk',
    'kuUuvvvvvvvvuUuk',
    'kuUuUUuuuuUUuUuk',
    'kuUuUuvvvvuUuUuk',
    'kuUuUuUUUUuUuUuk',
    'kuUuUuuUUuuUuUuk',
    'kuUuUuuUUuuUuUuk',
    'kuUuUuUUUUuUuUuk',
    'kuUuUuvvvvuUuUuk',
    'kuUuUUuuuuUUuUuk',
    'kuUuvvvvvvvvuUuk',
    'kuUUuuuuuuuuUUuk',
    'kUUUUUUUUUUUUUUk',
    'kkkkkkkkkkkkkkkk',
  ],
  // 16x10 Spring Pad
  spring_idle: [
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    '.krrRRRRRRRRrrk.',
    '.krrwrrrrrrwrrk.',
    '..kkkkkkkkkkkk..',
    '...ks......sk...',
    '....ks....sk....',
    '..kkkkkkkkkkkk..',
    '.kAAAAAAAAAAAAk.',
  ],
  spring_up: [
    '..kkkkkkkkkkkk..',
    '.krrRRRRRRRRrrk.',
    '.krrwrrrrrrwrrk.',
    '..kkkkkkkkkkkk..',
    '...ks......sk...',
    '....ks....sk...',
    '...ks......sk...',
    '....ks....sk...',
    '..kkkkkkkkkkkk..',
    '.kAAAAAAAAAAAAk.',
  ],
};

const cache = new Map<string, HTMLCanvasElement>();

function bakeSprite(name: string, flipX = false): HTMLCanvasElement {
  const key = `${name}:${flipX ? '1' : '0'}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const matrix = SPRITES[name];
  if (!matrix) {
    const empty = document.createElement('canvas');
    empty.width = 1;
    empty.height = 1;
    return empty;
  }

  const h = matrix.length;
  const w = matrix[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = matrix[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      const color = PALETTE[ch];
      if (!color || color === 'transparent') continue;
      ctx.fillStyle = color;
      const drawX = flipX ? w - 1 - x : x;
      ctx.fillRect(drawX, y, 1, 1);
    }
  }

  cache.set(key, canvas);
  return canvas;
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  flipX = false,
  alpha = 1,
): void {
  const img = bakeSprite(name, flipX);
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (alpha < 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, rx, ry);
    ctx.restore();
  } else {
    ctx.drawImage(img, rx, ry);
  }
}

export function drawHeartIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  filled: boolean,
): void {
  const img = bakeSprite('heart', false);
  ctx.save();
  if (!filled) {
    ctx.globalAlpha = 0.28;
    ctx.filter = 'grayscale(100%)';
  }
  ctx.drawImage(img, Math.round(x), Math.round(y));
  ctx.restore();
}
