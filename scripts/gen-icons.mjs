import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('docs/icons');
fs.mkdirSync(outDir, { recursive: true });

const icons = {
  typescript: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#3178C6"/>
  <text x="58" y="54" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="30" fill="#FFFFFF">TS</text>
</svg>`,

  react: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#18202D"/>
  <g fill="none" stroke="#61DAFB" stroke-width="2.8" transform="translate(32 32)">
    <ellipse rx="22" ry="8.5"/>
    <ellipse rx="22" ry="8.5" transform="rotate(60)"/>
    <ellipse rx="22" ry="8.5" transform="rotate(120)"/>
    <circle r="4.2" fill="#61DAFB" stroke="none"/>
  </g>
</svg>`,

  vite: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#1D1A33"/>
  <path d="M52 14L33.2 49.6c-.5 1-1.9 1-2.4 0L12 14c-.6-1.1.4-2.3 1.6-2.1L32 15.3l18.4-3.4c1.2-.2 2.2 1 1.6 2.1z" fill="#646CFF"/>
  <path d="M40.5 11.5L26 14.3c-.5.1-.8.5-.8 1l-.9 15.2c0 .6.6 1 1.2.9l4-.9c.6-.1 1.1.4 1 1l-1.2 5.9c-.1.6.4 1.1 1 1l2.5-.8c.6-.2 1.2.3 1.1.9l-1.9 9.4c-.1.7.8 1.1 1.2.5l.6-.9 10.6-21.2c.3-.6-.2-1.3-.9-1.1l-4.2.8c-.6.1-1.2-.5-1-1.1l2.7-9.4c.2-.6-.4-1.2-1-1z" fill="#FFD62E"/>
</svg>`,

  tailwindcss: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#0F172A"/>
  <path d="M32 18c-6.7 0-10.8 3.3-12.5 10 2.5-3.3 5.4-4.6 8.8-3.8 1.9.5 3.3 1.9 4.8 3.4 2.5 2.5 5.3 5.4 11.4 5.4 6.7 0 10.8-3.3 12.5-10-2.5 3.3-5.4 4.6-8.8 3.8-1.9-.5-3.3-1.9-4.8-3.4C40.9 20.9 38.1 18 32 18zm-12.5 15c-6.7 0-10.8 3.3-12.5 10 2.5-3.3 5.4-4.6 8.8-3.8 1.9.5 3.3 1.9 4.8 3.4 2.5 2.5 5.3 5.4 11.4 5.4 6.7 0 10.8-3.3 12.5-10-2.5 3.3-5.4 4.6-8.8 3.8-1.9-.5-3.3-1.9-4.8-3.4-2.5-2.5-5.3-5.4-11.4-5.4z" fill="#38BDF8" transform="translate(0 0) scale(0.95) translate(1.6 1.6)"/>
</svg>`,

  html5: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#E34F26"/>
  <path d="M16 14h32l-2.9 32.8L32 51l-13.1-4.2L16 14z" fill="#EF652A"/>
  <path d="M32 17v31.1l10.6-3.4L44.8 17H32z" fill="#FFFFFF" fill-opacity="0.18"/>
  <path d="M22.2 22h19.6l-.5 5.4H28.1l.4 4.8h12.2l-1 10.7-7.7 2.4-7.7-2.4-.5-5.6h5.4l.2 2.2 2.6.8 2.6-.8.4-3.7H23.6L22.2 22z" fill="#FFFFFF"/>
</svg>`,

  css3: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#1572B6"/>
  <path d="M16 14h32l-2.9 32.8L32 51l-13.1-4.2L16 14z" fill="#33A9DC"/>
  <path d="M22.2 22h19.6l-.5 5.4H28.2l.4 4.6h12l-1 10.9-7.6 2.4-7.6-2.4-.5-5.6h5.4l.2 2.2 2.5.8 2.5-.8.4-3.6H23.7l-.5-4.8h13l.2-2.2H22.7L22.2 22z" fill="#FFFFFF"/>
</svg>`,

  webaudio: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#1E2436"/>
  <rect x="11" y="28" width="6" height="8" rx="1" fill="#FEE761"/>
  <rect x="20" y="20" width="6" height="24" rx="1" fill="#F79617"/>
  <rect x="29" y="13" width="6" height="38" rx="1" fill="#E0523D"/>
  <rect x="38" y="22" width="6" height="20" rx="1" fill="#7EE072"/>
  <rect x="47" y="26" width="6" height="12" rx="1" fill="#3ACBE8"/>
</svg>`,

  canvas: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#141824"/>
  <rect x="10" y="12" width="44" height="36" fill="#3E89C9" stroke="#F3F0E6" stroke-width="3"/>
  <rect x="10" y="36" width="44" height="12" fill="#3CA35A"/>
  <rect x="10" y="40" width="44" height="8" fill="#A66D42"/>
  <rect x="24" y="24" width="6" height="6" fill="#FEE761"/>
  <rect x="38" y="22" width="8" height="14" fill="#D9483B"/>
  <rect x="22" y="50" width="20" height="4" fill="#F3F0E6"/>
</svg>`,

  lucide: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#18181B"/>
  <path d="M32 14a18 18 0 1 0 18 18" fill="none" stroke="#F56565" stroke-width="5" stroke-linecap="round"/>
  <path d="M32 23a9 9 0 1 0 9 9" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
</svg>`,

  express: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="10" fill="#222222"/>
  <text x="32" y="41" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="400" font-size="28" fill="#FFFFFF">Ex</text>
</svg>`,
};

for (const [name, svg] of Object.entries(icons)) {
  fs.writeFileSync(path.join(outDir, `${name}.svg`), svg, 'utf8');
}
console.log(`Generated ${Object.keys(icons).length} crisp tech icons in ${outDir}`);
