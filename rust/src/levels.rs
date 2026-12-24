use crate::types::{Color, LevelDef, LevelTheme, MovingPlatformDef, WeatherKind};

pub const CAMPAIGN_COUNT: usize = 6;
pub const BOSS_RUSH_COUNT: usize = 6;

fn grid_from_strs(rows: &[&str]) -> Vec<Vec<u8>> {
    rows.iter().map(|r| r.as_bytes().to_vec()).collect()
}

pub fn theme(index: usize) -> LevelTheme {
    match index % 6 {
        0 => LevelTheme {
            id: "meadow",
            sky_top: Color::hex(0x3e89c9),
            sky_mid: Color::hex(0x76c4e8),
            sky_bottom: Color::hex(0xd8f1fa),
            sun_color: Color::hex(0xfff5b8),
            sun_glow: Color::hex(0xffe07a),
            mountain_far: Color::hex(0x70a9b8),
            mountain_near: Color::hex(0x4d8c78),
            cloud_color: Color::hex(0xf7fbff),
            cloud_shadow: Color::hex(0xc7dff0),
            top_tile_main: Color::hex(0x3ca35a),
            top_tile_hi: Color::hex(0x7ee072),
            top_tile_dark: Color::hex(0x266b43),
            fill_main: Color::hex(0xa66d42),
            fill_alt: Color::hex(0x8c5733),
            fill_dark: Color::hex(0x593622),
            bridge_main: Color::hex(0xd49a57),
            bridge_dark: Color::hex(0x875529),
            has_stars: false,
            star_color: Color::hex(0xffffff),
            weather: WeatherKind::Pollen,
            music_index: 0,
        },
        1 => LevelTheme {
            id: "canyon",
            sky_top: Color::hex(0xd46341),
            sky_mid: Color::hex(0xf29f4b),
            sky_bottom: Color::hex(0xffe3a3),
            sun_color: Color::hex(0xfff6c4),
            sun_glow: Color::hex(0xffd166),
            mountain_far: Color::hex(0xc46c50),
            mountain_near: Color::hex(0x8f4637),
            cloud_color: Color::hex(0xffecc7),
            cloud_shadow: Color::hex(0xe6b17e),
            top_tile_main: Color::hex(0xd98a3c),
            top_tile_hi: Color::hex(0xf7c56a),
            top_tile_dark: Color::hex(0x9e5423),
            fill_main: Color::hex(0x9e472f),
            fill_alt: Color::hex(0x823624),
            fill_dark: Color::hex(0x521e18),
            bridge_main: Color::hex(0xe0a96d),
            bridge_dark: Color::hex(0x874c24),
            has_stars: false,
            star_color: Color::hex(0xfff6c4),
            weather: WeatherKind::Dust,
            music_index: 1,
        },
        2 => LevelTheme {
            id: "spire",
            sky_top: Color::hex(0x161b38),
            sky_mid: Color::hex(0x262f5c),
            sky_bottom: Color::hex(0x43508a),
            sun_color: Color::hex(0xe8efff),
            sun_glow: Color::hex(0x9cb5ff),
            mountain_far: Color::hex(0x273159),
            mountain_near: Color::hex(0x1b2242),
            cloud_color: Color::hex(0x3f4b7a),
            cloud_shadow: Color::hex(0x2b345c),
            top_tile_main: Color::hex(0x52628f),
            top_tile_hi: Color::hex(0x8a9fd1),
            top_tile_dark: Color::hex(0x303b5e),
            fill_main: Color::hex(0x383e5e),
            fill_alt: Color::hex(0x2a2f4a),
            fill_dark: Color::hex(0x1b1f33),
            bridge_main: Color::hex(0x7d8ab5),
            bridge_dark: Color::hex(0x414c70),
            has_stars: true,
            star_color: Color::hex(0xeef2ff),
            weather: WeatherKind::SnowSquall,
            music_index: 2,
        },
        3 => LevelTheme {
            id: "citadel",
            sky_top: Color::hex(0x26142e),
            sky_mid: Color::hex(0x592338),
            sky_bottom: Color::hex(0xa63f38),
            sun_color: Color::hex(0xffbe6b),
            sun_glow: Color::hex(0xff6e4a),
            mountain_far: Color::hex(0x471e30),
            mountain_near: Color::hex(0x2e1421),
            cloud_color: Color::hex(0x7a303c),
            cloud_shadow: Color::hex(0x4d1c29),
            top_tile_main: Color::hex(0x6e5c6b),
            top_tile_hi: Color::hex(0xa693a1),
            top_tile_dark: Color::hex(0x423542),
            fill_main: Color::hex(0x473642),
            fill_alt: Color::hex(0x362733),
            fill_dark: Color::hex(0x21161f),
            bridge_main: Color::hex(0xb87646),
            bridge_dark: Color::hex(0x6b3e22),
            has_stars: true,
            star_color: Color::hex(0xffd9b3),
            weather: WeatherKind::Rain,
            music_index: 3,
        },
        4 => LevelTheme {
            id: "volcano",
            sky_top: Color::hex(0x1f0b14),
            sky_mid: Color::hex(0x4f161d),
            sky_bottom: Color::hex(0xa8321e),
            sun_color: Color::hex(0xff9f40),
            sun_glow: Color::hex(0xff4f2b),
            mountain_far: Color::hex(0x3d141c),
            mountain_near: Color::hex(0x260b12),
            cloud_color: Color::hex(0x6b2226),
            cloud_shadow: Color::hex(0x3b1118),
            top_tile_main: Color::hex(0x52404a),
            top_tile_hi: Color::hex(0xff6e4a),
            top_tile_dark: Color::hex(0x2e2129),
            fill_main: Color::hex(0x382933),
            fill_alt: Color::hex(0x2b1e26),
            fill_dark: Color::hex(0x181017),
            bridge_main: Color::hex(0xd96b38),
            bridge_dark: Color::hex(0x782d1a),
            has_stars: true,
            star_color: Color::hex(0xffb878),
            weather: WeatherKind::AshEmbers,
            music_index: 4,
        },
        _ => LevelTheme {
            id: "frost",
            sky_top: Color::hex(0x142642),
            sky_mid: Color::hex(0x274f78),
            sky_bottom: Color::hex(0x91c6e8),
            sun_color: Color::hex(0xe8f9ff),
            sun_glow: Color::hex(0x7ce8ff),
            mountain_far: Color::hex(0x456b96),
            mountain_near: Color::hex(0x2c486e),
            cloud_color: Color::hex(0xe8f6ff),
            cloud_shadow: Color::hex(0xa5cbe6),
            top_tile_main: Color::hex(0x64e3ff),
            top_tile_hi: Color::hex(0xd6faff),
            top_tile_dark: Color::hex(0x2c7da0),
            fill_main: Color::hex(0x3d5978),
            fill_alt: Color::hex(0x2a3f59),
            fill_dark: Color::hex(0x182436),
            bridge_main: Color::hex(0x8ad6f5),
            bridge_dark: Color::hex(0x40759c),
            has_stars: true,
            star_color: Color::hex(0xd6faff),
            weather: WeatherKind::SnowSquall,
            music_index: 7,
        },
    }
}

