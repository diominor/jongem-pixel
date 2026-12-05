/**
 * Checks for a character: a sprite that should read as alive and likeable.
 *
 * What makes a face appealing has been studied. The "baby schema" (Lorenz 1943, measured by
 * Glocker et al. 2009) is a large head, large eyes set low and wide, and round shapes.
 * Animators call the goal "appeal" (Thomas and Johnston 1981), and character designers read
 * round shapes as friendly, square as sturdy, and pointed as dangerous.
 *
 * This file measures the parts of that which show in a pixel grid. The appeal number counts
 * those features. It does not know whether the character has charm.
 * The full standard is in skills/jongem-pixel/reference/criteria.md.
 */
import { colorDistance } from './color.ts';
import type { Finding } from './critique.ts';
import { pixelAt, type Sprite } from './sprite.ts';

export interface CharacterCritique {
  /** 100 minus points for each missing feature. A count, not a verdict. */
  appeal: number;
  findings: Finding[];
  facts: {
    eyes: 'pair' | 'one' | 'none';
    /** Where the eyes sit in the head: 0 is the top, 1 the bottom. */
    eyeHeight: number | null;
    /** The head's share of the full height. 1 when the whole sprite is a head. */
    headShare: number;
    shape: 'round' | 'boxy';
  };
}

interface Blob {
  cells: [number, number][];
  color: number;
  contrast: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const NEAR: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

const COST: Record<string, number> = {
  'no-eyes': 40,
  'faint-eyes': 20,
  'high-eyes': 15,
  'small-head': 15,
  'tiny-eyes': 10,
  'close-eyes': 10,
  'boxy-head': 10,
};

export function critiqueCharacter(sprite: Sprite): CharacterCritique {
  const { width, height } = sprite;
  const findings: Finding[] = [];
  const add = (rule: string, message: string, at?: [number, number][]) =>
    findings.push({ rule, level: 'check', message, ...(at ? { at } : {}) });

  // Row widths inside the bounding box.
  const rows: { y: number; left: number; right: number; count: number }[] = [];
  for (let y = 0; y < height; y += 1) {
    let left = -1;
    let right = -1;
    let count = 0;
    for (let x = 0; x < width; x += 1) {
      if (pixelAt(sprite, x, y) === 0) continue;
      if (left === -1) left = x;
      right = x;
      count += 1;
    }
    if (count > 0) rows.push({ y, left, right, count });
  }
  const facts: CharacterCritique['facts'] = { eyes: 'none', eyeHeight: null, headShare: 1, shape: 'round' };
  if (rows.length === 0) return { appeal: 0, findings, facts };
  const top = (rows[0] as { y: number }).y;
  const bottom = (rows[rows.length - 1] as { y: number }).y;
  const opaque = rows.reduce((sum, row) => sum + row.count, 0);

  const blobs = insideBlobs(sprite, opaque);
  const pair = bestPair(blobs);
  const eyes: Blob[] = pair ?? [];
  if (!pair) {
    const single = blobs.filter((blob) => blob.contrast >= 0.35 && blob.cells.length <= 4).sort((a, b) => b.contrast - a.contrast)[0];
    if (single) eyes.push(single);
  }
  facts.eyes = eyes.length === 2 ? 'pair' : eyes.length === 1 ? 'one' : 'none';

  // The head runs from the top to the neck: the first row under the eyes that is clearly
  // narrower than the head, or where shoulders start. Without a neck, all of it is head.
  const eyeBottom = eyes.length > 0 ? Math.max(...eyes.map((eye) => eye.bottom)) : top + Math.floor((bottom - top) / 3);
  const span = (row: { left: number; right: number }) => row.right - row.left + 1;
  const headMax = Math.max(...rows.filter((row) => row.y <= eyeBottom).map(span));
  let headBottom = bottom;
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i] as (typeof rows)[number];
    const above = rows[i - 1] as (typeof rows)[number];
    if (row.y <= eyeBottom || row.y === bottom) continue;
    const narrow = span(row) <= headMax * 0.75;
    const shoulders = span(row) >= span(above) + 2 && span(above) < headMax;
    if (narrow || shoulders) {
      headBottom = above.y;
      break;
    }
  }
  const headRows = rows.filter((row) => row.y <= headBottom);
  const headHeight = headBottom - top + 1;
  const headArea = headRows.reduce((sum, row) => sum + row.count, 0);
  facts.headShare = headHeight / (bottom - top + 1);
  facts.shape = headArea / (headHeight * headMax) > 0.92 ? 'boxy' : 'round';

  if (eyes.length === 0) {
    add('no-eyes', 'No eyes found inside the shape. Eyes are what make a sprite read as alive: two dark pixels, clear of the outline, are enough.');
  } else {
    const at = eyes.flatMap((eye) => eye.cells).slice(0, 6);
    const centre = (Math.min(...eyes.map((eye) => eye.top)) + eyeBottom + 1) / 2;
    facts.eyeHeight = (centre - top) / headHeight;
    if (Math.min(...eyes.map((eye) => eye.contrast)) < 0.3) {
      add('faint-eyes', 'The eyes are close in color to the face. Make them the darkest or the brightest thing in it, so the face is where the eye lands.', at);
    }
    if (facts.eyeHeight < 0.48) {
      add('high-eyes', `The eyes sit in the upper half of the head (${Math.round(facts.eyeHeight * 100)}% down). Eyes at or below the middle leave a large forehead, which reads as young and cute.`, at);
    }
    if (headArea >= 40 && eyes.every((eye) => eye.cells.length === 1)) {
      add('tiny-eyes', 'Each eye is a single pixel. Two pixels tall reads as larger, rounder eyes.', at);
    }
    if (eyes.length === 2) {
      const [a, b] = eyes[0]!.left < eyes[1]!.left ? [eyes[0]!, eyes[1]!] : [eyes[1]!, eyes[0]!];
      const gap = b.left - a.right - 1;
      if (gap < Math.max(2, a.right - a.left + 1)) {
        add('close-eyes', `The eyes are ${gap} pixel${gap === 1 ? '' : 's'} apart. Set them wider: at least two pixels, and at least one eye-width.`, at);
      }
    }
  }
  if (facts.headShare < 0.4) {
    add('small-head', `The head is ${Math.round(facts.headShare * 100)}% of the height. At sprite size a head near half the height gives the face room and reads as cute. Realistic proportions leave no pixels for a face.`);
  }
  if (facts.shape === 'boxy') {
    add('boxy-head', 'The head fills its box corner to corner. Cut the corners: round shapes read as friendly, square as sturdy, pointed as dangerous. Keep it if sturdy is the intent.');
  }

  const appeal = Math.max(0, 100 - findings.reduce((sum, finding) => sum + (COST[finding.rule] ?? 0), 0));
  return { appeal, findings, facts };
}

