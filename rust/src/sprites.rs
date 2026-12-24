use crate::framebuffer::Framebuffer;
use crate::types::{ArmorPaletteId, BossVariant, Color};

fn base_color(ch: u8) -> Option<Color> {
    Some(match ch {
        b'k' => Color::hex(0x181425),
        b'w' => Color::hex(0xf4f0e8),
        b's' => Color::hex(0xcfd4e6),
        b'r' => Color::hex(0xd9483b),
        b'R' => Color::hex(0x9e2835),
        b'o' => Color::hex(0xf79617),
        b'y' => Color::hex(0xfee761),
        b'f' => Color::hex(0xf4cca1),
        b'a' => Color::hex(0xb8c0d8),
        b'A' => Color::hex(0x6c7a96),
        b'b' => Color::hex(0x3e2d34),
        b'e' => Color::hex(0x181425),
        b'g' => Color::hex(0x38b764),
        b'G' => Color::hex(0x257179),
        b'l' => Color::hex(0xa7f070),
        b'p' => Color::hex(0x7d4ca8),
        b'P' => Color::hex(0x462869),
        b'm' => Color::hex(0xd978c4),
        b'c' => Color::hex(0xe86a17),
        b'C' => Color::hex(0xa1391c),
        b'n' => Color::hex(0x4f3a36),
        b'q' => Color::hex(0xff5e3a),
        b'Q' => Color::hex(0xb8252b),
        b'h' => Color::hex(0xe43b44),
        b'H' => Color::hex(0xff99a1),
        b'd' => Color::hex(0x3acbe8),
        b'D' => Color::hex(0x1e78b5),
        b'u' => Color::hex(0xb8763e),
        b'U' => Color::hex(0x784421),
        b'v' => Color::hex(0xe0a96d),
        b'z' => Color::hex(0x5a6988),
        b'Z' => Color::hex(0x3a4466),
        b'x' => Color::hex(0xffca3a),
        b'X' => Color::hex(0xd48a1e),
        _ => return None,
    })
}

fn armor_override(armor: ArmorPaletteId, ch: u8) -> Option<Color> {
    match armor {
        ArmorPaletteId::Crimson => None,
        ArmorPaletteId::Azure => match ch {
            b'r' => Some(Color::hex(0x3478e6)),
            b'R' => Some(Color::hex(0x1e469e)),
            b'o' => Some(Color::hex(0x3acbe8)),
            b'y' => Some(Color::hex(0xa8f2ff)),
            b'a' => Some(Color::hex(0xd8e4f5)),
            b'A' => Some(Color::hex(0x7a8fad)),
            _ => None,
        },
        ArmorPaletteId::Emerald => match ch {
            b'r' => Some(Color::hex(0x2fa85b)),
            b'R' => Some(Color::hex(0x1b6b3e)),
            b'o' => Some(Color::hex(0x7ee072)),
            b'y' => Some(Color::hex(0xd9ff8f)),
            b'a' => Some(Color::hex(0xd4c39e)),
            b'A' => Some(Color::hex(0x827053)),
            _ => None,
        },
        ArmorPaletteId::Solar => match ch {
            b'r' => Some(Color::hex(0xe0523d)),
            b'R' => Some(Color::hex(0x9e2835)),
            b'o' => Some(Color::hex(0xff9f40)),
            b'y' => Some(Color::hex(0xfff6bd)),
            b'a' => Some(Color::hex(0xffca3a)),
            b'A' => Some(Color::hex(0xc47b1a)),
            _ => None,
        },
        ArmorPaletteId::Obsidian => match ch {
            b'r' => Some(Color::hex(0xff5e3a)),
            b'R' => Some(Color::hex(0xa8222a)),
            b'o' => Some(Color::hex(0xffca3a)),
            b'y' => Some(Color::hex(0xfff08a)),
            b'a' => Some(Color::hex(0x574f73)),
            b'A' => Some(Color::hex(0x2e2942)),
            _ => None,
        },
        ArmorPaletteId::Astral => match ch {
            b'r' => Some(Color::hex(0x8e6bff)),
            b'R' => Some(Color::hex(0x4b2fb8)),
            b'o' => Some(Color::hex(0x64e3ff)),
            b'y' => Some(Color::hex(0xfff6bd)),
            b'a' => Some(Color::hex(0xd8d0ff)),
            b'A' => Some(Color::hex(0x6c5ba6)),
            _ => None,
        },
    }
}

