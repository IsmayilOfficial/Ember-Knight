use crate::framebuffer::Framebuffer;
use crate::levels::{boss_rush_level, campaign_level, generate_daily_level, generate_endless_floor, theme as level_theme, BOSS_RUSH_COUNT, CAMPAIGN_COUNT};
use crate::rng::Rng;
use crate::sprites::{draw_boss_sprite, draw_boss_sprite_flash, draw_sprite, draw_sprite_flash};
use crate::types::*;

const GRAVITY: f32 = 560.0;
const FALL_GRAVITY: f32 = 720.0;
const MOVE_SPEED: f32 = 104.0;
const GROUND_ACCEL: f32 = 880.0;
const GROUND_DECEL: f32 = 940.0;
const AIR_ACCEL: f32 = 640.0;
const AIR_DECEL: f32 = 280.0;
const JUMP_VEL: f32 = -218.0;
const SPRING_VEL: f32 = -305.0;
const STOMP_VEL: f32 = -195.0;
const MAX_FALL: f32 = 290.0;
const DASH_DURATION: f32 = 0.16;
const DASH_COOLDOWN: f32 = 0.55;
const DASH_SPEED: f32 = 248.0;
const WALL_SLIDE_MAX_FALL: f32 = 48.0;
const WALL_JUMP_VX: f32 = 138.0;
const WALL_JUMP_VY: f32 = -218.0;

struct SlashTrail {
    x: f32,
    y: f32,
    w: f32,
    h: f32,
    facing: f32,
    kind: u8, // 0=normal, 1=down, 2=dash-strike
    life: f32,
    max_life: f32,
}

pub struct GameEngine {
    pub fb: Framebuffer,
    rng: Rng,

    pub state: GameState,
    pub mode: GameMode,
    pub endless_floor: u32,
    pub boss_rush_round: usize,
    pub difficulty: Difficulty,
    pub new_game_plus: bool,
    pub boss_music_active: bool,
    pub stage_index: usize,
    pub level: LevelDef,
    level_cols: i32,
    level_rows: i32,
    world_width: f32,
    world_height: f32,

    player: Player,
    enemies: Vec<Enemy>,
    pickups: Vec<Pickup>,
    crates: Vec<Crate>,
    secret_walls: Vec<SecretWall>,
    crumbling_bridges: Vec<CrumblingBridge>,
    flame_turrets: Vec<FlameTurret>,
    projectiles: Vec<Projectile>,
    springs: Vec<Spring>,
    checkpoints: Vec<Checkpoint>,
    torches: Vec<Torch>,
    moving_platforms: Vec<MovingPlatform>,
    goal_x: f32,
    goal_y: f32,
    particles: Vec<Particle>,
    floating_texts: Vec<FloatingText>,
    clouds: Vec<Cloud>,
    stars: Vec<Star>,
    weather_particles: Vec<WeatherParticle>,
    prev_cam_x: f32,
    weather_gust: f32,

    score: u32,
    high_score: u32,
    coins: u32,
    total_coins_in_stage: u32,
    stage_time: f32,
    total_time: f32,
    combo: u32,
    best_combo: u32,
    combo_timer: f32,
    enemies_defeated: u32,
    total_enemies_in_stage: u32,
    stage_bonus: u32,
    time_bonus: u32,
    clear_rank: &'static str,
    checkpoint_reached: bool,
    stage_damage_taken: u32,
    boss_damage_taken: u32,
    boss_engaged: bool,
    crates_broken_in_run: u32,
    all_coins_emitted: bool,
    relic_found_in_stage: bool,
    armor_id: ArmorPaletteId,

    cam_x: f32,
    cam_y: f32,
    shake_timer: f32,
    shake_magnitude: f32,
    hitstop_timer: f32,
    time: f32,
    hud_emit_timer: f32,
    next_id: u32,
    attack_hit_ids: Vec<u32>,

    pub input: InputState,
    title_auto_dir: f32,
    title_jump_timer: f32,
    victory_firework_timer: f32,

    pub hud_json: String,
    pub events_json: String,
    events_buf: Vec<String>,
    pub scratch_buf: Vec<u8>,
    custom_level: Option<LevelDef>,
    practice_boss_index: usize,
    practice_full_power: bool,
    daily_date_yyyymmdd: u32,
    active_relics: u32,
    vampiric_kills: u32,
    slash_trails: Vec<SlashTrail>,
    meta_bonus_hp: i32,
    meta_bonus_fireballs: u32,
    meta_bonus_damage: i32,
    meta_dash_cd_mult: f32,
    meta_start_shield: bool,
}

impl GameEngine {
    pub fn new(initial_high_score: u32) -> Self {
        let level = campaign_level(0);
        let player = Player {
            x: 64.0,
            y: 128.0,
            w: 10.0,
            h: 14.0,
            vx: 0.0,
            vy: 0.0,
            facing: 1.0,
            grounded: false,
            coyote_timer: 0.0,
            jump_buffer_timer: 0.0,
            attack_timer: 0.0,
            attack_cooldown: 0.0,
            invuln_timer: 0.0,
            anim_timer: 0.0,
            hp: 3,
            max_hp: 3,
            spawn_x: 64.0,
            spawn_y: 128.0,
            on_platform: None,
            has_shield: false,
            fireball_charges: 0,
            dash_timer: 0.0,
            dash_cooldown: 0.0,
            can_air_dash: true,
            dash_evade_awarded: false,
            down_slash_timer: 0.0,
            dash_strike_timer: 0.0,
            pogo_bounced_this_swing: false,
            wall_slide_dir: 0.0,
            wall_coyote_timer: 0.0,
            wall_coyote_dir: 0.0,
            wall_jump_lock: 0.0,
            can_double_jump: true,
        };
        let mut engine = Self {
            fb: Framebuffer::new(),
            rng: Rng::new(0xE3BE_4179),
            state: GameState::TitleMenu,
            mode: GameMode::Campaign,
            endless_floor: 1,
            boss_rush_round: 0,
            difficulty: Difficulty::Normal,
            new_game_plus: false,
            boss_music_active: false,
            stage_index: 0,
            level,
            level_cols: 0,
            level_rows: 0,
            world_width: 0.0,
            world_height: 0.0,
            player,
            enemies: Vec::new(),
            pickups: Vec::new(),
            crates: Vec::new(),
            secret_walls: Vec::new(),
            crumbling_bridges: Vec::new(),
            flame_turrets: Vec::new(),
            projectiles: Vec::new(),
            springs: Vec::new(),
            checkpoints: Vec::new(),
            torches: Vec::new(),
            moving_platforms: Vec::new(),
            goal_x: 0.0,
            goal_y: 0.0,
            particles: Vec::new(),
            floating_texts: Vec::new(),
            clouds: Vec::new(),
            stars: Vec::new(),
            weather_particles: Vec::new(),
            prev_cam_x: 0.0,
            weather_gust: 0.0,
            score: 0,
            high_score: initial_high_score,
            coins: 0,
            total_coins_in_stage: 0,
            stage_time: 0.0,
            total_time: 0.0,
            combo: 0,
            best_combo: 0,
            combo_timer: 0.0,
            enemies_defeated: 0,
            total_enemies_in_stage: 0,
            stage_bonus: 0,
            time_bonus: 0,
            clear_rank: "A",
            checkpoint_reached: false,
            stage_damage_taken: 0,
            boss_damage_taken: 0,
            boss_engaged: false,
            crates_broken_in_run: 0,
            all_coins_emitted: false,
            relic_found_in_stage: false,
            armor_id: ArmorPaletteId::Crimson,
            cam_x: 0.0,
            cam_y: 12.0,
            shake_timer: 0.0,
            shake_magnitude: 0.0,
            hitstop_timer: 0.0,
            time: 0.0,
            hud_emit_timer: 0.0,
            next_id: 1,
            attack_hit_ids: Vec::new(),
            input: InputState::default(),
            title_auto_dir: 1.0,
            title_jump_timer: 1.6,
            victory_firework_timer: 0.0,
            hud_json: String::with_capacity(512),
            events_json: String::with_capacity(512),
            events_buf: Vec::new(),
            scratch_buf: vec![0u8; 8192],
            custom_level: None,
            practice_boss_index: 0,
            practice_full_power: false,
            daily_date_yyyymmdd: 20261224,
            active_relics: 0,
            vampiric_kills: 0,
            slash_trails: Vec::new(),
            meta_bonus_hp: 0,
            meta_bonus_fireballs: 0,
            meta_bonus_damage: 0,
            meta_dash_cd_mult: 1.0,
            meta_start_shield: false,
        };
        engine.init_backdrop_props();
        engine.load_stage(0, true);
        engine.emit_hud();
        engine
    }

    fn init_backdrop_props(&mut self) {
        self.clouds.clear();
        for i in 0..10 {
            let r1 = self.rng.next_f32() * 20.0;
            let r2 = self.rng.next_f32() * 6.0;
            self.clouds.push(Cloud {
                x: ((i as f32 * 48.0 + r1) % 420.0),
                y: 12.0 + ((i % 4) as f32) * 14.0 + r2,
                w: 22 + ((i % 3) as i32) * 12,
                speed: 4.0 + ((i % 3) as f32) * 3.5,
                layer: (i % 2) as u8,
            });
        }
        self.stars.clear();
        for i in 0..48 {
            self.stars.push(Star {
                x: (i * 73) % VIEW_WIDTH as i32,
                y: (i * 41) % 92,
                phase: i as f32 * 0.7,
                big: i % 5 == 0,
            });
        }
        self.init_weather_particles();
    }

    fn init_weather_particles(&mut self) {
        self.weather_particles.clear();
        for i in 0..110usize {
            let x = self.rng.next_f32() * VIEW_WIDTH as f32;
            let y = self.rng.next_f32() * VIEW_HEIGHT as f32;
            let phase = self.rng.next_f32() * core::f32::consts::TAU;
            self.weather_particles.push(WeatherParticle {
                x,
                y,
                vx: 0.0,
                vy: 0.0,
                size: if i % 4 == 0 { 2 } else { 1 },
                layer: if i % 3 == 0 { 0 } else { 1 },
                phase,
                variant: (i % 3) as u8,
            });
        }
    }

    fn push_event(&mut self, json: String) {
        self.events_buf.push(json);
    }

