#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { critiqueCharacter } from './character.ts';
import { critique, critiqueFrames, critiqueSet, type Finding } from './critique.ts';
import { generateSprite, isSpriteKind, SPRITE_KINDS } from './generate.ts';
import { isPaletteName, PALETTE_NAMES, palette } from './palettes.ts';
import { encodePng } from './png.ts';
import { silhouette, type Sprite, type SpriteText, sprite, spriteText, toRGBA } from './sprite.ts';

const usage = `jongem-pixel: pixel art sprites as text, with a check for known mistakes

  jongem-pixel palettes
  jongem-pixel check <file.json> [--palette name] [--background #rrggbb] [--character]
  jongem-pixel render <file.json> --out file.png [--scale n] [--background #rrggbb] [--silhouette]
  jongem-pixel generate [--kind name] [--seed n] [--palette name] [--out file.png] [--scale n]

  A sprite file is JSON: { "rows": ["..aa..", ".abba."], "colors": { "a": "#1a1c2c", "b": "#ffcd75" } }
  It may also hold several: { "colors": {...}, "sprites": { "coin": [rows], "key": [rows] } }
  or an animation:          { "colors": {...}, "frames": [[rows], [rows]] }
  render lays several sprites side by side. check also compares them with each other.
  Characters get extra checks for appeal (eyes, head size, round shapes): pass --character,
  or list their names in the file as "characters": ["hero", "cat"].
  generate prints the sprite as JSON unless --out is given.`;

const args = process.argv.slice(2);
const command = args[0];
const flag = (name: string): string | undefined => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

interface SpriteFile extends Partial<SpriteText> {
  sprites?: Record<string, string[]>;
  frames?: string[][];
  characters?: string[];
}

function load(file: string | undefined): { named: Record<string, Sprite>; frames: boolean; characters: string[] } {
  if (!file || file.startsWith('--')) fail(usage);
  try {
    const data = JSON.parse(readFileSync(file, 'utf8')) as SpriteFile;
    const colors = data.colors ?? {};
    const characters = data.characters ?? [];
    if (data.frames) {
      return { named: Object.fromEntries(data.frames.map((rows, i) => [`frame ${i + 1}`, sprite(rows, colors)])), frames: true, characters };
    }
    if (data.sprites) {
      return { named: Object.fromEntries(Object.entries(data.sprites).map(([name, rows]) => [name, sprite(rows, colors)])), frames: false, characters };
    }
    return { named: { sprite: sprite(data.rows ?? [], colors) }, frames: false, characters };
  } catch (error) {
    fail(`cannot read ${file}: ${error instanceof Error ? error.message : error}`);
  }
}

function paletteOption(): string[] | undefined {
  const name = flag('--palette');
  if (name === undefined) return undefined;
  if (!isPaletteName(name)) fail(`unknown palette "${name}". Try: ${PALETTE_NAMES.join(', ')}`);
  return palette(name);
}

function line(finding: Finding): string {
  const where = finding.at ? ` (at ${finding.at.map(([x, y]) => `${x},${y}`).join(' ')})` : '';
  return `  ${finding.level === 'fix' ? 'FIX  ' : 'CHECK'} ${finding.rule}: ${finding.message}${where}`;
}

/** Sprites side by side on one sheet, with a gap, on an optional background. */
function sheet(sprites: Sprite[], scale: number, background: string | undefined): Uint8Array {
  const gap = sprites.length > 1 ? scale * 2 : 0;
  const pad = background ? scale * 2 : 0;
  const width = sprites.reduce((sum, one) => sum + one.width * scale, 0) + gap * (sprites.length - 1) + pad * 2;
  const height = Math.max(...sprites.map((one) => one.height * scale)) + pad * 2;
  const out = new Uint8ClampedArray(width * height * 4);
  if (background) {
    const fill = toRGBA(sprite(['a'], { a: background }), 1);
    for (let i = 0; i < out.length; i += 4) out.set(fill, i);
  }
  let left = pad;
  for (const one of sprites) {
    const rgba = toRGBA(one, scale);
    const w = one.width * scale;
    const top = pad + (height - pad * 2 - one.height * scale);
    for (let y = 0; y < one.height * scale; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const from = (y * w + x) * 4;
        if (rgba[from + 3] === 0) continue;
        out.set(rgba.subarray(from, from + 4), ((top + y) * width + left + x) * 4);
      }
    }
    left += w + gap;
  }
  return encodePng(out, width, height, (raw) => deflateSync(raw, { level: 9 }));
}

if (command === 'palettes') {
  for (const name of PALETTE_NAMES) console.log(`${name}: ${palette(name).join(' ')}`);
} else if (command === 'check') {
  const { named, frames, characters } = load(args[1]);
  const options = { palette: paletteOption(), background: flag('--background') };
  let fixes = 0;
  for (const [name, one] of Object.entries(named)) {
    const result = critique(one, options);
    fixes += result.findings.filter((finding) => finding.level === 'fix').length;
    console.log(`${name}: score ${result.score}, ${result.facts.size}, ${result.facts.colors} colors, outline ${result.facts.outline}, light ${result.facts.light}`);
    for (const finding of result.findings) console.log(line(finding));
    if (args.includes('--character') || characters.includes(name)) {
      const face = critiqueCharacter(one);
      const eyes = face.facts.eyeHeight === null ? '' : `, ${Math.round(face.facts.eyeHeight * 100)}% down the head`;
      console.log(`  character: appeal ${face.appeal}, eyes ${face.facts.eyes}${eyes}, head ${Math.round(face.facts.headShare * 100)}% of height, ${face.facts.shape}`);
      for (const finding of face.findings) console.log(line(finding));
    }
  }
  const together = frames ? critiqueFrames(Object.values(named)) : Object.keys(named).length > 1 ? critiqueSet(named) : [];
  if (together.length > 0) console.log(frames ? 'across frames:' : 'across the set:');
  for (const finding of together) console.log(line(finding));
  fixes += together.filter((finding) => finding.level === 'fix').length;
  process.exit(fixes > 0 ? 1 : 0);
} else if (command === 'render') {
  const { named } = load(args[1]);
  const out = flag('--out');
  if (!out) fail('render needs --out file.png');
  const scale = Math.max(1, Math.round(Number(flag('--scale') ?? 8)));
  const list = Object.values(named).map((one) => (args.includes('--silhouette') ? silhouette(one) : one));
  writeFileSync(out, sheet(list, scale, flag('--background')));
  console.log(`wrote ${out}: ${Object.keys(named).join(', ')} at ${scale}x`);
} else if (command === 'generate') {
  const kind = flag('--kind') ?? 'ship';
  if (!isSpriteKind(kind)) fail(`unknown kind "${kind}". Try: ${SPRITE_KINDS.join(', ')}`);
  const name = flag('--palette') ?? 'sweetie-16';
  if (!isPaletteName(name)) fail(`unknown palette "${name}". Try: ${PALETTE_NAMES.join(', ')}`);
  const made = generateSprite({ kind, seed: Number(flag('--seed') ?? 1), palette: name });
  const out = flag('--out');
  if (out) {
    writeFileSync(out, sheet([made], Math.max(1, Math.round(Number(flag('--scale') ?? 8))), flag('--background')));
    console.log(`wrote ${out}`);
  } else {
    console.log(JSON.stringify(spriteText(made), null, 2));
  }
} else {
  console.log(usage);
  process.exit(command === undefined || command === '--help' || command === 'help' ? 0 : 1);
}