fn mini_boss_override(variant: BossVariant, ch: u8) -> Option<Color> {
    match variant {
        BossVariant::Meadow => match ch {
            b'z' => Some(Color::hex(0x4d8c78)),
            b'Z' => Some(Color::hex(0x266b43)),
            b's' => Some(Color::hex(0xa7f070)),
            b'x' => Some(Color::hex(0x7ee072)),
            b'y' => Some(Color::hex(0xfff6bd)),
            b'q' => Some(Color::hex(0xfee761)),
            b'o' => Some(Color::hex(0x784421)),
            _ => None,
        },
        BossVariant::Canyon => match ch {
            b'z' => Some(Color::hex(0xc46c50)),
            b'Z' => Some(Color::hex(0x823624)),
            b's' => Some(Color::hex(0xf7c56a)),
            b'x' => Some(Color::hex(0xff9f40)),
            b'y' => Some(Color::hex(0xfff6c4)),
            b'q' => Some(Color::hex(0xff5e3a)),
            b'o' => Some(Color::hex(0x521e18)),
            _ => None,
        },
        BossVariant::Spire => match ch {
            b'z' => Some(Color::hex(0x52628f)),
            b'Z' => Some(Color::hex(0x2b345c)),
            b's' => Some(Color::hex(0xa8f2ff)),
            b'x' => Some(Color::hex(0x64e3ff)),
            b'y' => Some(Color::hex(0xeef2ff)),
            b'q' => Some(Color::hex(0xd978c4)),
            b'o' => Some(Color::hex(0x1b2242)),
            _ => None,
        },
        _ => None,
    }
}

pub fn draw_matrix(
    fb: &mut Framebuffer,
    rows: &[&str],
    x: i32,
    y: i32,
    flip_x: bool,
    alpha: u8,
    armor: Option<ArmorPaletteId>,
    boss_override: Option<BossVariant>,
) {
    if rows.is_empty() || alpha == 0 {
        return;
    }
    let w = rows[0].len() as i32;
    for (ry, row) in rows.iter().enumerate() {
        for (rx, ch) in row.bytes().enumerate() {
            if ch == b'.' {
                continue;
            }
            let color = armor
                .and_then(|a| armor_override(a, ch))
                .or_else(|| boss_override.and_then(|b| mini_boss_override(b, ch)))
                .or_else(|| base_color(ch));
            if let Some(c) = color {
                let draw_x = if flip_x { w - 1 - rx as i32 } else { rx as i32 };
                fb.put_pixel_alpha(x + draw_x, y + ry as i32, c, alpha);
            }
        }
    }
}

pub fn draw_sprite(
    fb: &mut Framebuffer,
    name: &str,
    x: i32,
    y: i32,
    flip_x: bool,
    alpha: u8,
    armor: Option<ArmorPaletteId>,
) {
    let rows: &[&str] = match name {
        "hero_idle_0" => HERO_IDLE_0,
        "hero_idle_1" => HERO_IDLE_1,
        "hero_run_0" => HERO_RUN_0,
        "hero_run_1" => HERO_RUN_1,
        "hero_run_2" => HERO_RUN_2,
        "hero_jump" => HERO_JUMP,
        "hero_fall" => HERO_FALL,
        "hero_attack" => HERO_ATTACK,
        "slime_0" => SLIME_0,
        "slime_1" => SLIME_1,
        "bat_0" => BAT_0,
        "bat_1" => BAT_1,
        "beetle_0" => BEETLE_0,
        "beetle_1" => BEETLE_1,
        "wisp_0" => WISP_0,
        "wisp_1" => WISP_1,
        "coin_0" => COIN_0,
        "coin_1" => COIN_1,
        "coin_2" => COIN_2,
        "gem" => GEM,
        "heart" => HEART,
        "crate" => CRATE,
        "spring_idle" => SPRING_IDLE,
        "spring_up" => SPRING_UP,
        "shield_pickup" => SHIELD_PICKUP,
        "fireball_pickup" => FIREBALL_PICKUP,
        "relic" => RELIC,
        "fireball_0" => FIREBALL_0,
        "fireball_1" => FIREBALL_1,
        _ => return,
    };
    draw_matrix(fb, rows, x, y, flip_x, alpha, armor, None);
}

