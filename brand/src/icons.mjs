import { writeFileSync } from 'node:fs';
import { icon } from './glyph.mjs';
writeFileSync('build/logo.svg', icon({ rounded: true }));
writeFileSync('build/icon-square.svg', icon());
