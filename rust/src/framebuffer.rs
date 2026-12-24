use crate::types::{Color, VIEW_HEIGHT, VIEW_WIDTH};

pub struct Framebuffer {
    pub pixels: Vec<u8>,
    pub offset_x: i32,
    pub offset_y: i32,
}

impl Framebuffer {
    pub fn new() -> Self {
        Self {
            pixels: vec![255; VIEW_WIDTH * VIEW_HEIGHT * 4],
            offset_x: 0,
            offset_y: 0,
        }
    }

    pub fn set_offset(&mut self, ox: i32, oy: i32) {
        self.offset_x = ox;
        self.offset_y = oy;
    }

    #[inline]
    pub fn fill_rect(&mut self, x: i32, y: i32, w: i32, h: i32, c: Color) {
        self.fill_rect_alpha(x, y, w, h, c, 255);
    }

    #[inline]
    pub fn fill_rect_alpha(&mut self, x: i32, y: i32, w: i32, h: i32, c: Color, alpha: u8) {
        if w <= 0 || h <= 0 || alpha == 0 {
            return;
        }
        let sx = (x + self.offset_x).max(0);
        let sy = (y + self.offset_y).max(0);
        let ex = (x + self.offset_x + w).min(VIEW_WIDTH as i32);
        let ey = (y + self.offset_y + h).min(VIEW_HEIGHT as i32);
        if sx >= ex || sy >= ey {
            return;
        }

        if alpha == 255 {
            for py in sy..ey {
                let row_start = (py as usize * VIEW_WIDTH + sx as usize) * 4;
                for i in 0..(ex - sx) as usize {
                    let idx = row_start + i * 4;
                    self.pixels[idx] = c.r;
                    self.pixels[idx + 1] = c.g;
                    self.pixels[idx + 2] = c.b;
                    self.pixels[idx + 3] = 255;
                }
            }
        } else {
            let a = alpha as u32;
            let inv = 255 - a;
            let sr = c.r as u32 * a;
            let sg = c.g as u32 * a;
            let sb = c.b as u32 * a;
            for py in sy..ey {
                let row_start = (py as usize * VIEW_WIDTH + sx as usize) * 4;
                for i in 0..(ex - sx) as usize {
                    let idx = row_start + i * 4;
                    self.pixels[idx] = ((sr + self.pixels[idx] as u32 * inv) / 255) as u8;
                    self.pixels[idx + 1] = ((sg + self.pixels[idx + 1] as u32 * inv) / 255) as u8;
                    self.pixels[idx + 2] = ((sb + self.pixels[idx + 2] as u32 * inv) / 255) as u8;
                    self.pixels[idx + 3] = 255;
                }
            }
        }
    }

    #[inline]
    pub fn put_pixel_alpha(&mut self, x: i32, y: i32, c: Color, alpha: u8) {
        if alpha == 0 {
            return;
        }
        let px = x + self.offset_x;
        let py = y + self.offset_y;
        if px < 0 || py < 0 || px >= VIEW_WIDTH as i32 || py >= VIEW_HEIGHT as i32 {
            return;
        }
        let idx = (py as usize * VIEW_WIDTH + px as usize) * 4;
        if alpha == 255 {
            self.pixels[idx] = c.r;
            self.pixels[idx + 1] = c.g;
            self.pixels[idx + 2] = c.b;
            self.pixels[idx + 3] = 255;
        } else {
            let a = alpha as u32;
            let inv = 255 - a;
            self.pixels[idx] = ((c.r as u32 * a + self.pixels[idx] as u32 * inv) / 255) as u8;
            self.pixels[idx + 1] = ((c.g as u32 * a + self.pixels[idx + 1] as u32 * inv) / 255) as u8;
            self.pixels[idx + 2] = ((c.b as u32 * a + self.pixels[idx + 2] as u32 * inv) / 255) as u8;
            self.pixels[idx + 3] = 255;
        }
    }

    pub fn draw_text_centered(&mut self, cx: i32, y: i32, text: &str, color: Color) {
        let len = text.len() as i32;
        if len == 0 {
            return;
        }
        let total_w = len * 5 - 1;
        let start_x = cx - total_w / 2;
        let shadow = Color::hex(0x181425);
        for (i, ch) in text.bytes().enumerate() {
            let gx = start_x + (i as i32) * 5;
            let glyph = crate::font::glyph(ch);
            for (row, &bits) in glyph.iter().enumerate() {
                for col in 0..4 {
                    if (bits & (1 << (3 - col))) != 0 {
                        self.put_pixel_alpha(gx + col + 1, y + row as i32 + 1, shadow, 255);
                    }
                }
            }
        }
        for (i, ch) in text.bytes().enumerate() {
            let gx = start_x + (i as i32) * 5;
            let glyph = crate::font::glyph(ch);
            for (row, &bits) in glyph.iter().enumerate() {
                for col in 0..4 {
                    if (bits & (1 << (3 - col))) != 0 {
                        self.put_pixel_alpha(gx + col, y + row as i32, color, 255);
                    }
                }
            }
        }
    }

