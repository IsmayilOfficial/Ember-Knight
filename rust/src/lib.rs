mod engine;
mod font;
mod framebuffer;
mod levels;
mod rng;
mod sprites;
mod types;

use core::cell::UnsafeCell;
use engine::GameEngine;
use types::{ArmorPaletteId, Difficulty};

struct EngineSlot(UnsafeCell<Option<GameEngine>>);
unsafe impl Sync for EngineSlot {}

static ENGINE: EngineSlot = EngineSlot(UnsafeCell::new(None));

#[inline]
fn with_engine<R>(f: impl FnOnce(&mut GameEngine) -> R) -> Option<R> {
    unsafe { (*ENGINE.0.get()).as_mut().map(f) }
}

#[no_mangle]
pub extern "C" fn engine_init(initial_high_score: u32) {
    unsafe {
        *ENGINE.0.get() = Some(GameEngine::new(initial_high_score));
    }
}

#[no_mangle]
pub extern "C" fn engine_step(dt: f32) {
    with_engine(|e| e.update(dt));
}

#[no_mangle]
pub extern "C" fn engine_render() {
    with_engine(|e| e.render());
}

#[no_mangle]
pub extern "C" fn engine_frame_ptr() -> *const u8 {
    with_engine(|e| e.fb.pixels.as_ptr()).unwrap_or(core::ptr::null())
}

#[no_mangle]
pub extern "C" fn engine_frame_len() -> usize {
    with_engine(|e| e.fb.pixels.len()).unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_hud_ptr() -> *const u8 {
    with_engine(|e| e.hud_json.as_ptr()).unwrap_or(core::ptr::null())
}

#[no_mangle]
pub extern "C" fn engine_hud_len() -> usize {
    with_engine(|e| e.hud_json.len()).unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_events_flush() -> usize {
    with_engine(|e| {
        e.flush_events_json();
        e.events_json.len()
    })
    .unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_events_ptr() -> *const u8 {
    with_engine(|e| e.events_json.as_ptr()).unwrap_or(core::ptr::null())
}

#[no_mangle]
pub extern "C" fn engine_set_input(mask: u8) {
    with_engine(|e| e.set_input(mask));
}

#[no_mangle]
pub extern "C" fn engine_set_difficulty(diff: u8) {
    with_engine(|e| {
        e.set_difficulty(if diff == 1 {
            Difficulty::Hard
        } else {
            Difficulty::Normal
        });
    });
}

#[no_mangle]
pub extern "C" fn engine_set_ng_plus(enabled: u8) {
    with_engine(|e| e.set_new_game_plus(enabled != 0));
}

#[no_mangle]
pub extern "C" fn engine_set_high_score(score: u32) {
    with_engine(|e| e.set_high_score(score));
}

#[no_mangle]
pub extern "C" fn engine_set_armor(id: u8) {
    with_engine(|e| {
        let armor = match id {
            1 => ArmorPaletteId::Azure,
            2 => ArmorPaletteId::Emerald,
            3 => ArmorPaletteId::Solar,
            4 => ArmorPaletteId::Obsidian,
            5 => ArmorPaletteId::Astral,
            _ => ArmorPaletteId::Crimson,
        };
        e.set_armor(armor);
    });
}

#[no_mangle]
pub extern "C" fn engine_start_new_game(stage: u32) {
    with_engine(|e| e.start_new_game(stage as usize));
}

#[no_mangle]
pub extern "C" fn engine_start_boss_rush() {
    with_engine(|e| e.start_boss_rush());
}

#[no_mangle]
pub extern "C" fn engine_start_endless() {
    with_engine(|e| e.start_endless_tower());
}

#[no_mangle]
pub extern "C" fn engine_start_practice(boss_index: u8, full_power: u8) {
    with_engine(|e| e.start_practice(boss_index as usize, full_power != 0));
}

#[no_mangle]
pub extern "C" fn engine_start_daily(date_yyyymmdd: u32) {
    with_engine(|e| e.start_daily(date_yyyymmdd));
}

#[no_mangle]
pub extern "C" fn engine_scratch_ptr() -> *mut u8 {
    with_engine(|e| e.scratch_buf.as_mut_ptr()).unwrap_or(core::ptr::null_mut())
}

#[no_mangle]
pub extern "C" fn engine_scratch_len() -> usize {
    with_engine(|e| e.scratch_buf.len()).unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_load_custom_level(len: usize) -> u8 {
    with_engine(|e| if e.load_custom_level_bytes(len) { 1 } else { 0 }).unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_start_custom() {
    with_engine(|e| e.start_custom_level());
}

#[no_mangle]
pub extern "C" fn engine_next_stage() {
    with_engine(|e| e.next_stage());
}

#[no_mangle]
pub extern "C" fn engine_restart_stage() {
    with_engine(|e| e.restart_stage());
}

#[no_mangle]
pub extern "C" fn engine_toggle_pause() {
    with_engine(|e| e.toggle_pause());
}

#[no_mangle]
pub extern "C" fn engine_return_to_title() {
    with_engine(|e| e.return_to_title());
}

#[no_mangle]
pub extern "C" fn engine_get_state() -> u8 {
    with_engine(|e| e.state as u8).unwrap_or(0)
}

#[no_mangle]
pub extern "C" fn engine_grant_relic(relic_id: u8) {
    with_engine(|e| e.grant_relic(relic_id));
}

#[no_mangle]
pub extern "C" fn engine_clear_relics() {
    with_engine(|e| e.clear_relics());
}

#[no_mangle]
pub extern "C" fn engine_set_meta_upgrades(
    bonus_hp: u8,
    bonus_fb: u8,
    bonus_dmg: u8,
    dash_lv: u8,
    start_shield: u8,
) {
    with_engine(|e| {
        e.set_meta_upgrades(
            bonus_hp as i32,
            bonus_fb as u32,
            bonus_dmg as i32,
            dash_lv,
            start_shield != 0,
        );
    });
}
