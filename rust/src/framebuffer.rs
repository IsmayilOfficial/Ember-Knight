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
}
