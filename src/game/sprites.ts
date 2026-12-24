// Hand-crafted pixel art sprite matrices cached to offscreen canvases.

import type { BossVariant } from './types';

export type ArmorPaletteId = 'crimson' | 'azure' | 'emerald' | 'solar' | 'obsidian' | 'astral';

export interface ArmorPaletteDef {
  id: ArmorPaletteId;
  name: string;
  capeName: string;
  unlockHint: string;
  shardCost: number;
  requiredBadgeId?: string;
  requiredBadgeCount?: number;
  swatch: [string, string, string]; // cloak, armor, trim
  overrides: Record<string, string>;
}

export const ARMOR_PALETTES: ArmorPaletteDef[] = [
  {
    id: 'crimson',
    name: 'Ember Knight',
    capeName: 'Crimson Mantle',
    unlockHint: 'Default armor',
    shardCost: 0,
    swatch: ['#d9483b', '#b8c0d8', '#fee761'],
    overrides: {},
  },
  {
    id: 'azure',
    name: 'Frost Warden',
    capeName: 'Glacier Cloak',
    unlockHint: '45 Shards, Coin Sweeper, or 2 badges',
    shardCost: 45,
    requiredBadgeId: 'coin_sweeper',
    requiredBadgeCount: 2,
    swatch: ['#3478e6', '#d8e4f5', '#64e3ff'],
    overrides: {
      r: '#3478e6',
      R: '#1e469e',
      o: '#3acbe8',
      y: '#a8f2ff',
      a: '#d8e4f5',
      A: '#7a8fad',
    },
  },
  {
    id: 'emerald',
    name: 'Sylvan Ranger',
    capeName: 'Moss Drape',
    unlockHint: '65 Shards, Iron Cloak, or 4 badges',
    shardCost: 65,
    requiredBadgeId: 'no_hit_stage',
    requiredBadgeCount: 4,
    swatch: ['#2fa85b', '#d4c39e', '#b5f576'],
    overrides: {
      r: '#2fa85b',
      R: '#1b6b3e',
      o: '#7ee072',
      y: '#d9ff8f',
      a: '#d4c39e',
      A: '#827053',
    },
  },
  {
    id: 'solar',
    name: 'Gilded Paladin',
    capeName: 'Sunflare Cape',
    unlockHint: '110 Shards, Crown Breaker, or 7 badges',
    shardCost: 110,
    requiredBadgeId: 'crown_slayer',
    requiredBadgeCount: 7,
    swatch: ['#e0523d', '#ffca3a', '#fff6bd'],
    overrides: {
      r: '#e0523d',
      R: '#9e2835',
      o: '#ff9f40',
      y: '#fff6bd',
      a: '#ffca3a',
      A: '#c47b1a',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian Reaper',
    capeName: 'Magma Shroud',
    unlockHint: '150 Shards, Untouchable, or 10 badges',
    shardCost: 150,
    requiredBadgeId: 'flawless_boss',
    requiredBadgeCount: 10,
    swatch: ['#ff5e3a', '#4a4361', '#fee761'],
    overrides: {
      r: '#ff5e3a',
      R: '#a8222a',
      o: '#ffca3a',
      y: '#fff08a',
      a: '#574f73',
      A: '#2e2942',
    },
  },
  {
    id: 'astral',
    name: 'Starlight Sovereign',
    capeName: 'Nebula Veil',
    unlockHint: '220 Shards, Grand Archivist, or 14 badges',
    shardCost: 220,
    requiredBadgeId: 'all_relics',
    requiredBadgeCount: 14,
    swatch: ['#8e6bff', '#d8d0ff', '#64e3ff'],
    overrides: {
      r: '#8e6bff',
      R: '#4b2fb8',
      o: '#64e3ff',
      y: '#fff6bd',
      a: '#d8d0ff',
      A: '#6c5ba6',
    },
  },
];

export function isArmorUnlocked(
  armor: ArmorPaletteDef,
  unlockedBadgeIds: Record<string, string>,
  purchasedSkins?: string[],
): boolean {
  if (!armor.requiredBadgeId && !armor.requiredBadgeCount && armor.shardCost <= 0) return true;
  if (purchasedSkins && purchasedSkins.includes(armor.id)) return true;
  if (armor.requiredBadgeId && unlockedBadgeIds[armor.requiredBadgeId]) return true;
  if (
    armor.requiredBadgeCount !== undefined &&
    Object.keys(unlockedBadgeIds).length >= armor.requiredBadgeCount
  ) {
    return true;
  }
  return false;
}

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
  // 24x24 Ember Wyrm Boss (Stage 5 Volcanic Finale)
  wyrm_0: [
    '...kk..............kk...',
    '..krrk....kkkk....krrk..',
    '..krRrk..kRRRRk..krRrk..',
    '...krrkkkrrrrrrkkkrrk...',
    '....kRRRRrrrrrrRRRRk....',
    '...kRrrkkyykrrkkyykRrk..',
    '..kRrrrkqqwkrrkqqwkrrRk.',
    '..kRrrrrkkrrrrrrkkrrrrk.',
    '.kkRrrrrrrrooooorrrrrRkk',
    'kRRrkRRRRkkkkkkkkRRRRkrk',
    'kRrrkRqqqkoooooookqqqkrk',
    'kRrkRqqyykqqqqqqqkyyqkRk',
    '.kk.kRqqokqyyyyyqkqqRkRk',
    '....kRrrrkqyyyyyqkrrrkk.',
    '...kRRrrrkqoooooqkrrrRk.',
    '..kRRrrrrkRRRRRRRkrrrrRk',
    '..kRkrrrrrRRRRRRRrrrrRk.',
    '..kk.kRRRRk.....kRRRRkk.',
    '.....kRRrrk.....krrRRk..',
    '....kRRrrrk.....krrrRRk.',
    '....kRRRRRk.....kRRRRRk.',
    '...kxxkxxk.......kxxkxxk',
    '...kkkkkkk.......kkkkkkk',
    '........................',
  ],
  wyrm_1: [
    '........................',
    '...kk..............kk...',
    '..krrk....kkkk....krrk..',
    '..krRrk..kRRRRk..krRrk..',
    '...krrkkkrrrrrrkkkrrk...',
    '....kRRRRrrrrrrRRRRk....',
    '...kRrrkkyykrrkkyykRrk..',
    '..kRrrrkqqwkrrkqqwkrrRk.',
    '..kRrrrrkkrrrrrrkkrrrrk.',
    '.kkRrrrrrrrooooorrrrrRkk',
    'kRRrkRRRRkkkkkkkkRRRRkrk',
    'kRrrkRqqqkoooooookqqqkrk',
    'kRrkRqqyykqqqqqqqkyyqkRk',
    '.kk.kRqqokqyyyyyqkqqRkRk',
    '....kRrrrkqyyyyyqkrrrkk.',
    '...kRRrrrkqoooooqkrrrRk.',
    '..kRRrrrrkRRRRRRRkrrrrRk',
    '..kk.kRRRRk.....kRRRRkk.',
    '.....kRRrrk.....krrRRk..',
    '....kRRrrrk.....krrrRRk.',
    '....kRRRRRk.....kRRRRRk.',
    '...kxxkxxk.......kxxkxxk',
    '...kkkkkkk.......kkkkkkk',
    '........................',
  ],
  // 24x24 Frost Sovereign Boss (Stage 6 Glacial Finale)
  frost_boss_0: [
    '.....kk....kk....kk.....',
    '....kwwk..kddk..kwwk....',
    '....kdwk..kwwk..kwdk....',
    '....kDDkkkkddkkkkDDk....',
    '...kddddddddddddddddk...',
    '..kddwwwwwwwwwwwwwwddk..',
    '..kdDDkssDDDDDDsskDDdk..',
    '..kDDkkwwkDDDDkwwkkDDk..',
    '..kDDkdddkDDDDkdddkDDk..',
    '..kDDDkkkDDDDDDkkkDDDk..',
    '.kZDDddddsswwssddddDDZk.',
    'kZZDDDkkkDDDDDDkkkDDDZZk',
    'kZZzDDDDkwwddwwkDDDDzZZk',
    'kZZzDDdDDkddddkDDdDDzZZk',
    'kZZkZDDDDDkkkkDDDDDZkZZk',
    '.kk.kZDDDDssssDDDDZk.kk.',
    '....kZZDDDDDDDDDDZZk....',
    '....kZZddk....kddZZk....',
    '....kZZZZk....kZZZZk....',
    '...kZDDDDk....kDDDDZk...',
    '...kZDDDDk....kDDDDZk...',
    '...kwwwwwk....kwwwwwk...',
    '...kkkkkkk....kkkkkkk...',
    '........................',
  ],
  frost_boss_1: [
    '........................',
    '.....kk....kk....kk.....',
    '....kwwk..kddk..kwwk....',
    '....kdwk..kwwk..kwdk....',
    '....kDDkkkkddkkkkDDk....',
    '...kddddddddddddddddk...',
    '..kddwwwwwwwwwwwwwwddk..',
    '..kdDDkssDDDDDDsskDDdk..',
    '..kDDkkwwkDDDDkwwkkDDk..',
    '..kDDkdddkDDDDkdddkDDk..',
    '.kZDDddddsswwssddddDDZk.',
    'kZZDDDkkkDDDDDDkkkDDDZZk',
    'kZZzDDDDkwwddwwkDDDDzZZk',
    'kZZzDDdDDkddddkDDdDDzZZk',
    'kZZkZDDDDDkkkkDDDDDZkZZk',
    '.kk.kZDDDDssssDDDDZk.kk.',
    '....kZZDDDDDDDDDDZZk....',
    '....kZZddk....kddZZk....',
    '....kZZZZk....kZZZZk....',
    '...kZDDDDk....kDDDDZk...',
    '...kZDDDDk....kDDDDZk...',
    '...kwwwwwk....kwwwwwk...',
    '...kkkkkkk....kkkkkkk...',
    '........................',
  ],
  // 20x20 Guardian Mini-Boss (Moss Titan / Canyon Brute / Astral Sentinel)
  miniboss_0: [
    '.....kkkkkkkkkk.....',
    '....kxxxyyyyxxxk....',
    '...kzzzzzzzzzzzzk...',
    '..kzzsssssssssszzk..',
    '..kzZZkkzzzzkkZZzk..',
    '.kZZzkqqkzzkqqkzZZk.',
    '.kZZzzkkzzzzkkzzZZk.',
    '.kZzzzzzzoozzzzzzZk.',
    'kZZzZZZZkkkkZZZZzZZk',
    'kZZzZzzZkookZzzZzZZk',
    'kZZzZzzZZZZZZzzZzZZk',
    'kZZkZzzZssssZzzZkZZk',
    '.kk.kZZZZZZZZZZk.kk.',
    '....kZZzzkkzzZZk....',
    '....kZZZZkkZZZZk....',
    '...kZZZZk..kZZZZk...',
    '...kZZZZk..kZZZZk...',
    '...kkkkkk..kkkkkk...',
    '....................',
    '....................',
  ],
  miniboss_1: [
    '....................',
    '.....kkkkkkkkkk.....',
    '....kxxxyyyyxxxk....',
    '...kzzzzzzzzzzzzk...',
    '..kzzsssssssssszzk..',
    '..kzZZkkzzzzkkZZzk..',
    '.kZZzkqqkzzkqqkzZZk.',
    '.kZZzzkkzzzzkkzzZZk.',
    'kZZzzzzzzoozzzzzzZZk',
    'kZZzZZZZkkkkZZZZzZZk',
    'kZZzZzzZkookZzzZzZZk',
    'kZZzZzzZZZZZZzzZzZZk',
    '.kk.kZZZZZZZZZZk.kk.',
    '....kZZzzkkzzZZk....',
    '....kZZZZkkZZZZk....',
    '...kZZZZk..kZZZZk...',
    '...kZZZZk..kZZZZk...',
    '...kkkkkk..kkkkkk...',
    '....................',
    '....................',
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
  // 12x12 Aegis Shield Power-Up
  shield_pickup: [
    '...kkkkkk...',
    '..kddddddk..',
    '.kdwwdDDddk.',
    'kdwddddDDddk',
    'kddddwwDDddk',
    'kdddwwwwDDdk',
    'kddddwwDDDdk',
    'kDddddDDDDdk',
    '.kDDDDDDDDk.',
    '..kDDDDDDk..',
    '...kDDDDk...',
    '....kkkk....',
  ],
  // 12x12 Ember Fireball Power-Up
  fireball_pickup: [
    '.....kk.....',
    '....kqqk....',
    '...kqyyqk...',
    '..kqqyyqqk..',
    '.kqoywwwyqk.',
    '.kqoywwwyqk.',
    'kQqoyyyyoqQk',
    'kQqqooooqqQk',
    '.kQQooooQQk.',
    '..kQQQQQQk..',
    '...kQkkQk...',
    '....kkkk....',
  ],
  // 12x12 Hidden Relic (Sun/Star Medallion)
  relic: [
    '...kkkkkk...',
    '..kxxxxxxk..',
    '.kxxyyyyxXk.',
    'kxxywyywyyXk',
    'kxxyyyyyyyXk',
    'kxXydwwdyXkk',
    'kxXyddddyXXk',
    '.kxXyyyyXXk.',
    '..kXXXXXXk..',
    '...kXXXXk...',
    '....kXXk....',
    '.....kk.....',
  ],
  // 8x8 Spinning Fireball Projectile
  fireball_0: [
    '..kkkk..',
    '.kqyyqk.',
    'kqywwyqk',
    'koywwyok',
    'kqoyyoqk',
    'kQQooQQk',
    '.kQQQQk.',
    '..kkkk..',
  ],
  fireball_1: [
    '..k..k..',
    '.kqyqyk.',
    'kqywwqyk',
    'koyyywok',
    'kQQoyQQk',
    '.kQooQk.',
    '..kQQk..',
    '...kk...',
  ],
};

const cache = new Map<string, HTMLCanvasElement>();

function bakeSprite(name: string, flipX = false, paletteOverrides?: Record<string, string>, cacheSuffix = ''): HTMLCanvasElement {
  const key = `${name}:${flipX ? '1' : '0'}:${cacheSuffix}`;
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
      const color = paletteOverrides?.[ch] ?? PALETTE[ch];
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
  armorId?: ArmorPaletteId,
): void {
  let overrides: Record<string, string> | undefined;
  let suffix = '';
  if (armorId && armorId !== 'crimson') {
    const armor = ARMOR_PALETTES.find((p) => p.id === armorId);
    if (armor) {
      overrides = armor.overrides;
      suffix = armorId;
    }
  }
  const img = bakeSprite(name, flipX, overrides, suffix);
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

const MINI_BOSS_PALETTES: Record<Exclude<BossVariant, 'citadel' | 'volcano' | 'frost'>, Record<string, string>> = {
  meadow: {
    z: '#4d8c78',
    Z: '#266b43',
    s: '#a7f070',
    x: '#7ee072',
    y: '#fff6bd',
    q: '#fee761',
    o: '#784421',
  },
  canyon: {
    z: '#c46c50',
    Z: '#823624',
    s: '#f7c56a',
    x: '#ff9f40',
    y: '#fff6c4',
    q: '#ff5e3a',
    o: '#521e18',
  },
  spire: {
    z: '#52628f',
    Z: '#2b345c',
    s: '#a8f2ff',
    x: '#64e3ff',
    y: '#eef2ff',
    q: '#d978c4',
    o: '#1b2242',
  },
};

export function drawBossSprite(
  ctx: CanvasRenderingContext2D,
  variant: BossVariant,
  frame: number,
  x: number,
  y: number,
  flipX: boolean,
): void {
  if (variant === 'citadel') {
    drawSprite(ctx, `boss_${frame}`, x, y, flipX);
    return;
  }
  if (variant === 'volcano') {
    drawSprite(ctx, `wyrm_${frame}`, x, y, flipX);
    return;
  }
  if (variant === 'frost') {
    drawSprite(ctx, `frost_boss_${frame}`, x, y, flipX);
    return;
  }
  const img = bakeSprite(`miniboss_${frame}`, flipX, MINI_BOSS_PALETTES[variant], `mb_${variant}`);
  ctx.drawImage(img, Math.round(x), Math.round(y));
}

export function getHeroPreviewDataUrl(armorId: ArmorPaletteId): string {
  const armor = ARMOR_PALETTES.find((p) => p.id === armorId) ?? ARMOR_PALETTES[0];
  const img = bakeSprite('hero_idle_0', false, armor.overrides, armor.id);
  return img.toDataURL();
}

export function getEnemyPreviewDataUrl(kind: 'slime' | 'bat' | 'beetle' | 'wisp'): string {
  const img = bakeSprite(`${kind}_0`, false);
  return img.toDataURL();
}

export function getBossPreviewDataUrl(variant: BossVariant): string {
  if (variant === 'citadel') return bakeSprite('boss_0', false).toDataURL();
  if (variant === 'volcano') return bakeSprite('wyrm_0', false).toDataURL();
  if (variant === 'frost') return bakeSprite('frost_boss_0', false).toDataURL();
  return bakeSprite('miniboss_0', false, MINI_BOSS_PALETTES[variant], `mb_${variant}`).toDataURL();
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