    fn push_sfx(&mut self, sfx: &str) {
        self.push_event(format!(r#"{{"e":"sfx","k":"{sfx}"}}"#));
    }

    fn push_music_start(&mut self, track: u8) {
        self.push_event(format!(r#"{{"e":"music_start","t":{track}}}"#));
    }

    fn push_music_set(&mut self, track: u8) {
        self.push_event(format!(r#"{{"e":"music_set","t":{track}}}"#));
    }

    fn push_music_stop(&mut self) {
        self.push_event(r#"{"e":"music_stop"}"#.to_string());
    }

    pub fn flush_events_json(&mut self) {
        self.events_json.clear();
        self.events_json.push('[');
        for (i, ev) in self.events_buf.iter().enumerate() {
            if i > 0 {
                self.events_json.push(',');
            }
            self.events_json.push_str(ev);
        }
        self.events_json.push(']');
        self.events_buf.clear();
    }

    pub fn set_input(&mut self, mask: u8) {
        let left = (mask & 1) != 0;
        let right = (mask & 2) != 0;
        let up = (mask & 4) != 0;
        let down = (mask & 8) != 0;
        let jump = (mask & 16) != 0;
        let attack = (mask & 32) != 0;
        let dash = (mask & 64) != 0;

        if jump && !self.input.jump {
            self.input.jump_pressed = true;
        }
        if attack && !self.input.attack {
            self.input.attack_pressed = true;
        }
        if dash && !self.input.dash {
            self.input.dash_pressed = true;
        }
        self.input.left = left;
        self.input.right = right;
        self.input.up = up;
        self.input.down = down;
        self.input.jump = jump;
        self.input.attack = attack;
        self.input.dash = dash;
    }

    pub fn set_difficulty(&mut self, diff: Difficulty) {
        self.difficulty = diff;
        if self.state == GameState::TitleMenu {
            self.player.max_hp = if diff == Difficulty::Hard { 2 } else { 3 };
            self.player.hp = self.player.max_hp;
        }
        self.emit_hud();
    }

    pub fn set_new_game_plus(&mut self, enabled: bool) {
        self.new_game_plus = enabled;
        if self.state == GameState::TitleMenu {
            self.player.fireball_charges = if enabled { 1 } else { 0 };
        }
        self.emit_hud();
    }

    pub fn set_high_score(&mut self, score: u32) {
        if score > self.high_score {
            self.high_score = score;
        }
        self.emit_hud();
    }

    pub fn set_armor(&mut self, armor: ArmorPaletteId) {
        self.armor_id = armor;
    }

    #[inline]
    fn has_relic(&self, id: u8) -> bool {
        id < 32 && (self.active_relics & (1u32 << id)) != 0
    }

    pub fn grant_relic(&mut self, id: u8) {
        if id >= 6 {
            return;
        }
        self.active_relics |= 1u32 << id;
        match id {
            0 => {
                self.player.can_double_jump = true;
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "DOUBLE JUMP!", Color::hex(0x64e3ff));
            }
            1 => {
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "VAMPIRIC FANG!", Color::hex(0xff6e6e));
            }
            2 => {
                self.player.fireball_charges = (self.player.fireball_charges + 3).min(9);
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "+3 FIREBALLS!", Color::hex(0xff9f40));
            }
            3 => {
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "STORM CLOAK!", Color::hex(0x7ce8ff));
            }
            4 => {
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "GILDED CROWN!", Color::hex(0xfee761));
            }
            5 => {
                self.spawn_floating_text(self.player.x + 5.0, self.player.y - 10.0, "TITAN EDGE!", Color::hex(0xffca3a));
            }
            _ => {}
        }
        self.push_sfx("powerup");
        self.emit_hud();
    }

    pub fn clear_relics(&mut self) {
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.emit_hud();
    }

    pub fn set_meta_upgrades(
        &mut self,
        bonus_hp: i32,
        bonus_fb: u32,
        bonus_dmg: i32,
        dash_lv: u8,
        start_shield: bool,
    ) {
        self.meta_bonus_hp = bonus_hp.clamp(0, 2);
        self.meta_bonus_fireballs = bonus_fb.min(2);
        self.meta_bonus_damage = bonus_dmg.clamp(0, 1);
        self.meta_dash_cd_mult = match dash_lv {
            2 => 0.72,
            1 => 0.85,
            _ => 1.0,
        };
        self.meta_start_shield = start_shield;
    }

    pub fn start_new_game(&mut self, start_stage: usize) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::Campaign;
        self.endless_floor = 1;
        self.boss_rush_round = 0;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.load_stage(start_stage, false);
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn start_boss_rush(&mut self) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::BossRush;
        self.boss_rush_round = 0;
        self.endless_floor = 1;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.stage_index = 0;
        self.load_level_def(boss_rush_level(0), false, None);
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn start_endless_tower(&mut self) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::Endless;
        self.endless_floor = 1;
        self.boss_rush_round = 0;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.stage_index = 0;
        self.load_level_def(generate_endless_floor(1), false, None);
        self.push_event(r#"{"e":"ms","type":"endless_floor_reached","floor":1,"score":0}"#.to_string());
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn start_practice(&mut self, boss_index: usize, full_power: bool) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::Practice;
        self.practice_boss_index = boss_index.min(BOSS_RUSH_COUNT - 1);
        self.practice_full_power = full_power;
        self.boss_rush_round = self.practice_boss_index;
        self.endless_floor = 1;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.stage_index = self.practice_boss_index;
        let carry = if full_power {
            let max_hp = if self.difficulty == Difficulty::Hard { 2 } else { 3 };
            Some((max_hp, true, 8))
        } else {
            None
        };
        self.load_level_def(boss_rush_level(self.practice_boss_index), false, carry);
        self.state = GameState::Playing;
        self.push_music_start(5);
        self.boss_music_active = true;
        self.emit_hud();
    }

    pub fn start_daily(&mut self, date_yyyymmdd: u32) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::Daily;
        self.daily_date_yyyymmdd = date_yyyymmdd;
        self.endless_floor = 1;
        self.boss_rush_round = 0;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.stage_index = 0;
        self.load_level_def(generate_daily_level(date_yyyymmdd, date_yyyymmdd), false, None);
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn load_custom_level_bytes(&mut self, len: usize) -> bool {
        let clamped = len.min(self.scratch_buf.len());
        let text = match core::str::from_utf8(&self.scratch_buf[..clamped]) {
            Ok(s) => s,
            Err(_) => return false,
        };
        let mut lines = text.lines();
        let name = lines
            .next()
            .unwrap_or("Custom Stage")
            .trim()
            .chars()
            .filter(|c| c.is_ascii() && *c != '"' && *c != '\\')
            .take(28)
            .collect::<String>();
        let theme_idx = lines
            .next()
            .and_then(|s| s.trim().parse::<usize>().ok())
            .unwrap_or(0)
            % 6;
        let par_time = lines
            .next()
            .and_then(|s| s.trim().parse::<f32>().ok())
            .unwrap_or(50.0)
            .clamp(15.0, 300.0);

        let mut grid: Vec<Vec<u8>> = Vec::new();
        let mut moving_platforms: Vec<MovingPlatformDef> = Vec::new();
        let mut max_w = 0usize;
        for raw_row in lines {
            if let Some(mp_str) = raw_row.strip_prefix("MP:") {
                let parts: Vec<&str> = mp_str.split(',').collect();
                if parts.len() >= 6 && moving_platforms.len() < 12 {
                    let tx = parts[0].trim().parse::<i32>().unwrap_or(0).clamp(0, 94);
                    let ty = parts[1].trim().parse::<i32>().unwrap_or(6).clamp(1, 10);
                    let end_tx = parts[2].trim().parse::<i32>().unwrap_or(tx).clamp(0, 94);
                    let end_ty = parts[3].trim().parse::<i32>().unwrap_or(ty).clamp(1, 10);
                    let width_tiles = parts[4].trim().parse::<i32>().unwrap_or(2).clamp(1, 5);
                    let speed = parts[5].trim().parse::<f32>().unwrap_or(0.8).clamp(0.25, 2.5);
                    moving_platforms.push(MovingPlatformDef {
                        tx,
                        ty,
                        end_tx,
                        end_ty,
                        width_tiles,
                        speed,
                    });
                }
                continue;
            }
            if grid.len() >= 12 {
                continue;
            }
            let row: Vec<u8> = raw_row
                .bytes()
                .take(96)
                .map(|b| match b {
                    b'.' | b'#' | b'=' | b'B' | b'V' | b'L' | b'^' | b'C' | b'D' | b'S'
                    | b'K' | b'G' | b'T' | b'P' | b'o' | b'g' | b'h' | b'A' | b'F' | b'R'
                    | b'e' | b'b' | b'r' | b'w' | b'M' | b'X' => b,
                    _ => b'.',
                })
                .collect();
            if row.len() > max_w {
                max_w = row.len();
            }
            grid.push(row);
        }
        if grid.is_empty() || max_w < 16 {
            return false;
        }
        while grid.len() < 12 {
            grid.insert(0, vec![b'.'; max_w]);
        }
        for row in &mut grid {
            while row.len() < max_w {
                row.push(b'.');
            }
        }
        self.custom_level = Some(LevelDef {
            name: if name.is_empty() { "Custom Stage".to_string() } else { name },
            theme: level_theme(theme_idx),
            grid,
            moving_platforms,
            par_time,
        });
        true
    }

    pub fn start_custom_level(&mut self) {
        let Some(def) = self.custom_level.clone() else {
            return;
        };
        self.push_sfx("unlock");
        self.push_sfx("select");
        self.mode = GameMode::Custom;
        self.endless_floor = 1;
        self.boss_rush_round = 0;
        self.score = 0;
        self.total_time = 0.0;
        self.best_combo = 0;
        self.crates_broken_in_run = 0;
        self.stage_index = 0;
        self.active_relics = 0;
        self.vampiric_kills = 0;
        self.load_level_def(def, false, None);
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn next_stage(&mut self) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        match self.mode {
            GameMode::BossRush => {
                self.start_boss_rush();
                return;
            }
            GameMode::Endless => {
                self.start_endless_tower();
                return;
            }
            GameMode::Practice => {
                self.start_practice(self.practice_boss_index, self.practice_full_power);
                return;
            }
            GameMode::Custom => {
                self.start_custom_level();
                return;
            }
            GameMode::Daily => {
                self.start_daily(self.daily_date_yyyymmdd);
                return;
            }
            GameMode::Campaign => {}
        }
        if self.stage_index + 1 < CAMPAIGN_COUNT {
            let carry_fb = (self.player.fireball_charges + if self.has_relic(2) { 1 } else { 0 }).min(9);
            let carry = (self.player.hp, self.player.has_shield, carry_fb);
            self.stage_index += 1;
            self.load_level_def(campaign_level(self.stage_index), false, Some(carry));
            self.state = GameState::Playing;
            let track = self.level.theme.music_index;
            self.push_music_set(track);
            self.push_music_start(track);
        } else {
            self.start_new_game(0);
        }
        self.emit_hud();
    }

    pub fn restart_stage(&mut self) {
        self.push_sfx("unlock");
        self.push_sfx("select");
        match self.mode {
            GameMode::BossRush => {
                self.start_boss_rush();
                return;
            }
            GameMode::Endless => {
                self.start_endless_tower();
                return;
            }
            GameMode::Practice => {
                self.start_practice(self.practice_boss_index, self.practice_full_power);
                return;
            }
            GameMode::Custom => {
                self.start_custom_level();
                return;
            }
            GameMode::Daily => {
                self.start_daily(self.daily_date_yyyymmdd);
                return;
            }
            GameMode::Campaign => {}
        }
        self.load_stage(self.stage_index, false);
        self.state = GameState::Playing;
        self.push_music_start(self.level.theme.music_index);
        self.emit_hud();
    }

    pub fn toggle_pause(&mut self) {
        if self.state == GameState::Playing {
            self.state = GameState::Paused;
            self.push_music_stop();
            self.push_sfx("select");
            self.emit_hud();
        } else if self.state == GameState::Paused {
            self.state = GameState::Playing;
            self.push_music_start(if self.boss_music_active {
                5
            } else {
                self.level.theme.music_index
            });
            self.push_sfx("select");
            self.emit_hud();
        }
    }

    pub fn return_to_title(&mut self) {
        self.push_music_stop();
        self.push_sfx("select");
        self.mode = GameMode::Campaign;
        self.state = GameState::TitleMenu;
        self.load_stage(0, true);
        self.emit_hud();
    }

    fn load_stage(&mut self, index: usize, is_title_preview: bool) {
        self.stage_index = index.min(CAMPAIGN_COUNT - 1);
        self.load_level_def(campaign_level(self.stage_index), is_title_preview, None);
    }

    fn load_level_def(
        &mut self,
        level_def: LevelDef,
        is_title_preview: bool,
        preserve_carry: Option<(i32, bool, i32)>,
    ) {
        self.level_rows = level_def.grid.len() as i32;
        self.level_cols = level_def.grid[0].len() as i32;
        self.world_width = self.level_cols as f32 * TILE_SIZE;
        self.world_height = self.level_rows as f32 * TILE_SIZE;
        self.level = level_def;

        self.enemies.clear();
        self.pickups.clear();
        self.crates.clear();
        self.secret_walls.clear();
        self.crumbling_bridges.clear();
        self.flame_turrets.clear();
        self.projectiles.clear();
        self.springs.clear();
        self.checkpoints.clear();
        self.torches.clear();
        self.moving_platforms.clear();
        self.particles.clear();
        self.floating_texts.clear();
        self.attack_hit_ids.clear();

        self.coins = 0;
        self.total_coins_in_stage = 0;
        self.stage_time = 0.0;
        self.combo = 0;
        self.combo_timer = 0.0;
        self.enemies_defeated = 0;
        self.checkpoint_reached = false;
        self.stage_damage_taken = 0;
        self.boss_damage_taken = 0;
        self.boss_engaged = false;
        self.boss_music_active = false;
        self.all_coins_emitted = false;
        self.relic_found_in_stage = false;
        self.hitstop_timer = 0.0;
        self.shake_timer = 0.0;

        let regular_enemy_hp = if self.new_game_plus { 2 } else { 1 };
        let mut spawn_x = 32.0f32;
        let mut spawn_y = 96.0f32;

        for ty in 0..self.level_rows {
            for tx in 0..self.level_cols {
                let ch = self.level.grid[ty as usize][tx as usize];
                let px = tx as f32 * TILE_SIZE;
                let py = ty as f32 * TILE_SIZE;
                match ch {
                    b'P' => {
                        spawn_x = px + 3.0;
                        spawn_y = py + 2.0;
                    }
                    b'o' => {
                        self.pickups.push(Pickup {
                            kind: PickupKind::Coin,
                            x: px + 4.0,
                            y: py + 3.0,
                            base_y: py + 3.0,
                            bob_offset: tx as f32 * 0.5,
                            collected: false,
                            vy: 0.0,
                            from_crate: false,
                        });
                        self.total_coins_in_stage += 1;
                    }
                    b'g' => self.pickups.push(Pickup {
                        kind: PickupKind::Gem,
                        x: px + 3.0,
                        y: py + 3.0,
                        base_y: py + 3.0,
                        bob_offset: tx as f32 * 0.6,
                        collected: false,
                        vy: 0.0,
                        from_crate: false,
                    }),
                    b'h' => self.pickups.push(Pickup {
                        kind: PickupKind::Heart,
                        x: px + 3.0,
                        y: py + 3.0,
                        base_y: py + 3.0,
                        bob_offset: tx as f32 * 0.4,
                        collected: false,
                        vy: 0.0,
                        from_crate: false,
                    }),
                    b'C' => {
                        let loot = if (tx + ty) % 5 == 0 {
                            PickupKind::Heart
                        } else {
                            PickupKind::Gem
                        };
                        self.crates.push(Crate { tx, ty, x: px, y: py, broken: false, loot });
                    }
                    b'D' => self.secret_walls.push(SecretWall { tx, ty, x: px, y: py, broken: false }),
                    b'V' => self.crumbling_bridges.push(CrumblingBridge {
                        tx,
                        ty,
                        x: px,
                        y: py,
                        state: BridgeState::Intact,
                        timer: 0.0,
                    }),
                    b'L' => self.flame_turrets.push(FlameTurret {
                        x: px,
                        y: py,
                        dir: -1.0,
                        timer: 1.5 + ((tx % 3) as f32) * 0.35,
                        telegraph_timer: 0.0,
                    }),
                    b'A' => self.pickups.push(Pickup {
                        kind: PickupKind::Shield,
                        x: px + 2.0,
                        y: py + 2.0,
                        base_y: py + 2.0,
                        bob_offset: tx as f32 * 0.5,
                        collected: false,
                        vy: 0.0,
                        from_crate: false,
                    }),
                    b'F' => self.pickups.push(Pickup {
                        kind: PickupKind::Fireball,
                        x: px + 2.0,
                        y: py + 2.0,
                        base_y: py + 2.0,
                        bob_offset: tx as f32 * 0.7,
                        collected: false,
                        vy: 0.0,
                        from_crate: false,
                    }),
                    b'R' => self.pickups.push(Pickup {
                        kind: PickupKind::Relic,
                        x: px + 2.0,
                        y: py + 2.0,
                        base_y: py + 2.0,
                        bob_offset: tx as f32 * 0.3,
                        collected: false,
                        vy: 0.0,
                        from_crate: false,
                    }),
                    b'S' => self.springs.push(Spring { x: px, y: py + 6.0, bounce_timer: 0.0 }),
                    b'K' => self.checkpoints.push(Checkpoint {
                        x: px,
                        y: py - 8.0,
                        activated: false,
                        wave_timer: 0.0,
                    }),
                    b'T' => self.torches.push(Torch {
                        x: px + 8.0,
                        y: py + 6.0,
                        phase: tx as f32 * 0.9,
                    }),
                    b'G' => {
                        self.goal_x = px;
                        self.goal_y = py - 16.0;
                    }
                    b'e' => {
                        let id = self.next_id;
                        self.next_id += 1;
                        let anim = self.rng.next_f32() * 4.0;
                        let st = 1.0 + self.rng.next_f32() * 0.8;
                        self.enemies.push(Enemy {
                            id,
                            kind: EnemyKind::Slime,
                            x: px + 1.0,
                            y: py + 4.0,
                            w: 12.0,
                            h: 10.0,
                            vx: 28.0,
                            vy: 0.0,
                            dir: -1.0,
                            hp: regular_enemy_hp,
                            max_hp: regular_enemy_hp,
                            base_x: px,
                            base_y: py + 4.0,
                            anim_timer: anim,
                            state_timer: st,
                            hurt_timer: 0.0,
                            grounded: false,
                            alive: true,
                            boss_phase: BossPhase::Idle,
                            boss_jump_count: 0,
                            boss_variant: BossVariant::Meadow,
                            boss_name: "",
                            arena_min_x: 0.0,
                            arena_max_x: 0.0,
                            enraged: false,
                        });
                    }
                    b'b' => {
                        let id = self.next_id;
                        self.next_id += 1;
                        let anim = self.rng.next_f32() * 3.0;
                        self.enemies.push(Enemy {
                            id,
                            kind: EnemyKind::Bat,
                            x: px,
                            y: py,
                            w: 14.0,
                            h: 10.0,
                            vx: 36.0,
                            vy: 0.0,
                            dir: -1.0,
                            hp: regular_enemy_hp,
                            max_hp: regular_enemy_hp,
                            base_x: px,
                            base_y: py,
                            anim_timer: anim,
                            state_timer: 0.0,
                            hurt_timer: 0.0,
                            grounded: false,
                            alive: true,
                            boss_phase: BossPhase::Idle,
                            boss_jump_count: 0,
                            boss_variant: BossVariant::Spire,
                            boss_name: "",
                            arena_min_x: 0.0,
                            arena_max_x: 0.0,
                            enraged: false,
                        });
                    }
                    b'r' => {
                        let id = self.next_id;
                        self.next_id += 1;
                        let anim = self.rng.next_f32() * 2.0;
                        self.enemies.push(Enemy {
                            id,
                            kind: EnemyKind::Beetle,
                            x: px,
                            y: py + 4.0,
                            w: 14.0,
                            h: 10.0,
                            vx: 30.0,
                            vy: 0.0,
                            dir: 1.0,
                            hp: regular_enemy_hp,
                            max_hp: regular_enemy_hp,
                            base_x: px,
                            base_y: py + 4.0,
                            anim_timer: anim,
                            state_timer: 0.0,
                            hurt_timer: 0.0,
                            grounded: false,
                            alive: true,
                            boss_phase: BossPhase::Idle,
                            boss_jump_count: 0,
                            boss_variant: BossVariant::Canyon,
                            boss_name: "",
                            arena_min_x: 0.0,
                            arena_max_x: 0.0,
                            enraged: false,
                        });
                    }
                    b'w' => {
                        let id = self.next_id;
                        self.next_id += 1;
                        let anim = self.rng.next_f32() * 3.0;
                        self.enemies.push(Enemy {
                            id,
                            kind: EnemyKind::Wisp,
                            x: px + 2.0,
                            y: py + 1.0,
                            w: 10.0,
                            h: 12.0,
                            vx: 24.0,
                            vy: 0.0,
                            dir: -1.0,
                            hp: regular_enemy_hp,
                            max_hp: regular_enemy_hp,
                            base_x: px + 2.0,
                            base_y: py + 1.0,
                            anim_timer: anim,
                            state_timer: 0.0,
                            hurt_timer: 0.0,
                            grounded: false,
                            alive: true,
                            boss_phase: BossPhase::Idle,
                            boss_jump_count: 0,
                            boss_variant: BossVariant::Volcano,
                            boss_name: "",
                            arena_min_x: 0.0,
                            arena_max_x: 0.0,
                            enraged: false,
                        });
                    }
                    b'M' | b'X' => {
                        let is_final = ch == b'X';
                        let th_id = self.level.theme.id;
                        let variant = if is_final {
                            if th_id == "frost" {
                                BossVariant::Frost
                            } else if th_id == "volcano" {
                                BossVariant::Volcano
                            } else {
                                BossVariant::Citadel
                            }
                        } else if th_id == "meadow" {
                            BossVariant::Meadow
                        } else if th_id == "canyon" {
                            BossVariant::Canyon
                        } else {
                            BossVariant::Spire
                        };
                        let boss_name = match variant {
                            BossVariant::Frost => "Apex Frost Sovereign",
                            BossVariant::Volcano => "Ember Wyrm",
                            BossVariant::Citadel => "Crown Golem",
                            BossVariant::Meadow => "Moss Titan",
                            BossVariant::Canyon => "Canyon Brute",
                            BossVariant::Spire => "Astral Sentinel",
                        };
                        let base_hp = match variant {
                            BossVariant::Frost => 7,
                            BossVariant::Volcano => 6,
                            BossVariant::Citadel => 5,
                            BossVariant::Meadow => 3,
                            _ => 4,
                        };
                        let boss_hp = base_hp
                            + if self.difficulty == Difficulty::Hard {
                                if is_final { 2 } else { 1 }
                            } else {
                                0
                            }
                            + if self.new_game_plus { 2 } else { 0 };
                        let w = if is_final { 20.0 } else { 18.0 };
                        let h = if is_final { 22.0 } else { 18.0 };
                        let (arena_min_x, arena_max_x) = self.compute_boss_arena(tx, ty, w);
                        let id = self.next_id;
                        self.next_id += 1;
                        let y_off = if is_final { 8.0 } else { 4.0 };
                        self.enemies.push(Enemy {
                            id,
                            kind: EnemyKind::Boss,
                            x: px - 4.0,
                            y: py - y_off,
                            w,
                            h,
                            vx: 0.0,
                            vy: 0.0,
                            dir: -1.0,
                            hp: boss_hp,
                            max_hp: boss_hp,
                            base_x: px - 4.0,
                            base_y: py - y_off,
                            anim_timer: 0.0,
                            state_timer: 1.2,
                            hurt_timer: 0.0,
                            grounded: false,
                            alive: true,
                            boss_phase: BossPhase::Idle,
                            boss_jump_count: 0,
                            boss_variant: variant,
                            boss_name,
                            arena_min_x,
                            arena_max_x,
                            enraged: false,
                        });
                    }
                    _ => {}
                }
            }
        }

        for mp in &self.level.moving_platforms {
            self.moving_platforms.push(MovingPlatform {
                x: mp.tx as f32 * TILE_SIZE,
                y: mp.ty as f32 * TILE_SIZE,
                w: mp.width_tiles as f32 * TILE_SIZE,
                h: 6.0,
                start_x: mp.tx as f32 * TILE_SIZE,
                start_y: mp.ty as f32 * TILE_SIZE,
                end_x: mp.end_tx as f32 * TILE_SIZE,
                end_y: mp.end_ty as f32 * TILE_SIZE,
                speed: mp.speed,
                t: 0.0,
                dir: 1.0,
                dx: 0.0,
                dy: 0.0,
            });
        }

        self.slash_trails.clear();
        self.total_enemies_in_stage = self.enemies.len() as u32;
        let use_meta = !is_title_preview && self.mode != GameMode::Daily;
        let base_max_hp = if self.difficulty == Difficulty::Hard { 2 } else { 3 };
        let max_hp = base_max_hp + if use_meta { self.meta_bonus_hp } else { 0 };
        let (hp, has_shield, fireball_charges) = match preserve_carry {
            Some((c_hp, c_sh, c_fb)) => (c_hp.max(1).min(max_hp), c_sh, c_fb),
            None => (
                max_hp,
                use_meta && self.meta_start_shield,
                ((if self.new_game_plus { 1 } else { 0 })
                    + if use_meta { self.meta_bonus_fireballs as i32 } else { 0 })
                    .min(9),
            ),
        };

        self.player = Player {
            x: spawn_x,
            y: spawn_y,
            w: 10.0,
            h: 14.0,
            vx: 0.0,
            vy: 0.0,
            facing: 1.0,
            grounded: false,
            coyote_timer: 0.0,
            jump_buffer_timer: 0.0,
            attack_timer: 0.0,
            attack_cooldown: 0.0,
            invuln_timer: 0.0,
            anim_timer: 0.0,
            hp,
            max_hp,
            spawn_x,
            spawn_y,
            on_platform: None,
            has_shield,
            fireball_charges,
            dash_timer: 0.0,
            dash_cooldown: 0.0,
            can_air_dash: true,
            dash_evade_awarded: false,
            down_slash_timer: 0.0,
            dash_strike_timer: 0.0,
            pogo_bounced_this_swing: false,
            wall_slide_dir: 0.0,
            wall_coyote_timer: 0.0,
            wall_coyote_dir: 0.0,
            wall_jump_lock: 0.0,
            can_double_jump: true,
        };

        let cam_off = if is_title_preview { 80.0 } else { 120.0 };
        self.cam_x = (spawn_x - cam_off).clamp(0.0, (self.world_width - VIEW_WIDTH as f32).max(0.0));
        self.cam_y = (self.world_height - VIEW_HEIGHT as f32).max(0.0);
        self.prev_cam_x = self.cam_x;
        self.init_weather_particles();
    }

    fn get_tile(&self, tx: i32, ty: i32) -> u8 {
        if tx < 0 || tx >= self.level_cols {
            return b'=';
        }
        if ty < 0 || ty >= self.level_rows {
            return b'.';
        }
        self.level.grid[ty as usize][tx as usize]
    }

    fn is_solid(&self, tx: i32, ty: i32) -> bool {
        match self.get_tile(tx, ty) {
            b'#' | b'=' | b'L' => true,
            b'C' => self.crates.iter().any(|c| c.tx == tx && c.ty == ty && !c.broken),
            b'D' => self.secret_walls.iter().any(|w| w.tx == tx && w.ty == ty && !w.broken),
            _ => false,
        }
    }

    fn is_one_way(&self, tx: i32, ty: i32) -> bool {
        match self.get_tile(tx, ty) {
            b'B' => true,
            b'V' => self
                .crumbling_bridges
                .iter()
                .any(|b| b.tx == tx && b.ty == ty && b.state != BridgeState::Broken),
            _ => false,
        }
    }

    fn compute_boss_arena(&self, tx: i32, ty: i32, width: f32) -> (f32, f32) {
        let mut left = tx;
        while left > 0 {
            let floor = self.get_tile(left - 1, ty + 1);
            let wall = self.get_tile(left - 1, ty);
            if (floor == b'#' || floor == b'=') && wall != b'#' && wall != b'=' {
                left -= 1;
            } else {
                break;
            }
        }
        let mut right = tx;
        while right < self.level_cols - 1 {
            let floor = self.get_tile(right + 1, ty + 1);
            let wall = self.get_tile(right + 1, ty);
            if (floor == b'#' || floor == b'=') && wall != b'#' && wall != b'=' {
                right += 1;
            } else {
                break;
            }
        }
        let min_x = left as f32 * TILE_SIZE + 2.0;
        let max_x = ((right + 1) as f32 * TILE_SIZE - width - 2.0).max(min_x + 16.0);
        (min_x, max_x)
    }

    pub fn update(&mut self, dt: f32) {
        self.time += dt;

        for c in &mut self.clouds {
            c.x -= c.speed * dt;
            if c.x + (c.w as f32) < -20.0 {
                c.x = VIEW_WIDTH as f32 + 30.0 + self.rng.next_f32() * 40.0;
            }
        }

        if self.state == GameState::Paused {
            self.consume_pressed();
            return;
        }

        if self.state == GameState::Victory {
            self.update_particles(dt);
            self.update_weather(dt);
            self.update_floating_texts(dt);
            self.victory_firework_timer -= dt;
            if self.victory_firework_timer <= 0.0 {
                self.victory_firework_timer = 0.45 + self.rng.next_f32() * 0.4;
                let fx = self.cam_x + 40.0 + self.rng.next_f32() * (VIEW_WIDTH as f32 - 80.0);
                let fy = 26.0 + self.rng.next_f32() * 64.0;
                let colors = [
                    Color::hex(0xfee761),
                    Color::hex(0xff5e3a),
                    Color::hex(0x3acbe8),
                    Color::hex(0xa7f070),
                    Color::hex(0xffffff),
                ];
                let c = colors[self.rng.range_usize(colors.len())];
                self.spawn_burst(fx, fy, c, 14, 75.0, 90.0);
            }
            self.consume_pressed();
            return;
        }

        if self.state == GameState::RoundSummary || self.state == GameState::GameOver {
            self.update_particles(dt);
            self.update_weather(dt);
            self.update_floating_texts(dt);
            self.consume_pressed();
            return;
        }

        if self.hitstop_timer > 0.0 {
            self.hitstop_timer -= dt;
            if self.shake_timer > 0.0 {
                self.shake_timer -= dt;
            }
            return;
        }

        if self.shake_timer > 0.0 {
            self.shake_timer -= dt;
        }

        if self.combo_timer > 0.0 {
            self.combo_timer -= dt;
            if self.combo_timer <= 0.0 {
                self.combo = 0;
            }
        }

        self.update_moving_platforms(dt);
        self.update_crumbling_bridges(dt);

        if self.state == GameState::TitleMenu {
            self.update_title_preview(dt);
        } else if self.state == GameState::Playing {
            self.stage_time += dt;
            self.total_time += dt;
            self.update_player(dt);
            self.update_flame_turrets(dt);

            let should_play_boss = self.enemies.iter().any(|e| {
                e.kind == EnemyKind::Boss
                    && e.alive
                    && (self.mode == GameMode::BossRush
                        || (self.player.x - e.x).abs() < 175.0
                        || e.hp < e.max_hp)
            });
            if should_play_boss && !self.boss_music_active {
                self.boss_music_active = true;
                self.push_music_set(5);
            } else if !should_play_boss && self.boss_music_active {
                self.boss_music_active = false;
                self.push_music_set(self.level.theme.music_index);
            }
        }

        self.update_enemies(dt);
        self.update_projectiles(dt);
        self.update_pickups(dt);
        self.update_springs_and_checkpoints(dt);
        self.update_particles(dt);
        self.update_floating_texts(dt);
        self.update_camera(dt);
        self.update_weather(dt);

        self.consume_pressed();

        self.hud_emit_timer += dt;
        if self.hud_emit_timer >= 0.08 {
            self.hud_emit_timer = 0.0;
            self.emit_hud();
        }
    }

    fn consume_pressed(&mut self) {
        self.input.jump_pressed = false;
        self.input.attack_pressed = false;
        self.input.dash_pressed = false;
    }

    fn update_title_preview(&mut self, dt: f32) {
        if self.player.x > 165.0 {
            self.title_auto_dir = -1.0;
        }
        if self.player.x < 40.0 {
            self.title_auto_dir = 1.0;
        }
        self.title_jump_timer -= dt;
        self.player.facing = self.title_auto_dir;
        self.player.vx = self.title_auto_dir * 44.0;
        let mut did_jump = false;
        if self.title_jump_timer <= 0.0 && self.player.grounded {
            self.player.vy = -175.0;
            self.player.grounded = false;
            self.title_jump_timer = 1.9 + self.rng.next_f32() * 1.1;
            did_jump = true;
        }
        if did_jump {
            self.spawn_dust(self.player.x + self.player.w / 2.0, self.player.y + self.player.h, 4);
        }
        self.player.vy = (self.player.vy + GRAVITY * dt).min(MAX_FALL);
        let mut rect = (
            self.player.x,
            self.player.y,
            self.player.w,
            self.player.h,
            self.player.vx,
            self.player.vy,
            self.player.grounded,
        );
        self.move_entity_with_collision(&mut rect, dt);
        self.player.x = rect.0;
        self.player.y = rect.1;
        self.player.vx = rect.4;
        self.player.vy = rect.5;
        self.player.grounded = rect.6;
        self.player.anim_timer += dt * 7.0;
    }

    fn update_moving_platforms(&mut self, dt: f32) {
        for mp in &mut self.moving_platforms {
            let old_x = mp.x;
            let old_y = mp.y;
            mp.t += mp.dir * mp.speed * dt;
            if mp.t >= 1.0 {
                mp.t = 1.0;
                mp.dir = -1.0;
            } else if mp.t <= 0.0 {
                mp.t = 0.0;
                mp.dir = 1.0;
            }
            let ease = mp.t * mp.t * (3.0 - 2.0 * mp.t);
            mp.x = mp.start_x + (mp.end_x - mp.start_x) * ease;
            mp.y = mp.start_y + (mp.end_y - mp.start_y) * ease;
            mp.dx = mp.x - old_x;
            mp.dy = mp.y - old_y;
        }
    }

    fn update_crumbling_bridges(&mut self, dt: f32) {
        let mut bursts = Vec::new();
        for b in &mut self.crumbling_bridges {
            if b.state == BridgeState::Shaking {
                b.timer -= dt;
                if b.timer <= 0.0 {
                    b.state = BridgeState::Broken;
                    b.timer = 2.6;
                    bursts.push((b.x + 8.0, b.y + 4.0, true));
                }
            } else if b.state == BridgeState::Broken {
                b.timer -= dt;
                if b.timer <= 0.0 {
                    b.state = BridgeState::Intact;
                    b.timer = 0.0;
                    bursts.push((b.x + 8.0, b.y + 4.0, false));
                }
            }
        }
        let bridge_color = self.level.theme.bridge_main;
        for (bx, by, broke) in bursts {
            if broke {
                self.push_sfx("crumble");
                self.spawn_burst(bx, by, bridge_color, 8, 70.0, 220.0);
            } else {
                self.spawn_burst(bx, by, Color::hex(0xfee761), 4, 38.0, 20.0);
            }
        }
    }

    fn trigger_crumbling_bridge(&mut self, tx: i32, ty: i32) {
        let mut triggered = false;
        for b in &mut self.crumbling_bridges {
            if b.tx == tx && b.ty == ty && b.state == BridgeState::Intact {
                b.state = BridgeState::Shaking;
                b.timer = 0.42;
                triggered = true;
                break;
            }
        }
        if triggered {
            self.push_sfx("crumble");
        }
    }

    fn update_flame_turrets(&mut self, dt: f32) {
        let px_mid = self.player.x + self.player.w / 2.0;
        let player_x = self.player.x;
        let hard = self.difficulty == Difficulty::Hard;
        let ng_plus = self.new_game_plus;
        let mut shots = Vec::new();
        for t in &mut self.flame_turrets {
            t.dir = if px_mid >= t.x + 8.0 { 1.0 } else { -1.0 };
            if (player_x - t.x).abs() > 175.0 {
                t.telegraph_timer = 0.0;
                continue;
            }
            t.timer -= dt;
            if t.timer <= 0.45 && t.timer > 0.0 {
                t.telegraph_timer = t.timer;
            }
            if t.timer <= 0.0 {
                t.timer = if hard { 1.85 } else { 2.35 };
                t.telegraph_timer = 0.0;
                shots.push((t.x, t.y, t.dir));
            }
        }
        for (tx, ty, dir) in shots {
            self.push_sfx("turret_fire");
            let speed = (if hard { 136.0 } else { 118.0 }) * if ng_plus { 1.1 } else { 1.0 };
            self.projectiles.push(Projectile {
                x: if dir > 0.0 { tx + 15.0 } else { tx - 6.0 },
                y: ty + 5.0,
                vx: dir * speed,
                vy: 0.0,
                w: 7.0,
                h: 5.0,
                life: 1.75,
                from_player: false,
                kind: ProjectileKind::TurretBolt,
                gravity: 0.0,
                ground_hugging: false,
                color: Color::hex(0xff5e3a),
            });
            self.spawn_burst(if dir > 0.0 { tx + 16.0 } else { tx }, ty + 7.0, Color::hex(0xff9f40), 4, 45.0, 20.0);
        }
    }

    fn update_player(&mut self, dt: f32) {
        if self.player.invuln_timer > 0.0 {
            self.player.invuln_timer -= dt;
        }
        if self.player.attack_cooldown > 0.0 {
            self.player.attack_cooldown -= dt;
        }
        if self.player.attack_timer > 0.0 {
            self.player.attack_timer -= dt;
        }
        let mut ti = self.slash_trails.len();
        while ti > 0 {
            ti -= 1;
            self.slash_trails[ti].life -= dt;
            if self.slash_trails[ti].life <= 0.0 {
                self.slash_trails.remove(ti);
            }
        }
        if self.player.down_slash_timer > 0.0 {
            self.player.down_slash_timer = (self.player.down_slash_timer - dt).max(0.0);
        }
        if self.player.dash_strike_timer > 0.0 {
            self.player.dash_strike_timer = (self.player.dash_strike_timer - dt).max(0.0);
        }
        if self.player.dash_cooldown > 0.0 {
            self.player.dash_cooldown -= dt;
        }
        if self.player.dash_timer > 0.0 {
            self.player.dash_timer = (self.player.dash_timer - dt).max(0.0);
        }

        if let Some(mp_idx) = self.player.on_platform {
            if let Some(mp) = self.moving_platforms.get(mp_idx) {
                self.player.x += mp.dx;
                self.player.y += mp.dy;
            }
        }

        let move_dir = (if self.input.right { 1.0 } else { 0.0 }) - (if self.input.left { 1.0 } else { 0.0 });

        if self.input.dash_pressed
            && self.player.dash_timer <= 0.0
            && self.player.dash_cooldown <= 0.0
            && (self.player.grounded || self.player.can_air_dash)
        {
            if move_dir != 0.0 {
                self.player.facing = move_dir;
            }
            let has_storm = self.has_relic(3);
            let meta_cd = if self.mode != GameMode::Daily { self.meta_dash_cd_mult } else { 1.0 };
            self.player.dash_timer = DASH_DURATION;
            self.player.dash_cooldown =
                (if has_storm { DASH_COOLDOWN * 0.7 } else { DASH_COOLDOWN }) * meta_cd;
            if !self.player.grounded {
                self.player.can_air_dash = false;
            }
            self.player.dash_evade_awarded = false;
            let inv_dur = DASH_DURATION + if has_storm { 0.14 } else { 0.06 };
            self.player.invuln_timer = self.player.invuln_timer.max(inv_dur);
            self.player.vx = self.player.facing * DASH_SPEED;
            self.player.vy = 0.0;
            self.player.on_platform = None;
            self.push_sfx("dash");
            let px = self.player.x + self.player.w / 2.0;
            let py = self.player.y + self.player.h / 2.0;
            self.spawn_burst(px, py, Color::hex(0x64e3ff), 7, 70.0, 20.0);
            self.emit_hud();
        }

        if self.player.wall_jump_lock > 0.0 {
            self.player.wall_jump_lock = (self.player.wall_jump_lock - dt).max(0.0);
        }
        if self.player.wall_coyote_timer > 0.0 {
            self.player.wall_coyote_timer = (self.player.wall_coyote_timer - dt).max(0.0);
        }

        if self.player.dash_timer > 0.0 {
            self.player.vx = self.player.facing * DASH_SPEED;
            self.player.vy = 0.0;
            self.player.wall_slide_dir = 0.0;
            if self.rng.next_f32() < 0.85 {
                let c = if self.rng.next_f32() > 0.4 {
                    Color::hex(0x64e3ff)
                } else {
                    Color::hex(0xfff9d6)
                };
                self.particles.push(Particle {
                    x: self.player.x + self.player.w / 2.0 + (self.rng.next_f32() - 0.5) * 4.0,
                    y: self.player.y + 3.0 + self.rng.next_f32() * 8.0,
                    vx: -self.player.facing * 24.0,
                    vy: (self.rng.next_f32() - 0.5) * 14.0,
                    life: 0.14,
                    max_life: 0.14,
                    color: c,
                    size: 2,
                    gravity: 0.0,
                });
            }
        } else {
            if self.player.wall_jump_lock <= 0.0 {
                let on_ice = self.player.grounded
                    && self.level.theme.id == "frost"
                    && self.player.on_platform.is_none();
                let braking_or_reversing = on_ice
                    && ((move_dir == 0.0 && self.player.vx.abs() > 30.0)
                        || (move_dir != 0.0 && move_dir != self.player.vx.signum() && self.player.vx.abs() > 22.0));

                if move_dir != 0.0 {
                    self.player.facing = move_dir;
                    let accel = if self.player.grounded {
                        if on_ice { GROUND_ACCEL * 0.34 } else { GROUND_ACCEL }
                    } else {
                        AIR_ACCEL
                    };
                    self.player.vx += move_dir * accel * dt;
                    let max_run = if on_ice { MOVE_SPEED * 1.12 } else { MOVE_SPEED };
                    let cap_decay = if on_ice { 95.0 } else { 420.0 };
                    if self.player.vx.abs() > max_run {
                        self.player.vx = self.player.vx.signum() * (self.player.vx.abs() - cap_decay * dt).max(max_run);
                    }
                } else {
                    let decel = if self.player.grounded {
                        if on_ice { GROUND_DECEL * 0.12 } else { GROUND_DECEL }
                    } else {
                        AIR_DECEL
                    };
                    if self.player.vx.abs() <= decel * dt {
                        self.player.vx = 0.0;
                    } else {
                        self.player.vx -= self.player.vx.signum() * decel * dt;
                    }
                }

                if (braking_or_reversing && self.rng.next_f32() < 0.52)
                    || (on_ice && self.player.vx.abs() > 86.0 && self.rng.next_f32() < 0.28)
                {
                    self.particles.push(Particle {
                        x: self.player.x + self.player.w / 2.0 + (self.rng.next_f32() - 0.5) * 4.0,
                        y: self.player.y + self.player.h - 1.0,
                        vx: -self.player.vx * 0.25 + (self.rng.next_f32() - 0.5) * 18.0,
                        vy: -14.0 - self.rng.next_f32() * 18.0,
                        life: 0.18,
                        max_life: 0.18,
                        color: if self.rng.next_f32() < 0.4 { Color::hex(0xffffff) } else { Color::hex(0xd6faff) },
                        size: 1,
                        gravity: 80.0,
                    });
                }
            }

            if self.player.grounded {
                self.player.coyote_timer = 0.11;
                self.player.wall_slide_dir = 0.0;
                self.player.wall_coyote_timer = 0.0;
            } else {
                self.player.coyote_timer = (self.player.coyote_timer - dt).max(0.0);
            }

            if self.input.jump_pressed {
                self.player.jump_buffer_timer = 0.12;
            } else {
                self.player.jump_buffer_timer = (self.player.jump_buffer_timer - dt).max(0.0);
            }

            if self.player.jump_buffer_timer > 0.0 && self.player.coyote_timer > 0.0 {
                self.player.vy = JUMP_VEL;
                self.player.grounded = false;
                self.player.on_platform = None;
                self.player.coyote_timer = 0.0;
                self.player.jump_buffer_timer = 0.0;
                self.push_sfx("jump");
                self.spawn_dust(self.player.x + self.player.w / 2.0, self.player.y + self.player.h, 5);
            } else if self.player.jump_buffer_timer > 0.0
                && !self.player.grounded
                && self.player.wall_coyote_timer > 0.0
            {
                // Crisp wall-jump away from the wall with brief momentum lock
                let wall_dir = self.player.wall_coyote_dir;
                self.player.vx = -wall_dir * WALL_JUMP_VX;
                self.player.vy = WALL_JUMP_VY;
                self.player.facing = -wall_dir;
                self.player.wall_slide_dir = 0.0;
                self.player.wall_coyote_timer = 0.0;
                self.player.wall_jump_lock = 0.12;
                self.player.jump_buffer_timer = 0.0;
                self.player.can_air_dash = true;
                self.player.can_double_jump = true;
                self.push_sfx("jump");
                let wx = if wall_dir > 0.0 {
                    self.player.x + self.player.w
                } else {
                    self.player.x
                };
                self.spawn_burst(wx, self.player.y + self.player.h * 0.65, Color::hex(0xf4f0e8), 6, 65.0, 60.0);
            } else if self.input.jump_pressed
                && !self.player.grounded
                && self.player.can_double_jump
                && self.has_relic(0)
            {
                // Feather Boots double-jump relic
                self.player.vy = JUMP_VEL * 0.94;
                self.player.can_double_jump = false;
                self.player.jump_buffer_timer = 0.0;
                self.push_sfx("jump");
                let fx = self.player.x + self.player.w / 2.0;
                let fy = self.player.y + self.player.h;
                self.spawn_burst(fx, fy, Color::hex(0xfffdf7), 6, 62.0, 35.0);
                self.spawn_burst(fx, fy, Color::hex(0x64e3ff), 4, 48.0, 20.0);
            }

            if !self.input.jump && self.player.vy < -75.0 {
                self.player.vy += FALL_GRAVITY * 1.1 * dt;
            }
        }

        if self.input.attack_pressed && self.player.attack_cooldown <= 0.0 {
            self.attack_hit_ids.clear();
            if self.player.dash_timer > 0.0 {
                self.player.dash_strike_timer = 0.18;
                self.player.down_slash_timer = 0.0;
                self.player.attack_timer = 0.18;
                self.player.attack_cooldown = 0.28;
                self.push_sfx("dash_strike");
                let (tsx, tsy, tsw, tsh) = self.get_slash_rect();
                self.slash_trails.push(SlashTrail {
                    x: tsx,
                    y: tsy,
                    w: tsw,
                    h: tsh,
                    facing: self.player.facing,
                    kind: 2,
                    life: 0.18,
                    max_life: 0.18,
                });
                let sx = self.player.x + if self.player.facing > 0.0 { self.player.w + 4.0 } else { -4.0 };
                self.spawn_burst(sx, self.player.y + self.player.h / 2.0, Color::hex(0xfee761), 8, 95.0, 25.0);
            } else if !self.player.grounded && self.input.down {
                self.player.down_slash_timer = 0.17;
                self.player.dash_strike_timer = 0.0;
                self.player.attack_timer = 0.17;
                self.player.attack_cooldown = 0.24;
                self.player.pogo_bounced_this_swing = false;
                let (tsx, tsy, tsw, tsh) = self.get_slash_rect();
                self.slash_trails.push(SlashTrail {
                    x: tsx,
                    y: tsy,
                    w: tsw,
                    h: tsh,
                    facing: self.player.facing,
                    kind: 1,
                    life: 0.16,
                    max_life: 0.16,
                });
                self.push_sfx("slash");
            } else {
                self.player.down_slash_timer = 0.0;
                self.player.dash_strike_timer = 0.0;
                self.player.attack_timer = 0.16;
                self.player.attack_cooldown = 0.28;
                let (tsx, tsy, tsw, tsh) = self.get_slash_rect();
                self.slash_trails.push(SlashTrail {
                    x: tsx,
                    y: tsy,
                    w: tsw,
                    h: tsh,
                    facing: self.player.facing,
                    kind: 0,
                    life: 0.16,
                    max_life: 0.16,
                });
                if self.player.vx.abs() < 120.0 {
                    self.player.vx += self.player.facing * 52.0;
                }
                self.push_sfx("slash");
                if self.player.fireball_charges > 0 {
                    self.player.fireball_charges -= 1;
                    let proj_x = if self.player.facing > 0.0 {
                        self.player.x + self.player.w + 1.0
                    } else {
                        self.player.x - 9.0
                    };
                    let proj_y = self.player.y + 3.0;
                    self.projectiles.push(Projectile {
                        x: proj_x,
                        y: proj_y,
                        vx: self.player.facing * 205.0,
                        vy: 0.0,
                        w: 8.0,
                        h: 8.0,
                        life: 1.5,
                        from_player: true,
                        kind: ProjectileKind::Fireball,
                        gravity: 0.0,
                        ground_hugging: false,
                        color: Color::hex(0xff9f40),
                    });
                    self.push_sfx("fireball");
                    self.spawn_burst(proj_x + 4.0, proj_y + 4.0, Color::hex(0xff9f40), 4, 40.0, 20.0);
                    self.emit_hud();
                }
            }
        }

        if self.player.dash_timer <= 0.0 {
            let g = if self.player.vy > 0.0 { FALL_GRAVITY } else { GRAVITY };
            self.player.vy = (self.player.vy + g * dt).min(MAX_FALL);
        }

        let was_grounded = self.player.grounded;
        let pre_move_vy = self.player.vy;
        self.move_player_with_collisions(dt);

        if self.player.grounded {
            self.player.can_air_dash = true;
            self.player.can_double_jump = true;
            self.player.wall_slide_dir = 0.0;
        } else if self.player.dash_timer <= 0.0 {
            let probe_top = ((self.player.y + 2.0) / TILE_SIZE).floor() as i32;
            let probe_bot = ((self.player.y + self.player.h - 2.0) / TILE_SIZE).floor() as i32;
            let left_tx = ((self.player.x - 1.5) / TILE_SIZE).floor() as i32;
            let right_tx = ((self.player.x + self.player.w + 1.5) / TILE_SIZE).floor() as i32;
            let touch_left = (probe_top..=probe_bot).any(|ty| self.is_solid(left_tx, ty));
            let touch_right = (probe_top..=probe_bot).any(|ty| self.is_solid(right_tx, ty));
            let pushing_left = touch_left && self.input.left;
            let pushing_right = touch_right && self.input.right;

            if self.player.vy > 0.0 && (pushing_left || pushing_right) {
                let dir = if pushing_left { -1.0 } else { 1.0 };
                self.player.wall_slide_dir = dir;
                self.player.wall_coyote_dir = dir;
                self.player.wall_coyote_timer = 0.11;
                if self.player.vy > WALL_SLIDE_MAX_FALL {
                    self.player.vy = WALL_SLIDE_MAX_FALL;
                }
                let wx = if dir > 0.0 {
                    self.player.x + self.player.w
                } else {
                    self.player.x - 1.0
                };
                if self.rng.next_f32() < 0.35 {
                    self.particles.push(Particle {
                        x: wx,
                        y: self.player.y + 3.0 + self.rng.next_f32() * 8.0,
                        vx: -dir * (10.0 + self.rng.next_f32() * 14.0),
                        vy: -14.0 - self.rng.next_f32() * 18.0,
                        life: 0.2,
                        max_life: 0.2,
                        color: Color::hex(0xe2e8f0),
                        size: 1,
                        gravity: 60.0,
                    });
                }
                // Subtle metallic friction sparks scraping off the wall
                if self.rng.next_f32() < 0.26 {
                    let spark_roll = self.rng.next_f32();
                    let spark_color = if spark_roll < 0.35 {
                        Color::hex(0xfffdf7)
                    } else if spark_roll < 0.72 {
                        Color::hex(0xfee761)
                    } else {
                        Color::hex(0xff9f40)
                    };
                    let life = 0.13 + self.rng.next_f32() * 0.09;
                    self.particles.push(Particle {
                        x: wx,
                        y: self.player.y + 5.0 + self.rng.next_f32() * 8.0,
                        vx: -dir * (20.0 + self.rng.next_f32() * 28.0),
                        vy: -24.0 - self.rng.next_f32() * 28.0,
                        life,
                        max_life: life,
                        color: spark_color,
                        size: 1,
                        gravity: 115.0,
                    });
                }
            } else {
                self.player.wall_slide_dir = 0.0;
                if touch_left {
                    self.player.wall_coyote_dir = -1.0;
                    self.player.wall_coyote_timer = 0.10;
                } else if touch_right {
                    self.player.wall_coyote_dir = 1.0;
                    self.player.wall_coyote_timer = 0.10;
                }
            }
        }
        if !was_grounded && self.player.grounded {
            let foot_x = self.player.x + self.player.w / 2.0;
            let foot_y = self.player.y + self.player.h;
            if self.level.theme.id == "frost" && self.player.on_platform.is_none() {
                self.spawn_burst(foot_x, foot_y - 1.0, Color::hex(0xd6faff), 6, 52.0, 120.0);
            }
            if pre_move_vy >= 190.0 {
                let heavy = pre_move_vy >= 245.0;
                self.spawn_dust(foot_x, foot_y, if heavy { 6 } else { 5 });
                self.spawn_landing_sparks(foot_x, foot_y, if heavy { 8 } else { 5 });
                if heavy {
                    self.shake(0.06, 1.0);
                }
            } else {
                self.spawn_dust(foot_x, foot_y, 4);
            }
        }

        if self.player.vx.abs() > 8.0 && self.player.grounded {
            self.player.anim_timer += dt * 11.0;
        } else {
            self.player.anim_timer += dt * 3.0;
        }

        if self.player.attack_timer > 0.0 {
            self.check_slash_hits();
        }

        // Spikes check
        let left_tx = ((self.player.x + 2.0) / TILE_SIZE).floor() as i32;
        let right_tx = ((self.player.x + self.player.w - 3.0) / TILE_SIZE).floor() as i32;
        let foot_ty = ((self.player.y + self.player.h - 2.0) / TILE_SIZE).floor() as i32;
        let mid_ty = ((self.player.y + self.player.h / 2.0) / TILE_SIZE).floor() as i32;
        if self.get_tile(left_tx, foot_ty) == b'^'
            || self.get_tile(right_tx, foot_ty) == b'^'
            || self.get_tile(left_tx, mid_ty) == b'^'
            || self.get_tile(right_tx, mid_ty) == b'^'
        {
            self.damage_player(1, -self.player.facing, false);
        }

        if self.player.y > self.world_height + 18.0 {
            self.damage_player(1, 0.0, true);
        }

        let boss_alive = self.enemies.iter().any(|e| e.kind == EnemyKind::Boss && e.alive);
        if !boss_alive {
            let dx = self.player.x + self.player.w / 2.0 - (self.goal_x + 8.0);
            let dy = self.player.y + self.player.h / 2.0 - (self.goal_y + 18.0);
            if dx.abs() < 16.0 && dy.abs() < 26.0 {
                self.complete_stage();
            }
        }
    }

    fn move_player_with_collisions(&mut self, dt: f32) {
        let prev_bottom = self.player.y + self.player.h;
        self.player.x += self.player.vx * dt;
        if self.player.x < 2.0 {
            self.player.x = 2.0;
            self.player.vx = 0.0;
        }
        if self.player.x + self.player.w > self.world_width - 2.0 {
            self.player.x = self.world_width - 2.0 - self.player.w;
            self.player.vx = 0.0;
        }

        let top_ty = ((self.player.y + 1.0) / TILE_SIZE).floor() as i32;
        let bot_ty = ((self.player.y + self.player.h - 1.0) / TILE_SIZE).floor() as i32;
        if self.player.vx > 0.0 {
            let r_tx = ((self.player.x + self.player.w) / TILE_SIZE).floor() as i32;
            for ty in top_ty..=bot_ty {
                if self.is_solid(r_tx, ty) {
                    self.player.x = r_tx as f32 * TILE_SIZE - self.player.w;
                    self.player.vx = 0.0;
                    break;
                }
            }
        } else if self.player.vx < 0.0 {
            let l_tx = (self.player.x / TILE_SIZE).floor() as i32;
            for ty in top_ty..=bot_ty {
                if self.is_solid(l_tx, ty) {
                    self.player.x = (l_tx + 1) as f32 * TILE_SIZE;
                    self.player.vx = 0.0;
                    break;
                }
            }
        }

        self.player.y += self.player.vy * dt;
        self.player.grounded = false;
        self.player.on_platform = None;

        let l_tx = ((self.player.x + 1.0) / TILE_SIZE).floor() as i32;
        let r_tx = ((self.player.x + self.player.w - 1.0) / TILE_SIZE).floor() as i32;

        if self.player.vy >= 0.0 {
            let b_ty = ((self.player.y + self.player.h) / TILE_SIZE).floor() as i32;
            let mut crumble_tile = None;
            for tx in l_tx..=r_tx {
                if self.is_solid(tx, b_ty) {
                    self.player.y = b_ty as f32 * TILE_SIZE - self.player.h;
                    self.player.vy = 0.0;
                    self.player.grounded = true;
                    break;
                }
                if self.is_one_way(tx, b_ty) && prev_bottom <= b_ty as f32 * TILE_SIZE + 4.0 {
                    self.player.y = b_ty as f32 * TILE_SIZE - self.player.h;
                    self.player.vy = 0.0;
                    self.player.grounded = true;
                    if self.get_tile(tx, b_ty) == b'V' {
                        crumble_tile = Some((tx, b_ty));
                    }
                    break;
                }
            }
            if let Some((cx, cy)) = crumble_tile {
                self.trigger_crumbling_bridge(cx, cy);
            }
            if !self.player.grounded {
                for (i, mp) in self.moving_platforms.iter().enumerate() {
                    let overlap_x = self.player.x + self.player.w > mp.x + 1.0 && self.player.x < mp.x + mp.w - 1.0;
                    if overlap_x && prev_bottom <= mp.y + 6.0 && self.player.y + self.player.h >= mp.y {
                        self.player.y = mp.y - self.player.h;
                        self.player.vy = 0.0;
                        self.player.grounded = true;
                        self.player.on_platform = Some(i);
                        break;
                    }
                }
            }
        } else {
            let t_ty = (self.player.y / TILE_SIZE).floor() as i32;
            for tx in l_tx..=r_tx {
                if self.is_solid(tx, t_ty) {
                    self.player.y = (t_ty + 1) as f32 * TILE_SIZE;
                    self.player.vy = 0.0;
                    break;
                }
            }
        }
    }

    fn move_entity_with_collision(
        &self,
        e: &mut (f32, f32, f32, f32, f32, f32, bool),
        dt: f32,
    ) -> bool {
        // (x, y, w, h, vx, vy, grounded)
        let mut hit_wall = false;
        e.0 += e.4 * dt;
        let top_ty = ((e.1 + 1.0) / TILE_SIZE).floor() as i32;
        let bot_ty = ((e.1 + e.3 - 1.0) / TILE_SIZE).floor() as i32;

        if e.4 > 0.0 {
            let r_tx = ((e.0 + e.2) / TILE_SIZE).floor() as i32;
            for ty in top_ty..=bot_ty {
                if self.is_solid(r_tx, ty) {
                    e.0 = r_tx as f32 * TILE_SIZE - e.2;
                    hit_wall = true;
                    break;
                }
            }
        } else if e.4 < 0.0 {
            let l_tx = (e.0 / TILE_SIZE).floor() as i32;
            for ty in top_ty..=bot_ty {
                if self.is_solid(l_tx, ty) {
                    e.0 = (l_tx + 1) as f32 * TILE_SIZE;
                    hit_wall = true;
                    break;
                }
            }
        }

        e.1 += e.5 * dt;
        e.6 = false;
        let l_tx = ((e.0 + 1.0) / TILE_SIZE).floor() as i32;
        let r_tx = ((e.0 + e.2 - 1.0) / TILE_SIZE).floor() as i32;
        if e.5 >= 0.0 {
            let b_ty = ((e.1 + e.3) / TILE_SIZE).floor() as i32;
            for tx in l_tx..=r_tx {
                if self.is_solid(tx, b_ty) || self.is_one_way(tx, b_ty) {
                    e.1 = b_ty as f32 * TILE_SIZE - e.3;
                    e.5 = 0.0;
                    e.6 = true;
                    break;
                }
            }
        } else {
            let t_ty = (e.1 / TILE_SIZE).floor() as i32;
            for tx in l_tx..=r_tx {
                if self.is_solid(tx, t_ty) {
                    e.1 = (t_ty + 1) as f32 * TILE_SIZE;
                    e.5 = 0.0;
                    break;
                }
            }
        }
        hit_wall
    }

    fn get_slash_rect(&self) -> (f32, f32, f32, f32) {
        let p = &self.player;
        if p.down_slash_timer > 0.0 {
            return (p.x - 5.0, p.y + p.h - 2.0, p.w + 10.0, 16.0);
        }
        if p.dash_strike_timer > 0.0 {
            let w = 28.0;
            let h = 20.0;
            let x = if p.facing > 0.0 { p.x + p.w - 4.0 } else { p.x - w + 4.0 };
            return (x, p.y - 3.0, w, h);
        }
        let w = 22.0;
        let h = 16.0;
        let x = if p.facing > 0.0 { p.x + p.w - 2.0 } else { p.x - w + 2.0 };
        (x, p.y - 1.0, w, h)
    }

    fn check_slash_hits(&mut self) {
        let (sx, sy, sw, sh) = self.get_slash_rect();
        let mut pogo_hit = false;
        let is_dash_strike = self.player.dash_strike_timer > 0.0;
        let meta_dmg = if self.mode != GameMode::Daily { self.meta_bonus_damage } else { 0 };
        let slash_damage = (if is_dash_strike { 2 } else { 1 })
            + if self.has_relic(5) { 1 } else { 0 }
            + meta_dmg;

        let mut broken_crates = Vec::new();
        for i in 0..self.crates.len() {
            let c = &self.crates[i];
            if !c.broken && rects_overlap(sx, sy, sw, sh, c.x, c.y, TILE_SIZE, TILE_SIZE) {
                broken_crates.push(i);
            }
        }
        for i in broken_crates {
            self.break_crate(i);
            pogo_hit = true;
        }

        let mut broken_walls = Vec::new();
        for i in 0..self.secret_walls.len() {
            let w = &self.secret_walls[i];
            if !w.broken && rects_overlap(sx, sy, sw, sh, w.x, w.y, TILE_SIZE, TILE_SIZE) {
                broken_walls.push(i);
            }
        }
        for i in broken_walls {
            self.break_secret_wall(i);
            pogo_hit = true;
        }

        let mut hit_enemies = Vec::new();
        for i in 0..self.enemies.len() {
            let e = &self.enemies[i];
            if e.alive
                && !self.attack_hit_ids.contains(&e.id)
                && rects_overlap(sx, sy, sw, sh, e.x, e.y, e.w, e.h)
            {
                hit_enemies.push((i, e.id, e.x + e.w / 2.0, e.y + e.h / 2.0));
            }
        }
        for (i, id, ex, ey) in hit_enemies {
            self.attack_hit_ids.push(id);
            self.hurt_enemy(i, slash_damage, 1);
            pogo_hit = true;
            if is_dash_strike {
                self.spawn_burst(ex, ey, Color::hex(0x64e3ff), 10, 95.0, 110.0);
                self.push_event(r#"{"e":"ms","type":"dash_strike_hit"}"#.to_string());
            }
        }

        // Deflect / parry incoming enemy projectiles with sword slash
        let mut parried_any = false;
        let facing_dir = self.player.facing;
        for pi in 0..self.projectiles.len() {
            let pr = &mut self.projectiles[pi];
            if !pr.from_player && rects_overlap(sx, sy, sw, sh, pr.x, pr.y, pr.w, pr.h) {
                let px = pr.x + pr.w / 2.0;
                let py = pr.y + pr.h / 2.0;
                pr.from_player = true;
                pr.vx = if pr.vx.abs() > 15.0 { -pr.vx * 1.45 } else { facing_dir * 185.0 };
                pr.vy = if pr.ground_hugging { -35.0 } else { -pr.vy * 0.45 };
                pr.life = 1.4;
                pr.color = Color::hex(0x64e3ff);
                parried_any = true;
                pogo_hit = true;
                self.spawn_burst(px, py, Color::hex(0xfffdf7), 7, 105.0, 60.0);
                self.spawn_burst(px, py, Color::hex(0x64e3ff), 8, 90.0, 45.0);
                self.add_score(50, px, py - 6.0, Color::hex(0x64e3ff));
                self.spawn_floating_text(px, py - 10.0, "PARRY!", Color::hex(0xfffdf7));
            }
        }
        if parried_any {
            self.hitstop_timer = self.hitstop_timer.max(0.055);
            self.shake(0.09, 1.8);
            self.push_sfx("parry");
            self.push_event(r#"{"e":"ms","type":"projectile_parried"}"#.to_string());
        }

        if self.player.down_slash_timer > 0.0 && !self.player.pogo_bounced_this_swing {
            if !pogo_hit {
                let min_tx = (sx / TILE_SIZE).floor() as i32;
                let max_tx = ((sx + sw - 1.0) / TILE_SIZE).floor() as i32;
                let min_ty = (sy / TILE_SIZE).floor() as i32;
                let max_ty = ((sy + sh - 1.0) / TILE_SIZE).floor() as i32;
                'outer: for ty in min_ty..=max_ty {
                    for tx in min_tx..=max_tx {
                        if self.get_tile(tx, ty) == b'^' {
                            pogo_hit = true;
                            break 'outer;
                        }
                    }
                }
            }
            if pogo_hit {
                self.player.pogo_bounced_this_swing = true;
                self.player.vy = -214.0;
                self.player.grounded = false;
                self.player.on_platform = None;
                self.player.can_air_dash = true;
                self.player.can_double_jump = true;
                self.push_sfx("pogo");
                self.spawn_burst(
                    self.player.x + self.player.w / 2.0,
                    self.player.y + self.player.h + 3.0,
                    Color::hex(0xfff9d6),
                    7,
                    70.0,
                    80.0,
                );
                self.push_event(r#"{"e":"ms","type":"pogo_bounce"}"#.to_string());
            }
        }
    }

    fn break_crate(&mut self, idx: usize) {
        let (cx, cy, loot) = {
            let c = &mut self.crates[idx];
            c.broken = true;
            (c.x, c.y, c.loot)
        };
        self.push_sfx("crate_break");
        self.shake(0.12, 2.0);
        self.spawn_burst(cx + 8.0, cy + 8.0, Color::hex(0xc9884a), 10, 90.0, 260.0);
        self.add_score(50, cx + 8.0, cy, Color::hex(0xfee761));
        self.crates_broken_in_run += 1;
        let count = self.crates_broken_in_run;
        self.push_event(format!(r#"{{"e":"ms","type":"crate_broken","cratesInRun":{count}}}"#));
        if self.has_relic(2) && self.player.fireball_charges < 9 {
            self.player.fireball_charges += 1;
            self.spawn_floating_text(cx + 8.0, cy - 8.0, "+1 FIRE", Color::hex(0xff9f40));
        }
        self.pickups.push(Pickup {
            kind: loot,
            x: cx + 3.0,
            y: cy,
            base_y: cy,
            bob_offset: 0.0,
            collected: false,
            vy: -135.0,
            from_crate: true,
        });
    }

    fn break_secret_wall(&mut self, idx: usize) {
        let (wx, wy) = {
            let w = &mut self.secret_walls[idx];
            w.broken = true;
            (w.x, w.y)
        };
        self.push_sfx("secret");
        self.shake(0.18, 2.5);
        self.spawn_burst(wx + 8.0, wy + 8.0, self.level.theme.fill_alt, 10, 95.0, 240.0);
        self.spawn_burst(wx + 8.0, wy + 8.0, Color::hex(0xfee761), 7, 75.0, 110.0);
        self.add_score(150, wx + 8.0, wy - 2.0, Color::hex(0xfee761));
        if let Some(last) = self.floating_texts.last_mut() {
            last.text = "SECRET!".to_string();
        }
    }

    fn update_projectiles(&mut self, dt: f32) {
        let mut i = self.projectiles.len();
        while i > 0 {
            i -= 1;
            let (from_player, pr_x, pr_y, pr_w, pr_h, pr_vx, pr_color, ground_hugging) = {
                let pr = &mut self.projectiles[i];
                pr.life -= dt;
                if pr.life <= 0.0 {
                    self.projectiles.remove(i);
                    continue;
                }
                if pr.gravity != 0.0 {
                    pr.vy += pr.gravity * dt;
                }
                pr.x += pr.vx * dt;
                pr.y += pr.vy * dt;
                (pr.from_player, pr.x, pr.y, pr.w, pr.h, pr.vx, pr.color, pr.ground_hugging)
            };

            if ground_hugging {
                let mid_tx = ((pr_x + pr_w / 2.0) / TILE_SIZE).floor() as i32;
                let foot_ty = ((pr_y + pr_h) / TILE_SIZE).floor() as i32;
                if self.is_solid(mid_tx, foot_ty) && self.projectiles[i].vy >= 0.0 {
                    self.projectiles[i].y = foot_ty as f32 * TILE_SIZE - pr_h;
                    let is_rock = self.projectiles[i].kind == ProjectileKind::Rock;
                    self.projectiles[i].vy = if is_rock { -75.0 } else { 0.0 };
                }
            }

            if self.rng.next_f32() < 0.55 {
                let px = self.projectiles[i].x;
                let py = self.projectiles[i].y;
                self.particles.push(Particle {
                    x: px + pr_w / 2.0 + (self.rng.next_f32() - 0.5) * 3.0,
                    y: py + pr_h / 2.0 + (self.rng.next_f32() - 0.5) * 3.0,
                    vx: -pr_vx * 0.08 + (self.rng.next_f32() - 0.5) * 14.0,
                    vy: -10.0 - self.rng.next_f32() * 12.0,
                    life: 0.14 + self.rng.next_f32() * 0.08,
                    max_life: 0.22,
                    color: pr_color,
                    size: if self.rng.next_f32() > 0.5 { 2 } else { 1 },
                    gravity: -10.0,
                });
            }

            let mut hit = false;
            let px = self.projectiles[i].x;
            let py = self.projectiles[i].y;

            if from_player {
                let mut crate_idx = None;
                for (ci, c) in self.crates.iter().enumerate() {
                    if !c.broken && rects_overlap(px, py, pr_w, pr_h, c.x, c.y, TILE_SIZE, TILE_SIZE) {
                        crate_idx = Some(ci);
                        break;
                    }
                }
                if let Some(ci) = crate_idx {
                    self.break_crate(ci);
                    hit = true;
                }
                if !hit {
                    let mut wall_idx = None;
                    for (wi, w) in self.secret_walls.iter().enumerate() {
                        if !w.broken && rects_overlap(px, py, pr_w, pr_h, w.x, w.y, TILE_SIZE, TILE_SIZE) {
                            wall_idx = Some(wi);
                            break;
                        }
                    }
                    if let Some(wi) = wall_idx {
                        self.break_secret_wall(wi);
                        hit = true;
                    }
                }
                if !hit {
                    let mut enemy_idx = None;
                    for (ei, e) in self.enemies.iter().enumerate() {
                        if e.alive && rects_overlap(px, py, pr_w, pr_h, e.x, e.y, e.w, e.h) {
                            enemy_idx = Some(ei);
                            break;
                        }
                    }
                    if let Some(ei) = enemy_idx {
                        self.hurt_enemy(ei, 1, 2);
                        hit = true;
                    }
                }
            } else if self.state == GameState::Playing
                && rects_overlap(self.player.x, self.player.y, self.player.w, self.player.h, px, py, pr_w, pr_h)
            {
                if self.player.dash_timer > 0.0 {
                    if !self.player.dash_evade_awarded {
                        self.player.dash_evade_awarded = true;
                        let fx = self.player.x + self.player.w / 2.0;
                        let fy = self.player.y + self.player.h / 2.0;
                        self.spawn_burst(fx, fy, Color::hex(0x64e3ff), 8, 80.0, 50.0);
                        self.spawn_floating_text(fx, self.player.y - 6.0, "EVADE!", Color::hex(0x64e3ff));
                        self.push_event(r#"{"e":"ms","type":"dash_evaded"}"#.to_string());
                    }
                } else {
                    let knock = if pr_vx != 0.0 {
                        pr_vx.signum()
                    } else if self.player.x < px {
                        -1.0
                    } else {
                        1.0
                    };
                    self.damage_player(1, knock, false);
                    hit = true;
                }
            }

            if !hit {
                let tx = ((px + pr_w / 2.0) / TILE_SIZE).floor() as i32;
                let check_y = if ground_hugging { py + pr_h * 0.45 } else { py + pr_h / 2.0 };
                let ty = (check_y / TILE_SIZE).floor() as i32;
                if px < 0.0 || px + pr_w > self.world_width || self.is_solid(tx, ty) {
                    hit = true;
                }
            }

            if hit {
                self.spawn_burst(px + pr_w / 2.0, py + pr_h / 2.0, pr_color, 8, 70.0, 90.0);
                self.projectiles.remove(i);
            }
        }
    }

    fn hurt_enemy(&mut self, idx: usize, amount: i32, source: u8) {
        // source: 0=stomp, 1=slash, 2=fireball
        let (is_boss, ex, ey, kind, variant, hp_after) = {
            let e = &mut self.enemies[idx];
            e.hp -= amount;
            e.hurt_timer = 0.2;
            (e.kind == EnemyKind::Boss, e.x + e.w / 2.0, e.y + e.h / 2.0, e.kind, e.boss_variant, e.hp)
        };

        if is_boss {
            if source == 2 {
                self.push_event(r#"{"e":"ms","type":"boss_damaged_fireball"}"#.to_string());
            }
            if hp_after <= 0 {
                self.enemies[idx].alive = false;
                self.enemies_defeated += 1;
                self.hitstop_timer = 0.14;
                self.shake(0.45, 4.0);
                self.push_sfx("boss_slam");
                self.push_sfx("stage_clear");
                let is_final = variant == BossVariant::Frost
                    || variant == BossVariant::Volcano
                    || variant == BossVariant::Citadel;
                self.spawn_burst(ex, ey, Color::hex(0xffca3a), 26, 130.0, 180.0);
                self.spawn_burst(ex, ey, Color::hex(0xcfd4e6), 18, 100.0, 260.0);
                let pts = if variant == BossVariant::Volcano || variant == BossVariant::Frost {
                    2000
                } else if is_final {
                    1500
                } else {
                    800
                };
                self.add_score(pts, ex, self.enemies[idx].y - 6.0, Color::hex(0xfee761));
                if self.mode != GameMode::Practice && self.mode != GameMode::Custom {
                    let dmg = self.boss_damage_taken;
                    let diff = self.difficulty.as_str();
                    let vstr = variant.as_str();
                    self.push_event(format!(
                        r#"{{"e":"ms","type":"boss_defeated","damageTakenDuringBoss":{dmg},"difficulty":"{diff}","isFinalBoss":{is_final},"bossVariant":"{vstr}"}}"#
                    ));
                }
                if self.mode == GameMode::Practice {
                    self.push_music_stop();
                    let dmg = self.boss_damage_taken;
                    let bidx = self.practice_boss_index;
                    let diff = self.difficulty.as_str();
                    self.push_event(format!(
                        r#"{{"e":"ms","type":"practice_boss_defeated","bossIndex":{bidx},"damageTakenDuringBoss":{dmg},"difficulty":"{diff}"}}"#
                    ));
                    self.clear_rank = if self.boss_damage_taken == 0 {
                        "S"
                    } else if self.boss_damage_taken <= 1 {
                        "A"
                    } else {
                        "B"
                    };
                    self.state = GameState::Victory;
                    self.victory_firework_timer = 0.25;
                }
            } else {
                self.hitstop_timer = 0.06;
                self.shake(0.18, 3.0);
                self.push_sfx("boss_hit");
                self.spawn_burst(ex, ey, Color::hex(0xff9f40), 10, 85.0, 160.0);
                if source == 1 {
                    self.enemies[idx].vx = self.player.facing * 50.0;
                }
            }
            self.emit_hud();
            return;
        }

        if hp_after <= 0 {
            self.enemies[idx].alive = false;
            self.enemies_defeated += 1;
            self.combo += 1;
            if self.combo > self.best_combo {
                self.best_combo = self.combo;
            }
            self.combo_timer = 2.6;
            let pts = 100 * self.combo;
            self.hitstop_timer = 0.04;
            self.shake(0.1, 1.5);
            if source == 0 {
                self.push_event(format!(r#"{{"e":"sfx","k":"stomp","c":{}}}"#, self.combo));
            } else {
                self.push_sfx("enemy_defeat");
            }
            let burst_color = match kind {
                EnemyKind::Slime => Color::hex(0x7ee072),
                EnemyKind::Bat => Color::hex(0xd978c4),
                EnemyKind::Wisp => Color::hex(0xff9f40),
                _ => Color::hex(0xf7a440),
            };
            self.spawn_burst(ex, ey, burst_color, 11, 80.0, 200.0);
            let txt_color = if self.combo > 1 {
                Color::hex(0xfee761)
            } else {
                Color::hex(0xffffff)
            };
            self.add_score(pts, ex, self.enemies[idx].y - 2.0, txt_color);
            if self.combo > 1 {
                if let Some(last) = self.floating_texts.last_mut() {
                    last.text = format!("+{pts} X{}", self.combo);
                }
            }
            let via_fb = source == 2;
            let combo = self.combo;
            let kind_str = match kind {
                EnemyKind::Slime => "slime",
                EnemyKind::Bat => "bat",
                EnemyKind::Beetle => "beetle",
                EnemyKind::Wisp => "wisp",
                EnemyKind::Boss => "boss",
            };
            self.push_event(format!(
                r#"{{"e":"ms","type":"enemy_defeated","combo":{combo},"viaFireball":{via_fb},"enemyKind":"{kind_str}"}}"#
            ));
            if self.has_relic(1) {
                self.vampiric_kills += 1;
                if self.vampiric_kills >= 4 {
                    self.vampiric_kills = 0;
                    if self.player.hp < self.player.max_hp {
                        self.player.hp += 1;
                        self.spawn_floating_text(
                            self.player.x + 5.0,
                            self.player.y - 8.0,
                            "+1 HP",
                            Color::hex(0x7ee072),
                        );
                        self.push_sfx("heart");
                    }
                }
            }
        }
    }

    fn damage_player(&mut self, amount: i32, knock_dir: f32, fell_in_pit: bool) {
        if !fell_in_pit && self.player.invuln_timer > 0.0 {
            return;
        }
        let px = self.player.x + self.player.w / 2.0;
        let py = self.player.y + self.player.h / 2.0;
        if !fell_in_pit && self.player.has_shield {
            self.player.has_shield = false;
            self.player.invuln_timer = 1.25;
            let dir = if knock_dir != 0.0 { knock_dir } else { -self.player.facing };
            self.player.vx = dir * 105.0;
            self.player.vy = -125.0;
            self.player.grounded = false;
            self.push_sfx("shield_break");
            self.shake(0.18, 2.5);
            self.hitstop_timer = 0.05;
            self.spawn_burst(px, py, Color::hex(0x64e3ff), 14, 105.0, 190.0);
            self.spawn_floating_text(px, self.player.y - 4.0, "BLOCKED!", Color::hex(0x64e3ff));
            self.emit_hud();
            return;
        }

        self.player.hp -= amount;
        self.stage_damage_taken += amount as u32;
        if self.enemies.iter().any(|e| {
            e.kind == EnemyKind::Boss && e.alive && (self.boss_engaged || (self.player.x - e.x).abs() < 175.0)
        }) {
            self.boss_engaged = true;
            self.boss_damage_taken += amount as u32;
        }
        self.combo = 0;
        self.combo_timer = 0.0;
        self.push_sfx("hurt");
        self.shake(0.24, 3.0);
        self.hitstop_timer = 0.06;
        self.spawn_burst(px, py, Color::hex(0xff6e4a), 12, 95.0, 220.0);

        if self.player.hp <= 0 {
            self.state = GameState::GameOver;
            self.push_music_stop();
            self.push_sfx("game_over");
            if self.score > self.high_score {
                self.high_score = self.score;
            }
            if self.mode == GameMode::Endless {
                self.push_event(format!(
                    r#"{{"e":"ms","type":"endless_floor_reached","floor":{},"score":{}}}"#,
                    self.endless_floor, self.score
                ));
            }
            self.push_event(r#"{"e":"ms","type":"player_died"}"#.to_string());
            self.emit_hud();
            return;
        }

        if fell_in_pit {
            self.player.x = self.player.spawn_x;
            self.player.y = self.player.spawn_y;
            self.player.vx = 0.0;
            self.player.vy = 0.0;
            self.player.invuln_timer = 1.6;
        } else {
            let dir = if knock_dir != 0.0 { knock_dir } else { -self.player.facing };
            self.player.vx = dir * 115.0;
            self.player.vy = -145.0;
            self.player.grounded = false;
            self.player.invuln_timer = 1.35;
        }
        self.emit_hud();
    }

    fn complete_stage(&mut self) {
        if self.mode == GameMode::BossRush {
            let par = self.level.par_time;
            let speed_bonus = ((par - self.stage_time).max(0.0) * 20.0).round() as u32;
            self.score += 500 + speed_bonus;
            if self.score > self.high_score {
                self.high_score = self.score;
            }
            if self.boss_rush_round + 1 < BOSS_RUSH_COUNT {
                let carry_fb = (self.player.fireball_charges + if self.has_relic(2) { 1 } else { 0 }).min(9);
                let carry = (
                    (self.player.hp + 1).min(self.player.max_hp),
                    self.player.has_shield,
                    carry_fb,
                );
                self.boss_rush_round += 1;
                self.push_sfx("floor_up");
                self.load_level_def(boss_rush_level(self.boss_rush_round), false, Some(carry));
                self.push_music_set(self.level.theme.music_index);
                self.spawn_floating_text(
                    self.player.x + 5.0,
                    self.player.y - 10.0,
                    &format!("ROUND {}", self.boss_rush_round + 1),
                    Color::hex(0xfee761),
                );
                self.push_event(r#"{"e":"ms","type":"shrine_offer"}"#.to_string());
                self.emit_hud();
                return;
            }
            self.push_music_stop();
            self.push_sfx("stage_clear");
            self.clear_rank = if self.total_time <= 95.0 {
                "S"
            } else if self.total_time <= 135.0 {
                "A"
            } else {
                "B"
            };
            self.push_event(format!(
                r#"{{"e":"ms","type":"boss_rush_cleared","totalTime":{:.3},"difficulty":"{}"}}"#,
                self.total_time,
                self.difficulty.as_str()
            ));
            self.push_event(format!(r#"{{"e":"ms","type":"score_reached","score":{}}}"#, self.score));
            self.state = GameState::Victory;
            self.victory_firework_timer = 0.25;
            self.emit_hud();
            return;
        }

        if self.mode == GameMode::Endless {
            let clear_pts = 250 + self.endless_floor * 40;
            self.score += clear_pts;
            if self.score > self.high_score {
                self.high_score = self.score;
            }
            self.endless_floor += 1;
            let carry_hp = if self.endless_floor % 3 == 1 {
                (self.player.hp + 1).min(self.player.max_hp)
            } else {
                self.player.hp
            };
            let carry_fb = (self.player.fireball_charges + if self.has_relic(2) { 1 } else { 0 }).min(9);
            let carry = (carry_hp, self.player.has_shield, carry_fb);
            self.push_sfx("floor_up");
            self.load_level_def(generate_endless_floor(self.endless_floor), false, Some(carry));
            self.push_music_set(self.level.theme.music_index);
            self.spawn_floating_text(
                self.player.x + 5.0,
                self.player.y - 10.0,
                &format!("FLOOR {}", self.endless_floor),
                Color::hex(0x7ee072),
            );
            self.push_event(format!(
                r#"{{"e":"ms","type":"endless_floor_reached","floor":{},"score":{}}}"#,
                self.endless_floor, self.score
            ));
            self.push_event(format!(r#"{{"e":"ms","type":"score_reached","score":{}}}"#, self.score));
            if self.endless_floor % 2 == 0 {
                self.push_event(r#"{"e":"ms","type":"shrine_offer"}"#.to_string());
            }
            self.emit_hud();
            return;
        }

        if self.mode == GameMode::Practice || self.mode == GameMode::Custom || self.mode == GameMode::Daily {
            self.push_music_stop();
            self.push_sfx("stage_clear");
            let par = self.level.par_time;
            let speed_bonus = ((par - self.stage_time).max(0.0) * 20.0).round() as u32;
            let coin_ratio = if self.total_coins_in_stage > 0 {
                self.coins as f32 / self.total_coins_in_stage as f32
            } else {
                1.0
            };
            self.time_bonus = speed_bonus;
            self.stage_bonus = match self.mode {
                GameMode::Practice => 500,
                GameMode::Daily => 600,
                _ => 300,
            };
            self.score += speed_bonus + self.stage_bonus;
            let total_ratio = (coin_ratio + (par / self.stage_time.max(10.0)).min(1.0)) / 2.0;
            self.clear_rank = if self.stage_damage_taken == 0 && total_ratio >= 0.85 {
                "S"
            } else if total_ratio >= 0.65 {
                "A"
            } else if total_ratio >= 0.45 {
                "B"
            } else {
                "C"
            };
            if self.mode == GameMode::Custom {
                self.push_event(format!(
                    r#"{{"e":"ms","type":"custom_stage_cleared","damageTaken":{},"score":{}}}"#,
                    self.stage_damage_taken, self.score
                ));
            } else if self.mode == GameMode::Daily {
                let y = self.daily_date_yyyymmdd / 10000;
                let m = (self.daily_date_yyyymmdd / 100) % 100;
                let d = self.daily_date_yyyymmdd % 100;
                self.push_event(format!(
                    r#"{{"e":"ms","type":"daily_cleared","dateKey":"{:04}-{:02}-{:02}","totalTime":{:.3},"score":{},"damageTaken":{},"clearRank":"{}","difficulty":"{}"}}"#,
                    y,
                    m,
                    d,
                    self.total_time,
                    self.score,
                    self.stage_damage_taken,
                    self.clear_rank,
                    self.difficulty.as_str()
                ));
            }
            self.spawn_burst(self.goal_x + 8.0, self.goal_y + 8.0, Color::hex(0xfee761), 20, 110.0, 140.0);
            self.state = GameState::Victory;
            self.victory_firework_timer = 0.25;
            self.emit_hud();
            return;
        }

        self.push_music_stop();
        self.push_sfx("stage_clear");
        let par = self.level.par_time;
        let speed_bonus = ((par - self.stage_time).max(0.0) * 20.0).round() as u32;
        let coin_ratio = if self.total_coins_in_stage > 0 {
            self.coins as f32 / self.total_coins_in_stage as f32
        } else {
            1.0
        };
        let clear_bonus = 300
            + if coin_ratio >= 0.85 { 250 } else { 0 }
            + if self.difficulty == Difficulty::Hard { 400 } else { 0 }
            + if self.new_game_plus { 400 } else { 0 };
        self.time_bonus = speed_bonus;
        self.stage_bonus = clear_bonus;
        self.score += speed_bonus + clear_bonus;
        if self.score > self.high_score {
            self.high_score = self.score;
        }

        let total_ratio = (coin_ratio + (par / self.stage_time.max(10.0)).min(1.0)) / 2.0;
        self.clear_rank = if total_ratio >= 0.92 {
            "S"
        } else if total_ratio >= 0.72 {
            "A"
        } else if total_ratio >= 0.5 {
            "B"
        } else {
            "C"
        };
        self.spawn_burst(self.goal_x + 8.0, self.goal_y + 8.0, Color::hex(0xfee761), 20, 110.0, 140.0);
        let all_coins = self.total_coins_in_stage > 0 && self.coins >= self.total_coins_in_stage;
        self.push_event(format!(
            r#"{{"e":"ms","type":"stage_cleared","stageIndex":{},"stageCount":{},"stageTime":{:.3},"parTime":{:.3},"damageTaken":{},"clearRank":"{}","difficulty":"{}","newGamePlus":{},"allCoinsCollected":{},"score":{},"coins":{}}}"#,
            self.stage_index,
            CAMPAIGN_COUNT,
            self.stage_time,
            par,
            self.stage_damage_taken,
            self.clear_rank,
            self.difficulty.as_str(),
            self.new_game_plus,
            all_coins,
            self.score,
            self.coins
        ));
        self.push_event(format!(r#"{{"e":"ms","type":"score_reached","score":{}}}"#, self.score));

        if self.stage_index + 1 >= CAMPAIGN_COUNT {
            self.state = GameState::Victory;
            self.victory_firework_timer = 0.25;
        } else {
            self.state = GameState::RoundSummary;
        }
        self.emit_hud();
    }

    fn is_edge_ahead(&self, e: &Enemy) -> bool {
        if !e.grounded {
            return false;
        }
        let probe_x = if e.dir > 0.0 { e.x + e.w + 2.0 } else { e.x - 2.0 };
        let probe_tx = (probe_x / TILE_SIZE).floor() as i32;
        let below_ty = ((e.y + e.h + 2.0) / TILE_SIZE).floor() as i32;
        !self.is_solid(probe_tx, below_ty) && !self.is_one_way(probe_tx, below_ty)
    }

    fn update_enemies(&mut self, dt: f32) {
        let speed_scale = (if self.difficulty == Difficulty::Hard { 1.25 } else { 1.0 })
            * (if self.new_game_plus { 1.12 } else { 1.0 });

        for i in 0..self.enemies.len() {
            if !self.enemies[i].alive {
                continue;
            }
            self.enemies[i].anim_timer += dt * 5.0;
            if self.enemies[i].hurt_timer > 0.0 {
                self.enemies[i].hurt_timer -= dt;
            }

            let kind = self.enemies[i].kind;
            match kind {
                EnemyKind::Slime => {
                    self.enemies[i].state_timer -= dt;
                    if self.enemies[i].grounded && self.enemies[i].state_timer <= 0.0 {
                        self.enemies[i].vy = -125.0;
                        self.enemies[i].vx = self.enemies[i].dir * 32.0 * speed_scale;
                        self.enemies[i].grounded = false;
                        self.enemies[i].state_timer = 1.1 + self.rng.next_f32() * 0.7;
                    } else if self.enemies[i].grounded {
                        self.enemies[i].vx *= 0.82;
                    }
                    self.enemies[i].vy = (self.enemies[i].vy + GRAVITY * dt).min(MAX_FALL);
                    let mut r = (
                        self.enemies[i].x,
                        self.enemies[i].y,
                        self.enemies[i].w,
                        self.enemies[i].h,
                        self.enemies[i].vx,
                        self.enemies[i].vy,
                        self.enemies[i].grounded,
                    );
                    let hit_wall = self.move_entity_with_collision(&mut r, dt);
                    self.enemies[i].x = r.0;
                    self.enemies[i].y = r.1;
                    self.enemies[i].vx = r.4;
                    self.enemies[i].vy = r.5;
                    self.enemies[i].grounded = r.6;
                    if hit_wall || self.is_edge_ahead(&self.enemies[i]) {
                        self.enemies[i].dir *= -1.0;
                        self.enemies[i].vx = self.enemies[i].dir * 30.0 * speed_scale;
                    }
                }
                EnemyKind::Beetle => {
                    self.enemies[i].vx = self.enemies[i].dir * 34.0 * speed_scale;
                    self.enemies[i].vy = (self.enemies[i].vy + GRAVITY * dt).min(MAX_FALL);
                    let mut r = (
                        self.enemies[i].x,
                        self.enemies[i].y,
                        self.enemies[i].w,
                        self.enemies[i].h,
                        self.enemies[i].vx,
                        self.enemies[i].vy,
                        self.enemies[i].grounded,
                    );
                    let hit_wall = self.move_entity_with_collision(&mut r, dt);
                    self.enemies[i].x = r.0;
                    self.enemies[i].y = r.1;
                    self.enemies[i].vx = r.4;
                    self.enemies[i].vy = r.5;
                    self.enemies[i].grounded = r.6;
                    if hit_wall || self.is_edge_ahead(&self.enemies[i]) {
                        self.enemies[i].dir *= -1.0;
                    }
                }
                EnemyKind::Bat => {
                    let e = &mut self.enemies[i];
                    e.x += e.dir * 38.0 * speed_scale * dt;
                    if (e.x - e.base_x).abs() > 38.0 {
                        e.dir *= -1.0;
                    }
                    e.y = e.base_y + (self.time * 4.5 + e.id as f32).sin() * 9.0;
                }
                EnemyKind::Wisp => {
                    let e = &mut self.enemies[i];
                    e.x += e.dir * 26.0 * speed_scale * dt;
                    if (e.x - e.base_x).abs() > 28.0 {
                        e.dir *= -1.0;
                    }
                    e.y = e.base_y + (self.time * 3.8 + e.id as f32).sin() * 6.0;
                }
                EnemyKind::Boss => {
                    self.update_boss(i, dt, speed_scale);
                }
            }

            if self.state != GameState::Playing {
                continue;
            }
            let (ex, ey, ew, eh) = (
                self.enemies[i].x,
                self.enemies[i].y,
                self.enemies[i].w,
                self.enemies[i].h,
            );
            if rects_overlap(self.player.x, self.player.y, self.player.w, self.player.h, ex, ey, ew, eh) {
                if self.player.dash_timer > 0.0 {
                    if !self.player.dash_evade_awarded {
                        self.player.dash_evade_awarded = true;
                        let fx = self.player.x + self.player.w / 2.0;
                        let fy = self.player.y + self.player.h / 2.0;
                        self.spawn_burst(fx, fy, Color::hex(0x64e3ff), 8, 80.0, 50.0);
                        self.spawn_floating_text(fx, self.player.y - 6.0, "EVADE!", Color::hex(0x64e3ff));
                        self.push_event(r#"{"e":"ms","type":"dash_evaded"}"#.to_string());
                    }
                    continue;
                }
                let player_bottom = self.player.y + self.player.h;
                let stompable = kind != EnemyKind::Wisp;
                let is_stomp = stompable && self.player.vy > 0.0 && player_bottom - self.player.vy * dt <= ey + 8.0;
                if is_stomp {
                    self.player.vy = if kind == EnemyKind::Boss { -235.0 } else { STOMP_VEL };
                    self.player.grounded = false;
                    self.hurt_enemy(i, 1, 0);
                } else {
                    let knock = if self.player.x + self.player.w / 2.0 < ex + ew / 2.0 {
                        -1.0
                    } else {
                        1.0
                    };
                    self.damage_player(1, knock, false);
                }
            }
        }
    }

    fn update_boss(&mut self, i: usize, dt: f32, speed_scale: f32) {
        let p_x = self.player.x;
        let p_y = self.player.y;
        let b = &self.enemies[i];
        let dist_x = p_x - b.x;
        let variant = b.boss_variant;
        let enraged = b.hp <= (b.max_hp + 1) / 2;
        let cadence = (if enraged { 0.80 } else { 1.0 }) * (if self.new_game_plus { 0.88 } else { 1.0 });

        if enraged && !b.enraged {
            let bx = b.x + b.w / 2.0;
            let by = b.y + b.h / 2.0;
            let b_top = b.y - 6.0;
            self.enemies[i].enraged = true;
            self.shake(0.28, 3.0);
            self.push_event(format!(r#"{{"e":"sfx","k":"boss_telegraph","v":"{}"}}"#, variant.as_str()));
            let aura_c = if variant == BossVariant::Frost {
                Color::hex(0x64e3ff)
            } else {
                Color::hex(0xff5e3a)
            };
            self.spawn_burst(bx, by, aura_c, 16, 95.0, 90.0);
            self.spawn_burst(bx, by, Color::hex(0xfee761), 10, 75.0, 60.0);
            self.spawn_floating_text(bx, b_top, "ENRAGED!", Color::hex(0xff5e3a));
        }

        let b = &self.enemies[i];
        if dist_x.abs() > 155.0 && b.boss_phase == BossPhase::Idle && b.hp == b.max_hp {
            let mut r = (b.x, b.y, b.w, b.h, b.vx, (b.vy + GRAVITY * dt).min(MAX_FALL), b.grounded);
            self.move_entity_with_collision(&mut r, dt);
            let bm = &mut self.enemies[i];
            bm.x = r.0;
            bm.y = r.1;
            bm.vx = r.4;
            bm.vy = r.5;
            bm.grounded = r.6;
            return;
        }

        if b.enraged && self.rng.next_f32() < 0.38 {
            let ex_c = b.x + b.w / 2.0 + (self.rng.next_f32() - 0.5) * (b.w + 4.0);
            let ey_c = b.y + b.h * (0.2 + self.rng.next_f32() * 0.75);
            let sc = if variant == BossVariant::Frost {
                if self.rng.next_f32() < 0.5 { Color::hex(0xd6faff) } else { Color::hex(0x64e3ff) }
            } else if self.rng.next_f32() < 0.5 {
                Color::hex(0xfee761)
            } else {
                Color::hex(0xff5e3a)
            };
            self.particles.push(Particle {
                x: ex_c,
                y: ey_c,
                vx: (self.rng.next_f32() - 0.5) * 16.0,
                vy: -24.0 - self.rng.next_f32() * 18.0,
                life: 0.22,
                max_life: 0.22,
                color: sc,
                size: 1,
                gravity: -18.0,
            });
        }

        let telegraph_color = match variant {
            BossVariant::Meadow => Color::hex(0xa7f070),
            BossVariant::Canyon => Color::hex(0xff9f40),
            BossVariant::Spire => Color::hex(0x64e3ff),
            BossVariant::Volcano => Color::hex(0xff5e3a),
            BossVariant::Citadel => Color::hex(0xfee761),
            BossVariant::Frost => Color::hex(0x64e3ff),
        };

        let mut spawn_telegraph_burst = false;
        let mut spawn_cast_sfx = false;
        let mut spawn_slam_shock = false;
        let mut spawn_jump_dust = false;
        let mut spawn_charge_dust = false;
        let mut new_projs: Vec<Projectile> = Vec::new();
        let mut shake_req: Option<(f32, f32)> = None;
        let arena_min_x = self.enemies[i].arena_min_x;
        let arena_max_x = self.enemies[i].arena_max_x;

        {
            let bm = &mut self.enemies[i];
            bm.state_timer -= dt;
            bm.vy = (bm.vy + GRAVITY * dt).min(MAX_FALL);

            match bm.boss_phase {
                BossPhase::Idle => {
                    bm.vx *= 0.84;
                    bm.dir = if dist_x >= 0.0 { 1.0 } else { -1.0 };
                    if bm.state_timer <= 0.0 {
                        if bm.boss_jump_count >= 1 {
                            bm.boss_phase = BossPhase::Telegraph;
                            bm.state_timer = (if variant == BossVariant::Citadel
                                || variant == BossVariant::Volcano
                                || variant == BossVariant::Frost
                            {
                                0.62
                            } else {
                                0.56
                            }) * cadence;
                            bm.boss_jump_count = 0;
                            spawn_telegraph_burst = true;
                        } else {
                            bm.boss_phase = BossPhase::Jump;
                            bm.vy = if variant == BossVariant::Spire { -195.0 } else { -215.0 };
                            bm.vx = bm.dir * (if variant == BossVariant::Canyon { 76.0 } else { 64.0 }) * speed_scale;
                            bm.grounded = false;
                            bm.state_timer = 1.15;
                            bm.boss_jump_count += 1;
                        }
                    }
                }
                BossPhase::Telegraph => {
                    bm.vx *= 0.78;
                    bm.dir = if dist_x >= 0.0 { 1.0 } else { -1.0 };
                    if self.rng.next_f32() < 0.45 {
                        self.particles.push(Particle {
                            x: bm.x + bm.w / 2.0 + (self.rng.next_f32() - 0.5) * 14.0,
                            y: bm.y + bm.h / 2.0 + (self.rng.next_f32() - 0.5) * 12.0,
                            vx: (self.rng.next_f32() - 0.5) * 20.0,
                            vy: -18.0 - self.rng.next_f32() * 14.0,
                            life: 0.16,
                            max_life: 0.16,
                            color: telegraph_color,
                            size: 2,
                            gravity: -15.0,
                        });
                    }
                    if bm.state_timer <= 0.0 {
                        spawn_cast_sfx = true;
                        match variant {
                            BossVariant::Meadow => {
                                let speeds: &[f32] = if enraged { &[54.0, 92.0, 130.0] } else { &[66.0, 108.0] };
                                for &speed_x in speeds {
                                    new_projs.push(Projectile {
                                        x: bm.x + bm.w / 2.0 - 3.0,
                                        y: bm.y + 2.0,
                                        vx: bm.dir * speed_x * speed_scale,
                                        vy: -175.0,
                                        w: 6.0,
                                        h: 6.0,
                                        life: 2.2,
                                        from_player: false,
                                        kind: ProjectileKind::Spore,
                                        gravity: 300.0,
                                        ground_hugging: false,
                                        color: Color::hex(0xa7f070),
                                    });
                                }
                                bm.boss_phase = if enraged { BossPhase::Slam } else { BossPhase::Jump };
                                bm.vy = if enraged { -195.0 } else { -165.0 };
                                bm.vx = bm.dir * (if enraged { 56.0 } else { 48.0 }) * speed_scale;
                                bm.grounded = false;
                                bm.state_timer = 1.05;
                            }
                            BossVariant::Canyon => {
                                let rocks: &[(f32, f32)] = if enraged {
                                    &[(94.0, -105.0), (128.0, -130.0)]
                                } else {
                                    &[(108.0, -95.0)]
                                };
                                for &(rx, rvy) in rocks {
                                    new_projs.push(Projectile {
                                        x: if bm.dir > 0.0 { bm.x + bm.w } else { bm.x - 8.0 },
                                        y: bm.y + bm.h - 10.0,
                                        vx: bm.dir * rx * speed_scale,
                                        vy: rvy,
                                        w: 8.0,
                                        h: 8.0,
                                        life: 2.0,
                                        from_player: false,
                                        kind: ProjectileKind::Rock,
                                        gravity: 280.0,
                                        ground_hugging: true,
                                        color: Color::hex(0xf7c56a),
                                    });
                                }
                                bm.boss_phase = BossPhase::Charge;
                                bm.state_timer = 0.85;
                                bm.vx = bm.dir * (if enraged { 144.0 } else { 124.0 }) * speed_scale;
                            }
                            BossVariant::Spire => {
                                let aim_y = p_y - bm.y;
                                let spreads: &[f32] = if enraged {
                                    &[-54.0, -27.0, 0.0, 27.0, 54.0]
                                } else {
                                    &[-34.0, 0.0, 34.0]
                                };
                                for &spread_vy in spreads {
                                    new_projs.push(Projectile {
                                        x: if bm.dir > 0.0 { bm.x + bm.w } else { bm.x - 6.0 },
                                        y: bm.y + 6.0,
                                        vx: bm.dir * (if enraged { 124.0 } else { 116.0 }) * speed_scale,
                                        vy: spread_vy + (aim_y * 0.35).clamp(-24.0, 24.0),
                                        w: 6.0,
                                        h: 6.0,
                                        life: 2.1,
                                        from_player: false,
                                        kind: ProjectileKind::Orb,
                                        gravity: 0.0,
                                        ground_hugging: false,
                                        color: Color::hex(0x64e3ff),
                                    });
                                }
                                bm.vy = -55.0;
                                bm.boss_phase = BossPhase::Idle;
                                bm.state_timer = 0.78 * cadence;
                            }
                            BossVariant::Volcano => {
                                let meteors: &[f32] = if enraged {
                                    &[38.0, 72.0, 108.0, 144.0]
                                } else {
                                    &[48.0, 86.0, 124.0]
                                };
                                for &speed_x in meteors {
                                    new_projs.push(Projectile {
                                        x: bm.x + bm.w / 2.0 - 4.0,
                                        y: bm.y + 2.0,
                                        vx: bm.dir * speed_x * speed_scale,
                                        vy: -195.0,
                                        w: 7.0,
                                        h: 7.0,
                                        life: 2.2,
                                        from_player: false,
                                        kind: ProjectileKind::Meteor,
                                        gravity: 280.0,
                                        ground_hugging: false,
                                        color: Color::hex(0xff5e3a),
                                    });
                                }
                                bm.boss_phase = BossPhase::Slam;
                                bm.vy = if enraged { -255.0 } else { -235.0 };
                                bm.vx = bm.dir * (if enraged { 76.0 } else { 66.0 }) * speed_scale;
                                bm.grounded = false;
                                bm.state_timer = 1.1;
                            }
                            BossVariant::Citadel => {
                                if enraged {
                                    for side in [-1.0f32, 1.0f32] {
                                        new_projs.push(Projectile {
                                            x: bm.x + bm.w / 2.0 - 3.0,
                                            y: bm.y + 4.0,
                                            vx: side * 82.0 * speed_scale,
                                            vy: -55.0,
                                            w: 6.0,
                                            h: 6.0,
                                            life: 2.0,
                                            from_player: false,
                                            kind: ProjectileKind::Orb,
                                            gravity: 65.0,
                                            ground_hugging: false,
                                            color: Color::hex(0xfee761),
                                        });
                                    }
                                }
                                bm.boss_phase = BossPhase::Slam;
                                bm.vy = if enraged { -275.0 } else { -255.0 };
                                bm.vx = bm.dir * (if enraged { 80.0 } else { 72.0 }) * speed_scale;
                                bm.grounded = false;
                                bm.state_timer = 1.1;
                            }
                            BossVariant::Frost => {
                                let aim_y = p_y - bm.y;
                                let shards: &[f32] = if enraged {
                                    &[-44.0, -22.0, 0.0, 22.0, 44.0]
                                } else {
                                    &[-24.0, 0.0, 24.0]
                                };
                                let shard_vx = if enraged { 152.0 } else { 134.0 };
                                for &spread_vy in shards {
                                    new_projs.push(Projectile {
                                        x: if bm.dir > 0.0 { bm.x + bm.w } else { bm.x - 8.0 },
                                        y: bm.y + 7.0,
                                        vx: bm.dir * shard_vx * speed_scale,
                                        vy: spread_vy + (aim_y * 0.25).clamp(-18.0, 18.0),
                                        w: 8.0,
                                        h: 5.0,
                                        life: 2.0,
                                        from_player: false,
                                        kind: ProjectileKind::IceShard,
                                        gravity: 0.0,
                                        ground_hugging: false,
                                        color: Color::hex(0x64e3ff),
                                    });
                                }
                                let do_slam = enraged || ((self.time * 2.0) as u32 + bm.hp as u32) % 2 == 0;
                                bm.boss_phase = if do_slam { BossPhase::Slam } else { BossPhase::Jump };
                                bm.vy = if enraged { -245.0 } else if do_slam { -220.0 } else { -202.0 };
                                bm.vx = bm.dir * (if enraged { 78.0 } else { 66.0 }) * speed_scale;
                                bm.grounded = false;
                                bm.state_timer = 1.1;
                            }
                        }
                    }
                }
                BossPhase::Charge => {
                    let c_speed = if variant == BossVariant::Canyon {
                        if enraged { 144.0 } else { 124.0 }
                    } else {
                        96.0
                    };
                    bm.vx = bm.dir * c_speed * speed_scale;
                    if self.rng.next_f32() < 0.6 {
                        spawn_charge_dust = true;
                    }
                    if bm.state_timer <= 0.0 || bm.x <= arena_min_x + 4.0 || bm.x >= arena_max_x - 4.0 {
                        bm.boss_phase = BossPhase::Idle;
                        bm.state_timer = 0.78 * cadence;
                        bm.vx = 0.0;
                        shake_req = Some((0.16, 2.0));
                    }
                }
                BossPhase::Slam => {
                    if bm.grounded && bm.vy >= 0.0 && bm.state_timer < 0.95 {
                        spawn_slam_shock = true;
                        bm.boss_phase = BossPhase::Idle;
                        bm.state_timer = 0.76 * cadence;
                        bm.vx = 0.0;
                    }
                }
                BossPhase::Jump => {
                    if bm.grounded && bm.vy >= 0.0 && bm.state_timer < 0.98 {
                        spawn_jump_dust = true;
                        bm.boss_phase = BossPhase::Idle;
                        bm.state_timer = 0.68 * cadence;
                        bm.vx = 0.0;
                    }
                }
            }
        }

        let (bx, by, bw, bh) = (
            self.enemies[i].x,
            self.enemies[i].y,
            self.enemies[i].w,
            self.enemies[i].h,
        );
        if spawn_telegraph_burst {
            self.push_event(format!(r#"{{"e":"sfx","k":"boss_telegraph","v":"{}"}}"#, variant.as_str()));
            self.spawn_burst(bx + bw / 2.0, by + 4.0, telegraph_color, 8, 55.0, 20.0);
        }
        if spawn_cast_sfx {
            self.push_event(format!(r#"{{"e":"sfx","k":"boss_cast","v":"{}"}}"#, variant.as_str()));
        }
        self.projectiles.extend(new_projs);
        if spawn_charge_dust {
            self.spawn_dust(bx + bw / 2.0, by + bh, 1);
        }
        if spawn_jump_dust {
            self.push_sfx("boss_slam");
            self.shake(0.2, 2.5);
            self.spawn_dust(bx + bw / 2.0, by + bh, 8);
        }
        if spawn_slam_shock {
            self.push_sfx("boss_slam");
            self.shake(0.32, 3.5);
            self.spawn_dust(bx + bw / 2.0, by + bh, 12);
            let shock_color = if variant == BossVariant::Frost {
                Color::hex(0x64e3ff)
            } else {
                Color::hex(0xfee761)
            };
            if variant == BossVariant::Frost {
                self.spawn_burst(bx + bw / 2.0, by + bh - 2.0, Color::hex(0xd6faff), 12, 105.0, 120.0);
                if enraged {
                    for dir in [-1.0f32, 1.0f32] {
                        self.projectiles.push(Projectile {
                            x: bx + bw / 2.0 - 4.0,
                            y: by + 4.0,
                            vx: dir * 68.0 * speed_scale,
                            vy: -175.0,
                            w: 8.0,
                            h: 5.0,
                            life: 2.1,
                            from_player: false,
                            kind: ProjectileKind::IceShard,
                            gravity: 340.0,
                            ground_hugging: false,
                            color: Color::hex(0xd6faff),
                        });
                    }
                }
            }
            let speed = if enraged { 148.0 } else { 122.0 };
            for dir in [-1.0f32, 1.0f32] {
                self.projectiles.push(Projectile {
                    x: bx + bw / 2.0 - 4.0,
                    y: by + bh - 9.0,
                    vx: dir * speed,
                    vy: 0.0,
                    w: 8.0,
                    h: 9.0,
                    life: 1.6,
                    from_player: false,
                    kind: ProjectileKind::Shockwave,
                    gravity: 0.0,
                    ground_hugging: true,
                    color: shock_color,
                });
            }
        }
        if let Some((dur, mag)) = shake_req {
            self.shake(dur, mag);
        }

        let mut r = (
            self.enemies[i].x,
            self.enemies[i].y,
            self.enemies[i].w,
            self.enemies[i].h,
            self.enemies[i].vx,
            self.enemies[i].vy,
            self.enemies[i].grounded,
        );
        self.move_entity_with_collision(&mut r, dt);
        let bm = &mut self.enemies[i];
        bm.x = r.0;
        bm.y = r.1;
        bm.vx = r.4;
        bm.vy = r.5;
        bm.grounded = r.6;
        if bm.x < arena_min_x {
            bm.x = arena_min_x;
            bm.dir = 1.0;
        } else if bm.x > arena_max_x {
            bm.x = arena_max_x;
            bm.dir = -1.0;
        }
    }

    fn update_pickups(&mut self, dt: f32) {
        let mut collected_events = Vec::new();
        for i in 0..self.pickups.len() {
            if self.pickups[i].collected {
                continue;
            }
            if self.pickups[i].from_crate {
                self.pickups[i].vy += GRAVITY * 0.8 * dt;
                self.pickups[i].y += self.pickups[i].vy * dt;
                if self.pickups[i].y >= self.pickups[i].base_y - 4.0 {
                    self.pickups[i].y = self.pickups[i].base_y - 4.0;
                    self.pickups[i].base_y = self.pickups[i].y;
                    self.pickups[i].vy = 0.0;
                    self.pickups[i].from_crate = false;
                }
            } else {
                self.pickups[i].y = self.pickups[i].base_y + (self.time * 4.0 + self.pickups[i].bob_offset).sin() * 2.5;
            }

            if self.state != GameState::Playing {
                continue;
            }
            let it = &self.pickups[i];
            if rects_overlap(self.player.x, self.player.y, self.player.w, self.player.h, it.x - 1.0, it.y - 1.0, 10.0, 10.0) {
                collected_events.push((i, it.kind, it.x, it.y));
            }
        }
        for (i, kind, ix, iy) in collected_events {
            self.pickups[i].collected = true;
            match kind {
                PickupKind::Coin => {
                    self.coins += 1;
                    self.push_sfx("coin");
                    self.spawn_burst(ix + 4.0, iy + 4.0, Color::hex(0xfee761), 6, 55.0, 110.0);
                    self.add_score(100, ix + 4.0, iy - 2.0, Color::hex(0xfee761));
                    if !self.all_coins_emitted && self.total_coins_in_stage > 0 && self.coins >= self.total_coins_in_stage {
                        self.all_coins_emitted = true;
                        self.push_event(format!(
                            r#"{{"e":"ms","type":"all_coins_in_stage","stageIndex":{}}}"#,
                            self.stage_index
                        ));
                    }
                }
                PickupKind::Gem => {
                    self.push_sfx("gem");
                    self.spawn_burst(ix + 5.0, iy + 5.0, Color::hex(0x3acbe8), 10, 75.0, 120.0);
                    self.add_score(250, ix + 5.0, iy - 2.0, Color::hex(0x7ce8ff));
                }
                PickupKind::Heart => {
                    self.push_sfx("heart");
                    if self.player.hp < self.player.max_hp {
                        self.player.hp += 1;
                        self.spawn_floating_text(ix + 5.0, iy - 2.0, "+1 HP", Color::hex(0xff99a1));
                    } else {
                        self.add_score(300, ix + 5.0, iy - 2.0, Color::hex(0xff99a1));
                    }
                    self.spawn_burst(ix + 5.0, iy + 5.0, Color::hex(0xff99a1), 9, 65.0, 100.0);
                }
                PickupKind::Shield => {
                    self.player.has_shield = true;
                    self.push_sfx("powerup");
                    self.spawn_burst(ix + 6.0, iy + 6.0, Color::hex(0x64e3ff), 12, 85.0, 110.0);
                    self.spawn_floating_text(ix + 6.0, iy - 3.0, "+SHIELD", Color::hex(0x64e3ff));
                }
                PickupKind::Fireball => {
                    self.player.fireball_charges += 8;
                    self.push_sfx("powerup");
                    self.spawn_burst(ix + 6.0, iy + 6.0, Color::hex(0xff9f40), 12, 85.0, 100.0);
                    self.spawn_floating_text(ix + 6.0, iy - 3.0, "+8 FIRE", Color::hex(0xfee761));
                }
                PickupKind::Relic => {
                    self.relic_found_in_stage = true;
                    self.push_sfx("secret");
                    self.spawn_burst(ix + 6.0, iy + 6.0, Color::hex(0xfee761), 16, 95.0, 90.0);
                    self.add_score(500, ix + 6.0, iy - 3.0, Color::hex(0xfee761));
                    if let Some(last) = self.floating_texts.last_mut() {
                        last.text = "RELIC!".to_string();
                    }
                    self.push_event(format!(
                        r#"{{"e":"ms","type":"relic_found","stageIndex":{}}}"#,
                        self.stage_index
                    ));
                }
            }
            self.emit_hud();
        }
    }

    fn update_springs_and_checkpoints(&mut self, dt: f32) {
        let mut spring_bursts = Vec::new();
        for s in &mut self.springs {
            if s.bounce_timer > 0.0 {
                s.bounce_timer -= dt;
            }
            if self.state != GameState::Playing {
                continue;
            }
            if self.player.vy >= 0.0
                && rects_overlap(
                    self.player.x,
                    self.player.y + self.player.h - 4.0,
                    self.player.w,
                    6.0,
                    s.x + 1.0,
                    s.y,
                    14.0,
                    10.0,
                )
            {
                self.player.vy = SPRING_VEL;
                self.player.grounded = false;
                self.player.y = s.y - self.player.h;
                s.bounce_timer = 0.28;
                spring_bursts.push((s.x + 8.0, s.y + 2.0));
            }
        }
        for (sx, sy) in spring_bursts {
            self.push_sfx("spring");
            self.spawn_burst(sx, sy, Color::hex(0xf4f0e8), 6, 65.0, 100.0);
        }

        let mut cp_activated = Vec::new();
        for cp in &mut self.checkpoints {
            if cp.activated {
                cp.wave_timer += dt * 7.0;
                continue;
            }
            if self.state != GameState::Playing {
                continue;
            }
            if (self.player.x + self.player.w / 2.0 - (cp.x + 8.0)).abs() < 14.0
                && (self.player.y + self.player.h - (cp.y + 24.0)).abs() < 26.0
            {
                cp.activated = true;
                self.checkpoint_reached = true;
                self.player.spawn_x = cp.x + 3.0;
                self.player.spawn_y = cp.y + 8.0;
                cp_activated.push((cp.x + 8.0, cp.y));
            }
        }
        for (cx, cy) in cp_activated {
            self.push_sfx("checkpoint");
            self.spawn_burst(cx, cy + 6.0, Color::hex(0xfee761), 12, 70.0, 120.0);
            self.spawn_floating_text(cx, cy - 2.0, "SAVED!", Color::hex(0xfee761));
            self.emit_hud();
        }
    }

    fn update_particles(&mut self, dt: f32) {
        let mut i = self.particles.len();
        while i > 0 {
            i -= 1;
            let pt = &mut self.particles[i];
            pt.life -= dt;
            if pt.life <= 0.0 {
                self.particles.remove(i);
                continue;
            }
            pt.vy += pt.gravity * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
        }
    }

    fn get_active_weather_count(&self) -> usize {
        match self.level.theme.weather {
            WeatherKind::SnowSquall => (54.0 + self.weather_gust * 56.0).round() as usize,
            WeatherKind::AshEmbers => 90,
            WeatherKind::Rain => (48.0 + self.weather_gust * 32.0).round() as usize,
            WeatherKind::Dust => (28.0 + self.weather_gust * 38.0).round() as usize,
            WeatherKind::Pollen => 26,
        }
    }

    fn update_weather(&mut self, dt: f32) {
        let weather = self.level.theme.weather;
        let delta_cam_x = self.cam_x - self.prev_cam_x;
        self.prev_cam_x = self.cam_x;

        self.weather_gust = match weather {
            WeatherKind::SnowSquall => {
                let w = (self.time * 0.58).sin() * 0.5 + 0.5;
                let s = (self.time * 1.45 + 1.1).sin() * 0.5 + 0.5;
                (w.powf(1.55) * 0.85 + s * 0.2).min(1.0)
            }
            WeatherKind::AshEmbers => {
                let w = (self.time * 0.72).sin() * 0.5 + 0.5;
                0.35 + w * 0.65
            }
            WeatherKind::Dust => {
                let w = (self.time * 0.65).sin() * 0.5 + 0.5;
                0.2 + w * w * 0.8
            }
            WeatherKind::Rain => {
                let w = (self.time * 0.8).sin() * 0.5 + 0.5;
                0.35 + w * 0.65
            }
            WeatherKind::Pollen => {
                let w = (self.time * 0.5).sin() * 0.5 + 0.5;
                0.3 + w * 0.4
            }
        };

        let active = self.get_active_weather_count().min(self.weather_particles.len());
        let vw = VIEW_WIDTH as f32;
        let vh = VIEW_HEIGHT as f32;
        for pt in self.weather_particles.iter_mut().take(active) {
            let parallax = if pt.layer == 0 { 0.45 } else { 1.05 };
            pt.x -= delta_cam_x * parallax;

            match weather {
                WeatherKind::SnowSquall => {
                    let base_vx = -(30.0 + self.weather_gust * 135.0) * if pt.layer == 0 { 0.68 } else { 1.1 };
                    let base_vy = (34.0 + self.weather_gust * 46.0) * if pt.layer == 0 { 0.72 } else { 1.12 };
                    pt.vx = base_vx + (self.time * 4.5 + pt.phase).sin() * 14.0;
                    pt.vy = base_vy + (self.time * 3.2 + pt.phase).cos() * 6.0;
                }
                WeatherKind::AshEmbers => {
                    if pt.variant == 0 {
                        pt.vx = -12.0 - self.weather_gust * 26.0 + (self.time * 3.4 + pt.phase).sin() * 20.0;
                        pt.vy = if pt.layer == 1 {
                            14.0 + (self.time * 2.4 + pt.phase).sin() * 22.0
                        } else {
                            20.0 + (self.time * 2.0 + pt.phase).cos() * 10.0
                        };
                    } else {
                        pt.vx = -10.0 - self.weather_gust * 18.0 + (self.time * 1.9 + pt.phase).sin() * 11.0;
                        pt.vy = (18.0 + (pt.size - 1) as f32 * 8.0) * if pt.layer == 0 { 0.75 } else { 1.05 };
                    }
                }
                WeatherKind::Rain => {
                    pt.vx = (-36.0 - self.weather_gust * 34.0) * if pt.layer == 0 { 0.8 } else { 1.0 };
                    pt.vy = (155.0 + self.weather_gust * 45.0) * if pt.layer == 0 { 0.8 } else { 1.1 };
                }
                WeatherKind::Dust => {
                    pt.vx = -(46.0 + self.weather_gust * 115.0) * if pt.layer == 0 { 0.7 } else { 1.1 };
                    pt.vy = 9.0 + (self.time * 3.0 + pt.phase).sin() * 12.0;
                }
                WeatherKind::Pollen => {
                    pt.vx = -8.0 + (self.time * 1.6 + pt.phase).sin() * 10.0;
                    pt.vy = 7.0 + (self.time * 2.1 + pt.phase).cos() * 5.0;
                }
            }

            pt.x = (pt.x + pt.vx * dt).rem_euclid(vw);
            pt.y = (pt.y + pt.vy * dt).rem_euclid(vh);
        }
    }

    fn update_floating_texts(&mut self, dt: f32) {
        let mut i = self.floating_texts.len();
        while i > 0 {
            i -= 1;
            self.floating_texts[i].life -= dt;
            if self.floating_texts[i].life <= 0.0 {
                self.floating_texts.remove(i);
            } else {
                self.floating_texts[i].y -= 24.0 * dt;
            }
        }
    }

    fn update_camera(&mut self, dt: f32) {
        let look_ahead = if self.state == GameState::TitleMenu {
            30.0
        } else {
            self.player.facing * 24.0
        };
        let target_x = self.player.x + self.player.w / 2.0 - VIEW_WIDTH as f32 / 2.0 + look_ahead;
        let max_cam_x = (self.world_width - VIEW_WIDTH as f32).max(0.0);
        let clamped_x = target_x.clamp(0.0, max_cam_x);
        self.cam_x += (clamped_x - self.cam_x) * (dt * 6.5).min(1.0);
        self.cam_y = (self.world_height - VIEW_HEIGHT as f32).max(0.0);
    }

    fn add_score(&mut self, points: u32, x: f32, y: f32, color: Color) {
        let mult = (if self.difficulty == Difficulty::Hard { 2 } else { 1 })
            * (if self.new_game_plus { 2 } else { 1 });
        let mut total = points * mult;
        if self.has_relic(4) {
            total = (total * 3 + 1) / 2;
        }
        self.score += total;
        if self.score > self.high_score {
            self.high_score = self.score;
        }
        self.push_event(format!(r#"{{"e":"ms","type":"score_reached","score":{}}}"#, self.score));
        self.spawn_floating_text(x, y, &format!("+{total}"), color);
    }

    fn spawn_floating_text(&mut self, x: f32, y: f32, text: &str, color: Color) {
        self.floating_texts.push(FloatingText {
            x,
            y,
            text: text.to_string(),
            color,
            life: 0.72,
        });
    }

    fn spawn_burst(&mut self, x: f32, y: f32, color: Color, count: usize, speed: f32, gravity: f32) {
        for i in 0..count {
            let angle = (core::f32::consts::TAU * i as f32) / count as f32 + (self.rng.next_f32() - 0.5) * 0.6;
            let mag = speed * (0.45 + self.rng.next_f32() * 0.65);
            let life = 0.25 + self.rng.next_f32() * 0.25;
            let size = if self.rng.next_f32() > 0.4 { 2 } else { 1 };
            self.particles.push(Particle {
                x,
                y,
                vx: angle.cos() * mag,
                vy: angle.sin() * mag - 25.0,
                life,
                max_life: 0.5,
                color,
                size,
                gravity,
            });
        }
    }

    fn spawn_dust(&mut self, x: f32, y: f32, count: usize) {
        for _ in 0..count {
            let dx = (self.rng.next_f32() - 0.5) * 8.0;
            let vx = (self.rng.next_f32() - 0.5) * 32.0;
            let vy = -12.0 - self.rng.next_f32() * 20.0;
            let life = 0.22 + self.rng.next_f32() * 0.14;
            self.particles.push(Particle {
                x: x + dx,
                y: y - 1.0,
                vx,
                vy,
                life,
                max_life: 0.36,
                color: Color::hex(0xf4f0e8),
                size: 2,
                gravity: 30.0,
            });
        }
    }

    fn spawn_landing_sparks(&mut self, x: f32, y: f32, count: usize) {
        for i in 0..count {
            let side = if i % 2 == 0 { -1.0 } else { 1.0 };
            let dx = side * (2.0 + self.rng.next_f32() * 3.0);
            let vx = side * (26.0 + self.rng.next_f32() * 44.0);
            let vy = -24.0 - self.rng.next_f32() * 36.0;
            let life = 0.16 + self.rng.next_f32() * 0.12;
            let roll = self.rng.next_f32();
            let color = if roll < 0.32 {
                Color::hex(0xfffdf7)
            } else if roll < 0.7 {
                Color::hex(0xfee761)
            } else {
                Color::hex(0xff9f40)
            };
            self.particles.push(Particle {
                x: x + dx,
                y: y - 1.0,
                vx,
                vy,
                life,
                max_life: life,
                color,
                size: 1,
                gravity: 135.0,
            });
        }
    }

    fn shake(&mut self, duration: f32, magnitude: f32) {
        if duration > self.shake_timer {
            self.shake_timer = duration;
        }
        if magnitude > self.shake_magnitude {
            self.shake_magnitude = magnitude;
        }
    }

    pub fn emit_hud(&mut self) {
        let boss = self.enemies.iter().find(|e| e.kind == EnemyKind::Boss);
        let boss_active = boss.is_some_and(|b| {
            b.alive && self.state == GameState::Playing && (self.player.x - b.x).abs() < 175.0
        });
        if boss_active && !self.boss_engaged {
            self.boss_engaged = true;
        }
        let boss_hp = boss.map_or(0, |b| b.hp);
        let boss_max_hp = boss.map_or(0, |b| b.max_hp);
        let boss_name = boss.map_or("Crown Golem", |b| b.boss_name);
        let effective_dash_cd =
            (if self.has_relic(3) { DASH_COOLDOWN * 0.7 } else { DASH_COOLDOWN })
                * if self.mode != GameMode::Daily { self.meta_dash_cd_mult } else { 1.0 };
        let dash_pct = (1.0 - self.player.dash_cooldown / effective_dash_cd.max(0.1)).clamp(0.0, 1.0);
        let is_dashing = self.player.dash_timer > 0.0;

        let mut relics_json = String::with_capacity(24);
        relics_json.push('[');
        let mut first = true;
        for id in 0u8..6 {
            if self.has_relic(id) {
                if !first {
                    relics_json.push(',');
                }
                first = false;
                relics_json.push((b'0' + id) as char);
            }
        }
        relics_json.push(']');

        self.hud_json = format!(
            r#"{{"state":"{}","mode":"{}","score":{},"highScore":{},"coins":{},"totalCoinsInStage":{},"hp":{},"maxHp":{},"stageIndex":{},"stageCount":{},"stageName":"{}","stageTime":{:.3},"totalTime":{:.3},"combo":{},"bestCombo":{},"difficulty":"{}","newGamePlus":{},"bossHp":{},"bossMaxHp":{},"bossActive":{},"bossName":"{}","checkpointReached":{},"enemiesDefeated":{},"totalEnemiesInStage":{},"stageBonus":{},"timeBonus":{},"clearRank":"{}","stageDamageTaken":{},"hasShield":{},"fireballCharges":{},"relicFoundInStage":{},"isDashing":{},"dashCooldownPct":{:.3},"endlessFloor":{},"bossRushRound":{},"bossRushTotal":{},"activeRelics":{}}}"#,
            self.state.as_str(),
            self.mode.as_str(),
            self.score,
            self.high_score,
            self.coins,
            self.total_coins_in_stage,
            self.player.hp,
            self.player.max_hp,
            self.stage_index,
            CAMPAIGN_COUNT,
            self.level.name,
            self.stage_time,
            self.total_time,
            self.combo,
            self.best_combo,
            self.difficulty.as_str(),
            self.new_game_plus,
            boss_hp,
            boss_max_hp,
            boss_active,
            boss_name,
            self.checkpoint_reached,
            self.enemies_defeated,
            self.total_enemies_in_stage,
            self.stage_bonus,
            self.time_bonus,
            self.clear_rank,
            self.stage_damage_taken,
            self.player.has_shield,
            self.player.fireball_charges,
            self.relic_found_in_stage,
            is_dashing,
            dash_pct,
            self.endless_floor,
            self.boss_rush_round + 1,
            BOSS_RUSH_COUNT,
            relics_json,
        );
    }

    // ==================== SOFTWARE PIXEL RENDERER ====================
    pub fn render(&mut self) {
        let th = self.level.theme;
        let shake_x = if self.shake_timer > 0.0 {
            ((self.rng.next_f32() - 0.5) * 2.0 * self.shake_magnitude).round() as i32
        } else {
            0
        };
        let shake_y = if self.shake_timer > 0.0 {
            ((self.rng.next_f32() - 0.5) * 2.0 * self.shake_magnitude).round() as i32
        } else {
            0
        };
        let cx = self.cam_x.round() as i32 - shake_x;
        let cy = self.cam_y.round() as i32 - shake_y;

        self.fb.set_offset(0, 0);

        // 1. Banded sky
        self.fb.fill_rect(0, 0, VIEW_WIDTH as i32, 54, th.sky_top);
        self.fb.fill_rect(0, 54, VIEW_WIDTH as i32, 58, th.sky_mid);
        self.fb.fill_rect(0, 112, VIEW_WIDTH as i32, VIEW_HEIGHT as i32 - 112, th.sky_bottom);
        for x in (0..VIEW_WIDTH as i32).step_by(4) {
            self.fb.fill_rect(x, 52, 2, 2, th.sky_mid);
            self.fb.fill_rect(x + 2, 50, 2, 2, th.sky_mid);
            self.fb.fill_rect(x, 110, 2, 2, th.sky_bottom);
            self.fb.fill_rect(x + 2, 108, 2, 2, th.sky_bottom);
        }

        // 2. Stars
        if th.has_stars {
            for s in &self.stars {
                if (self.time * 3.0 + s.phase).sin() > -0.3 {
                    let sz = if s.big { 2 } else { 1 };
                    self.fb.fill_rect(s.x, s.y, sz, sz, th.star_color);
                }
            }
        }

        // 3. Sun or crescent moon
        let sun_x = 248 - (self.cam_x * 0.04).round() as i32;
        let sun_y = if th.has_stars { 32 } else { 34 };
        self.fb.fill_rect(sun_x - 15, sun_y - 11, 30, 22, th.sun_glow);
        self.fb.fill_rect(sun_x - 11, sun_y - 15, 22, 30, th.sun_glow);
        self.fb.fill_rect(sun_x - 11, sun_y - 11, 22, 22, th.sun_color);
        if th.has_stars {
            self.fb.fill_rect(sun_x + 3, sun_y - 12, 12, 24, th.sky_top);
            self.fb.fill_rect(sun_x + 1, sun_y - 11, 4, 18, th.sky_top);
        }

        // 4. Clouds
        for c in &self.clouds {
            let rx = (c.x - self.cam_x * if c.layer == 0 { 0.08 } else { 0.14 }).round() as i32;
            let draw_x = (rx + 60).rem_euclid(VIEW_WIDTH as i32 + 120) - 60;
            let cy_c = c.y.round() as i32;
            self.fb.fill_rect(draw_x, cy_c + 4, c.w, 5, th.cloud_shadow);
            self.fb.fill_rect(draw_x + 2, cy_c, c.w - 4, 6, th.cloud_color);
            self.fb.fill_rect(draw_x + 5, cy_c - 3, (c.w - 14).max(8), 4, th.cloud_color);
        }

        // 5. Parallax mountains
        self.draw_mountain_layer(self.cam_x * 0.15, 118.0, 34.0, th.mountain_far, 64);
        self.draw_mountain_layer(self.cam_x * 0.3, 134.0, 24.0, th.mountain_near, 46);

        // 5a. Rich animated background props (waterfalls / lavafalls, ruin arches, swaying banners)
        self.render_background_props();

        // 5b. Background weather layer
        self.render_weather_layer(0);

        // World space offset
        self.fb.set_offset(-cx, -cy);

        // 6. Torches
        for t in &self.torches {
            let tx = t.x as i32;
            let ty = t.y as i32;
            self.fb.fill_rect(tx - 1, ty, 2, 10, Color::hex(0x3e2d34));
            self.fb.fill_rect(tx - 2, ty - 1, 4, 3, Color::hex(0x784421));
            let flick = (self.time * 14.0 + t.phase).sin() > 0.0;
            self.fb.fill_rect(tx - 2, ty - if flick { 5 } else { 4 }, 4, if flick { 4 } else { 3 }, Color::hex(0xff9f40));
            self.fb.fill_rect(tx - 1, ty - 4, 2, 2, Color::hex(0xfee761));
            self.fb.fill_rect_alpha(tx - 7, ty - 9, 14, 14, Color::hex(0xffc85a), 46);
        }

        // 7. Tiles
        let start_col = (cx / TILE_SIZE_I - 1).max(0);
        let end_col = ((cx + VIEW_WIDTH as i32) / TILE_SIZE_I + 1).min(self.level_cols - 1);
        for ty in 0..self.level_rows {
            for tx in start_col..=end_col {
                let ch = self.level.grid[ty as usize][tx as usize];
                let px = tx * TILE_SIZE_I;
                let py = ty * TILE_SIZE_I;
                match ch {
                    b'#' => self.draw_top_tile(px, py, tx, ty),
                    b'=' => self.draw_fill_tile(px, py, tx, ty),
                    b'B' => self.draw_bridge_tile(px, py),
                    b'^' => self.draw_spike_tile(px, py),
                    _ => {}
                }
            }
        }

        // 7b. Crumbling bridges
        for cb in &self.crumbling_bridges {
            let bx = cb.x as i32;
            let by = cb.y as i32;
            if cb.state == BridgeState::Broken {
                self.fb.fill_rect_alpha(bx + 2, by + 2, 3, 2, Color::hex(0xf4f0e8), 64);
                self.fb.fill_rect_alpha(bx + 11, by + 2, 3, 2, Color::hex(0xf4f0e8), 64);
                continue;
            }
            let jitter = if ((self.time * 40.0) as i32) % 2 == 0 { 1 } else { -1 };
            let dx = if cb.state == BridgeState::Shaking { bx + jitter } else { bx };
            let main_c = if cb.state == BridgeState::Shaking {
                Color::hex(0xff9f40)
            } else {
                th.bridge_main
            };
            self.fb.fill_rect(dx, by, TILE_SIZE_I, 6, Color::hex(0x181425));
            self.fb.fill_rect(dx + 1, by + 1, TILE_SIZE_I - 2, 3, main_c);
            self.fb.fill_rect(dx + 1, by + 4, TILE_SIZE_I - 2, 2, th.bridge_dark);
            self.fb.fill_rect(dx + 7, by + 1, 2, 4, Color::hex(0x181425));
        }

        // 7c. Flame turrets
        for ft in &self.flame_turrets {
            let fx = ft.x as i32;
            let fy = ft.y as i32;
            let charging = ft.telegraph_timer > 0.0;
            self.fb.fill_rect(fx, fy, TILE_SIZE_I, TILE_SIZE_I, Color::hex(0x181425));
            self.fb.fill_rect(fx + 1, fy + 1, TILE_SIZE_I - 2, TILE_SIZE_I - 2, th.fill_dark);
            self.fb.fill_rect(fx + 2, fy + 2, TILE_SIZE_I - 4, 3, th.fill_alt);
            let nozzle_x = if ft.dir > 0.0 { fx + 11 } else { fx + 1 };
            self.fb.fill_rect(nozzle_x, fy + 5, 4, 5, Color::hex(0x181425));
            let core_c = if charging {
                if ((self.time * 24.0) as i32) % 2 == 0 {
                    Color::hex(0xfee761)
                } else {
                    Color::hex(0xff5e3a)
                }
            } else {
                Color::hex(0xff6e4a)
            };
            self.fb.fill_rect(fx + 6, fy + 6, 4, 4, core_c);
            if charging {
                self.fb.fill_rect(if ft.dir > 0.0 { fx + 13 } else { fx + 1 }, fy + 6, 2, 3, Color::hex(0xfff9d6));
            }
        }

        // 8. Moving platforms
        for mp in &self.moving_platforms {
            let mx = mp.x.round() as i32;
            let my = mp.y.round() as i32;
            let mw = mp.w as i32;
            let mh = mp.h as i32;
            self.fb.fill_rect(mx, my, mw, mh, Color::hex(0x181425));
            self.fb.fill_rect(mx + 1, my + 1, mw - 2, mh - 2, th.bridge_main);
            self.fb.fill_rect(mx + 2, my + 1, mw - 4, 1, Color::hex(0xfee761));
            self.fb.fill_rect(mx + 3, my + 3, 2, 1, th.bridge_dark);
            self.fb.fill_rect(mx + mw - 5, my + 3, 2, 1, th.bridge_dark);
        }

        // 9. Crates & secret walls
        for c in &self.crates {
            if !c.broken {
                draw_sprite(&mut self.fb, "crate", c.x as i32, c.y as i32, false, 255, None);
            }
        }
        let crack_glow = (self.time * 4.5).sin() * 0.5 + 0.5;
        for i in 0..self.secret_walls.len() {
            if self.secret_walls[i].broken {
                continue;
            }
            let wx = self.secret_walls[i].x as i32;
            let wy = self.secret_walls[i].y as i32;
            let tx = self.secret_walls[i].tx;
            let ty = self.secret_walls[i].ty;
            self.draw_fill_tile(wx, wy, tx, ty);
            let k = Color::hex(0x181425);
            self.fb.fill_rect(wx + 5, wy + 2, 2, 3, k);
            self.fb.fill_rect(wx + 7, wy + 5, 2, 4, k);
            self.fb.fill_rect(wx + 5, wy + 9, 3, 2, k);
            self.fb.fill_rect(wx + 9, wy + 10, 2, 4, k);
            self.fb.fill_rect(wx + 2, wy + 6, 3, 2, k);
            if crack_glow > 0.35 {
                let a = (crack_glow * 190.0) as u8;
                self.fb.fill_rect_alpha(wx + 6, wy + 5, 1, 2, Color::hex(0xfee761), a);
                self.fb.fill_rect_alpha(wx + 8, wy + 8, 1, 2, Color::hex(0xfee761), a);
            }
        }

        // 10. Springs
        for s in &self.springs {
            let name = if s.bounce_timer > 0.0 { "spring_up" } else { "spring_idle" };
            draw_sprite(&mut self.fb, name, s.x as i32, s.y as i32, false, 255, None);
        }

        // 11. Checkpoints
        for cp in &self.checkpoints {
            let bx = cp.x.round() as i32;
            let by = cp.y.round() as i32;
            self.fb.fill_rect(bx + 6, by + 2, 3, 22, Color::hex(0x181425));
            self.fb.fill_rect(bx + 7, by + 3, 1, 20, Color::hex(0xcfd4e6));
            let wave = if cp.activated && cp.wave_timer.sin() > 0.0 { 1 } else { 0 };
            self.fb.fill_rect(bx + 9, by + 4 + wave, 8, 6, if cp.activated { Color::hex(0x38b764) } else { Color::hex(0x7d8ab5) });
            self.fb.fill_rect(bx + 9, by + 4 + wave, 6, 2, if cp.activated { Color::hex(0xa7f070) } else { Color::hex(0xb8c0d8) });
            self.fb.fill_rect(bx + 6, by + 1, 3, 2, Color::hex(0xfee761));
        }

        // 12. Goal banner
        self.draw_goal_banner();

        // 13. Pickups
        let coin_frame = ((self.time * 8.0) as usize) % 4;
        let coin_sprite = match coin_frame {
            0 => "coin_0",
            2 => "coin_2",
            _ => "coin_1",
        };
        for item in &self.pickups {
            if item.collected {
                continue;
            }
            let ix = item.x.round() as i32;
            let iy = item.y.round() as i32;
            match item.kind {
                PickupKind::Coin => draw_sprite(&mut self.fb, coin_sprite, ix, iy, false, 255, None),
                PickupKind::Gem => draw_sprite(&mut self.fb, "gem", ix, iy, false, 255, None),
                PickupKind::Heart => draw_sprite(&mut self.fb, "heart", ix, iy, false, 255, None),
                PickupKind::Shield => draw_sprite(&mut self.fb, "shield_pickup", ix, iy, false, 255, None),
                PickupKind::Fireball => draw_sprite(&mut self.fb, "fireball_pickup", ix, iy, false, 255, None),
                PickupKind::Relic => {
                    self.fb.fill_rect_alpha(ix - 2, iy - 2, 16, 16, Color::hex(0xfee761), 62);
                    draw_sprite(&mut self.fb, "relic", ix, iy, false, 255, None);
                }
            }
        }

        // 13b. Projectiles
        let fb_name = if ((self.time * 16.0) as i32) % 2 == 0 { "fireball_0" } else { "fireball_1" };
        for pr in &self.projectiles {
            let px = pr.x.round() as i32;
            let py = pr.y.round() as i32;
            if pr.from_player {
                draw_sprite(&mut self.fb, fb_name, px, py, pr.vx < 0.0, 255, None);
            } else {
                let k = Color::hex(0x181425);
                match pr.kind {
                    ProjectileKind::Shockwave => {
                        let pw = pr.w as i32;
                        let ph = pr.h as i32;
                        let is_icy = pr.color.b > 200;
                        let outer = if is_icy { Color::hex(0x3acbe8) } else { Color::hex(0xff9f40) };
                        let inner = if is_icy { Color::hex(0xd6faff) } else { Color::hex(0xfee761) };
                        self.fb.fill_rect(px, py + 1, pw, ph - 1, k);
                        self.fb.fill_rect(px + 1, py + 2, pw - 2, ph - 2, outer);
                        self.fb.fill_rect(px + 2, py + 1, pw - 4, 4, inner);
                    }
                    ProjectileKind::IceShard => {
                        self.fb.fill_rect(px + 1, py, 6, 5, k);
                        self.fb.fill_rect(px, py + 1, 8, 3, k);
                        self.fb.fill_rect(px + 1, py + 1, 6, 3, Color::hex(0x3acbe8));
                        self.fb.fill_rect(px + 2, py + 2, 4, 1, Color::hex(0xd6faff));
                        let tip_x = if pr.vx >= 0.0 { px + 6 } else { px + 1 };
                        self.fb.fill_rect(tip_x, py + 2, 1, 1, Color::hex(0xffffff));
                    }
                    ProjectileKind::Orb => {
                        self.fb.fill_rect(px, py + 1, 6, 4, k);
                        self.fb.fill_rect(px + 1, py, 4, 6, k);
                        self.fb.fill_rect(px + 1, py + 1, 4, 4, Color::hex(0x64e3ff));
                        self.fb.fill_rect(px + 2, py + 2, 2, 2, Color::hex(0xffffff));
                    }
                    ProjectileKind::Spore => {
                        self.fb.fill_rect(px, py + 1, 6, 4, k);
                        self.fb.fill_rect(px + 1, py, 4, 6, k);
                        self.fb.fill_rect(px + 1, py + 1, 4, 4, Color::hex(0x3ca35a));
                        self.fb.fill_rect(px + 2, py + 1, 2, 2, Color::hex(0xa7f070));
                    }
                    ProjectileKind::TurretBolt | ProjectileKind::Meteor => {
                        let pw = pr.w as i32;
                        let ph = pr.h as i32;
                        self.fb.fill_rect(px, py, pw, ph, k);
                        self.fb.fill_rect(px + 1, py + 1, pw - 2, ph - 2, Color::hex(0xff5e3a));
                        self.fb.fill_rect(px + 2, py + 1, (pw - 4).max(2), (ph - 3).max(2), Color::hex(0xfee761));
                    }
                    _ => {
                        self.fb.fill_rect(px, py + 1, 8, 6, k);
                        self.fb.fill_rect(px + 1, py, 6, 8, k);
                        self.fb.fill_rect(px + 1, py + 1, 6, 6, Color::hex(0xc46c50));
                        self.fb.fill_rect(px + 2, py + 2, 3, 2, Color::hex(0xf7c56a));
                    }
                }
            }
        }

        // 14. Enemies
        for e in &self.enemies {
            if !e.alive {
                continue;
            }
            let flash_white = e.hurt_timer > 0.09;
            let frame = (e.anim_timer as usize) % 2;
            let ex = e.x.round() as i32;
            let ey = e.y.round() as i32;
            match e.kind {
                EnemyKind::Slime => {
                    let sp = if frame == 0 { "slime_0" } else { "slime_1" };
                    draw_sprite(&mut self.fb, sp, ex - 1, ey - 2, e.dir < 0.0, 255, None);
                    if flash_white {
                        draw_sprite_flash(&mut self.fb, sp, ex - 1, ey - 2, e.dir < 0.0, Color::hex(0xfffdf7), 220);
                    }
                }
                EnemyKind::Bat => {
                    let sp = if frame == 0 { "bat_0" } else { "bat_1" };
                    draw_sprite(&mut self.fb, sp, ex - 1, ey - 1, e.dir > 0.0, 255, None);
                    if flash_white {
                        draw_sprite_flash(&mut self.fb, sp, ex - 1, ey - 1, e.dir > 0.0, Color::hex(0xfffdf7), 220);
                    }
                }
                EnemyKind::Beetle => {
                    let sp = if frame == 0 { "beetle_0" } else { "beetle_1" };
                    draw_sprite(&mut self.fb, sp, ex - 1, ey - 2, e.dir < 0.0, 255, None);
                    if flash_white {
                        draw_sprite_flash(&mut self.fb, sp, ex - 1, ey - 2, e.dir < 0.0, Color::hex(0xfffdf7), 220);
                    }
                }
                EnemyKind::Wisp => {
                    let sp = if frame == 0 { "wisp_0" } else { "wisp_1" };
                    draw_sprite(&mut self.fb, sp, ex - 1, ey - 1, false, 255, None);
                    if flash_white {
                        draw_sprite_flash(&mut self.fb, sp, ex - 1, ey - 1, false, Color::hex(0xfffdf7), 220);
                    }
                }
                EnemyKind::Boss => {
                    if e.enraged {
                        let pulse_a = (85.0 + (self.time * 12.0).sin() * 45.0) as u8;
                        let aura_c = if e.boss_variant == BossVariant::Frost {
                            Color::hex(0x64e3ff)
                        } else {
                            Color::hex(0xff5e3a)
                        };
                        let ew = e.w.round() as i32 + 4;
                        let eh = e.h.round() as i32 + 4;
                        self.fb.fill_rect_alpha(ex - 2, ey - 3, ew, 1, aura_c, pulse_a);
                        self.fb.fill_rect_alpha(ex - 2, ey + eh - 2, ew, 1, aura_c, pulse_a);
                        self.fb.fill_rect_alpha(ex - 3, ey - 2, 1, eh, aura_c, pulse_a);
                        self.fb.fill_rect_alpha(ex + ew - 2, ey - 2, 1, eh, aura_c, pulse_a);
                        if e.boss_variant == BossVariant::Frost {
                            let cx = ex as f32 + e.w / 2.0;
                            let cy = ey as f32 + e.h / 2.0;
                            for k in 0..2 {
                                let ang = self.time * 4.2 + k as f32 * core::f32::consts::PI;
                                let ox = (cx + ang.cos() * 14.0).round() as i32;
                                let oy = (cy + ang.sin() * 11.0).round() as i32;
                                self.fb.fill_rect(ox - 1, oy - 1, 3, 3, Color::hex(0x64e3ff));
                                self.fb.fill_rect(ox, oy, 1, 1, Color::hex(0xffffff));
                            }
                        }
                    }
                    if e.boss_phase == BossPhase::Telegraph {
                        let wx = (e.x + e.w / 2.0).round() as i32;
                        let wy = (e.y - 11.0).round() as i32;
                        let pulse_c = if ((self.time * 18.0) as i32) % 2 == 0 {
                            match e.boss_variant {
                                BossVariant::Meadow => Color::hex(0xa7f070),
                                BossVariant::Canyon => Color::hex(0xff9f40),
                                BossVariant::Spire => Color::hex(0x64e3ff),
                                BossVariant::Volcano => Color::hex(0xff5e3a),
                                BossVariant::Citadel => Color::hex(0xfee761),
                                BossVariant::Frost => Color::hex(0x64e3ff),
                            }
                        } else {
                            Color::hex(0xffffff)
                        };
                        self.fb.fill_rect(wx - 2, wy - 1, 5, 9, Color::hex(0x181425));
                        self.fb.fill_rect(wx - 1, wy, 3, 5, pulse_c);
                        self.fb.fill_rect(wx - 1, wy + 6, 3, 2, pulse_c);
                    }
                    draw_boss_sprite(&mut self.fb, e.boss_variant, frame, ex - 2, ey - 2, e.dir > 0.0);
                    if flash_white {
                        draw_boss_sprite_flash(
                            &mut self.fb,
                            e.boss_variant,
                            frame,
                            ex - 2,
                            ey - 2,
                            e.dir > 0.0,
                            Color::hex(0xfffdf7),
                            215,
                        );
                    }
                }
            }
        }

        // 15. Player
        self.draw_player();

        // 15b. Dynamic pixel lighting (torch glow, fireballs, relics, lantern aura)
        self.render_dynamic_lighting();

        // 16. Particles
        for pt in &self.particles {
            let a = ((pt.life / pt.max_life).clamp(0.0, 1.0) * 255.0) as u8;
            self.fb.fill_rect_alpha(pt.x.round() as i32, pt.y.round() as i32, pt.size, pt.size, pt.color, a);
        }

        // 17. Floating bitmap popups
        for ft in &self.floating_texts {
            self.fb.draw_text_centered(ft.x.round() as i32, ft.y.round() as i32 - 5, &ft.text, ft.color);
        }

        self.fb.set_offset(0, 0);

        // 17b. Animated water / lava surface with real-time pixel reflections over pit gaps
        self.render_water_reflections(cx, cy);

        // 18. Foreground weather layer + atmospheric haze
        self.render_weather_layer(1);
    }

    fn render_dynamic_lighting(&mut self) {
        let th_id = self.level.theme.id;
        let is_dark_biome = th_id == "spire" || th_id == "citadel" || th_id == "volcano" || th_id == "frost";
        let boost = if is_dark_biome { 1.0 } else { 0.55 };

        // Subtle player lantern aura on darker biomes
        if is_dark_biome {
            let px = (self.player.x + self.player.w / 2.0).round() as i32;
            let py = (self.player.y + self.player.h / 2.0).round() as i32;
            let tint = match th_id {
                "spire" => Color::hex(0x64e3ff),
                "frost" => Color::hex(0x9be2ff),
                "volcano" => Color::hex(0xff9f40),
                _ => Color::hex(0xffe099),
            };
            self.fb.draw_radial_glow(px, py, 28, tint, 32);
        }

        // Warm flickering torch halos
        for t in &self.torches {
            let flick = 1.0 + (self.time * 13.0 + t.phase).sin() * 0.14;
            let radius = (26.0 * flick).round() as i32;
            let alpha = (68.0 * boost * flick).min(115.0) as u8;
            self.fb.draw_radial_glow(t.x as i32, t.y as i32 - 3, radius, Color::hex(0xffa43b), alpha);
        }

        // Flame turret glow
        for ft in &self.flame_turrets {
            let alpha = if ft.telegraph_timer > 0.0 { 92 } else { 42 };
            let r = if ft.telegraph_timer > 0.0 { 22 } else { 15 };
            self.fb.draw_radial_glow(ft.x as i32 + 8, ft.y as i32 + 8, r, Color::hex(0xff5e3a), alpha);
        }

        // Active checkpoint banner glow
        for cp in &self.checkpoints {
            if cp.activated {
                self.fb.draw_radial_glow(cp.x.round() as i32 + 8, cp.y.round() as i32 + 8, 22, Color::hex(0x7ee072), 48);
            }
        }

        // Relic golden aura
        for item in &self.pickups {
            if !item.collected && item.kind == PickupKind::Relic {
                let pulse = 1.0 + (self.time * 6.0 + item.bob_offset).sin() * 0.2;
                self.fb.draw_radial_glow(
                    item.x.round() as i32 + 6,
                    item.y.round() as i32 + 6,
                    (20.0 * pulse).round() as i32,
                    Color::hex(0xfee761),
                    70,
                );
            }
        }

        // Glowing projectiles (fireballs, orbs, ice shards, meteors, turret bolts)
        for pr in &self.projectiles {
            let (r, c, a) = match pr.kind {
                ProjectileKind::Fireball => (16, Color::hex(0xff9f40), 76),
                ProjectileKind::TurretBolt | ProjectileKind::Meteor => (16, Color::hex(0xff5e3a), 80),
                ProjectileKind::Orb | ProjectileKind::IceShard => (14, Color::hex(0x64e3ff), 74),
                ProjectileKind::Spore => (12, Color::hex(0xa7f070), 54),
                ProjectileKind::Shockwave => (14, pr.color, 52),
                ProjectileKind::Rock => continue,
            };
            self.fb.draw_radial_glow(
                (pr.x + pr.w / 2.0).round() as i32,
                (pr.y + pr.h / 2.0).round() as i32,
                r,
                c,
                a,
            );
        }

        // Boss enrage & telegraph energy blooms
        for e in &self.enemies {
            if !e.alive {
                continue;
            }
            if e.kind == EnemyKind::Wisp {
                self.fb.draw_radial_glow(
                    (e.x + e.w / 2.0).round() as i32,
                    (e.y + e.h / 2.0).round() as i32,
                    16,
                    Color::hex(0xff6e4a),
                    56,
                );
            } else if e.kind == EnemyKind::Boss {
                if e.enraged {
                    let pulse = 1.0 + (self.time * 9.0).sin() * 0.2;
                    let ec = if e.boss_variant == BossVariant::Frost {
                        Color::hex(0x64e3ff)
                    } else {
                        Color::hex(0xff5e3a)
                    };
                    self.fb.draw_radial_glow(
                        (e.x + e.w / 2.0).round() as i32,
                        (e.y + e.h / 2.0).round() as i32,
                        (29.0 * pulse).round() as i32,
                        ec,
                        66,
                    );
                }
                if e.boss_phase == BossPhase::Telegraph {
                    let c = match e.boss_variant {
                        BossVariant::Meadow => Color::hex(0xa7f070),
                        BossVariant::Canyon => Color::hex(0xff9f40),
                        BossVariant::Spire | BossVariant::Frost => Color::hex(0x64e3ff),
                        BossVariant::Volcano => Color::hex(0xff5e3a),
                        BossVariant::Citadel => Color::hex(0xfee761),
                    };
                    self.fb.draw_radial_glow(
                        (e.x + e.w / 2.0).round() as i32,
                        (e.y + e.h / 2.0).round() as i32,
                        32,
                        c,
                        82,
                    );
                }
            }
        }

        // Goal portal glow
        let boss_alive = self.enemies.iter().any(|e| e.kind == EnemyKind::Boss && e.alive);
        let gc = if boss_alive { Color::hex(0xff5e3a) } else { Color::hex(0xfee761) };
        let ga = if boss_alive { 38 } else { 62 };
        self.fb.draw_radial_glow(self.goal_x.round() as i32 + 8, self.goal_y.round() as i32 + 16, 26, gc, ga);
    }

    fn render_background_props(&mut self) {
        let th_id = self.level.theme.id;
        let is_lava = th_id == "volcano";
        let (fall_body, fall_stream, fall_foam, stone_main, stone_hi, banner_main, banner_trim) = match th_id {
            "meadow" => (
                Color::hex(0x3a82c4),
                Color::hex(0x64b5f6),
                Color::hex(0xdcf4ff),
                Color::hex(0x627380),
                Color::hex(0x90a4ae),
                Color::hex(0xd94336),
                Color::hex(0xfee761),
            ),
            "canyon" => (
                Color::hex(0x2f7d8a),
                Color::hex(0x5bb2bd),
                Color::hex(0xe2f9f5),
                Color::hex(0x8c5132),
                Color::hex(0xc48050),
                Color::hex(0xe89038),
                Color::hex(0xfff0b8),
            ),
            "spire" => (
                Color::hex(0x3c5296),
                Color::hex(0x7090d8),
                Color::hex(0xd8e8ff),
                Color::hex(0x3b446e),
                Color::hex(0x6876a8),
                Color::hex(0x5878d6),
                Color::hex(0x9be2ff),
            ),
            "citadel" => (
                Color::hex(0x4f2c5c),
                Color::hex(0x8a4d94),
                Color::hex(0xf0c2e8),
                Color::hex(0x4a3548),
                Color::hex(0x785975),
                Color::hex(0xa82e46),
                Color::hex(0xfee761),
            ),
            "frost" => (
                Color::hex(0x2e7aa8),
                Color::hex(0x64e3ff),
                Color::hex(0xe8f9ff),
                Color::hex(0x456b96),
                Color::hex(0x8ad6f5),
                Color::hex(0x2c6eb5),
                Color::hex(0xd6faff),
            ),
            _ => (
                Color::hex(0xb82e14),
                Color::hex(0xff5e3a),
                Color::hex(0xfee761),
                Color::hex(0x3a1c20),
                Color::hex(0x663638),
                Color::hex(0xc43b25),
                Color::hex(0xfee761),
            ),
        };

        // Distant parallax waterfalls / lavafalls pouring down near cliffs
        let wf_scroll = (self.cam_x * 0.34).round() as i32;
        let wf_period = 210;
        let anim_y = (self.time * if is_lava { 26.0 } else { 44.0 }) as i32;
        for slot in -1..=2 {
            let bx = slot * wf_period + 62 - (wf_scroll.rem_euclid(wf_period));
            let fw = if slot % 2 == 0 { 16 } else { 12 };
            let fy = 92 + if slot % 2 == 0 { 0 } else { 12 };
            let fh = VIEW_HEIGHT as i32 - fy;
            if bx + fw < -12 || bx > VIEW_WIDTH as i32 + 12 {
                continue;
            }
            // Cliff lip stones
            self.fb.fill_rect(bx - 3, fy - 3, fw + 6, 5, stone_main);
            self.fb.fill_rect(bx - 2, fy - 3, fw + 4, 2, stone_hi);
            // Cascading column
            self.fb.fill_rect_alpha(bx, fy, fw, fh, fall_body, 195);
            // Animated vertical foam/magma ribbons
            for rx in (1..fw - 1).step_by(3) {
                let off = (anim_y + rx * 11) % 18;
                let mut sy = fy + off - 12;
                while sy < VIEW_HEIGHT as i32 {
                    self.fb.fill_rect_alpha(bx + rx, sy, 2, 7, fall_stream, 185);
                    if (rx + sy) % 5 == 0 {
                        self.fb.fill_rect_alpha(bx + rx, sy + 2, 1, 3, fall_foam, 200);
                    }
                    sy += 18;
                }
            }
            // Mist / ember steam billowing near the base
            let puff_shift = ((self.time * 5.0 + slot as f32).sin() * 2.0).round() as i32;
            self.fb.fill_rect_alpha(bx - 4 + puff_shift, VIEW_HEIGHT as i32 - 36, fw + 8, 6, fall_foam, 95);
            self.fb.fill_rect_alpha(bx - 2 - puff_shift, VIEW_HEIGHT as i32 - 39, fw + 4, 4, fall_foam, 72);
            if is_lava {
                self.fb.draw_radial_glow(bx + fw / 2, fy + 26, 28, Color::hex(0xff6e3a), 64);
            }
        }

        // Mid-ground parallax ruin arches and weathered pillars
        let arch_scroll = (self.cam_x * 0.44).round() as i32;
        let arch_period = 180;
        for slot in -1..=2 {
            let ax = slot * arch_period + 128 - (arch_scroll.rem_euclid(arch_period));
            if ax + 48 < 0 || ax > VIEW_WIDTH as i32 + 12 {
                continue;
            }
            let base_y = 148;
            // Left and right weathered pillars
            self.fb.fill_rect_alpha(ax, base_y - 36, 7, 36, stone_main, 165);
            self.fb.fill_rect_alpha(ax + 1, base_y - 35, 2, 34, stone_hi, 140);
            self.fb.fill_rect_alpha(ax + 27, base_y - 36, 7, 36, stone_main, 165);
            self.fb.fill_rect_alpha(ax + 28, base_y - 35, 2, 34, stone_hi, 140);
            // Crossbeam / broken lintel
            self.fb.fill_rect_alpha(ax - 2, base_y - 40, 38, 6, stone_main, 175);
            self.fb.fill_rect_alpha(ax - 1, base_y - 40, 36, 2, stone_hi, 155);
            // Tiny arch moss / glow accent
            self.fb.fill_rect_alpha(ax + 3, base_y - 41, 6, 2, if is_lava { Color::hex(0xff6e4a) } else { Color::hex(0x4f9a61) }, 165);
        }

        // Swaying royal/expedition banners on mid-ground poles
        let b_scroll = (self.cam_x * 0.52).round() as i32;
        let b_period = 136;
        for slot in -1..=3 {
            let px = slot * b_period + 38 - (b_scroll.rem_euclid(b_period));
            if px < -16 || px > VIEW_WIDTH as i32 + 16 {
                continue;
            }
            let pole_top = if slot % 2 == 0 { 104 } else { 112 };
            let pole_h = VIEW_HEIGHT as i32 - pole_top;
            // Timber/iron mast
            self.fb.fill_rect_alpha(px, pole_top, 2, pole_h, Color::hex(0x181425), 185);
            self.fb.fill_rect_alpha(px, pole_top - 2, 2, 2, banner_trim, 220);
            // Crossbar
            self.fb.fill_rect_alpha(px - 1, pole_top + 1, 10, 2, stone_hi, 200);
            // Multi-row rippling cloth banner
            let phase = slot as f32 * 1.3;
            for row in 0..14 {
                let sway = ((self.time * 3.8 + phase + row as f32 * 0.34).sin() * (row as f32 * 0.28)).round() as i32;
                let w = if row > 10 { (14 - row) * 2 } else { 7 };
                let bx = px + 2 + sway;
                let by = pole_top + 3 + row;
                self.fb.fill_rect_alpha(bx, by, w, 1, banner_main, 215);
                if row == 2 || row == 7 {
                    self.fb.fill_rect_alpha(bx, by, w.min(5), 1, banner_trim, 220);
                }
            }
        }
    }

    fn render_water_reflections(&mut self, cx: i32, cy: i32) {
        let surface_world_y = (self.level_rows - 1) as f32 * TILE_SIZE + 5.0;
        let surface_screen_y = surface_world_y.round() as i32 - cy;
        if surface_screen_y >= VIEW_HEIGHT as i32 || surface_screen_y < 0 {
            return;
        }
        let th_id = self.level.theme.id;
        let is_lava = th_id == "volcano";
        let (tint, hi) = match th_id {
            "meadow" => (Color::hex(0x286fa8), Color::hex(0xa8e8ff)),
            "canyon" => (Color::hex(0x2c6975), Color::hex(0xd9f5c1)),
            "spire" => (Color::hex(0x1e2c61), Color::hex(0xb8d4ff)),
            "citadel" => (Color::hex(0x3a2040), Color::hex(0xd48ca6)),
            "frost" => (Color::hex(0x1f527a), Color::hex(0xb8f2ff)),
            _ => (Color::hex(0xd93a1a), Color::hex(0xfee761)),
        };

        let bot_row = (self.level_rows - 1) as usize;
        let start_col = (cx / TILE_SIZE_I).max(0);
        let end_col = ((cx + VIEW_WIDTH as i32) / TILE_SIZE_I + 1).min(self.level_cols - 1);
        let mut tx = start_col;
        while tx <= end_col {
            if self.level.grid[bot_row][tx as usize] != b'#' && self.level.grid[bot_row][tx as usize] != b'=' {
                let run_start = tx;
                while tx <= end_col
                    && self.level.grid[bot_row][tx as usize] != b'#'
                    && self.level.grid[bot_row][tx as usize] != b'='
                {
                    tx += 1;
                }
                let sx0 = run_start * TILE_SIZE_I - cx;
                let sx1 = tx * TILE_SIZE_I - cx;
                self.fb.draw_water_strip_with_reflections(sx0, sx1, surface_screen_y, tint, hi, self.time, is_lava);
            } else {
                tx += 1;
            }
        }
    }

    fn render_weather_layer(&mut self, layer: u8) {
        let weather = self.level.theme.weather;
        let active = self.get_active_weather_count().min(self.weather_particles.len());

        if layer == 1 {
            match weather {
                WeatherKind::SnowSquall => {
                    let veil_a = ((0.03 + self.weather_gust * 0.14) * 255.0) as u8;
                    self.fb.fill_rect_alpha(0, 0, VIEW_WIDTH as i32, VIEW_HEIGHT as i32, Color::hex(0xe8efff), veil_a);
                    if self.weather_gust > 0.35 {
                        let band_a = (((self.weather_gust - 0.35) * 0.16) * 255.0) as u8;
                        let s1 = ((self.time * 165.0) as i32) % VIEW_WIDTH as i32;
                        let s2 = ((self.time * 115.0 + 140.0) as i32) % VIEW_WIDTH as i32;
                        self.fb.fill_rect_alpha(VIEW_WIDTH as i32 - s1 - 90, 26, 130, 14, Color::hex(0xffffff), band_a);
                        self.fb.fill_rect_alpha(VIEW_WIDTH as i32 - s2 - 70, 96, 110, 18, Color::hex(0xffffff), band_a);
                    }
                }
                WeatherKind::AshEmbers => {
                    let glow_a = ((0.04 + self.weather_gust * 0.06) * 255.0) as u8;
                    self.fb.fill_rect_alpha(0, VIEW_HEIGHT as i32 - 44, VIEW_WIDTH as i32, 44, Color::hex(0xff5e3a), glow_a);
                }
                WeatherKind::Dust if self.weather_gust > 0.4 => {
                    let dust_a = (((self.weather_gust - 0.4) * 0.09) * 255.0) as u8;
                    self.fb.fill_rect_alpha(0, VIEW_HEIGHT as i32 - 70, VIEW_WIDTH as i32, 70, Color::hex(0xffe3a3), dust_a);
                }
                WeatherKind::Rain => {
                    let mist_a = 16;
                    self.fb.fill_rect_alpha(0, VIEW_HEIGHT as i32 - 36, VIEW_WIDTH as i32, 36, Color::hex(0x4b5575), mist_a);
                }
                _ => {}
            }
        }

        for pt in self.weather_particles.iter().take(active) {
            if pt.layer != layer {
                continue;
            }
            let px = pt.x.round() as i32;
            let py = pt.y.round() as i32;
            match weather {
                WeatherKind::SnowSquall => {
                    if layer == 0 {
                        let c = if pt.variant == 0 { Color::hex(0xc7d6ff) } else { Color::hex(0x9cb5ff) };
                        self.fb.fill_rect_alpha(px, py, pt.size, 1, c, 166);
                    } else {
                        let c = if pt.variant == 2 { Color::hex(0xe8efff) } else { Color::hex(0xffffff) };
                        let a = if pt.size == 2 { 235 } else { 199 };
                        if self.weather_gust > 0.42 && pt.size == 2 && pt.variant != 2 {
                            self.fb.fill_rect_alpha(px, py, 3, 1, c, a);
                        } else {
                            self.fb.fill_rect_alpha(px, py, pt.size, pt.size, c, a);
                        }
                    }
                }
                WeatherKind::AshEmbers => {
                    if pt.variant == 0 {
                        let pulse = (self.time * 12.0 + pt.phase).sin();
                        if pt.size == 2 {
                            self.fb.fill_rect_alpha(px - 1, py - 1, 3, 3, Color::hex(0xff5e3a), 90);
                        }
                        let c = if pulse > 0.55 {
                            Color::hex(0xfee761)
                        } else if pulse > -0.2 {
                            Color::hex(0xff9f40)
                        } else {
                            Color::hex(0xff5e3a)
                        };
                        self.fb.fill_rect_alpha(px, py, 1, 1, c, if layer == 0 { 166 } else { 242 });
                    } else {
                        let c = if layer == 1 {
                            if pt.variant == 1 { Color::hex(0xa3929c) } else { Color::hex(0x786670) }
                        } else {
                            Color::hex(0x54444d)
                        };
                        self.fb.fill_rect_alpha(px, py, pt.size, 1, c, if layer == 0 { 128 } else { 184 });
                    }
                }
                WeatherKind::Rain => {
                    let c = if layer == 0 { Color::hex(0x9fb2d9) } else { Color::hex(0xdde6ff) };
                    let a = if layer == 0 { 120 } else { 180 };
                    if pt.size == 2 {
                        self.fb.fill_rect_alpha(px, py, 1, 2, c, a);
                        self.fb.fill_rect_alpha(px - 1, py + 2, 1, 2, c, a);
                    } else {
                        self.fb.fill_rect_alpha(px, py, 1, 3, c, a);
                    }
                }
                WeatherKind::Dust => {
                    let c = if pt.variant == 0 { Color::hex(0xffecc7) } else { Color::hex(0xf7c56a) };
                    let len = if self.weather_gust > 0.35 && pt.size == 2 { 5 } else if pt.size == 2 { 3 } else { 2 };
                    self.fb.fill_rect_alpha(px, py, len, 1, c, if layer == 0 { 107 } else { 174 });
                }
                WeatherKind::Pollen => {
                    let twinkle = 0.45 + ((self.time * 4.0 + pt.phase).sin() * 0.5 + 0.5) * 0.45;
                    let a = ((if layer == 0 { twinkle * 0.65 } else { twinkle }) * 255.0) as u8;
                    if pt.variant == 2 {
                        // Gently tumbling green meadow leaf speck
                        let tilt = if (self.time * 3.0 + pt.phase).sin() > 0.0 { 1 } else { 0 };
                        self.fb.fill_rect_alpha(px, py, 2, 1, Color::hex(0x7ee072), a.max(120));
                        self.fb.fill_rect_alpha(px + tilt, py + 1, 1, 1, Color::hex(0x38b764), a.max(100));
                    } else if pt.variant == 0 {
                        // Soft glowing golden firefly mote
                        if twinkle > 0.65 {
                            self.fb.fill_rect_alpha(px - 1, py - 1, 3, 3, Color::hex(0xfee761), 58);
                        }
                        self.fb.fill_rect_alpha(px, py, 1, 1, Color::hex(0xfff6bd), a);
                    } else {
                        self.fb.fill_rect_alpha(px, py, 1, 1, Color::hex(0xfff5b8), a);
                    }
                }
            }
        }
    }

    fn draw_mountain_layer(&mut self, scroll_x: f32, base_y: f32, height: f32, color: Color, peak_width: i32) {
        let offset = (scroll_x.floor() as i32).rem_euclid(peak_width);
        let mut x = -peak_width;
        while x < VIEW_WIDTH as i32 + peak_width {
            let mid = (x - offset) as f32 + peak_width as f32 / 2.0;
            for step in 0..6 {
                let w = peak_width as f32 - step as f32 * (peak_width as f32 / 6.5);
                let y = (base_y - step as f32 * (height / 5.5)).round() as i32;
                self.fb.fill_rect((mid - w / 2.0).round() as i32, y, w.round() as i32, VIEW_HEIGHT as i32 - y, color);
            }
            x += peak_width;
        }
    }

    fn draw_top_tile(&mut self, px: i32, py: i32, tx: i32, ty: i32) {
        let t = self.level.theme;
        self.fb.fill_rect(px, py + 4, TILE_SIZE_I, TILE_SIZE_I - 4, t.fill_main);
        self.fb.fill_rect(px + ((tx * 5) % 9), py + 8, 5, 4, t.fill_alt);
        self.fb.fill_rect(px + ((tx * 7 + ty * 3) % 10), py + 12, 4, 3, t.fill_alt);
        self.fb.fill_rect(px, py, TILE_SIZE_I, 6, t.top_tile_dark);
        self.fb.fill_rect(px, py + 1, TILE_SIZE_I, 4, t.top_tile_main);
        self.fb.fill_rect(px, py, TILE_SIZE_I, 2, t.top_tile_hi);
        let tooth = (tx * 3) % 4;
        self.fb.fill_rect(px + 2 + tooth, py + 5, 3, 2, t.top_tile_main);
        self.fb.fill_rect(px + 9, py + 5, 4, 2, t.top_tile_main);
        self.fb.fill_rect(px + 2 + tooth, py + 7, 3, 1, t.top_tile_dark);
        self.fb.fill_rect(px + 9, py + 7, 4, 1, t.top_tile_dark);
        if !self.is_solid(tx - 1, ty) {
            self.fb.fill_rect(px, py, 1, TILE_SIZE_I, t.fill_dark);
        }
        if !self.is_solid(tx + 1, ty) {
            self.fb.fill_rect(px + TILE_SIZE_I - 1, py, 1, TILE_SIZE_I, t.fill_dark);
        }
        if t.id == "frost" {
            self.fb.fill_rect(px + ((tx * 5 + 2) % 10), py, 4, 1, Color::hex(0xffffff));
            self.fb.fill_rect(px + ((tx * 7 + 4) % 11), py + 2, 2, 1, Color::hex(0xe8f9ff));
            if !self.is_solid(tx, ty + 1) {
                let icicle_x = px + 3 + ((tx * 7) % 8);
                self.fb.fill_rect(icicle_x, py + TILE_SIZE_I, 2, 3, Color::hex(0x64e3ff));
                self.fb.fill_rect(icicle_x, py + TILE_SIZE_I + 3, 1, 2, Color::hex(0xd6faff));
            }
        }
    }

    fn draw_fill_tile(&mut self, px: i32, py: i32, tx: i32, ty: i32) {
        let t = self.level.theme;
        self.fb.fill_rect(px, py, TILE_SIZE_I, TILE_SIZE_I, t.fill_main);
        self.fb.fill_rect(px, py + 7, TILE_SIZE_I, 1, t.fill_dark);
        self.fb.fill_rect(px, py + 15, TILE_SIZE_I, 1, t.fill_dark);
        let shift = (ty % 2) * 8;
        self.fb.fill_rect(px + ((shift + 7) % 16), py, 1, 8, t.fill_dark);
        self.fb.fill_rect(px + ((shift + 15) % 16), py + 8, 1, 8, t.fill_dark);
        if (tx + ty) % 2 == 0 {
            self.fb.fill_rect(px + 2, py + 2, 4, 3, t.fill_alt);
            self.fb.fill_rect(px + 9, py + 10, 5, 3, t.fill_alt);
        } else {
            self.fb.fill_rect(px + 10, py + 2, 4, 3, t.fill_alt);
            self.fb.fill_rect(px + 2, py + 10, 4, 3, t.fill_alt);
        }
    }

    fn draw_bridge_tile(&mut self, px: i32, py: i32) {
        let t = self.level.theme;
        self.fb.fill_rect(px, py, TILE_SIZE_I, 6, Color::hex(0x181425));
        self.fb.fill_rect(px, py + 1, TILE_SIZE_I, 3, t.bridge_main);
        self.fb.fill_rect(px, py + 4, TILE_SIZE_I, 2, t.bridge_dark);
        self.fb.fill_rect(px + 4, py + 1, 1, 4, t.bridge_dark);
        self.fb.fill_rect(px + 11, py + 1, 1, 4, t.bridge_dark);
    }

    fn draw_spike_tile(&mut self, px: i32, py: i32) {
        for off in [0, 8] {
            let k = Color::hex(0x181425);
            self.fb.fill_rect(px + off + 3, py + 6, 2, 2, k);
            self.fb.fill_rect(px + off + 2, py + 8, 4, 2, k);
            self.fb.fill_rect(px + off + 1, py + 10, 6, 6, k);
            self.fb.fill_rect(px + off + 3, py + 8, 2, 8, Color::hex(0xb8c0d8));
            self.fb.fill_rect(px + off + 2, py + 10, 4, 6, Color::hex(0xb8c0d8));
            self.fb.fill_rect(px + off + 3, py + 8, 1, 5, Color::hex(0xf4f0e8));
        }
    }

    fn draw_goal_banner(&mut self) {
        let gx = self.goal_x.round() as i32;
        let gy = self.goal_y.round() as i32;
        let boss_alive = self.enemies.iter().any(|e| e.kind == EnemyKind::Boss && e.alive);
        self.fb.fill_rect(gx + 1, gy + 2, 14, 30, Color::hex(0x181425));
        self.fb.fill_rect(gx + 2, gy + 3, 12, 29, if boss_alive { Color::hex(0x592338) } else { Color::hex(0x3a4466) });
        let pulse = (self.time * 6.0).sin() * 0.5 + 0.5;
        if boss_alive {
            self.fb.fill_rect(gx + 4, gy + 8, 8, 24, Color::hex(0x9e2835));
            self.fb.fill_rect(gx + 4, gy + 15, 8, 2, Color::hex(0xff5e3a));
            self.fb.fill_rect(gx + 7, gy + 12, 2, 8, Color::hex(0xff5e3a));
        } else {
            self.fb.fill_rect(gx + 4, gy + 8, 8, 24, if pulse > 0.5 { Color::hex(0xfee761) } else { Color::hex(0xf79617) });
            self.fb.fill_rect(gx + 6, gy + 10, 4, 20, Color::hex(0xfff9d6));
        }
        let c = Color::hex(0xffca3a);
        self.fb.fill_rect(gx + 3, gy, 10, 3, c);
        self.fb.fill_rect(gx + 3, gy - 2, 2, 2, c);
        self.fb.fill_rect(gx + 7, gy - 3, 2, 3, c);
        self.fb.fill_rect(gx + 11, gy - 2, 2, 2, c);
    }

    fn draw_player(&mut self) {
        let blink = self.player.dash_timer <= 0.0
            && self.player.invuln_timer > 0.0
            && ((self.time * 22.0) as i32) % 2 == 0;
        if blink {
            return;
        }
        let px = self.player.x;
        let py = self.player.y;
        let facing = self.player.facing;

        let (cape_main, cape_dark, cape_hi, slash_outer, slash_core) = match self.armor_id {
            ArmorPaletteId::Crimson => (
                Color::hex(0xd9483b),
                Color::hex(0x9e2835),
                Color::hex(0xff9f40),
                Color::hex(0xff9f40),
                Color::hex(0xfee761),
            ),
            ArmorPaletteId::Azure => (
                Color::hex(0x3478e6),
                Color::hex(0x1e469e),
                Color::hex(0x64e3ff),
                Color::hex(0x3acbe8),
                Color::hex(0xd6faff),
            ),
            ArmorPaletteId::Emerald => (
                Color::hex(0x2fa85b),
                Color::hex(0x1b6b3e),
                Color::hex(0xa7f070),
                Color::hex(0x7ee072),
                Color::hex(0xecffbf),
            ),
            ArmorPaletteId::Solar => (
                Color::hex(0xe0523d),
                Color::hex(0x9e2835),
                Color::hex(0xfee761),
                Color::hex(0xffca3a),
                Color::hex(0xfff9d6),
            ),
            ArmorPaletteId::Obsidian => (
                Color::hex(0xff5e3a),
                Color::hex(0x821822),
                Color::hex(0xffca3a),
                Color::hex(0xff5e3a),
                Color::hex(0xffdf85),
            ),
            ArmorPaletteId::Astral => (
                Color::hex(0x8e6bff),
                Color::hex(0x4b2fb8),
                Color::hex(0x64e3ff),
                Color::hex(0xa68cff),
                Color::hex(0xfff6bd),
            ),
        };

        if self.player.dash_timer > 0.0 {
            draw_sprite(
                &mut self.fb,
                "hero_jump",
                (px - 2.0 - facing * 6.0).round() as i32,
                (py - 2.0).round() as i32,
                facing < 0.0,
                115,
                Some(self.armor_id),
            );
            self.fb.fill_rect_alpha((px - facing * 8.0).round() as i32, (py + 3.0).round() as i32, 8, 2, cape_hi, 125);
            self.fb.fill_rect_alpha((px - facing * 10.0).round() as i32, (py + 8.0).round() as i32, 10, 2, cape_main, 125);
        }

        let sprite = if self.player.attack_timer > 0.0 {
            "hero_attack"
        } else if self.player.dash_timer > 0.0 {
            "hero_jump"
        } else if !self.player.grounded && self.player.wall_slide_dir != 0.0 {
            "hero_fall"
        } else if !self.player.grounded {
            if self.player.vy < 0.0 { "hero_jump" } else { "hero_fall" }
        } else if self.player.vx.abs() > 8.0 {
            match (self.player.anim_timer as usize) % 3 {
                0 => "hero_run_0",
                1 => "hero_run_1",
                _ => "hero_run_2",
            }
        } else if ((self.time * 2.5) as i32) % 2 == 0 {
            "hero_idle_0"
        } else {
            "hero_idle_1"
        };

        let draw_flip = if !self.player.grounded && self.player.wall_slide_dir != 0.0 {
            self.player.wall_slide_dir > 0.0
        } else {
            facing < 0.0
        };

        // Dynamic billowing pixel cape rendered behind the knight
        {
            let dir_back = if draw_flip { 1.0 } else { -1.0 };
            let speed_stretch = (self.player.vx.abs() / 95.0).clamp(0.0, 1.0);
            let air_lift = (-self.player.vy / 190.0).clamp(-1.0, 1.0);
            let sway = (self.time * (7.0 + speed_stretch * 10.0)).sin();
            let anchor_x = px + if draw_flip { 7.5 } else { 2.5 };
            let anchor_y = py + 6.0;
            for seg in 0..4 {
                let sf = seg as f32;
                let cx = (anchor_x + dir_back * (1.2 + sf * (1.1 + speed_stretch * 1.15))).round() as i32;
                let wave_y = (sway * (0.45 + sf * 0.45)).round() as i32;
                let cy = (anchor_y + sf * (1.55 - air_lift * 0.55) + if seg >= 2 { wave_y as f32 } else { 0.0 }).round() as i32;
                let w = if seg == 0 { 2 } else if seg == 3 { 4 } else { 3 };
                let col = if seg == 0 {
                    cape_hi
                } else if seg == 3 {
                    cape_dark
                } else {
                    cape_main
                };
                self.fb.fill_rect(cx - if draw_flip { 0 } else { w - 2 }, cy, w, 2, col);
            }
        }

        draw_sprite(
            &mut self.fb,
            sprite,
            (px - 2.0).round() as i32,
            (py - 2.0).round() as i32,
            draw_flip,
            255,
            Some(self.armor_id),
        );

        if self.player.has_shield {
            let a = ((0.55 + (self.time * 8.0).sin() * 0.25) * 255.0) as u8;
            let sx = (px - 2.0).round() as i32;
            let sy = (py - 2.0).round() as i32;
            let c = Color::hex(0x64e3ff);
            self.fb.fill_rect_alpha(sx, sy - 1, 14, 1, c, a);
            self.fb.fill_rect_alpha(sx, sy + 16, 14, 1, c, a);
            self.fb.fill_rect_alpha(sx - 1, sy, 1, 16, c, a);
            self.fb.fill_rect_alpha(sx + 14, sy, 1, 16, c, a);
            let oa = self.time * 5.0;
            let ox = (px + self.player.w / 2.0 + oa.cos() * 9.0).round() as i32;
            let oy = (py + self.player.h / 2.0 + oa.sin() * 7.0).round() as i32;
            self.fb.fill_rect_alpha(ox - 1, oy - 1, 2, 2, Color::hex(0xd6faff), a);
        }

        // Translucent fading sword smear after-images behind the blade
        for tr in &self.slash_trails {
            let ratio = (tr.life / tr.max_life).clamp(0.0, 1.0);
            let a = (ratio * 135.0) as u8;
            let tx = tr.x.round() as i32;
            let ty = tr.y.round() as i32;
            let tw = tr.w as i32;
            if tr.kind == 1 {
                self.fb.fill_rect_alpha(tx + 1, ty + 2, tw - 2, 3, slash_outer, a);
                self.fb.fill_rect_alpha(tx + 4, ty + 5, tw - 8, 6, slash_core, (a * 3) / 4);
            } else if tr.kind == 2 {
                self.fb.fill_rect_alpha(tx + if tr.facing > 0.0 { 0 } else { 4 }, ty + 2, tw - 4, 15, Color::hex(0x64e3ff), a);
                self.fb.fill_rect_alpha(tx + 2, ty + 5, tw - 6, 9, Color::hex(0xfffdf7), (a * 2) / 3);
            } else if tr.facing > 0.0 {
                self.fb.fill_rect_alpha(tx + 1, ty, 13, 3, slash_outer, a);
                self.fb.fill_rect_alpha(tx + 7, ty + 2, 11, 11, slash_core, (a * 3) / 4);
                self.fb.fill_rect_alpha(tx + 2, ty + 12, 13, 3, slash_outer, a);
            } else {
                self.fb.fill_rect_alpha(tx + tw - 14, ty, 13, 3, slash_outer, a);
                self.fb.fill_rect_alpha(tx + tw - 18, ty + 2, 11, 11, slash_core, (a * 3) / 4);
                self.fb.fill_rect_alpha(tx + tw - 15, ty + 12, 13, 3, slash_outer, a);
            }
        }

        if self.player.attack_timer > 0.0 {
            let (sx_f, sy_f, sw_f, sh_f) = self.get_slash_rect();
            let sx = sx_f.round() as i32;
            let sy = sy_f.round() as i32;
            let sw = sw_f as i32;
            if self.player.down_slash_timer > 0.0 {
                let progress = 1.0 - self.player.down_slash_timer / 0.17;
                let c = if progress < 0.5 { Color::hex(0xfff9d6) } else { slash_core };
                self.fb.fill_rect_alpha(sx, sy + 2, sw, 4, slash_outer, 150);
                self.fb.fill_rect(sx + 2, sy + 4, sw - 4, 3, c);
                self.fb.fill_rect(sx + 4, sy + 7, sw - 8, 5, c);
                self.fb.fill_rect(sx + 6, sy + 2, sw - 12, 3, slash_outer);
                self.fb.fill_rect(sx + 5, sy + 11, sw - 10, 1, Color::hex(0xfffdf7));
            } else if self.player.dash_strike_timer > 0.0 {
                self.fb.fill_rect_alpha(sx + if facing > 0.0 { 0 } else { 4 }, sy + 1, sw - 4, 17, Color::hex(0x2ce8f5), 145);
                self.fb.fill_rect(sx + if facing > 0.0 { 4 } else { 2 }, sy + 3, sw - 6, 13, Color::hex(0x64e3ff));
                self.fb.fill_rect(sx + if facing > 0.0 { 8 } else { 0 }, sy + 6, sw - 8, 7, Color::hex(0xfff9d6));
                self.fb.fill_rect(sx + if facing > 0.0 { 12 } else { 4 }, sy + 8, sw - 16, 3, Color::hex(0xffffff));
            } else {
                let _ = sh_f;
                let progress = 1.0 - self.player.attack_timer / 0.16;
                let c = if progress < 0.5 { Color::hex(0xfff9d6) } else { slash_core };
                let smear_a = ((1.0 - progress) * 165.0) as u8;
                if facing > 0.0 {
                    self.fb.fill_rect_alpha(sx + 3, sy, 12, 15, slash_outer, smear_a);
                    self.fb.fill_rect(sx + 6, sy + 1, 11, 2, c);
                    self.fb.fill_rect(sx + 12, sy + 3, 8, 9, c);
                    self.fb.fill_rect(sx + 19, sy + 4, 2, 7, Color::hex(0xffffff));
                    self.fb.fill_rect(sx + 7, sy + 12, 11, 2, c);
                    self.fb.fill_rect(sx + 10, sy + 4, 4, 7, slash_outer);
                } else {
                    self.fb.fill_rect_alpha(sx + 7, sy, 12, 15, slash_outer, smear_a);
                    self.fb.fill_rect(sx + 5, sy + 1, 11, 2, c);
                    self.fb.fill_rect(sx + 2, sy + 3, 8, 9, c);
                    self.fb.fill_rect(sx + 1, sy + 4, 2, 7, Color::hex(0xffffff));
                    self.fb.fill_rect(sx + 4, sy + 12, 11, 2, c);
                    self.fb.fill_rect(sx + 8, sy + 4, 4, 7, slash_outer);
                }
            }
        }
    }
}

#[inline]
fn rects_overlap(ax: f32, ay: f32, aw: f32, ah: f32, bx: f32, by: f32, bw: f32, bh: f32) -> bool {
    ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
}
