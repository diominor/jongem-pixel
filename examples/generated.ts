// Writes examples/generated.json: a few seeds of every kind, as one sprite file.
// Run with: node --experimental-strip-types examples/generated.ts
import { writeFileSync } from 'node:fs';
import { generateSprite, SPRITE_KINDS, spriteText } from '../src/index.ts';

const keys = 'abcdefghijklmnopqrstuvwxyz';
const colors: Record<string, string> = {};
const sprites: Record<string, string[]> = {};
for (const kind of SPRITE_KINDS) {
  for (const seed of [1, 2, 3, 4]) {
    const text = spriteText(generateSprite({ kind, seed }));
    const map: Record<string, string> = {};
    for (const [key, color] of Object.entries(text.colors)) {
      let shared = Object.keys(colors).find((k) => colors[k] === color);
      if (!shared) {
        shared = keys[Object.keys(colors).length] as string;
        colors[shared] = color;
      }
      map[key] = shared;
    }
    sprites[`${kind}-${seed}`] = text.rows.map((row) => [...row].map((char) => map[char] ?? '.').join(''));
  }
}
writeFileSync(new URL('./generated.json', import.meta.url), `${JSON.stringify({ colors, sprites }, null, 2)}\n`);