pub fn draw_matrix_solid(
    fb: &mut Framebuffer,
    rows: &[&str],
    x: i32,
    y: i32,
    flip_x: bool,
    color: Color,
    alpha: u8,
) {
    if rows.is_empty() || alpha == 0 {
        return;
    }
    let w = rows[0].len() as i32;
    for (ry, row) in rows.iter().enumerate() {
        for (rx, ch) in row.bytes().enumerate() {
            if ch == b'.' {
                continue;
            }
            let draw_x = if flip_x { w - 1 - rx as i32 } else { rx as i32 };
            fb.put_pixel_alpha(x + draw_x, y + ry as i32, color, alpha);
        }
    }
}

pub fn draw_sprite_flash(
    fb: &mut Framebuffer,
    name: &str,
    x: i32,
    y: i32,
    flip_x: bool,
    color: Color,
    alpha: u8,
) {
    let rows: &[&str] = match name {
        "slime_0" => SLIME_0,
        "slime_1" => SLIME_1,
        "bat_0" => BAT_0,
        "bat_1" => BAT_1,
        "beetle_0" => BEETLE_0,
        "beetle_1" => BEETLE_1,
        "wisp_0" => WISP_0,
        "wisp_1" => WISP_1,
        _ => return,
    };
    draw_matrix_solid(fb, rows, x, y, flip_x, color, alpha);
}

pub fn draw_boss_sprite(
    fb: &mut Framebuffer,
    variant: BossVariant,
    frame: usize,
    x: i32,
    y: i32,
    flip_x: bool,
) {
    match variant {
        BossVariant::Citadel => {
            draw_matrix(fb, if frame == 0 { BOSS_0 } else { BOSS_1 }, x, y, flip_x, 255, None, None);
        }
        BossVariant::Volcano => {
            draw_matrix(fb, if frame == 0 { WYRM_0 } else { WYRM_1 }, x, y, flip_x, 255, None, None);
        }
        BossVariant::Frost => {
            draw_matrix(fb, if frame == 0 { FROST_BOSS_0 } else { FROST_BOSS_1 }, x, y, flip_x, 255, None, None);
        }
        _ => {
            draw_matrix(
                fb,
                if frame == 0 { MINIBOSS_0 } else { MINIBOSS_1 },
                x,
                y,
                flip_x,
                255,
                None,
                Some(variant),
            );
        }
    }
}

pub fn draw_boss_sprite_flash(
    fb: &mut Framebuffer,
    variant: BossVariant,
    frame: usize,
    x: i32,
    y: i32,
    flip_x: bool,
    color: Color,
    alpha: u8,
) {
    let rows = match variant {
        BossVariant::Citadel => if frame == 0 { BOSS_0 } else { BOSS_1 },
        BossVariant::Volcano => if frame == 0 { WYRM_0 } else { WYRM_1 },
        BossVariant::Frost => if frame == 0 { FROST_BOSS_0 } else { FROST_BOSS_1 },
        _ => if frame == 0 { MINIBOSS_0 } else { MINIBOSS_1 },
    };
    draw_matrix_solid(fb, rows, x, y, flip_x, color, alpha);
}

const HERO_IDLE_0: &[&str] = &[
    ".....rrr......",
    "....rrRrr.....",
    "....rroor.....",
    "...kkkkkkk....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "...kaaaaak....",
    "..rRkoyokRr...",
    ".rrRkaaaakRr..",
    ".rrkAAaaAAk...",
    "..kAAk..kAAk..",
    "...kbk..kbk...",
    "...kbk..kbk...",
    "...kk....kk...",
    "..............",
];

const HERO_IDLE_1: &[&str] = &[
    "..............",
    ".....rrr......",
    "....rrRrr.....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "...kaaaaak....",
    "..rRkoyokRr...",
    ".rrRkaaaakRr..",
    ".rrkAAaaAAk...",
    "..kAAk..kAAk..",
    "...kbk..kbk...",
    "...kbk..kbk...",
    "...kk....kk...",
    "..............",
];

