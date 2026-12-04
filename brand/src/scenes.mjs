const SCENES = [
  (id) => `
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a62"/><stop offset=".55" stop-color="#ffcf7a"/><stop offset="1" stop-color="#f7e3b0"/></linearGradient>
    <rect width="300" height="400" fill="url(#${id}s)"/>
    <circle cx="150" cy="215" r="58" fill="#fff2c6"/>
    <rect y="230" width="300" height="70" fill="#3d7fb8"/>
    <path d="M0 236 Q75 228 150 236 T300 236 V250 H0 Z" fill="#5fa3d6"/>
    <path d="M0 300 Q150 270 300 300 V400 H0 Z" fill="#f0d39a"/>
    <path d="M40 300 L52 205 L58 300 Z" fill="#6b4a2f"/><path d="M52 210 q-40 -10 -50 10 q30 -6 50 -6 q10 -30 40 -32 q-30 -8 -40 28" fill="#2f6b3a"/>`,
  (id) => `
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5ff"/><stop offset="1" stop-color="#e3f1ff"/></linearGradient>
    <rect width="300" height="400" fill="url(#${id}s)"/>
    <path d="M-10 250 L90 110 L150 190 L210 120 L320 250 Z" fill="#6c7fa8"/>
    <path d="M90 110 L70 140 L92 132 L108 150 L120 135 Z M210 120 L192 148 L212 140 L228 152 Z" fill="#ffffff"/>
    <rect y="250" width="300" height="60" fill="#3c8f88"/>
    <path d="M0 260 H300" stroke="#9fd8cf" stroke-width="3" opacity=".7"/>
    <path d="M0 310 H300 V400 H0 Z" fill="#3f7a3c"/>
    <path d="M30 330 l18 -60 l18 60 Z M240 340 l22 -70 l22 70 Z M200 345 l14 -48 l14 48 Z" fill="#26532a"/>`,
  (id) => `
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1a4a"/><stop offset="1" stop-color="#6a3b8f"/></linearGradient>
    <rect width="300" height="400" fill="url(#${id}s)"/>
    <circle cx="225" cy="80" r="26" fill="#f6f0d0"/>
    <g fill="#14122b"><rect x="10" y="220" width="40" height="180"/><rect x="55" y="170" width="45" height="230"/><rect x="105" y="240" width="35" height="160"/><rect x="145" y="140" width="50" height="260"/><rect x="200" y="200" width="40" height="200"/><rect x="245" y="250" width="50" height="150"/></g>
    <g fill="#ffd36e" opacity=".85"><rect x="62" y="185" width="8" height="10"/><rect x="82" y="215" width="8" height="10"/><rect x="155" y="160" width="8" height="10"/><rect x="175" y="200" width="8" height="10"/><rect x="160" y="260" width="8" height="10"/><rect x="210" y="225" width="8" height="10"/><rect x="20" y="250" width="8" height="10"/><rect x="255" y="280" width="8" height="10"/><rect x="115" y="270" width="8" height="10"/></g>`,
  (id) => `
    <rect width="300" height="400" fill="#bfe3c4"/>
    <path d="M0 200 Q150 150 300 200 V400 H0 Z" fill="#8fcf7e"/>
    <circle cx="150" cy="235" r="78" fill="#d89a5b"/>
    <path d="M86 195 q-30 40 0 90 q20 -40 10 -90 Z M214 195 q30 40 0 90 q-20 -40 -10 -90 Z" fill="#9c6236"/>
    <ellipse cx="150" cy="268" rx="44" ry="32" fill="#f3dcc0"/>
    <circle cx="124" cy="222" r="10" fill="#2b1d14"/><circle cx="176" cy="222" r="10" fill="#2b1d14"/>
    <ellipse cx="150" cy="255" rx="15" ry="11" fill="#2b1d14"/>
    <path d="M150 266 v12 M136 284 q14 10 28 0" stroke="#2b1d14" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  (id) => `
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0ef"/><stop offset="1" stop-color="#ffc3da"/></linearGradient>
    <rect width="300" height="400" fill="url(#${id}s)"/>
    <rect x="70" y="250" width="160" height="100" rx="10" fill="#fff7fb"/>
    <rect x="70" y="250" width="160" height="26" fill="#ff8fb8"/>
    <rect x="90" y="190" width="120" height="62" rx="8" fill="#fff7fb"/>
    <rect x="90" y="190" width="120" height="18" fill="#ff8fb8"/>
    <g stroke="#7d4cf0" stroke-width="6"><path d="M115 190 v-32"/><path d="M150 190 v-36"/><path d="M185 190 v-32"/></g>
    <g fill="#ffb02e"><ellipse cx="115" cy="150" rx="6" ry="10"/><ellipse cx="150" cy="146" rx="6" ry="10"/><ellipse cx="185" cy="150" rx="6" ry="10"/></g>
    <g fill="#7d4cf0"><circle cx="40" cy="60" r="7"/><circle cx="250" cy="90" r="6"/><circle cx="60" cy="140" r="5"/><circle cx="262" cy="180" r="7"/></g>`,
  (id) => `
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe9ff"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
    <rect width="300" height="400" fill="url(#${id}s)"/>
    <path d="M-10 230 L60 120 L130 230 Z" fill="#9db4c9"/><path d="M90 230 L180 90 L270 230 Z" fill="#b8cadb"/>
    <path d="M180 90 L160 122 L182 114 L200 128 Z M60 120 L48 140 L62 134 L74 142 Z" fill="#fff"/>
    <path d="M0 230 H300 V400 H0 Z" fill="#f4f8fc"/>
    <path d="M0 300 Q150 260 300 320" stroke="#dbe6f0" stroke-width="10" fill="none"/>
    <path d="M110 330 l12 -40 l12 40 Z M150 345 l16 -55 l16 55 Z" fill="#3a6b50"/>`,
];

export function photo(index, { x = 0, y = 0, w = 300, h = 400, rx = 0 } = {}) {
  const id = `p${index}x${Math.round(x)}y${Math.round(y)}`;
  const scene = SCENES[index % SCENES.length](id);
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice">
    <defs><clipPath id="${id}c"><rect width="300" height="400" rx="${(rx * 300) / w}"/></clipPath></defs>
    <g clip-path="url(#${id}c)">${scene}</g></svg>`;
}

export function media(index, { x, y, w, h, rx = 0 }) {
  const id = `m${index}x${Math.round(x)}y${Math.round(y)}`;
  const pw = Math.min(w, (h * 3) / 4), ph = (pw * 4) / 3;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>
  <g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000"/>${photo(index, { x: x + (w - pw) / 2, y: y + (h - ph) / 2, w: pw, h: ph })}</g>`;
}
