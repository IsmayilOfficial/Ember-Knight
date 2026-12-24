pub const VIEW_WIDTH: usize = 320;
pub const VIEW_HEIGHT: usize = 180;
pub const TILE_SIZE: f32 = 16.0;
pub const TILE_SIZE_I: i32 = 16;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum GameState {
    TitleMenu = 0,
    Playing = 1,
    Paused = 2,
    RoundSummary = 3,
    GameOver = 4,
    Victory = 5,
}

impl GameState {
    pub fn as_str(self) -> &'static str {
        match self {
            GameState::TitleMenu => "TITLE_MENU",
            GameState::Playing => "PLAYING",
            GameState::Paused => "PAUSED",
            GameState::RoundSummary => "ROUND_SUMMARY",
            GameState::GameOver => "GAME_OVER",
            GameState::Victory => "VICTORY",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Difficulty {
    Normal = 0,
    Hard = 1,
}

impl Difficulty {
    pub fn as_str(self) -> &'static str {
        match self {
            Difficulty::Normal => "normal",
            Difficulty::Hard => "hard",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum GameMode {
    Campaign = 0,
    BossRush = 1,
    Endless = 2,
    Custom = 3,
    Practice = 4,
    Daily = 5,
}

impl GameMode {
    pub fn as_str(self) -> &'static str {
        match self {
            GameMode::Campaign => "campaign",
            GameMode::BossRush => "boss_rush",
            GameMode::Endless => "endless",
            GameMode::Custom => "custom",
            GameMode::Practice => "practice",
            GameMode::Daily => "daily",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BossVariant {
    Meadow,
    Canyon,
    Spire,
    Citadel,
    Volcano,
    Frost,
}

impl BossVariant {
    pub fn as_str(self) -> &'static str {
        match self {
            BossVariant::Meadow => "meadow",
            BossVariant::Canyon => "canyon",
            BossVariant::Spire => "spire",
            BossVariant::Citadel => "citadel",
            BossVariant::Volcano => "volcano",
            BossVariant::Frost => "frost",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ArmorPaletteId {
    Crimson = 0,
    Azure = 1,
    Emerald = 2,
    Solar = 3,
    Obsidian = 4,
    Astral = 5,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WeatherKind {
    Pollen,
    Dust,
    SnowSquall,
    Rain,
    AshEmbers,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EnemyKind {
    Slime,
    Bat,
    Beetle,
    Wisp,
    Boss,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PickupKind {
    Coin,
    Gem,
    Heart,
    Shield,
    Fireball,
    Relic,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BossPhase {
    Idle,
    Telegraph,
    Charge,
    Jump,
    Slam,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ProjectileKind {
    Fireball,
    Spore,
    Rock,
    Orb,
    Shockwave,
    TurretBolt,
    Meteor,
    IceShard,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum BridgeState {
    Intact,
    Shaking,
    Broken,
}

#[derive(Clone, Copy, Debug, Default)]
pub struct InputState {
    pub left: bool,
    pub right: bool,
    pub up: bool,
    pub down: bool,
    pub jump: bool,
    pub jump_pressed: bool,
    pub attack: bool,
    pub attack_pressed: bool,
    pub dash: bool,
    pub dash_pressed: bool,
}

#[derive(Clone, Copy, Debug)]
pub struct Color {
    pub r: u8,
    pub g: u8,
    pub b: u8,
}

impl Color {
    pub const fn hex(v: u32) -> Self {
        Self {
            r: ((v >> 16) & 0xFF) as u8,
            g: ((v >> 8) & 0xFF) as u8,
            b: (v & 0xFF) as u8,
        }
    }
}

#[derive(Clone, Copy, Debug)]
pub struct LevelTheme {
    pub id: &'static str,
    pub sky_top: Color,
    pub sky_mid: Color,
    pub sky_bottom: Color,
    pub sun_color: Color,
    pub sun_glow: Color,
    pub mountain_far: Color,
    pub mountain_near: Color,
    pub cloud_color: Color,
    pub cloud_shadow: Color,
    pub top_tile_main: Color,
    pub top_tile_hi: Color,
    pub top_tile_dark: Color,
    pub fill_main: Color,
    pub fill_alt: Color,
    pub fill_dark: Color,
    pub bridge_main: Color,
    pub bridge_dark: Color,
    pub has_stars: bool,
    pub star_color: Color,
    pub weather: WeatherKind,
    pub music_index: u8,
}

#[derive(Clone, Copy, Debug)]
pub struct MovingPlatformDef {
    pub tx: i32,
    pub ty: i32,
    pub end_tx: i32,
    pub end_ty: i32,
    pub width_tiles: i32,
    pub speed: f32,
}

#[derive(Clone, Debug)]
pub struct LevelDef {
    pub name: String,
    pub theme: LevelTheme,
    pub grid: Vec<Vec<u8>>,
    pub moving_platforms: Vec<MovingPlatformDef>,
    pub par_time: f32,
}

#[derive(Clone, Debug)]
pub struct Player {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    pub vx: f32,
    pub vy: f32,
    pub facing: f32,
    pub grounded: bool,
    pub coyote_timer: f32,
    pub jump_buffer_timer: f32,
    pub attack_timer: f32,
    pub attack_cooldown: f32,
    pub invuln_timer: f32,
    pub anim_timer: f32,
    pub hp: i32,
    pub max_hp: i32,
    pub spawn_x: f32,
    pub spawn_y: f32,
    pub on_platform: Option<usize>,
    pub has_shield: bool,
    pub fireball_charges: i32,
    pub dash_timer: f32,
    pub dash_cooldown: f32,
    pub can_air_dash: bool,
    pub dash_evade_awarded: bool,
    pub down_slash_timer: f32,
    pub dash_strike_timer: f32,
    pub pogo_bounced_this_swing: bool,
    pub wall_slide_dir: f32,
    pub wall_coyote_timer: f32,
    pub wall_coyote_dir: f32,
    pub wall_jump_lock: f32,
    pub can_double_jump: bool,
}

#[derive(Clone, Debug)]
pub struct MovingPlatform {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    pub start_x: f32,
    pub start_y: f32,
    pub end_x: f32,
    pub end_y: f32,
    pub speed: f32,
    pub t: f32,
    pub dir: f32,
    pub dx: f32,
    pub dy: f32,
}

#[derive(Clone, Debug)]
pub struct CrumblingBridge {
    pub tx: i32,
    pub ty: i32,
    pub x: f32,
    pub y: f32,
    pub state: BridgeState,
    pub timer: f32,
}

#[derive(Clone, Debug)]
pub struct FlameTurret {
    pub x: f32,
    pub y: f32,
    pub dir: f32,
    pub timer: f32,
    pub telegraph_timer: f32,
}

#[derive(Clone, Debug)]
pub struct Enemy {
    pub id: u32,
    pub kind: EnemyKind,
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    pub vx: f32,
    pub vy: f32,
    pub dir: f32,
    pub hp: i32,
    pub max_hp: i32,
    pub base_x: f32,
    pub base_y: f32,
    pub anim_timer: f32,
    pub state_timer: f32,
    pub hurt_timer: f32,
    pub grounded: bool,
    pub alive: bool,
    pub boss_phase: BossPhase,
    pub boss_jump_count: u8,
    pub boss_variant: BossVariant,
    pub boss_name: &'static str,
    pub arena_min_x: f32,
    pub arena_max_x: f32,
    pub enraged: bool,
}

#[derive(Clone, Debug)]
pub struct Pickup {
    pub kind: PickupKind,
    pub x: f32,
    pub y: f32,
    pub base_y: f32,
    pub bob_offset: f32,
    pub collected: bool,
    pub vy: f32,
    pub from_crate: bool,
}

#[derive(Clone, Debug)]
pub struct Projectile {
    pub x: f32,
    pub y: f32,
    pub vx: f32,
    pub vy: f32,
    pub w: f32,
    pub h: f32,
    pub life: f32,
    pub from_player: bool,
    pub kind: ProjectileKind,
    pub gravity: f32,
    pub ground_hugging: bool,
    pub color: Color,
}

#[derive(Clone, Debug)]
pub struct Crate {
    pub tx: i32,
    pub ty: i32,
    pub x: f32,
    pub y: f32,
    pub broken: bool,
    pub loot: PickupKind,
}

#[derive(Clone, Debug)]
pub struct SecretWall {
    pub tx: i32,
    pub ty: i32,
    pub x: f32,
    pub y: f32,
    pub broken: bool,
}

#[derive(Clone, Debug)]
pub struct Spring {
    pub x: f32,
    pub y: f32,
    pub bounce_timer: f32,
}

#[derive(Clone, Debug)]
pub struct Checkpoint {
    pub x: f32,
    pub y: f32,
    pub activated: bool,
    pub wave_timer: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Torch {
    pub x: f32,
    pub y: f32,
    pub phase: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Particle {
    pub x: f32,
    pub y: f32,
    pub vx: f32,
    pub vy: f32,
    pub life: f32,
    pub max_life: f32,
    pub color: Color,
    pub size: i32,
    pub gravity: f32,
}

#[derive(Clone, Debug)]
pub struct FloatingText {
    pub x: f32,
    pub y: f32,
    pub text: String,
    pub color: Color,
    pub life: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Cloud {
    pub x: f32,
    pub y: f32,
    pub w: i32,
    pub speed: f32,
    pub layer: u8,
}

#[derive(Clone, Copy, Debug)]
pub struct Star {
    pub x: i32,
    pub y: i32,
    pub phase: f32,
    pub big: bool,
}

#[derive(Clone, Copy, Debug)]
pub struct WeatherParticle {
    pub x: f32,
    pub y: f32,
    pub vx: f32,
    pub vy: f32,
    pub size: i32,
    pub layer: u8,
    pub phase: f32,
    pub variant: u8,
}
