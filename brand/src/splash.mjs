import { writeFileSync } from 'node:fs';
import { defs, glyph } from './glyph.mjs';
const [w, h] = process.argv.slice(2).map(Number);
const s = Math.min(w, h) * 0.45 / 1024;
writeFileSync('build/splash.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs><rect width="${w}" height="${h}" fill="url(#bg)"/><g transform="translate(${w / 2} ${h / 2}) scale(${s}) translate(-512 -520)">${glyph}</g></svg>`);