pub fn campaign_level(index: usize) -> LevelDef {
    match index.min(CAMPAIGN_COUNT - 1) {
        0 => LevelDef {
            name: "Meadow Ruins".to_string(),
            par_time: 48.0,
            theme: theme(0),
            grid: grid_from_strs(&[
                "................................................................................",
                "................................................................................",
                "................................................................#####...........",
                ".............................F..................................D.R.=...........",
                "..........................o..o..o...............................BBBBBBB.........",
                "...........o.o.o..........BBBBBBB............o.g.o..............................",
                "..........BBBBBBB........................o..#######........o.o..A...............",
                "......................C..o.o.o...o......###.........C.....#####...g....M....G...",
                "....P....o.o.o..e...###..#####..####........K...r..###..........###############.",
                "######..#######.###..==...===...===...####.###.###.===....####..===============.",
                "======..=======.===..==...===...===...====.===.===.===....====..===============.",
                "======..=======.===..==...===...===...====.===.===.===....====..===============.",
            ]),
            moving_platforms: vec![MovingPlatformDef {
                tx: 54,
                ty: 8,
                end_tx: 57,
                end_ty: 7,
                width_tiles: 2,
                speed: 0.72,
            }],
        },
        1 => LevelDef {
            name: "Amber Canyon".to_string(),
            par_time: 55.0,
            theme: theme(1),
            grid: grid_from_strs(&[
                "................................................................................",
                "................................................................................",
                ".......................................g.............#######....................",
                "........................F...o.o.o.....###............D..R..D....................",
                "..............o..o.o.......BBBBBBB...................BBBBBBB........o.g.o.......",
                ".............#######..b.......................b..A.................#######......",
                ".......o.o...............C...........S...o.o.###..C....o..o.....................",
                "...P..#####..C..r..###..###...^.^...###..###.===.###..#####...r...C....M...G....",
                "#####..===..#####..===..===..#####..===..===.===..K...====...###.#############..",
                "=====..===..=====..===..===..=====..===..===.===.###..====...===.=============..",
                "=====..===..=====..===..===..=====..===..===.===.===..====...===.=============..",
                "=====..===..=====..===..===..=====..===..===.===.===..====...===.=============..",
            ]),
            moving_platforms: vec![MovingPlatformDef {
                tx: 22,
                ty: 6,
                end_tx: 25,
                end_ty: 5,
                width_tiles: 2,
                speed: 0.7,
            }],
        },
        2 => LevelDef {
            name: "Starlight Spire".to_string(),
            par_time: 62.0,
            theme: theme(2),
            grid: grid_from_strs(&[
                "................................................................................",
                "................................................................................",
                "......................F........................g...........#######..............",
                "....................o.g.o.....................###..........D..R..=..............",
                "...........o..o....#######....w..o..o.....................#######......T........",
                "..........######..............######...b...o.o..C..T...................M....G...",
                "....T..o.........C..T...S..........A.......###.###...###....w..o..############..",
                "..P..###..e..^..###.###.##..^..###...K.###.===.===...===...#######============..",
                "####..==..####..===.===.==.###.===..######.===.===...===...===================..",
                "====..==..====..===.===.==.===.===..======.===.===...===...===================..",
                "====..==..====..===.===.==.===.===..======.===.===...===...===================..",
                "====..==..====..===.===.==.===.===..======.===.===...===...===================..",
            ]),
            moving_platforms: vec![
                MovingPlatformDef {
                    tx: 49,
                    ty: 7,
                    end_tx: 52,
                    end_ty: 6,
                    width_tiles: 2,
                    speed: 0.72,
                },
                MovingPlatformDef {
                    tx: 55,
                    ty: 7,
                    end_tx: 58,
                    end_ty: 7,
                    width_tiles: 2,
                    speed: 0.85,
                },
            ],
        },
        3 => LevelDef {
            name: "Citadel Keep".to_string(),
            par_time: 70.0,
            theme: theme(3),
            grid: grid_from_strs(&[
                "................................................................",
                "................................................................",
                "................................................................",
                "...............######...........................................",
                "...............D..R.=.........................A.................",
                "..............BBBBBBB........F......T.......BVVB...BVVB......T..",
                ".....o..o..................T...o.o..L...o.o..............g...#..",
                "..P..####..r..C..^..h..K..###..###..=...###..S...X...S..###..G..",
                "####..==..####.###.###.##.###..===..=...===.#############==.###.",
                "====..==..====.===.===.==.===..===..=...===.===============.===.",
                "====..==..====.===.===.==.===..===..=...===.===============.===.",
                "====..==..====.===.===.==.===..===..=...===.===============.===.",
            ]),
            moving_platforms: vec![],
        },
        4 => LevelDef {
            name: "Obsidian Caldera".to_string(),
            par_time: 76.0,
            theme: theme(4),
            grid: grid_from_strs(&[
                "................................................................................",
                "................................................................................",
                "..............................#######...........................................",
                "..............................D..R..=...........................................",
                ".......................F......BBBBBBB....g...A..................................",
                "................VVV...BBB...............w...BBB..............BBBB....BBBB.......",
                "......oo..o.o............................o............T.....T.............T.....",
                "..P........r.....^^^..C...L.S......K..........r..L....h....S.......X......S..G..",
                "######VV#####..######.########..#####....#########.VV.#.VV.###################..",
                "======..=====..======.========..=====....=========.==.=.==.===================..",
                "======..=====..======.========..=====....=========.==.=.==.===================..",
                "======..=====..======.========..=====....=========.==.=.==.===================..",
            ]),
            moving_platforms: vec![MovingPlatformDef {
                tx: 37,
                ty: 8,
                end_tx: 39,
                end_ty: 7,
                width_tiles: 2,
                speed: 0.78,
            }],
        },
        _ => LevelDef {
            name: "Frostpeak Keep".to_string(),
            par_time: 80.0,
            theme: theme(5),
            grid: grid_from_strs(&[
                "................................................................................",
                "................................................................................",
                ".....................................#######....................................",
                ".....................................D..R..=....................................",
                ".......................g...........BBBBBBBBB...........A........................",
                "...............VVV..F.###...b..BBBB...............o.o..BBBB......BBBB...........",
                "......o.o..w................o........T...............T..............T...........",
                "..P.........r....^..C...S...K....L..r..h............S........X..........S...G...",
                "######VV#####..########.#####..##########........#############################..",
                "======..=====..========.=====..==========........=============================..",
                "======..=====..========.=====..==========........=============================..",
                "======..=====..========.=====..==========........=============================..",
            ]),
            moving_platforms: vec![MovingPlatformDef {
                tx: 42,
                ty: 8,
                end_tx: 46,
                end_ty: 7,
                width_tiles: 2,
                speed: 0.78,
            }],
        },
    }
}

