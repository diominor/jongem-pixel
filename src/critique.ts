import { colorDistance, luminance, normalizeColor } from './color.ts';
import { pixelAt, type Sprite } from './sprite.ts';

/**
 * The checks here are the part of "does this look good" that can be measured. Each one comes
 * from a mistake that pixel artists have named and written about. Passing them does not make a
 * sprite pretty. It means the known mistakes are gone, and what is left is taste.
 * The reasons and sources are in docs/criteria.md.
 */

export type Level = 'fix' | 'check';

export interface Finding {
  /** Short stable name of the rule, such as `stray-pixels`. */
  rule: string;
  /** `fix` is a known mistake. `check` may be deliberate: look at the picture and decide. */
  level: Level;
  message: string;
  /** Where to look, as [x, y] from the top left. At most a few. */
  at?: [number, number][];
}

export type OutlineStyle = 'full' | 'none' | 'partial';

export interface Critique {
  /** 100 minus 15 for each `fix` and 5 for each `check`, floored at 0. */
  score: number;
  findings: Finding[];
  facts: {
    size: string;
    colors: number;
    outline: OutlineStyle;
    /** Where the lit side is, from the shading. `flat` when there is none to read. */
    light: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'centered' | 'flat';
  };
}

export interface CritiqueOptions {
  /** Colors the sprite is allowed to use. Others are reported. */
  palette?: readonly string[];
  /** The color the sprite will be drawn on. Its edge must stand out from it. */
  background?: string;
  /** Most colors one sprite should need. Default 8. */
  maxColors?: number;
}

