import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  critique,
  critiqueCharacter,
  critiqueFrames,
  critiqueSet,
  encodePng,
  flipX,
  frameAt,
  generateSprite,
  outline,
  PALETTE_NAMES,
  palette,
  recolor,
  SPRITE_KINDS,
  type Sprite,
  silhouette,
  sprite,
  spriteText,
  toRGBA,
} from '../src/index.ts';

const C = { k: '#1a1c2c', r: '#b13e53', o: '#ef7d57', y: '#ffcd75', p: '#5d275d' };

function load(file: string): Record<string, Sprite> {
  const data = JSON.parse(readFileSync(new URL(`../examples/${file}`, import.meta.url), 'utf8'));
  return Object.fromEntries(
    Object.entries(data.sprites as Record<string, string[]>).map(([name, rows]) => [name, sprite(rows, data.colors)]),
  );
}

const rules = (one: Sprite, options = {}) => critique(one, options).findings.map((finding) => finding.rule);

test('text becomes a grid, and back', () => {
  const one = sprite(
    `
      .kk.
      kroK
    `.replace('K', 'k'),
    C,
  );
  assert.equal(one.width, 4);
  assert.equal(one.height, 2);
  assert.deepEqual([...one.pixels], [0, 1, 1, 0, 1, 2, 3, 1]);
  assert.deepEqual(spriteText(one).rows, ['.aa.', 'abca']);
});

test('a bad sprite says where', () => {
  assert.throws(() => sprite(['.k.', '.x.'], C), /row 2, column 2: "x" has no color/);
  assert.throws(() => sprite(['k'], { k: 'red' }), /not a #rrggbb color/);
  assert.throws(() => sprite('', C), /at least one row/);
});

test('flip, recolor, silhouette, and outline change what they say', () => {
  const one = sprite(['ro.'], C);
  assert.deepEqual(spriteText(flipX(one)).rows, ['.cb']);
  assert.equal(recolor(one, { '#b13e53': '#3b5dc9' }).colors[1], '#3b5dc9');
  assert.deepEqual([...silhouette(one).pixels], [1, 1, 0]);
  const lined = outline(sprite(['r'], { r: C.r }), C.k);
  assert.deepEqual(spriteText(lined).rows, ['.b.', 'bab', '.b.']);
});

test('scaling keeps every pixel a clean square', () => {
  const rgba = toRGBA(sprite(['r.'], C), 3);
  assert.equal(rgba.length, 6 * 3 * 4);
  for (let y = 0; y < 3; y += 1) {
    for (let x = 0; x < 6; x += 1) assert.equal(rgba[(y * 6 + x) * 4 + 3], x < 3 ? 255 : 0);
  }
  assert.deepEqual([...rgba.subarray(0, 3)], [0xb1, 0x3e, 0x53]);
});

test('a PNG has a valid signature, size, and checksums a decoder accepts', async () => {
  const png = encodePng(toRGBA(sprite(['ro', 'yk'], C), 2), 4, 4);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const zlib = await import('node:zlib');
  const idat = png.subarray(8 + 25 + 8, png.length - 12 - 4);
  const raw = zlib.inflateSync(idat);
  assert.equal(raw.length, 4 * (4 * 4 + 1));
  assert.deepEqual([...raw.subarray(1, 5)], [0xb1, 0x3e, 0x53, 255]);
});

test('frames loop by time', () => {
  assert.equal(frameAt(['a', 'b', 'c'], 0, 8), 'a');
  assert.equal(frameAt(['a', 'b', 'c'], 0.26, 8), 'c');
  assert.equal(frameAt(['a', 'b', 'c'], 0.38, 8), 'a');
});

test('the example sprites pass every check', () => {
  const pickups = load('pickups.json');
  for (const [name, one] of Object.entries(pickups)) {
    const result = critique(one, { palette: palette('sweetie-16'), background: '#333c57' });
    assert.deepEqual(result.findings, [], name);
    assert.equal(result.facts.outline, 'full', name);
    assert.equal(result.facts.light, 'top-left', name);
  }
  assert.deepEqual(critiqueSet(pickups), []);
});

test('each named mistake is caught, and the fixed version is not', () => {
  const balls = load('mistakes.json');
  const options = { palette: palette('sweetie-16') };
  assert.deepEqual(rules(balls['ball-lit'] as Sprite, options), []);
  assert.deepEqual(rules(balls['ball-pillow'] as Sprite, options), ['pillow-shading']);
  assert.deepEqual(rules(balls['ball-noisy'] as Sprite, options), ['stray-pixels']);
  assert.deepEqual(rules(balls['ball-no-contrast'] as Sprite, options), [
    'similar-colors',
    'off-palette',
    'light-from-below',
  ]);
});

test('shape mistakes: loose pixels, thin parts, a broken outline, wasted canvas', () => {
  assert.ok(rules(sprite(['rr....', 'rr...o', 'rr....'], C)).includes('floating-pixels'));
  assert.ok(rules(sprite(['.r.', '.r.', '.r.', 'rrr', 'rrr'], C)).includes('thin-parts'));
  assert.ok(rules(sprite(['kkkk', 'krrr', 'krrr', 'krrr'], C)).includes('broken-outline'));
  assert.ok(rules(sprite(['rr......', 'rr......', '........', '........'], C)).includes('small-on-canvas'));
});

test('color mistakes: too many colors, and an edge lost on the background', () => {
  const many = Object.fromEntries('abcdefghi'.split('').map((key, i) => [key, `#${(i * 28).toString(16).padStart(2, '0')}40${(255 - i * 28).toString(16).padStart(2, '0')}`]));
  assert.ok(rules(sprite(['abcdefghi', 'abcdefghi'], many)).includes('color-count'));
  const dark = sprite(['kkk', 'krk', 'kkk'], C);
  assert.ok(rules(dark, { background: '#14141c' }).includes('lost-on-background'));
  assert.ok(!rules(dark, { background: '#f4f4f4' }).includes('lost-on-background'));
});

test('animation and set checks', () => {
  const a = sprite(['rrrr', 'rrrr'], C);
  assert.deepEqual(critiqueFrames([a, a]).map((f) => f.rule), ['duplicate-frame']);
  assert.ok(critiqueFrames([a, sprite(['rr..', '....'], C)]).some((f) => f.rule === 'frame-volume'));
  assert.ok(critiqueFrames([a, sprite(['rr'], C)]).some((f) => f.rule === 'frame-size'));
  const lined = outline(sprite(['rrr', 'rrr', 'rrr'], C), C.k);
  assert.ok(critiqueSet({ lined, bare: sprite(['ooo', 'ooo', 'ooo'], C) }).some((f) => f.rule === 'set-outline'));
});

test('generated sprites are repeatable, symmetric, and free of known mistakes', () => {
  for (const name of PALETTE_NAMES) {
    for (const kind of SPRITE_KINDS) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const made = generateSprite({ kind, seed, palette: name });
        const label = `${kind} ${seed} ${name}`;
        assert.deepEqual(made, generateSprite({ kind, seed, palette: name }), label);
        const shape = (s: Sprite) => [...s.pixels].map((index) => (index === 0 ? 0 : 1));
        assert.deepEqual(shape(flipX(made)), shape(made), `${label} symmetry`);
        const result = critique(made, { palette: palette(name) });
        assert.deepEqual(result.findings.filter((f) => f.level === 'fix'), [], label);
        assert.equal(result.facts.outline, 'full', label);
      }
    }
  }
  assert.notDeepEqual(generateSprite({ seed: 1 }), generateSprite({ seed: 2 }));
});