const HERO_RUN_0: &[&str] = &[
    ".....rrr......",
    "...rrrRrr.....",
    "...krroork....",
    "...kkaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "...kaaaaak....",
    ".rrRkoyokR....",
    "rrRRkaaaakR...",
    ".rrkAAaaAAk...",
    "...kAA..kAk...",
    "..kbk....kbk..",
    "..kk......kk..",
    "..............",
    "..............",
    "..............",
];

const HERO_RUN_1: &[&str] = &[
    ".....rrr......",
    "....rrRrr.....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "...kaaaaak....",
    "..rRkoyokRr...",
    ".rrRkaaaakRr..",
    "..rkAAaaAAk...",
    "...kAAkAAk....",
    "...kbkkbk.....",
    "....kkkk......",
    "..............",
    "..............",
    "..............",
];

const HERO_RUN_2: &[&str] = &[
    ".....rrr......",
    "....rrRrr.....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "...kaaaaak....",
    ".rrRkoyokR....",
    ".rrRkaaaakR...",
    "..rkAAaaAAk...",
    "..kAk..kAAk...",
    ".kbk....kbk...",
    ".kk......kk...",
    "..............",
    "..............",
    "..............",
];

const HERO_JUMP: &[&str] = &[
    ".....rrr......",
    "....rrRrr.....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "..rkaaaaakr...",
    ".rrRkoyokRr...",
    "rrRRkaaaakR...",
    ".r.kAAaaAAk...",
    "..kbk...kbk...",
    "..kk....kk....",
    "..............",
    "..............",
    "..............",
    "..............",
];

const HERO_FALL: &[&str] = &[
    "...rrr..rr....",
    "..rrrRrrRr....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    ".rrkaaaaakrr..",
    "rrRRkoyokRRr..",
    "..rkAAaaAAk...",
    "...kAA..kAk...",
    "...kbk..kbk...",
    "...kk....kk...",
    "..............",
    "..............",
    "..............",
    "..............",
];

const HERO_ATTACK: &[&str] = &[
    ".....rrr......",
    "....rrRrr.....",
    "...krroork....",
    "..kaaaawwak...",
    "..kAkeeeeAk...",
    "..kAffeffAk...",
    "..rkaaaaak....",
    ".rrRkoyokRww..",
    "rrRRkaaaakoyw.",
    ".rrkAAaaAAk...",
    "..kAAk..kAAk..",
    "..kbk....kbk..",
    "..kk......kk..",
    "..............",
    "..............",
    "..............",
];

const SLIME_0: &[&str] = &[
    "..............",
    "....kkkkkk....",
    "..kkllllllkk..",
    ".klgggggggglk.",
    ".kggwkggwkggk.",
    "kgggkkggkkgggk",
    "kggggggggggggk",
    "kGGGGggggGGGGk",
    ".kGGGGGGGGGGk.",
    "..kkkkkkkkkk..",
    "..............",
    "..............",
];

const SLIME_1: &[&str] = &[
    "..............",
    "..............",
    "...kkkkkkkk...",
    ".kkllllllllkk.",
    "klgggggggggglk",
    "kggwkggggwkggk",
    "kgggkkggkkgggk",
    "kGGGGggggGGGGk",
    ".kGGGGGGGGGGk.",
    "..kkkkkkkkkk..",
    "..............",
    "..............",
];

const BAT_0: &[&str] = &[
    "kk............kk",
    "kpk..kkkkkk..kpk",
    "kppkkpmmmmpkkppk",
    "kppkpmmmmmmpkppk",
    ".kpkpkwppwkpkwk.",
    "..kkppkppkppkk..",
    "...kkppppppkk...",
    ".....kPkPkP.....",
    "......k..k......",
    "................",
    "................",
    "................",
];

const BAT_1: &[&str] = &[
    "................",
    ".....kkkkkk.....",
    "....kpmmmmpk....",
    "...kpmmmmmmpk...",
    "..kppkwppwkpkk..",
    ".kPPkppkppkPPpk.",
    "kPPkkppppppkkPPk",
    "kPk..kPkPkP..kPk",
    "k.....k..k.....k",
    "................",
    "................",
    "................",
];