const NEAR: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AROUND: [number, number][] = [...NEAR, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Measure one sprite against the checks. */
export function critique(sprite: Sprite, options: CritiqueOptions = {}): Critique {
  const findings: Finding[] = [];
  const { width, height } = sprite;
  const used = new Map<number, number>();
  const opaque: [number, number][] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = pixelAt(sprite, x, y);
      if (index === 0) continue;
      used.set(index, (used.get(index) ?? 0) + 1);
      opaque.push([x, y]);
    }
  }
  const facts: Critique['facts'] = {
    size: `${width}x${height}`,
    colors: used.size,
    outline: 'none',
    light: 'flat',
  };
  if (opaque.length === 0) {
    findings.push({ rule: 'empty', level: 'fix', message: 'The sprite has no visible pixels.' });
    return { score: score(findings), findings, facts };
  }
  const colorOf = (index: number) => sprite.colors[index - 1] as string;
  const usedColors = [...used.keys()].map(colorOf);

  // Color count. Fewer colors with more contrast read better than many close ones.
  const maxColors = options.maxColors ?? 8;
  if (used.size > maxColors) {
    findings.push({
      rule: 'color-count',
      level: 'fix',
      message: `${used.size} colors. Keep one sprite to ${maxColors} or fewer: an outline, and about three shades for each material.`,
    });
  }

  // Colors that are almost the same blend together and cost a palette slot for nothing.
  for (let i = 0; i < usedColors.length; i += 1) {
    for (let j = i + 1; j < usedColors.length; j += 1) {
      const a = usedColors[i] as string;
      const b = usedColors[j] as string;
      if (colorDistance(a, b) < 0.06) {
        findings.push({
          rule: 'similar-colors',
          level: 'fix',
          message: `${a} and ${b} are nearly the same. Merge them, or push them apart so the step shows.`,
        });
      }
    }
  }

  if (options.palette) {
    const allowed = new Set(options.palette.map(normalizeColor));
    const strangers = usedColors.filter((color) => !allowed.has(color));
    if (strangers.length > 0) {
      findings.push({
        rule: 'off-palette',
        level: 'fix',
        message: `${strangers.join(', ')} ${strangers.length === 1 ? 'is' : 'are'} not in the palette. Sprites that share a palette look like one game.`,
      });
    }
  }

  // Pieces that are not attached to the main shape.
  const pieces = components(sprite);
  const crumbs = pieces.filter((piece) => piece.length <= 2);
  if (pieces.length > 1 && crumbs.length > 0) {
    findings.push({
      rule: 'floating-pixels',
      level: 'fix',
      message: `${crumbs.length} loose pixel${crumbs.length === 1 ? '' : 's'} not attached to the shape. Remove them or join them on.`,
      at: crumbs.map((piece) => piece[0] as [number, number]).slice(0, 4),
    });
  }

  // A single pixel with no neighbor of its own color reads as noise. One or two are fine:
  // an eye, a glint. More than that makes the sprite look dirty.
  const strays = opaque.filter(([x, y]) => {
    const own = pixelAt(sprite, x, y);
    return AROUND.every(([dx, dy]) => pixelAt(sprite, x + dx, y + dy) !== own);
  });
  const strayLimit = Math.max(2, Math.floor(opaque.length / 60));
  if (strays.length > strayLimit) {
    findings.push({
      rule: 'stray-pixels',
      level: 'fix',
      message: `${strays.length} single pixels stand alone in their color. Keep a few for an eye or a glint, and group the rest into clusters.`,
      at: strays.slice(0, 6),
    });
  }

  // Parts one pixel thick look fragile and vanish at small sizes.
  const thin = thinRuns(sprite);
  if (thin.length > 0) {
    findings.push({
      rule: 'thin-parts',
      level: 'check',
      message: `${thin.length} part${thin.length === 1 ? ' is' : 's are'} only one pixel thick. Thicken limbs and stems to two pixels unless it is a deliberate line.`,
      at: thin.slice(0, 4),
    });
  }

  // Outline: all the way round, or not at all.
  const edge = opaque.filter(([x, y]) => NEAR.some(([dx, dy]) => pixelAt(sprite, x + dx, y + dy) === 0));
  const darkest = [...used.keys()].sort((a, b) => luminance(colorOf(a)) - luminance(colorOf(b)))[0] as number;
  const lined = edge.filter(([x, y]) => pixelAt(sprite, x, y) === darkest).length / edge.length;
  // One flat color has no outline to speak of.
  facts.outline = used.size === 1 || lined <= 0.15 ? 'none' : lined >= 0.9 ? 'full' : 'partial';
  if (facts.outline === 'partial' && used.size > 1) {
    findings.push({
      rule: 'broken-outline',
      level: 'check',
      message: `The darkest color covers ${Math.round(lined * 100)}% of the edge. Outline the whole shape or none of it, unless the gaps are on the lit side on purpose.`,
    });
  }
  if (facts.outline === 'full') {
    const doubled: [number, number][] = [];
    for (let y = 0; y < height - 1; y += 1) {
      for (let x = 0; x < width - 1; x += 1) {
        const block = [pixelAt(sprite, x, y), pixelAt(sprite, x + 1, y), pixelAt(sprite, x, y + 1), pixelAt(sprite, x + 1, y + 1)];
        const onEdge = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].some(([px, py]) =>
          NEAR.some(([dx, dy]) => pixelAt(sprite, (px as number) + dx, (py as number) + dy) === 0),
        );
        if (onEdge && block.every((index) => index === darkest)) doubled.push([x, y]);
      }
    }
    if (doubled.length > Math.max(1, edge.length / 12)) {
      findings.push({
        rule: 'thick-outline',
        level: 'check',
        message: `The outline is two pixels thick in ${doubled.length} places. A clean line is one pixel wide, with corners that step by one.`,
        at: doubled.slice(0, 4),
      });
    }
  }

  // Shading. Light comes from one side. Shading that follows the outline inward on every
  // side ("pillow shading") flattens the form.
  //
  // The evidence is read at the rim: where the pixel next to the outline is darker than the
  // one behind it there is a shadow, and where it is lighter, a highlight. Reading the rim
  // keeps materials apart, so dark hair above a pale face is not taken for light from below.
  const isInside = (x: number, y: number) => {
    const index = pixelAt(sprite, x, y);
    return index !== 0 && !(facts.outline === 'full' && index === darkest);
  };
  const inside = opaque.filter(([x, y]) => isInside(x, y));
  const shades = new Set(inside.map(([x, y]) => pixelAt(sprite, x, y)));
  if (shades.size >= 2 && inside.length >= 12) {
    const lum = (x: number, y: number) => luminance(colorOf(pixelAt(sprite, x, y)));
    let vx = 0;
    let vy = 0;
    let evidence = 0;
    let rim = 0;
    // Per side (top, bottom, left, right): rim pixels, and how many are darker than behind.
    const sides = [0, 0, 0, 0];
    const dark = [0, 0, 0, 0];
    for (const [x, y] of inside) {
      let nx = 0;
      let ny = 0;
      for (const [dx, dy] of NEAR) {
        if (!isInside(x + dx, y + dy)) {
          nx += dx;
          ny += dy;
        }
      }
      nx = Math.sign(nx);
      ny = Math.sign(ny);
      if ((nx === 0 && ny === 0) || !isInside(x - nx, y - ny)) continue;
      const step = lum(x, y) - lum(x - nx, y - ny);
      const length = Math.hypot(nx, ny);
      vx += (nx / length) * step;
      vy += (ny / length) * step;
      evidence += Math.abs(step);
      rim += 1;
      for (const side of [ny < 0 ? 0 : -1, ny > 0 ? 1 : -1, nx < 0 ? 2 : -1, nx > 0 ? 3 : -1]) {
        if (side === -1) continue;
        sides[side] = (sides[side] as number) + 1;
        if (step < -0.02) dark[side] = (dark[side] as number) + 1;
      }
    }
    // Where the light pixels sit as a whole. Dark hair over a pale face pulls this downward,
    // so the rim gets the last word on top or bottom.
    const lums = inside.map(([x, y]) => lum(x, y));
    const low = Math.min(...lums);
    let weight = 0;
    let lx = 0;
    let ly = 0;
    let cx = 0;
    let cy = 0;
    inside.forEach(([x, y], i) => {
      const w = (lums[i] as number) - low;
      weight += w;
      lx += x * w;
      ly += y * w;
      cx += x;
      cy += y;
    });
    const offsetX = (lx / weight - cx / inside.length) / width;
    const offsetY = (ly / weight - cy / inside.length) / height;
    const rimSpeaks = rim > 0 && evidence / rim >= 0.01 && Math.hypot(vx, vy) / evidence >= 0.2;
    if (Math.hypot(offsetX, offsetY) < 0.03 && !rimSpeaks) {
      facts.light = 'centered';
    } else {
      const below = rimSpeaks ? vy > 0.25 * Math.hypot(vx, vy) : offsetY > 0.01;
      const right = Math.abs(offsetX) >= 0.01 || !rimSpeaks ? offsetX > 0 : vx > 0;
      facts.light = `${below ? 'bottom' : 'top'}-${right ? 'right' : 'left'}`;
    }
    const ringed = sides.every((count, side) => count >= 2 && (dark[side] as number) / count >= 0.6);
    if (shades.size >= 3 && ringed) {
      findings.push({
        rule: 'pillow-shading',
        level: 'fix',
        message: 'The shading gets lighter toward the middle on every side. Pick one light direction (top-left is the convention) and put the highlights on that side, the shadows on the other.',
      });
    } else if (facts.light.startsWith('bottom')) {
      findings.push({
        rule: 'light-from-below',
        level: 'check',
        message: `The lighter shades sit toward the ${facts.light}. Light from above reads as natural. Keep this only if the scene is lit from below.`,
      });
    }
  }

  // Dithering turns into noise on small sprites.
  const checker = opaque.filter(([x, y]) => {
    const own = pixelAt(sprite, x, y);
    const first = pixelAt(sprite, x + 1, y);
    return first !== 0 && first !== own && NEAR.every(([dx, dy]) => pixelAt(sprite, x + dx, y + dy) === first);
  });
  if (checker.length > 3 && checker.length / opaque.length > 0.08) {
    findings.push({
      rule: 'heavy-dither',
      level: 'check',
      message: `${checker.length} pixels sit in a checkerboard. On a sprite this small, dithering reads as noise. Use a solid shade.`,
      at: checker.slice(0, 4),
    });
  }

  // The canvas should be used. A small shape in a large canvas wastes the pixels it has.
  const xs = opaque.map(([x]) => x);
  const ys = opaque.map(([, y]) => y);
  const boxWidth = Math.max(...xs) - Math.min(...xs) + 1;
  const boxHeight = Math.max(...ys) - Math.min(...ys) + 1;
  if ((boxWidth * boxHeight) / (width * height) < 0.45) {
    findings.push({
      rule: 'small-on-canvas',
      level: 'check',
      message: `The shape fills ${boxWidth}x${boxHeight} of a ${width}x${height} canvas. Crop the canvas or draw larger: detail needs pixels.`,
    });
  }

  if (options.background) {
    const ground = luminance(options.background);
    const lost = edge.filter(([x, y]) => Math.abs(luminance(colorOf(pixelAt(sprite, x, y))) - ground) < 0.12);
    if (lost.length / edge.length > 0.5) {
      findings.push({
        rule: 'lost-on-background',
        level: 'fix',
        message: `${Math.round((lost.length / edge.length) * 100)}% of the edge is about as bright as the background ${normalizeColor(options.background)}. Change the outline or the background so the shape stands out.`,
      });
    }
  }

  return { score: score(findings), findings, facts };
}

