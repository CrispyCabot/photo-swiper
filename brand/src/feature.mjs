import { writeFileSync } from 'node:fs';
import { defs } from './glyph.mjs';
import { photo } from './scenes.mjs';

const card = (i, cx, cy, rot, badge) => `
<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(0.92)" filter="url(#shadow)">
  <rect x="-105" y="-140" width="210" height="280" rx="22" fill="#fff"/>
  ${photo(i, { x: -93, y: -128, w: 186, h: 256, rx: 14 })}
  ${badge ?? ''}
</g>`;
const keep = `<g transform="translate(78 -112)"><circle r="30" fill="#1f9d63" stroke="#fff" stroke-width="6"/><path d="M-13 1 L-3 11 L15 -9" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const del = `<g transform="translate(-78 -112)"><circle r="30" fill="#c62f3c" stroke="#fff" stroke-width="6"/><path d="M-10 -10 L10 10 M10 -10 L-10 10" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
<defs>${defs}</defs>
<rect width="1024" height="500" fill="url(#bg)"/>
<circle cx="900" cy="-40" r="220" fill="#fff" opacity=".07"/><circle cx="80" cy="520" r="200" fill="#fff" opacity=".06"/>
<text x="64" y="205" font-family="Inter" font-weight="800" font-size="66" fill="#fff" letter-spacing="-1.5">Photo Swiper</text>
<text x="66" y="262" font-family="Inter" font-weight="500" font-size="30" fill="#fff" opacity=".92">Swipe through your photos.</text>
<text x="66" y="302" font-family="Inter" font-weight="500" font-size="30" fill="#fff" opacity=".92">Keep the best, clear the rest.</text>
${card(1, 690, 268, -12, del)}
${card(3, 900, 262, 10, keep)}
${card(0, 795, 248, -1, keep)}
</svg>`;
writeFileSync('build/feature-graphic.svg', svg);