const BEETLE_0: &[&str] = &[
    "................",
    "....kkkkkkkk....",
    "..kkccccccCckk..",
    ".kccoyccccocCck.",
    "kcCCCCCCccCCCCck",
    "kCCnnnnnnnnnCCwk",
    "knnCCCCCCnnnnnkk",
    ".kkknnk..knnk...",
    "..kk..kk..kk..k.",
    "................",
    "................",
    "................",
];

const BEETLE_1: &[&str] = &[
    "................",
    "....kkkkkkkk....",
    "..kkccccccCckk..",
    ".kccoyccccocCck.",
    "kcCCCCCCccCCCCck",
    "kCCnnnnnnnnnCCwk",
    "knnCCCCCCnnnnnkk",
    "..knnk..knnk....",
    ".k..kk..kk..kk..",
    "................",
    "................",
    "................",
];

const WISP_0: &[&str] = &[
    ".....yy.....",
    "....yyoy....",
    "...yoqqoy...",
    "..yoqyyqoy..",
    ".yqQqqqqQqy.",
    ".yQqkwkwqQy.",
    "kQqQkkkkQqQk",
    "kQqqqooqqqQk",
    ".kQQooooQQk.",
    "..kQQQQQQk..",
    "...kQkkQk...",
    "....k..k....",
];

const WISP_1: &[&str] = &[
    "....yy......",
    "...yooy..y..",
    "..yoqqoyoy..",
    "..yoqyyqoy..",
    ".yqQqqqqQqy.",
    ".yQqkwkwqQy.",
    "kQqQkkkkQqQk",
    "kQqqqooqqqQk",
    ".kQQooooQQk.",
    "..kQQQQQQk..",
    "...kQkkQk...",
    ".....k..k...",
];

const BOSS_0: &[&str] = &[
    "......kk..kkkk..kk......",
    ".....kxxkkxxxxkkxxk.....",
    ".....kxyxxyyyyxxyxk.....",
    ".....kXXXXXXXXXXXXk.....",
    "....kkzzzzzzzzzzzzkk....",
    "...kzzsssssssssssszzk...",
    "..kzzszZZzzzzZZzszszzk..",
    "..kzZZZkkkzzzzkkkZZZzk..",
    "..kzZZkqqkzzzzkqqkZZzk..",
    "..kzZZZkkzzzzzzkkZZZzk..",
    "..kzzzzzzzzoozzzzzzzzk..",
    ".kZzzZZZZkkkkkkZZZZzzZk.",
    "kZZzzZzzZkoooookZzzZzzZk",
    "kZZzZzzzzZkkkkkZzzzzZzZk",
    "kZZzZzzZZZZZZZZZZzzZzZZk",
    "kZZkZzzZzzsssszzZzzZkZZk",
    "kZZkZzzZzzZZZZzzZzzZkZZk",
    ".kk.kZZZZZZZZZZZZZZk.kk.",
    "....kZZzzk....kzzZZk....",
    "....kZZZZk....kZZZZk....",
    "...kZZZZZk....kZZZZZk...",
    "...kZZZZZk....kZZZZZk...",
    "...kkkkkkk....kkkkkkk...",
    "........................",
];

const BOSS_1: &[&str] = &[
    "........................",
    "......kk..kkkk..kk......",
    ".....kxxkkxxxxkkxxk.....",
    ".....kxyxxyyyyxxyxk.....",
    ".....kXXXXXXXXXXXXk.....",
    "....kkzzzzzzzzzzzzkk....",
    "...kzzsssssssssssszzk...",
    "..kzzszZZzzzzZZzszszzk..",
    "..kzZZZkkkzzzzkkkZZZzk..",
    "..kzZZkqqkzzzzkqqkZZzk..",
    "..kzZZZkkzzzzzzkkZZZzk..",
    ".kZzzzzzzzzoozzzzzzzzZk.",
    "kZZzzZZZZkkkkkkZZZZzzZZk",
    "kZZzzZzzZkoooookZzzZzzZk",
    "kZZzZzzzzZkkkkkZzzzzZzZk",
    "kZZzZzzZZZZZZZZZZzzZzZZk",
    "kZZkZzzZzzsssszzZzzZkZZk",
    ".kk.kZZZZZZZZZZZZZZk.kk.",
    "....kZZzzk....kzzZZk....",
    "....kZZZZk....kZZZZk....",
    "...kZZZZZk....kZZZZZk...",
    "...kZZZZZk....kZZZZZk...",
    "...kkkkkkk....kkkkkkk...",
    "........................",
];