/** Checks across the frames of one animation. */
export function critiqueFrames(frames: readonly Sprite[]): Finding[] {
  const findings: Finding[] = [];
  const first = frames[0];
  if (!first) return findings;
  if (frames.some((frame) => frame.width !== first.width || frame.height !== first.height)) {
    findings.push({ rule: 'frame-size', level: 'fix', message: 'Frames differ in size. Draw every frame on the same canvas so the sprite does not jump.' });
  }
  const mass = frames.map((frame) => frame.pixels.reduce((sum, index) => sum + (index === 0 ? 0 : 1), 0));
  const mean = mass.reduce((sum, value) => sum + value, 0) / mass.length;
  if (mass.some((value) => Math.abs(value - mean) / mean > 0.25)) {
    findings.push({
      rule: 'frame-volume',
      level: 'check',
      message: `Frames cover ${mass.join(', ')} pixels. A body keeps its volume when it moves: a squash gets wider as it gets shorter.`,
    });
  }
  for (let i = 1; i < frames.length; i += 1) {
    const a = frames[i - 1] as Sprite;
    const b = frames[i] as Sprite;
    if (a.pixels.length === b.pixels.length && a.pixels.every((value, at) => value === b.pixels[at])) {
      findings.push({ rule: 'duplicate-frame', level: 'check', message: `Frames ${i} and ${i + 1} are identical. Hold a frame with timing instead of drawing it twice.` });
    }
  }
  return findings;
}

