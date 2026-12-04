export const BG_FROM = '#ff5c84';
export const BG_TO = '#7d4cf0';

export const defs = `
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="${BG_FROM}"/><stop offset="1" stop-color="${BG_TO}"/>
</linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#ffcf8a"/><stop offset="1" stop-color="#ff8f9e"/>
</linearGradient>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
  <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#2a0f3d" flood-opacity="0.32"/>
</filter>`;

export const glyph = `
<g transform="translate(512 520)">
  <rect x="-185" y="-235" width="370" height="470" rx="44" fill="#ffffff" opacity="0.42" transform="rotate(-14)"/>
  <g transform="rotate(8)" filter="url(#shadow)">
    <rect x="-190" y="-240" width="380" height="480" rx="44" fill="#ffffff"/>
    <clipPath id="photo"><rect x="-158" y="-208" width="316" height="330" rx="24"/></clipPath>
    <g clip-path="url(#photo)">
      <rect x="-158" y="-208" width="316" height="330" fill="url(#sky)"/>
      <circle cx="62" cy="-100" r="50" fill="#fff4d6"/>
      <path d="M-170 130 L-70 -20 L10 70 L70 0 L180 130 Z" fill="#7d4cf0"/>
      <path d="M-170 130 L-90 40 L-30 100 L40 60 L180 130 Z" fill="#5a2fc4"/>
    </g>
    <rect x="-110" y="160" width="140" height="22" rx="11" fill="#ece9f3"/>
  </g>
  <g transform="translate(176 -228)">
    <circle r="84" fill="#1f9d63" stroke="#ffffff" stroke-width="16"/>
    <path d="M-38 2 L-10 30 L42 -26" fill="none" stroke="#ffffff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</g>`;

export function icon({ size = 1024, rounded = false, background = true } = {}) {
  const bg = background ? `<rect width="1024" height="1024" ${rounded ? 'rx="224"' : ''} fill="url(#bg)"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024"><defs>${defs}</defs>${bg}${glyph}</svg>`;
}