/** Small groups of pixels fully inside the shape that stand out from what surrounds them. */
function insideBlobs(sprite: Sprite, opaque: number): Blob[] {
  const { width, height } = sprite;
  const limit = Math.max(6, Math.floor(opaque / 16));
  const seen = new Uint8Array(width * height);
  // The color most of the outer edge is drawn in.
  const edge = new Map<number, number>();
  for (let at = 0; at < width * height; at += 1) {
    const color = sprite.pixels[at] as number;
    if (color === 0) continue;
    const x = at % width;
    const y = Math.floor(at / width);
    if (NEAR.some(([dx, dy]) => pixelAt(sprite, x + dx, y + dy) === 0)) edge.set(color, (edge.get(color) ?? 0) + 1);
  }
  const rimColor = [...edge.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const found: Blob[] = [];
  for (let start = 0; start < width * height; start += 1) {
    const color = sprite.pixels[start] as number;
    if (color === 0 || seen[start]) continue;
    const cells: [number, number][] = [];
    const around = new Map<number, number>();
    let onEdge = false;
    const stack = [start];
    seen[start] = 1;
    while (stack.length > 0) {
      const at = stack.pop() as number;
      const x = at % width;
      const y = Math.floor(at / width);
      cells.push([x, y]);
      for (const [dx, dy] of NEAR) {
        const other = pixelAt(sprite, x + dx, y + dy);
        if (other === 0) onEdge = true;
        else if (other !== color) around.set(other, (around.get(other) ?? 0) + 1);
        else if (!seen[(y + dy) * width + x + dx]) {
          seen[(y + dy) * width + x + dx] = 1;
          stack.push((y + dy) * width + x + dx);
        }
      }
      // Pixels that touch at a corner are still one mark.
      for (const [dx, dy] of DIAGONAL) {
        if (pixelAt(sprite, x + dx, y + dy) !== color || seen[(y + dy) * width + x + dx]) continue;
        seen[(y + dy) * width + x + dx] = 1;
        stack.push((y + dy) * width + x + dx);
      }
    }
    if (onEdge || cells.length > limit || around.size === 0) continue;
    const main = [...around.entries()].sort((a, b) => b[1] - a[1])[0] as [number, number];
    const contrast = colorDistance(sprite.colors[color - 1] as string, sprite.colors[main[0] - 1] as string);
    // A mark set in the outline color's surroundings is a hand or a buckle, not an eye.
    if (contrast < 0.18 || main[0] === rimColor) continue;
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    found.push({ cells, color, contrast, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) });
  }
  return found;
}

/** Two matching blobs on the same row: the pair that stands out most. */
function bestPair(blobs: Blob[]): [Blob, Blob] | undefined {
  let best: [Blob, Blob] | undefined;
  let bestScore = 0;
  for (let i = 0; i < blobs.length; i += 1) {
    for (let j = i + 1; j < blobs.length; j += 1) {
      const a = blobs[i] as Blob;
      const b = blobs[j] as Blob;
      if (a.color !== b.color || Math.abs(a.cells.length - b.cells.length) > 1 || Math.abs(a.top - b.top) > 1) continue;
      if (a.right + 1 >= b.left && b.right + 1 >= a.left) continue;
      const score = Math.min(a.contrast, b.contrast) * Math.sqrt(a.cells.length);
      if (score > bestScore) {
        bestScore = score;
        best = [a, b];
      }
    }
  }
  return best;
}