const WYRM_0: &[&str] = &[
    "...kk..............kk...",
    "..krrk....kkkk....krrk..",
    "..krRrk..kRRRRk..krRrk..",
    "...krrkkkrrrrrrkkkrrk...",
    "....kRRRRrrrrrrRRRRk....",
    "...kRrrkkyykrrkkyykRrk..",
    "..kRrrrkqqwkrrkqqwkrrRk.",
    "..kRrrrrkkrrrrrrkkrrrrk.",
    ".kkRrrrrrrrooooorrrrrRkk",
    "kRRrkRRRRkkkkkkkkRRRRkrk",
    "kRrrkRqqqkoooooookqqqkrk",
    "kRrkRqqyykqqqqqqqkyyqkRk",
    ".kk.kRqqokqyyyyyqkqqRkRk",
    "....kRrrrkqyyyyyqkrrrkk.",
    "...kRRrrrkqoooooqkrrrRk.",
    "..kRRrrrrkRRRRRRRkrrrrRk",
    "..kRkrrrrrRRRRRRRrrrrRk.",
    "..kk.kRRRRk.....kRRRRkk.",
    ".....kRRrrk.....krrRRk..",
    "....kRRrrrk.....krrrRRk.",
    "....kRRRRRk.....kRRRRRk.",
    "...kxxkxxk.......kxxkxxk",
    "...kkkkkkk.......kkkkkkk",
    "........................",
];

const WYRM_1: &[&str] = &[
    "........................",
    "...kk..............kk...",
    "..krrk....kkkk....krrk..",
    "..krRrk..kRRRRk..krRrk..",
    "...krrkkkrrrrrrkkkrrk...",
    "....kRRRRrrrrrrRRRRk....",
    "...kRrrkkyykrrkkyykRrk..",
    "..kRrrrkqqwkrrkqqwkrrRk.",
    "..kRrrrrkkrrrrrrkkrrrrk.",
    ".kkRrrrrrrrooooorrrrrRkk",
    "kRRrkRRRRkkkkkkkkRRRRkrk",
    "kRrrkRqqqkoooooookqqqkrk",
    "kRrkRqqyykqqqqqqqkyyqkRk",
    ".kk.kRqqokqyyyyyqkqqRkRk",
    "....kRrrrkqyyyyyqkrrrkk.",
    "...kRRrrrkqoooooqkrrrRk.",
    "..kRRrrrrkRRRRRRRkrrrrRk",
    "..kk.kRRRRk.....kRRRRkk.",
    ".....kRRrrk.....krrRRk..",
    "....kRRrrrk.....krrrRRk.",
    "....kRRRRRk.....kRRRRRk.",
    "...kxxkxxk.......kxxkxxk",
    "...kkkkkkk.......kkkkkkk",
    "........................",
];

const FROST_BOSS_0: &[&str] = &[
    ".....kk....kk....kk.....",
    "....kwwk..kddk..kwwk....",
    "....kdwk..kwwk..kwdk....",
    "....kDDkkkkddkkkkDDk....",
    "...kddddddddddddddddk...",
    "..kddwwwwwwwwwwwwwwddk..",
    "..kdDDkssDDDDDDsskDDdk..",
    "..kDDkkwwkDDDDkwwkkDDk..",
    "..kDDkdddkDDDDkdddkDDk..",
    "..kDDDkkkDDDDDDkkkDDDk..",
    ".kZDDddddsswwssddddDDZk.",
    "kZZDDDkkkDDDDDDkkkDDDZZk",
    "kZZzDDDDkwwddwwkDDDDzZZk",
    "kZZzDDdDDkddddkDDdDDzZZk",
    "kZZkZDDDDDkkkkDDDDDZkZZk",
    ".kk.kZDDDDssssDDDDZk.kk.",
    "....kZZDDDDDDDDDDZZk....",
    "....kZZddk....kddZZk....",
    "....kZZZZk....kZZZZk....",
    "...kZDDDDk....kDDDDZk...",
    "...kZDDDDk....kDDDDZk...",
    "...kwwwwwk....kwwwwwk...",
    "...kkkkkkk....kkkkkkk...",
    "........................",
];