    #[inline]
    pub fn add_pixel_alpha(&mut self, x: i32, y: i32, c: Color, alpha: u8) {
        if alpha == 0 {
            return;
        }
        let px = x + self.offset_x;
        let py = y + self.offset_y;
        if px < 0 || py < 0 || px >= VIEW_WIDTH as i32 || py >= VIEW_HEIGHT as i32 {
            return;
        }
        let idx = (py as usize * VIEW_WIDTH + px as usize) * 4;
        let a = alpha as u32;
        let dr = (c.r as u32 * a) / 255;
        let dg = (c.g as u32 * a) / 255;
        let db = (c.b as u32 * a) / 255;
        self.pixels[idx] = (self.pixels[idx] as u32 + dr).min(255) as u8;
        self.pixels[idx + 1] = (self.pixels[idx + 1] as u32 + dg).min(255) as u8;
        self.pixels[idx + 2] = (self.pixels[idx + 2] as u32 + db).min(255) as u8;
        self.pixels[idx + 3] = 255;
    }

    /// Retro stepped additive radial glow halo (dithered on outer ring for authentic pixel look).
    pub fn draw_radial_glow(&mut self, cx: i32, cy: i32, radius: i32, c: Color, max_alpha: u8) {
        if radius <= 0 || max_alpha == 0 {
            return;
        }
        let scx = cx + self.offset_x;
        let scy = cy + self.offset_y;
        let x0 = (scx - radius).max(0);
        let x1 = (scx + radius).min(VIEW_WIDTH as i32 - 1);
        let y0 = (scy - radius).max(0);
        let y1 = (scy + radius).min(VIEW_HEIGHT as i32 - 1);
        if x0 > x1 || y0 > y1 {
            return;
        }
        let r2 = radius * radius;
        let prev_ox = self.offset_x;
        let prev_oy = self.offset_y;
        self.offset_x = 0;
        self.offset_y = 0;
        for py in y0..=y1 {
            let dy = py - scy;
            let dy2 = dy * dy;
            for px in x0..=x1 {
                let dx = px - scx;
                let d2 = dx * dx + dy2;
                if d2 > r2 {
                    continue;
                }
                // Stepped 4-band falloff keeps lighting crisp & pixelated.
                let band = (d2 * 4) / r2;
                let scale = match band {
                    0 => 255u32,
                    1 => 155,
                    2 => 82,
                    _ => {
                        if ((px + py) & 1) == 0 {
                            38
                        } else {
                            0
                        }
                    }
                };
                if scale == 0 {
                    continue;
                }
                let a = ((max_alpha as u32 * scale) / 255) as u8;
                self.add_pixel_alpha(px, py, c, a);
            }
        }
        self.offset_x = prev_ox;
        self.offset_y = prev_oy;
    }

    /// Renders a horizontal water or magma strip in screen space for `[sx0..sx1]`,
    /// mirroring pixels directly above `surface_y` with sinusoidal scanline ripple distortion.
    pub fn draw_water_strip_with_reflections(
        &mut self,
        sx0: i32,
        sx1: i32,
        surface_y: i32,
        tint: Color,
        hi: Color,
        time: f32,
        is_lava: bool,
    ) {
        let start_x = sx0.max(0);
        let end_x = sx1.min(VIEW_WIDTH as i32);
        if start_x >= end_x || surface_y >= VIEW_HEIGHT as i32 || surface_y < 2 {
            return;
        }
        let max_y = VIEW_HEIGHT as i32;
        let top_y = surface_y.max(0);
        let row_count = (max_y - top_y).min(18);
        for d in 0..row_count {
            let py = top_y + d;
            let wave = ((time * (if is_lava { 2.8 } else { 4.2 }) + d as f32 * 0.9).sin()
                * (if d < 3 { 1.0 } else { 1.8 }))
            .round() as i32;
            let src_y = (surface_y - 1 - d * 2).clamp(0, VIEW_HEIGHT as i32 - 1);
            let tint_a = if is_lava {
                (165 + d * 8).min(242) as u32
            } else {
                (125 + d * 10).min(220) as u32
            };
            let inv_a = 255 - tint_a;
            for px in start_x..end_x {
                let src_x = (px + wave).clamp(0, VIEW_WIDTH as i32 - 1);
                let sidx = (src_y as usize * VIEW_WIDTH + src_x as usize) * 4;
                let didx = (py as usize * VIEW_WIDTH + px as usize) * 4;
                let mut r = (self.pixels[sidx] as u32 * inv_a + tint.r as u32 * tint_a) / 255;
                let mut g = (self.pixels[sidx + 1] as u32 * inv_a + tint.g as u32 * tint_a) / 255;
                let mut b = (self.pixels[sidx + 2] as u32 * inv_a + tint.b as u32 * tint_a) / 255;
                if is_lava {
                    let glow = ((px as f32 * 0.28 + time * 3.5 + d as f32).sin() * 0.5 + 0.5);
                    if glow > 0.72 && d < 5 {
                        r = (r + 58).min(255);
                        g = (g + 26).min(255);
                    }
                }
                self.pixels[didx] = r as u8;
                self.pixels[didx + 1] = g as u8;
                self.pixels[didx + 2] = b as u8;
                self.pixels[didx + 3] = 255;
            }
        }
        // Crisp animated surface crest highlights
        for px in start_x..end_x {
            let ripple = ((px as f32 * 0.35 + time * 5.0).sin() > 0.15)
                || ((px + (time * 6.0) as i32) % 11 == 0);
            if ripple && top_y >= 0 && top_y < max_y {
                let didx = (top_y as usize * VIEW_WIDTH + px as usize) * 4;
                self.pixels[didx] = hi.r;
                self.pixels[didx + 1] = hi.g;
                self.pixels[didx + 2] = hi.b;
                self.pixels[didx + 3] = 255;
            }
        }
    }
}