/** Checks across all the sprites of one game: do they look like they belong together? */
export function critiqueSet(sprites: Record<string, Sprite>, options: { maxColors?: number } = {}): Finding[] {
  const findings: Finding[] = [];
  const names = Object.keys(sprites);
  const colors = new Set<string>();
  const outlines = new Map<OutlineStyle, string[]>();
  const lights = new Map<string, string[]>();
  for (const name of names) {
    const one = sprites[name] as Sprite;
    const result = critique(one);
    one.pixels.forEach((index) => index !== 0 && colors.add(one.colors[index - 1] as string));
    outlines.set(result.facts.outline, [...(outlines.get(result.facts.outline) ?? []), name]);
    if (result.facts.light !== 'flat' && result.facts.light !== 'centered') {
      const side = result.facts.light.endsWith('left') ? 'left' : 'right';
      lights.set(side, [...(lights.get(side) ?? []), name]);
    }
  }
  const maxColors = options.maxColors ?? 16;
  if (colors.size > maxColors) {
    findings.push({ rule: 'set-color-count', level: 'fix', message: `The set uses ${colors.size} colors. Draw everything from one palette of ${maxColors} or fewer.` });
  }
  if ((outlines.get('full')?.length ?? 0) > 0 && (outlines.get('none')?.length ?? 0) > 0) {
    findings.push({
      rule: 'set-outline',
      level: 'fix',
      message: `Outlined: ${outlines.get('full')?.join(', ')}. Not outlined: ${outlines.get('none')?.join(', ')}. Use one outline rule for everything the player can touch.`,
    });
  }
  if (lights.size > 1) {
    findings.push({
      rule: 'set-light',
      level: 'check',
      message: `Lit from the left: ${lights.get('left')?.join(', ')}. Lit from the right: ${lights.get('right')?.join(', ')}. One light direction for the whole game.`,
    });
  }
  return findings;
}

function score(findings: Finding[]): number {
  return Math.max(0, 100 - findings.reduce((sum, finding) => sum + (finding.level === 'fix' ? 15 : 5), 0));
}

/** Groups of visible pixels that touch, corners included. */
function components(sprite: Sprite): [number, number][][] {
  const seen = new Uint8Array(sprite.width * sprite.height);
  const found: [number, number][][] = [];
  for (let y = 0; y < sprite.height; y += 1) {
    for (let x = 0; x < sprite.width; x += 1) {
      if (pixelAt(sprite, x, y) === 0 || seen[y * sprite.width + x]) continue;
      const piece: [number, number][] = [];
      const queue: [number, number][] = [[x, y]];
      seen[y * sprite.width + x] = 1;
      while (queue.length > 0) {
        const [px, py] = queue.pop() as [number, number];
        piece.push([px, py]);
        for (const [dx, dy] of AROUND) {
          const nx = px + dx;
          const ny = py + dy;
          if (pixelAt(sprite, nx, ny) === 0 || seen[ny * sprite.width + nx]) continue;
          seen[ny * sprite.width + nx] = 1;
          queue.push([nx, ny]);
        }
      }
      found.push(piece);
    }
  }
  return found.sort((a, b) => b.length - a.length);
}

/** Starts of runs, three or more long, where the shape is a single pixel wide. */
function thinRuns(sprite: Sprite): [number, number][] {
  const starts: [number, number][] = [];
  const scan = (outer: number, inner: number, at: (o: number, i: number) => [number, number], side: [number, number]) => {
    for (let o = 0; o < outer; o += 1) {
      let run = 0;
      for (let i = 0; i <= inner; i += 1) {
        const [x, y] = at(o, i);
        const thin =
          i < inner &&
          pixelAt(sprite, x, y) !== 0 &&
          pixelAt(sprite, x + side[0], y + side[1]) === 0 &&
          pixelAt(sprite, x - side[0], y - side[1]) === 0;
        if (thin) {
          run += 1;
        } else {
          if (run >= 3) starts.push(at(o, i - run));
          run = 0;
        }
      }
    }
  };
  scan(sprite.width, sprite.height, (x, y) => [x, y], [1, 0]);
  scan(sprite.height, sprite.width, (y, x) => [x, y], [0, 1]);
  return starts;
}

/** For each visible pixel, how many steps it is from the nearest transparent one. */