const FROST_BOSS_1: &[&str] = &[
    "........................",
    ".....kk....kk....kk.....",
    "....kwwk..kddk..kwwk....",
    "....kdwk..kwwk..kwdk....",
    "....kDDkkkkddkkkkDDk....",
    "...kddddddddddddddddk...",
    "..kddwwwwwwwwwwwwwwddk..",
    "..kdDDkssDDDDDDsskDDdk..",
    "..kDDkkwwkDDDDkwwkkDDk..",
    "..kDDkdddkDDDDkdddkDDk..",
    ".kZDDddddsswwssddddDDZk.",
    "kZZDDDkkkDDDDDDkkkDDDZZk",
    "kZZzDDDDkwwddwwkDDDDzZZk",
    "kZZzDDdDDkddddkDDdDDzZZk",
    "kZZkZDDDDDkkkkDDDDDZkZZk",
    ".kk.kZDDDDssssDDDDZk.kk.",
    "....kZZDDDDDDDDDDZZk....",
    "....kZZddk....kddZZk....",
    "....kZZZZk....kZZZZk....",
    "...kZDDDDk....kDDDDZk...",
    "...kZDDDDk....kDDDDZk...",
    "...kwwwwwk....kwwwwwk...",
    "...kkkkkkk....kkkkkkk...",
    "........................",
];

const MINIBOSS_0: &[&str] = &[
    ".....kkkkkkkkkk.....",
    "....kxxxyyyyxxxk....",
    "...kzzzzzzzzzzzzk...",
    "..kzzsssssssssszzk..",
    "..kzZZkkzzzzkkZZzk..",
    ".kZZzkqqkzzkqqkzZZk.",
    ".kZZzzkkzzzzkkzzZZk.",
    ".kZzzzzzzoozzzzzzZk.",
    "kZZzZZZZkkkkZZZZzZZk",
    "kZZzZzzZkookZzzZzZZk",
    "kZZzZzzZZZZZZzzZzZZk",
    "kZZkZzzZssssZzzZkZZk",
    ".kk.kZZZZZZZZZZk.kk.",
    "....kZZzzkkzzZZk....",
    "....kZZZZkkZZZZk....",
    "...kZZZZk..kZZZZk...",
    "...kZZZZk..kZZZZk...",
    "...kkkkkk..kkkkkk...",
    "....................",
    "....................",
];

const MINIBOSS_1: &[&str] = &[
    "....................",
    ".....kkkkkkkkkk.....",
    "....kxxxyyyyxxxk....",
    "...kzzzzzzzzzzzzk...",
    "..kzzsssssssssszzk..",
    "..kzZZkkzzzzkkZZzk..",
    ".kZZzkqqkzzkqqkzZZk.",
    ".kZZzzkkzzzzkkzzZZk.",
    "kZZzzzzzzoozzzzzzZZk",
    "kZZzZZZZkkkkZZZZzZZk",
    "kZZzZzzZkookZzzZzZZk",
    "kZZzZzzZZZZZZzzZzZZk",
    ".kk.kZZZZZZZZZZk.kk.",
    "....kZZzzkkzzZZk....",
    "....kZZZZkkZZZZk....",
    "...kZZZZk..kZZZZk...",
    "...kZZZZk..kZZZZk...",
    "...kkkkkk..kkkkkk...",
    "....................",
    "....................",
];

const COIN_0: &[&str] = &[
    "..kkkk..",
    ".kyyyyk.",
    "kyyooyyk",
    "kyowoyyk",
    "kyowoyyk",
    "kyyooyyk",
    "kyyooyyk",
    ".koyyok.",
    "..kkkk..",
];

const COIN_1: &[&str] = &[
    "...kk...",
    "..kyyk..",
    ".kywwyk.",
    ".kyoyyk.",
    ".kyoyyk.",
    ".kyoyyk.",
    ".koyyok.",
    "..kook..",
    "...kk...",
];

const COIN_2: &[&str] = &[
    "...kk...",
    "...kyk..",
    "...kwk..",
    "...kok..",
    "...kok..",
    "...kok..",
    "...kok..",
    "...kok..",
    "...kk...",
];

