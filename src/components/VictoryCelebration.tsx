import React, { useEffect, useRef } from 'react';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../game/types';

interface VictoryCelebrationProps {
  variant?: 'campaign' | 'boss_rush' | 'daily' | 'custom' | 'practice' | 'ng_plus';
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  phase: number;
  spinSpeed: number;
  swayAmp: number;
  swaySpeed: number;
  color: string;
  shade: string;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  core: string;
  size: number;
  twinkle: boolean;
  gravity: number;
  drag: number;
}

interface GlowFlash {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

const CONFETTI_PALETTES: Record<NonNullable<VictoryCelebrationProps['variant']>, Array<[string, string]>> = {
  campaign: [
    ['#fee761', '#c79a26'],
    ['#ff6e4a', '#b83227'],
    ['#7ee072', '#3a9e49'],
    ['#64e3ff', '#2889b8'],
    ['#fffdf7', '#b8c0d8'],
    ['#ff9f40', '#bf5e1e'],
  ],
  boss_rush: [
    ['#fee761', '#c79a26'],
    ['#ff5e3a', '#a6201f'],
    ['#ffca3a', '#b07d14'],
    ['#64e3ff', '#1e6e9c'],
    ['#fff6bd', '#c7b070'],
    ['#ff4d6d', '#9e2835'],
  ],
  daily: [
    ['#64e3ff', '#267da3'],
    ['#fee761', '#c79a26'],
    ['#7ee072', '#3ca35a'],
    ['#fffdf7', '#b8c0d8'],
    ['#3acbe8', '#1e6e9c'],
  ],
  ng_plus: [
    ['#ff9f40', '#b8491d'],
    ['#fee761', '#c79a26'],
    ['#ff5e3a', '#8c1d18'],
    ['#fff6bd', '#cc9f52'],
    ['#e43b44', '#7d1a26'],
  ],
  custom: [
    ['#7ee072', '#3a9e49'],
    ['#64e3ff', '#267da3'],
    ['#fee761', '#c79a26'],
    ['#fffdf7', '#b8c0d8'],
    ['#ff9f40', '#bf5e1e'],
  ],
  practice: [
    ['#64e3ff', '#267da3'],
    ['#fffdf7', '#b8c0d8'],
    ['#fee761', '#c79a26'],
  ],
};

const FIREWORK_PALETTES: Record<NonNullable<VictoryCelebrationProps['variant']>, string[][]> = {
  campaign: [
    ['#fee761', '#ff9f40', '#ff5e3a'],
    ['#fff6bd', '#fee761', '#f79617'],
    ['#7ce8ff', '#64e3ff', '#3acbe8'],
    ['#ff99a1', '#ff5e3a', '#e0523d'],
  ],
  boss_rush: [
    ['#fff6bd', '#fee761', '#ff5e3a'],
    ['#ffca3a', '#ff6e4a', '#e43b44'],
    ['#7ce8ff', '#fee761', '#ff9f40'],
    ['#ff8fa3', '#ff4d6d', '#fee761'],
  ],
  daily: [
    ['#7ce8ff', '#3acbe8', '#fee761'],
    ['#fff6bd', '#fee761', '#ff9f40'],
    ['#a7f070', '#7ee072', '#64e3ff'],
  ],
  ng_plus: [
    ['#fff6bd', '#ff9f40', '#ff4d2e'],
    ['#fee761', '#ff5e3a', '#b8251e'],
    ['#ffd166', '#ff6e4a', '#e63946'],
  ],
  custom: [
    ['#fee761', '#ff9f40', '#ff5e3a'],
    ['#a7f070', '#7ee072', '#fee761'],
    ['#7ce8ff', '#64e3ff', '#fffdf7'],
  ],
  practice: [
    ['#7ce8ff', '#64e3ff', '#fffdf7'],
    ['#fff6bd', '#fee761', '#ff9f40'],
  ],
};

function spawnConfetti(
  palette: Array<[string, string]>,
  initialSpread: boolean,
): ConfettiPiece {
  const pair = palette[Math.floor(Math.random() * palette.length)];
  const sizeRoll = Math.random();
  const w = sizeRoll < 0.35 ? 2 : sizeRoll < 0.8 ? 3 : 4;
  const h = sizeRoll < 0.35 ? 2 : 2;
  return {
    x: Math.random() * VIEW_WIDTH,
    y: initialSpread ? Math.random() * (VIEW_HEIGHT + 24) - 24 : -4 - Math.random() * 28,
    vx: (Math.random() - 0.5) * 14,
    vy: 18 + Math.random() * 26,
    w,
    h,
    phase: Math.random() * Math.PI * 2,
    spinSpeed: 4 + Math.random() * 6,
    swayAmp: 10 + Math.random() * 18,
    swaySpeed: 1.4 + Math.random() * 2.1,
    color: pair[0],
    shade: pair[1],
  };
}

export const VictoryCelebration: React.FC<VictoryCelebrationProps> = ({
  variant = 'campaign',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isBigCelebration = variant === 'boss_rush' || variant === 'ng_plus' || variant === 'campaign';
    const confettiPalette = CONFETTI_PALETTES[variant];
    const fwPalettes = FIREWORK_PALETTES[variant];
    const confettiCount = variant === 'boss_rush' ? 88 : isBigCelebration ? 72 : 48;

    const confetti: ConfettiPiece[] = Array.from({ length: confettiCount }, () =>
      spawnConfetti(confettiPalette, true),
    );
    const rockets: FireworkRocket[] = [];
    const sparks: EmberSpark[] = [];
    const flashes: GlowFlash[] = [];

    const launchRocket = (preferredX?: number) => {
      const margin = 28;
      const x =
        preferredX ??
        (Math.random() < 0.72
          ? // Favor left & right flanks so bursts frame the victory panel nicely
            Math.random() < 0.5
            ? margin + Math.random() * 72
            : VIEW_WIDTH - margin - Math.random() * 72
          : 96 + Math.random() * (VIEW_WIDTH - 192));
      const targetY = 22 + Math.random() * 62;
      const palette = fwPalettes[Math.floor(Math.random() * fwPalettes.length)];
      rockets.push({
        x,
        y: VIEW_HEIGHT + 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -(118 + Math.random() * 48),
        targetY,
        color: palette[0],
        trail: [],
      });
    };

    const explodeFirework = (x: number, y: number) => {
      const palette = fwPalettes[Math.floor(Math.random() * fwPalettes.length)];
      const outerCount = variant === 'boss_rush' ? 28 : 22;
      const innerCount = variant === 'boss_rush' ? 12 : 9;

      // Glowing ember burst flash
      flashes.push({
        x,
        y,
        radius: variant === 'boss_rush' ? 28 : 24,
        life: 0.42,
        maxLife: 0.42,
        color: palette[1] ?? '#ff9f40',
      });

      // Outer radiant ember ring
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < outerCount; i++) {
        const angle = baseAngle + (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const speed = 42 + Math.random() * 34;
        const col = palette[i % palette.length];
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.8 + Math.random() * 0.55,
          maxLife: 1.35,
          color: col,
          core: '#fffdf7',
          size: Math.random() < 0.35 ? 2 : 1,
          twinkle: Math.random() < 0.45,
          gravity: 34,
          drag: 0.96,
        });
      }

      // Inner bright core ring
      for (let i = 0; i < innerCount; i++) {
        const angle = (i / innerCount) * Math.PI * 2 + Math.random() * 0.35;
        const speed = 18 + Math.random() * 20;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.55 + Math.random() * 0.4,
          maxLife: 0.95,
          color: palette[0],
          core: '#ffffff',
          size: 2,
          twinkle: true,
          gravity: 22,
          drag: 0.94,
        });
      }

      // Add a handful of fluttering celebration sparks
      for (let i = 0; i < 6; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 28 + Math.random() * 24;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 8,
          life: 1.0 + Math.random() * 0.5,
          maxLife: 1.5,
          color: '#fee761',
          core: '#fffdf7',
          size: 1,
          twinkle: true,
          gravity: 16,
          drag: 0.95,
        });
      }
    };

    // Immediate opening celebration bursts so frame 1 pops immediately
    explodeFirework(52, 46);
    explodeFirework(VIEW_WIDTH - 54, 42);
    if (variant === 'boss_rush' || variant === 'ng_plus') {
      explodeFirework(VIEW_WIDTH * 0.5, 30);
    }

    let launchTimer = variant === 'boss_rush' ? 0.32 : 0.48;
    let ambientEmberTimer = 0.08;
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Schedule firework rockets
      launchTimer -= dt;
      if (launchTimer <= 0) {
        launchRocket();
        if (variant === 'boss_rush' && Math.random() < 0.45) {
          launchRocket();
        }
        launchTimer =
          variant === 'boss_rush'
            ? 0.42 + Math.random() * 0.38
            : isBigCelebration
              ? 0.62 + Math.random() * 0.5
              : 0.95 + Math.random() * 0.65;
      }

      // Gently rising ambient warm embers from bottom edge
      ambientEmberTimer -= dt;
      if (ambientEmberTimer <= 0 && sparks.length < 220) {
        ambientEmberTimer = variant === 'boss_rush' ? 0.07 : 0.11;
        sparks.push({
          x: Math.random() * VIEW_WIDTH,
          y: VIEW_HEIGHT + 2,
          vx: (Math.random() - 0.5) * 14,
          vy: -(24 + Math.random() * 26),
          life: 1.5 + Math.random() * 1.1,
          maxLife: 2.6,
          color: Math.random() < 0.5 ? '#ff9f40' : '#fee761',
          core: '#fff6bd',
          size: Math.random() < 0.25 ? 2 : 1,
          twinkle: true,
          gravity: -6,
          drag: 0.99,
        });
      }

      ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

      // 1. Additive ember firework glow halos
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= dt;
        if (f.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const pct = f.life / f.maxLife;
        const r = Math.max(4, f.radius * (1.25 - pct * 0.45));
        const grad = ctx.createRadialGradient(
          Math.round(f.x),
          Math.round(f.y),
          1,
          Math.round(f.x),
          Math.round(f.y),
          r,
        );
        grad.addColorStop(0, `rgba(255, 246, 189, ${(pct * 0.52).toFixed(3)})`);
        grad.addColorStop(0.45, `${f.color}${Math.round(pct * 90).toString(16).padStart(2, '0')}`);
        grad.addColorStop(1, 'rgba(255, 94, 58, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(Math.round(f.x - r), Math.round(f.y - r), Math.ceil(r * 2), Math.ceil(r * 2));
      }

      // Soft warm glow behind bright sparks
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const pct = Math.max(0, s.life / s.maxLife);
        if (s.size >= 2 && pct > 0.25) {
          ctx.fillStyle = `rgba(255, 168, 64, ${(pct * 0.26).toFixed(3)})`;
          ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 4, 4);
        }
      }
      ctx.restore();

      // 2. Rising firework rockets + ember trails
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 42 * dt;

        // Draw rising trail pixels
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const alpha = ((t + 1) / r.trail.length) * 0.75;
          ctx.fillStyle = t >= r.trail.length - 2 ? `rgba(255,246,189,${alpha})` : `rgba(255,159,64,${alpha})`;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 1, 2);
        }
        ctx.fillStyle = r.color;
        ctx.fillRect(Math.round(r.x), Math.round(r.y), 2, 2);

        if (r.y <= r.targetY || r.vy >= -12) {
          explodeFirework(r.x, r.y);
          rockets.splice(i, 1);
        }
      }

      // 3. Firework sparks & ambient embers
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0 || s.y > VIEW_HEIGHT + 8 || s.y < -12) {
          sparks.splice(i, 1);
          continue;
        }
        const dragStep = Math.pow(s.drag, dt * 60);
        s.vx *= dragStep;
        s.vy = s.vy * dragStep + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const pct = s.life / s.maxLife;
        if (s.twinkle && pct < 0.65 && Math.sin(elapsed * 28 + i * 3.1) < -0.25) {
          continue;
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, pct * 1.25));
        const px = Math.round(s.x);
        const py = Math.round(s.y);
        ctx.fillStyle = pct > 0.72 ? s.core : s.color;
        ctx.fillRect(px, py, s.size, s.size);

        // Occasional 1px cross glint on peak big sparks
        if (s.size >= 2 && pct > 0.68 && s.twinkle) {
          ctx.fillStyle = s.core;
          ctx.fillRect(px - 1, py, 1, 1);
          ctx.fillRect(px + 2, py, 1, 1);
        }
      }
      ctx.globalAlpha = 1;

      // 4. Cascading pixel confetti with tumbling width flip
      for (let i = 0; i < confetti.length; i++) {
        const c = confetti[i];
        c.y += c.vy * dt;
        c.x += (c.vx + Math.sin(elapsed * c.swaySpeed + c.phase) * c.swayAmp) * dt;

        if (c.y > VIEW_HEIGHT + 8) {
          confetti[i] = spawnConfetti(confettiPalette, false);
          continue;
        }
        if (c.x < -8) c.x = VIEW_WIDTH + 6;
        if (c.x > VIEW_WIDTH + 8) c.x = -6;

        const flip = Math.cos(elapsed * c.spinSpeed + c.phase);
        const drawW = Math.max(1, Math.round(Math.abs(flip) * c.w));
        const drawH = flip >= 0 ? c.h : Math.max(1, c.h - 1);
        ctx.fillStyle = flip >= 0 ? c.color : c.shade;
        ctx.fillRect(Math.round(c.x), Math.round(c.y), drawW, drawH);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full pixelated"
    />
  );
};
