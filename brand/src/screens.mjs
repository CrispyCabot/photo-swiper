import { writeFileSync } from 'node:fs';
import { defs as brandDefs } from './glyph.mjs';
import { media, photo } from './scenes.mjs';

const C = {
  bg: '#f6f4fa', surface: '#ffffff', alt: '#ece9f3', text: '#1c1924', muted: '#6b6677',
  border: '#dcd8e6', accent: '#e2466a', keep: '#1f9d63', danger: '#c62f3c',
};
const W = 390, H = 844;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const t = (x, y, s, { size = 16, weight = 400, fill = C.text, anchor = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="Inter" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
const width = (s, size = 16, weight = 400) => s.length * size * (weight >= 600 ? 0.6 : 0.53);
function btn(x, y, label, { variant = 'default', size = 16, padX = 16, h = 38, anchor = 'start' } = {}) {
  const w = width(label, size, 500) + padX * 2;
  const left = anchor === 'middle' ? x - w / 2 : x;
  const fill = variant === 'primary' ? C.keep : variant === 'danger' ? C.danger : variant === 'accent' ? C.accent : C.alt;
  const stroke = variant === 'default' ? C.border : fill;
  const ink = variant === 'default' ? C.text : '#fff';
  return { w, svg: `<rect x="${left}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${stroke}"/>${t(left + w / 2, y + h / 2 + size * 0.36, label, { size, weight: 500, fill: ink, anchor: 'middle' })}` };
}
function row(y, labels, gap = 6) {
  const parts = labels.map(([l, v]) => btn(0, y, l, { variant: v }));
  const total = parts.reduce((s, p) => s + p.w, 0) + gap * (parts.length - 1);
  let x = (W - total) / 2;
  return labels.map((_, i) => { const b = btn(x, y, labels[i][0], { variant: labels[i][1] }); x += b.w + gap; return b.svg; }).join('');
}
const panel = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${C.surface}" stroke="${C.border}"/>`;
const statusBar = `<rect width="${W}" height="28" fill="${C.surface}"/>${t(20, 19, '9:41', { size: 13, weight: 600 })}<g fill="${C.text}"><rect x="334" y="10" width="22" height="10" rx="2.5" fill="none" stroke="${C.text}"/><rect x="336" y="12" width="15" height="6" rx="1"/><path d="M314 20 h3 v-3 h-3z M319 20 h3 v-6 h-3z M324 20 h3 v-9 h-3z"/></g>`;
function masthead(signedIn = true) {
  return `${statusBar}<rect y="28" width="${W}" height="54" fill="${C.surface}"/><line x1="0" y1="82" x2="${W}" y2="82" stroke="${C.border}"/>
  ${t(16, 61, 'Photo Swiper', { size: 17.6, weight: 700, fill: C.accent })}
  ${signedIn ? t(296, 61, 'Batch', { fill: C.accent, anchor: 'end' }) + t(374, 61, 'Settings', { fill: C.accent, anchor: 'end' }) : t(374, 61, 'Sign in', { fill: C.accent, anchor: 'end' })}`;
}

function swipeScreen() {
  const top = 82 + 12;
  const status = `${t(12, top + 18, '7 of 20 sorted')}${t(128, top + 18, 'Jun 14, 2019, 6:42 PM', { fill: C.muted })}`;
  const stageTop = top + 36, stageH = 556;
  const cardX = 68, cardW = 254;
  const peekH = stageH * 0.45, peekY = stageTop + (stageH - peekH) / 2;
  const peeks = `<g opacity=".75">${media(4, { x: 12, y: peekY, w: 48, h: peekH, rx: 10 })}<rect x="12" y="${peekY}" width="48" height="${peekH}" rx="10" fill="none" stroke="${C.border}"/>
    ${media(5, { x: 330, y: peekY, w: 48, h: peekH, rx: 10 })}<rect x="330" y="${peekY}" width="48" height="${peekH}" rx="10" fill="none" stroke="${C.border}"/></g>`;
  const dx = 16;
  const card = `<g transform="rotate(4 ${cardX + cardW / 2} ${stageTop + stageH})" filter="url(#cardShadow)">
    ${media(0, { x: cardX + dx, y: stageTop, w: cardW, h: stageH, rx: 14 })}
    <rect x="${cardX + dx + cardW / 2 - 34}" y="${stageTop + 16}" width="68" height="30" rx="15" fill="${C.keep}"/>${t(cardX + dx + cardW / 2, stageTop + 36, 'Keep', { weight: 700, fill: '#fff', anchor: 'middle' })}</g>`;
  const actionsY = stageTop + stageH + 12;
  const actions = row(actionsY, [['Delete', 'danger'], ['Definitely delete', 'default'], ['Undo', 'default']]) + row(actionsY + 44, [['Definitely keep', 'default'], ['Keep', 'primary']]);
  const help = t(W / 2, actionsY + 106, 'Swipe left to delete, right to keep, up to definitely', { size: 13.6, fill: C.muted, anchor: 'middle' }) + t(W / 2, actionsY + 126, 'keep, down to definitely delete. Tap the side photos', { size: 13.6, fill: C.muted, anchor: 'middle' }) + t(W / 2, actionsY + 146, 'to compare.', { size: 13.6, fill: C.muted, anchor: 'middle' });
  return masthead() + status + peeks + card + actions + help;
}

function reviewScreen() {
  const x = 16, y = 98, w = W - 32;
  let s = masthead() + panel(x, y, w, 800);
  s += t(x + 20, y + 44, 'Batch done', { size: 25.6, weight: 700 });
  s += t(x + 20, y + 76, "You're keeping 14 photos and deleting 6,") + t(x + 20, y + 100, 'about 15 MB.');
  s += t(x + 20, y + 140, 'To delete, oldest first', { size: 18.4, weight: 700 });
  const tile = 151, gap = 12;
  const items = [[1, 'Marked to delete', 'Jun 14, 6:40 PM'], [4, 'Definitely delete', 'Jun 14, 6:41 PM'], [5, 'Marked to delete', 'Jun 14, 6:43 PM'], [2, 'Marked to delete', 'Jun 15, 9:12 PM']];
  items.forEach(([p, badge, time], i) => {
    const tx = x + 20 + (i % 2) * (tile + gap), ty = y + 156 + Math.floor(i / 2) * 270;
    s += media(p, { x: tx, y: ty, w: tile, h: tile * 4 / 3, rx: 10 });
    s += `<rect x="${tx + 6}" y="${ty + 6}" width="${width(badge, 12.8) + 18}" height="22" rx="11" fill="${C.danger}"/>${t(tx + 15, ty + 21, badge, { size: 12.8, fill: '#fff' })}`;
    s += t(tx, ty + tile * 4 / 3 + 20, time, { size: 12.8, fill: C.muted });
    s += btn(tx, ty + tile * 4 / 3 + 30, 'Keep instead', { size: 13.6, padX: 11, h: 30 }).svg;
  });
  return s;
}

function homeScreen() {
  const x = 16, w = W - 32;
  let s = masthead();
  let y = 98;
  s += `<rect x="${x}" y="${y}" width="${w}" height="64" rx="10" fill="${C.surface}" stroke="${C.border}"/><rect x="${x}" y="${y}" width="4" height="64" fill="${C.accent}"/>`;
  s += t(x + 18, y + 27, 'A batch is due. A few minutes of swiping', { size: 15 }) + t(x + 18, y + 48, 'keeps things tidy.', { size: 15 });
  y += 80;
  s += panel(x, y, w, 236);
  s += t(x + 20, y + 44, 'Ready for a batch', { size: 25.6, weight: 700 });
  s += t(x + 20, y + 78, 'The next batch starts after Jun 15, 2019.');
  s += t(x + 20, y + 102, "You've been through your whole library once.");
  s += btn(x + 20, y + 132, 'Start a batch', { variant: 'primary', size: 17.6, padX: 26, h: 50 }).svg;
  y += 252;
  const stat = (i, n, label) => { const sw = (w - 16) / 3, sx = x + i * (sw + 8); return panel(sx, y, sw, 76) + t(sx + sw / 2, y + 36, n, { size: 21, weight: 700, anchor: 'middle' }) + t(sx + sw / 2, y + 60, label, { fill: C.muted, anchor: 'middle' }); };
  s += stat(0, '38', 'batches') + stat(1, '214', 'deleted') + stat(2, '546', 'kept');
  return s;
}

function settingsScreen() {
  const x = 16, w = W - 32;
  let s = masthead();
  let y = 98;
  s += t(x, y + 30, 'Settings', { size: 25.6, weight: 700 });
  y += 48;
  s += panel(x, y, w, 158) + t(x + 20, y + 36, 'Batch size', { size: 18.4, weight: 700 });
  let cx = x + 20;
  for (const p of ['10', '20', '50', '100', '200', '500']) { const b = btn(cx, y + 52, p, { variant: p === '20' ? 'accent' : 'default', padX: 13, h: 36, size: 15 }); s += b.svg; cx += b.w + 5; }
  s += t(x + 20, y + 124, 'Custom') + `<rect x="${x + 90}" y="${y + 104}" width="112" height="32" rx="8" fill="${C.surface}" stroke="${C.border}"/>` + t(x + 102, y + 125, '20');
  y += 174;
  s += panel(x, y, w, 214) + t(x + 20, y + 36, 'Reminders', { size: 18.4, weight: 700 });
  cx = x + 20;
  for (const p of ['Off', 'Daily', 'Weekly', 'Monthly']) { const b = btn(cx, y + 52, p, { variant: p === 'Weekly' ? 'accent' : 'default', padX: 14.4, h: 36 }); s += b.svg; cx += b.w + 6; }
  s += t(x + 20, y + 124, 'Remind me at') + `<rect x="${x + 130}" y="${y + 104}" width="100" height="32" rx="8" fill="${C.surface}" stroke="${C.border}"/>` + t(x + 142, y + 125, '7:00 PM');
  s += t(x + 20, y + 164, 'The Android app sends a notification. You', { fill: C.muted, size: 15 }) + t(x + 20, y + 186, 'can always start a batch yourself.', { fill: C.muted, size: 15 });
  y += 230;
  s += panel(x, y, w, 180) + t(x + 20, y + 36, 'Offline', { size: 18.4, weight: 700 });
  s += `<rect x="${x + 20}" y="${y + 56}" width="18" height="18" rx="4" fill="${C.accent}"/><path d="M${x + 24} ${y + 65} l4 4 l7 -8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + t(x + 46, y + 71, 'Offline mode');
  s += t(x + 20, y + 106, 'Your current batch stays on this device', { fill: C.muted, size: 15 }) + t(x + 20, y + 128, 'either way.', { fill: C.muted, size: 15 });
  s += t(x + 20, y + 160, 'Saved on this device: 52 MB', { fill: C.muted, size: 15 });
  y += 196;
  s += panel(x, y, w, 150) + t(x + 20, y + 36, 'Start over', { size: 18.4, weight: 700 }) + t(x + 20, y + 64, 'Go back to your oldest photos. Your current', { fill: C.muted, size: 15 }) + t(x + 20, y + 86, "batch isn't affected.", { fill: C.muted, size: 15 });
  s += btn(x + 20, y + 100, 'Start from the oldest').svg;
  return s;
}

const SHOTS = [
  ['01-swipe', 'Swipe to sort', 'Right to keep, left to delete', swipeScreen],
  ['02-review', 'Check before it goes', 'Review every batch, then clear it', reviewScreen],
  ['03-home', 'A few minutes at a time', 'Oldest first, and it remembers your place', homeScreen],
  ['04-settings', 'Your pace, your batch size', 'Reminders daily, weekly or monthly', settingsScreen],
];

const SCALE = 1.92, PW = W * SCALE, PX = (1080 - PW) / 2, PY = 360;
for (const [name, title, sub, screen] of SHOTS) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<defs>${brandDefs}<filter id="cardShadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="14" flood-color="#000" flood-opacity=".25"/></filter>
<clipPath id="screen"><rect width="${W}" height="${H}" rx="22"/></clipPath></defs>
<rect width="1080" height="1920" fill="url(#bg)"/>
<circle cx="980" cy="120" r="260" fill="#fff" opacity=".07"/>
${t(540, 170, title, { size: 76, weight: 800, fill: '#fff', anchor: 'middle' })}
${t(540, 250, sub, { size: 40, weight: 500, fill: '#fff', anchor: 'middle' })}
<rect x="${PX - 18}" y="${PY - 18}" width="${PW + 36}" height="${H * SCALE + 200}" rx="70" fill="#17141f" filter="url(#shadow)"/>
<g transform="translate(${PX} ${PY}) scale(${SCALE})"><g clip-path="url(#screen)"><rect width="${W}" height="${H}" fill="${C.bg}"/>${screen()}</g></g>
</svg>`;
  writeFileSync(`build/screenshot-${name}.svg`, svg);
}
