import { writeFileSync } from 'node:fs';
import { defs, glyph } from './glyph.mjs';
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><defs>${defs}<clipPath id="circle"><circle cx="512" cy="512" r="512"/></clipPath></defs>${body}</svg>`;
writeFileSync('build/fg.svg', wrap(`<g transform="translate(512 512) scale(0.74) translate(-512 -520)">${glyph}</g>`));
writeFileSync('build/bgfill.svg', wrap(`<rect width="1024" height="1024" fill="url(#bg)"/>`));
writeFileSync('build/round.svg', wrap(`<g clip-path="url(#circle)"><rect width="1024" height="1024" fill="url(#bg)"/><g transform="translate(512 512) scale(0.82) translate(-512 -520)">${glyph}</g></g>`));