test('the example characters have every appeal feature, and keep the base checks clean', () => {
  const cast = load('characters.json');
  for (const [name, one] of Object.entries(cast)) {
    assert.deepEqual(critique(one, { palette: palette('sweetie-16') }).findings, [], name);
    const face = critiqueCharacter(one);
    assert.deepEqual(face.findings, [], name);
    assert.equal(face.appeal, 100, name);
    assert.equal(face.facts.eyes, 'pair', name);
  }
  assert.deepEqual(critiqueSet(cast), []);
});

test('a stiff character is told what is missing', () => {
  const pair = load('appeal.json');
  const stiff = critiqueCharacter(pair['hero-stiff'] as Sprite);
  assert.deepEqual(stiff.findings.map((f) => f.rule), ['high-eyes', 'tiny-eyes', 'small-head', 'boxy-head']);
  assert.equal(stiff.appeal, 50);
  assert.equal(critiqueCharacter(pair['hero-cute'] as Sprite).appeal, 100);
});

test('eyes: none, faint, and too close', () => {
  const K = { ...C, g: '#38b764', l: '#a7f070' };
  const eyeRules = (eyes: string) =>
    critiqueCharacter(sprite(['.kkkkkkkk.', 'kggggggggk', 'kggggggggk', eyes, eyes, 'kggggggggk', '.kkkkkkkk.'], K))
      .findings.map((f) => f.rule)
      .filter((rule) => rule !== 'boxy-head');
  assert.deepEqual(eyeRules('kggggggggk'), ['no-eyes']);
  assert.deepEqual(eyeRules('kgkggggkgk'), []);
  assert.deepEqual(eyeRules('kggkgkgggk'), ['close-eyes']);
  assert.deepEqual(eyeRules('kglgggglgk'), ['faint-eyes']);
});

test('dark hair over a pale face is not light from below', () => {
  const hero = load('characters.json').hero as Sprite;
  assert.equal(critique(hero).facts.light, 'top-left');
});

test('generated creatures have low, clear eyes', () => {
  for (let seed = 1; seed <= 25; seed += 1) {
    const face = critiqueCharacter(generateSprite({ kind: 'creature', seed }));
    assert.equal(face.facts.eyes, 'pair', `seed ${seed}`);
    assert.ok(!face.findings.some((f) => ['high-eyes', 'tiny-eyes', 'faint-eyes', 'close-eyes'].includes(f.rule)), `seed ${seed}`);
  }
});