const GEM: &[&str] = &[
    "...kkkk...",
    "..kdwwdk..",
    ".kdwddDDk.",
    "kdwwdddDDk",
    "kddddddDDk",
    "kDDDDDDDDk",
    ".kDDDDDDk.",
    "..kDDDDk..",
    "...kDDk...",
    "....kk....",
];

const HEART: &[&str] = &[
    ".kkk..kkk.",
    "kHHHkkhhhk",
    "kHwwhhhhhk",
    "kHhhhhhhhk",
    "khhhhhhhhk",
    ".khhhhhhk.",
    "..khhhhk..",
    "...khhk...",
    "....kk....",
    "..........",
];

const CRATE: &[&str] = &[
    "kkkkkkkkkkkkkkkk",
    "kuuvvvvvvvvvvuuk",
    "kuUUuuuuuuuuUUuk",
    "kuUuvvvvvvvvuUuk",
    "kuUuUUuuuuUUuUuk",
    "kuUuUuvvvvuUuUuk",
    "kuUuUuUUUUuUuUuk",
    "kuUuUuuUUuuUuUuk",
    "kuUuUuuUUuuUuUuk",
    "kuUuUuUUUUuUuUuk",
    "kuUuUuvvvvuUuUuk",
    "kuUuUUuuuuUUuUuk",
    "kuUuvvvvvvvvuUuk",
    "kuUUuuuuuuuuUUuk",
    "kUUUUUUUUUUUUUUk",
    "kkkkkkkkkkkkkkkk",
];

const SPRING_IDLE: &[&str] = &[
    "................",
    "................",
    "..kkkkkkkkkkkk..",
    ".krrRRRRRRRRrrk.",
    ".krrwrrrrrrwrrk.",
    "..kkkkkkkkkkkk..",
    "...ks......sk...",
    "....ks....sk....",
    "..kkkkkkkkkkkk..",
    ".kAAAAAAAAAAAAk.",
];

const SPRING_UP: &[&str] = &[
    "..kkkkkkkkkkkk..",
    ".krrRRRRRRRRrrk.",
    ".krrwrrrrrrwrrk.",
    "..kkkkkkkkkkkk..",
    "...ks......sk...",
    "....ks....sk....",
    "...ks......sk...",
    "....ks....sk....",
    "..kkkkkkkkkkkk..",
    ".kAAAAAAAAAAAAk.",
];

const SHIELD_PICKUP: &[&str] = &[
    "...kkkkkk...",
    "..kddddddk..",
    ".kdwwdDDddk.",
    "kdwddddDDddk",
    "kddddwwDDddk",
    "kdddwwwwDDdk",
    "kddddwwDDDdk",
    "kDddddDDDDdk",
    ".kDDDDDDDDk.",
    "..kDDDDDDk..",
    "...kDDDDk...",
    "....kkkk....",
];

const FIREBALL_PICKUP: &[&str] = &[
    ".....kk.....",
    "....kqqk....",
    "...kqyyqk...",
    "..kqqyyqqk..",
    ".kqoywwwyqk.",
    ".kqoywwwyqk.",
    "kQqoyyyyoqQk",
    "kQqqooooqqQk",
    ".kQQooooQQk.",
    "..kQQQQQQk..",
    "...kQkkQk...",
    "....kkkk....",
];

const RELIC: &[&str] = &[
    "...kkkkkk...",
    "..kxxxxxxk..",
    ".kxxyyyyxXk.",
    "kxxywyywyyXk",
    "kxxyyyyyyyXk",
    "kxXydwwdyXkk",
    "kxXyddddyXXk",
    ".kxXyyyyXXk.",
    "..kXXXXXXk..",
    "...kXXXXk...",
    "....kXXk....",
    ".....kk.....",
];

const FIREBALL_0: &[&str] = &[
    "..kkkk..",
    ".kqyyqk.",
    "kqywwyqk",
    "koywwyok",
    "kqoyyoqk",
    "kQQooQQk",
    ".kQQQQk.",
    "..kkkk..",
];

const FIREBALL_1: &[&str] = &[
    "..k..k..",
    ".kqyqyk.",
    "kqywwqyk",
    "koyyywok",
    "kQQoyQQk",
    ".kQooQk.",
    "..kQQk..",
    "...kk...",
];