pub fn boss_rush_level(round: usize) -> LevelDef {
    match round.min(BOSS_RUSH_COUNT - 1) {
        0 => LevelDef {
            name: "Moss Titan".to_string(),
            par_time: 25.0,
            theme: theme(0),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                ".......BBBB..BBBB.......",
                ".....F............A.....",
                "........................",
                "..P........M.........G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
        1 => LevelDef {
            name: "Canyon Brute".to_string(),
            par_time: 28.0,
            theme: theme(1),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                ".....BBBB......BBBB.....",
                ".....h............A.....",
                "........................",
                "..P...S....M.....S...G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
        2 => LevelDef {
            name: "Astral Sentinel".to_string(),
            par_time: 32.0,
            theme: theme(2),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                "....BBBB..BBBB..BBBB....",
                "....F.......h......A....",
                "..T..................T..",
                "..P........M.........G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
        3 => LevelDef {
            name: "Crown Golem".to_string(),
            par_time: 36.0,
            theme: theme(3),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                "....BBBB........BBBB....",
                "....h..............F....",
                "..T..................T..",
                "..P...S....X.....S...G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
        4 => LevelDef {
            name: "Ember Wyrm".to_string(),
            par_time: 42.0,
            theme: theme(4),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                "....BVVB........BVVB....",
                "....A..............h....",
                "..T..................T..",
                "..P...S....X.....S...G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
        _ => LevelDef {
            name: "Apex Frost Sovereign".to_string(),
            par_time: 40.0,
            theme: theme(5),
            grid: grid_from_strs(&[
                "........................",
                "........................",
                "........................",
                "........................",
                "....BBBB........BBBB....",
                "....F..............h....",
                "..T..................T..",
                "..P...S....X.....S...G..",
                "########################",
                "========================",
                "========================",
                "========================",
            ]),
            moving_platforms: vec![],
        },
    }
}

pub fn generate_endless_floor(floor: u32) -> LevelDef {
    let theme_idx = ((floor.saturating_sub(1)) as usize) % 6;
    let th = theme(theme_idx);
    let is_boss_floor = floor % 5 == 0;
    let cols: usize = if is_boss_floor { 26 } else { 44 };

    let mut seed: u32 = floor.wrapping_mul(7919).wrapping_add(137);
    let mut rand = || -> f32 {
        seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        (seed as f32) / 4_294_967_296.0
    };

    let mut rows = vec![vec![b'.'; cols]; 12];

    if is_boss_floor {
        for x in 0..cols {
            rows[8][x] = b'#';
            rows[9][x] = b'=';
            rows[10][x] = b'=';
            rows[11][x] = b'=';
        }
        for x in 5..=9 {
            rows[5][x] = b'B';
        }
        for x in (cols - 10)..=(cols - 6) {
            rows[5][x] = b'B';
        }
        rows[7][2] = b'P';
        rows[7][5] = b'S';
        rows[7][cols - 6] = b'S';
        rows[4][7] = if floor % 2 == 0 { b'A' } else { b'F' };
        rows[4][cols - 8] = b'h';
        rows[7][13] = if th.id == "volcano" || th.id == "citadel" || th.id == "frost" {
            b'X'
        } else {
            b'M'
        };
        rows[7][cols - 3] = b'G';
        rows[6][2] = b'T';
        rows[6][cols - 3] = b'T';
    } else {
        for x in 0..6 {
            rows[8][x] = b'#';
            rows[9][x] = b'=';
            rows[10][x] = b'=';
            rows[11][x] = b'=';
        }
        for x in (cols - 6)..cols {
            rows[8][x] = b'#';
            rows[9][x] = b'=';
            rows[10][x] = b'=';
            rows[11][x] = b'=';
        }
        rows[7][2] = b'P';
        rows[7][cols - 3] = b'G';

        let mut cursor = 6usize;
        while cursor < cols - 7 {
            let gap = if rand() < 0.42 { 2 } else { 1 };
            cursor += gap;
            if cursor >= cols - 7 {
                break;
            }
            let seg_len = (cols - 7 - cursor).min(3 + (rand() * 4.0) as usize);
            let height = if rand() < 0.35 { 7usize } else { 8usize };

            for sx in cursor..(cursor + seg_len) {
                rows[height][sx] = b'#';
                for r in (height + 1)..12 {
                    rows[r][sx] = b'=';
                }
            }
            let mut sx = cursor;
            while sx < cursor + seg_len {
                if rand() < 0.75 {
                    rows[height - 1][sx] = b'o';
                }
                sx += 2;
            }
            if seg_len >= 3 && rand() < 0.65 {
                let b_row = height - 3;
                for bx in cursor..(cursor + seg_len - 1) {
                    rows[b_row][bx] = b'B';
                    if rand() < 0.55 {
                        rows[b_row - 1][bx] = b'o';
                    }
                }
                if rand() < 0.28 {
                    rows[b_row - 1][cursor + 1] = if rand() < 0.5 { b'A' } else { b'F' };
                } else if rand() < 0.28 {
                    rows[b_row - 1][cursor + 1] = b'g';
                }
            }

            let mid = cursor + seg_len / 2;
            let roll = rand();
            let enemy_chance = (0.45 + floor as f32 * 0.04).min(0.8);
            if seg_len >= 3 && roll < enemy_chance {
                let types = [b'e', b'r', b'b', b'w'];
                let max_types = types.len().min(2 + (floor as usize) / 2);
                let pick = types[(rand() * max_types as f32) as usize % max_types];
                if pick == b'b' || pick == b'w' {
                    rows[height - 3][mid] = pick;
                } else {
                    rows[height - 1][mid] = pick;
                }
            } else if seg_len >= 4 && floor >= 2 && rand() < 0.28 {
                rows[height - 1][mid] = b'L';
            } else if seg_len >= 4 && rand() < 0.45 {
                rows[height - 1][mid] = b'C';
            } else if seg_len >= 4 && floor >= 2 && rand() < 0.35 {
                rows[height - 1][mid] = b'^';
            }

            if floor >= 2 && seg_len >= 3 && rand() < 0.25 {
                rows[height][cursor] = b'V';
            }
            if height == 8 && rand() < 0.22 {
                rows[7][cursor] = b'S';
            }
            cursor += seg_len;
        }
        if floor % 3 == 0 {
            rows[5][cols / 2] = b'h';
        }
    }

    LevelDef {
        name: format!("Floor {floor}"),
        par_time: if is_boss_floor { 30.0 } else { 35.0 },
        theme: th,
        grid: rows,
        moving_platforms: vec![],
    }
}

pub fn generate_daily_level(seed_in: u32, date_yyyymmdd: u32) -> LevelDef {
    let mut rng = crate::rng::Rng::new(
        seed_in
            .wrapping_mul(2_654_435_761)
            .wrapping_add(date_yyyymmdd.wrapping_mul(40_503))
            ^ 0xA5A5_5A5A,
    );

    let theme_idx = (rng.next_u32() as usize) % 6;
    let th = theme(theme_idx);
    let cols: usize = 64;
    let mut rows = vec![vec![b'.'; cols]; 12];
    let mut moving_platforms: Vec<MovingPlatformDef> = Vec::new();

    // Starting safe ledge
    for x in 0..8 {
        rows[8][x] = b'#';
        for r in 9..12 {
            rows[r][x] = b'=';
        }
    }
    rows[7][2] = b'P';
    rows[6][5] = b'T';
    rows[7][6] = if rng.next_f32() < 0.5 { b'F' } else { b'A' };

    // Middle seeded gauntlet (cols 8..46)
    let mut cursor = 8usize;
    let mut placed_checkpoint = false;
    let mut placed_relic = false;
    let mut segment_count = 0u32;

    while cursor < 45 {
        let gap = if segment_count == 1 && rng.next_f32() < 0.75 {
            4
        } else if rng.next_f32() < 0.5 {
            2
        } else {
            3
        };
        if gap >= 4 && cursor + gap + 4 < 46 {
            // Seeded moving platform over wider pit
            let mp_y = 7 + ((rng.next_u32() % 2) as i32);
            let horiz = (rng.next_u32() % 2) == 0;
            moving_platforms.push(MovingPlatformDef {
                tx: cursor as i32,
                ty: mp_y,
                end_tx: if horiz { (cursor + gap - 2) as i32 } else { cursor as i32 },
                end_ty: if horiz { mp_y } else { mp_y - 2 },
                width_tiles: 2,
                speed: 0.75 + rng.next_f32() * 0.3,
            });
            rows[5][cursor + 1] = b'o';
            rows[5][cursor + 2] = b'g';
        }

        cursor += gap;
        if cursor >= 45 {
            break;
        }
        let seg_len = (46 - cursor).min(4 + ((rng.next_u32() % 4) as usize));
        let height = match rng.next_u32() % 3 {
            0 => 7usize,
            _ => 8usize,
        };

        for sx in cursor..(cursor + seg_len) {
            rows[height][sx] = b'#';
            for r in (height + 1)..12 {
                rows[r][sx] = b'=';
            }
        }

        // Checkpoint midway
        if !placed_checkpoint && cursor >= 24 {
            rows[height - 1][cursor + 1] = b'K';
            rows[height - 2][cursor + 1] = b'T';
            placed_checkpoint = true;
        } else {
            // Coins & crates
            for sx in (cursor..cursor + seg_len).step_by(2) {
                rows[height - 1][sx] = b'o';
            }
        }

        // Upper bridge + bonus relic / powerup
        if seg_len >= 4 && rng.next_f32() < 0.7 {
            let by = height - 3;
            for bx in cursor..(cursor + seg_len - 1) {
                rows[by][bx] = if rng.next_f32() < 0.3 { b'V' } else { b'B' };
            }
            if !placed_relic && cursor >= 16 && cursor <= 36 {
                rows[by - 1][cursor + 1] = b'R';
                placed_relic = true;
            } else {
                rows[by - 1][cursor + 1] = if rng.next_f32() < 0.35 { b'F' } else { b'g' };
            }
        }

        // Enemy or trap in segment center
        let mid = cursor + seg_len / 2;
        if seg_len >= 4 && !(placed_checkpoint && mid == cursor + 1) {
            match rng.next_u32() % 6 {
                0 => rows[height - 1][mid] = b'e',
                1 => rows[height - 1][mid] = b'r',
                2 => rows[height - 3][mid] = b'b',
                3 => rows[height - 3][mid] = b'w',
                4 => {
                    rows[height - 1][mid] = b'^';
                    if mid + 1 < cursor + seg_len {
                        rows[height - 1][mid + 1] = b'C';
                    }
                }
                _ => {
                    rows[height - 1][mid] = b'L';
                }
            }
        }

        if height == 8 && seg_len >= 4 && rng.next_f32() < 0.3 {
            rows[height - 1][cursor] = b'S';
        }
        cursor += seg_len;
        segment_count += 1;
    }

    // Small bridge into the Daily Boss Arena (cols 46..64)
    for x in 46..cols {
        rows[8][x] = b'#';
        for r in 9..12 {
            rows[r][x] = b'=';
        }
    }
    for x in 49..52 {
        rows[5][x] = b'B';
    }
    for x in 56..59 {
        rows[5][x] = b'V';
    }
    rows[7][48] = b'h';
    rows[6][47] = b'T';
    rows[6][60] = b'T';
    rows[7][54] = if th.id == "volcano" || th.id == "citadel" || th.id == "frost" {
        b'X'
    } else {
        b'M'
    };
    rows[7][61] = b'G';

    // Wall-jump bonus pillar near start if meadow/spire/canyon
    if theme_idx % 2 == 0 {
        rows[4][7] = b'g';
        rows[5][7] = b'=';
        rows[6][7] = b'=';
    }

    let mm = (date_yyyymmdd / 100) % 100;
    let dd = date_yyyymmdd % 100;
    LevelDef {
        name: format!("Daily {:02}/{:02}", mm, dd),
        par_time: 58.0,
        theme: th,
        grid: rows,
        moving_platforms,
    }
}
