import { normalizeColor, rgb } from "./color.js";
/**
 * Read a sprite from text. Each character is one pixel. `.` and space are transparent.
 * Every other character must be a key of `colors`. Blank lines around the picture are dropped,
 * and so is the indentation the lines share, so a template string can sit indented in code.
 */
export function sprite(text, colors) {
    let rows = (typeof text === 'string' ? text.split('\n') : text).map((row) => row.trimEnd());
    while (rows.length > 0 && rows[0]?.trim() === '')
        rows.shift();
    while (rows.length > 0 && rows[rows.length - 1]?.trim() === '')
        rows.pop();
    if (rows.length === 0)
        throw new Error('a sprite needs at least one row');
    const indent = Math.min(...rows.filter((row) => row.trim() !== '').map((row) => row.search(/\S/)));
    rows = rows.map((row) => row.slice(indent));
    const width = Math.max(...rows.map((row) => row.length));
    const keys = Object.keys(colors);
    for (const key of keys) {
        if ([...key].length !== 1 || key === '.' || key === ' ') {
            throw new Error(`color key "${key}" must be one character, and not "." or a space`);
        }
    }
    const palette = keys.map((key) => normalizeColor(colors[key]));
    const pixels = new Uint8Array(width * rows.length);
    rows.forEach((row, y) => {
        [...row.padEnd(width, '.')].forEach((char, x) => {
            if (char === '.' || char === ' ')
                return;
            const index = keys.indexOf(char);
            if (index === -1) {
                throw new Error(`row ${y + 1}, column ${x + 1}: "${char}" has no color`);
            }
            pixels[y * width + x] = index + 1;
        });
    });
    return { width, height: rows.length, pixels, colors: palette };
}
const KEYS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** Write a sprite back out as text, to print, save, or edit by hand. */
export function spriteText(source) {
    const colors = {};
    source.colors.forEach((color, index) => {
        colors[KEYS[index] ?? '?'] = color;
    });
    const rows = [];
    for (let y = 0; y < source.height; y += 1) {
        let row = '';
        for (let x = 0; x < source.width; x += 1) {
            const index = source.pixels[y * source.width + x] ?? 0;
            row += index === 0 ? '.' : (KEYS[index - 1] ?? '?');
        }
        rows.push(row);
    }
    return { rows, colors };
}
/** Palette index at a pixel. Anything outside the sprite is transparent. */
export function pixelAt(source, x, y) {
    if (x < 0 || y < 0 || x >= source.width || y >= source.height)
        return 0;
    return source.pixels[y * source.width + x] ?? 0;
}
function remap(source, from) {
    const pixels = new Uint8Array(source.width * source.height);
    for (let y = 0; y < source.height; y += 1) {
        for (let x = 0; x < source.width; x += 1)
            pixels[y * source.width + x] = from(x, y);
    }
    return { ...source, pixels, colors: [...source.colors] };
}
/** Mirror left to right. A character facing right now faces left. */
export function flipX(source) {
    return remap(source, (x, y) => pixelAt(source, source.width - 1 - x, y));
}
export function flipY(source) {
    return remap(source, (x, y) => pixelAt(source, x, source.height - 1 - y));
}
/** Swap colors, for a second team or a hurt flash. Colors not named stay as they are. */
export function recolor(source, swaps) {
    const table = new Map(Object.entries(swaps).map(([from, to]) => [normalizeColor(from), normalizeColor(to)]));
    return {
        ...source,
        pixels: source.pixels.slice(),
        colors: source.colors.map((color) => table.get(color) ?? color),
    };
}
/** One solid color in the sprite's shape. The quickest test of whether it reads at a glance. */
export function silhouette(source, color = '#000000') {
    return {
        ...source,
        pixels: source.pixels.map((index) => (index === 0 ? 0 : 1)),
        colors: [normalizeColor(color)],
    };
}
/**
 * Add a one-pixel outline around the shape. The sprite grows by one pixel on every side.
 * Corners are left open, which keeps the line one pixel thick.
 */
export function outline(source, color) {
    const line = normalizeColor(color);
    const colors = [...source.colors];
    let index = colors.indexOf(line) + 1;
    if (index === 0) {
        colors.push(line);
        index = colors.length;
    }
    const width = source.width + 2;
    const height = source.height + 2;
    const pixels = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const sx = x - 1;
            const sy = y - 1;
            const own = pixelAt(source, sx, sy);
            const touches = pixelAt(source, sx - 1, sy) || pixelAt(source, sx + 1, sy) ||
                pixelAt(source, sx, sy - 1) || pixelAt(source, sx, sy + 1);
            pixels[y * width + x] = own !== 0 ? own : touches ? index : 0;
        }
    }
    return { width, height, pixels, colors };
}
/**
 * RGBA bytes at a whole-number scale. Each sprite pixel becomes a clean square:
 * no smoothing, no fractional sizes, so every pixel on screen is the same size.
 */
export function toRGBA(source, scale = 1) {
    const size = Math.max(1, Math.round(scale));
    const table = source.colors.map(rgb);
    const width = source.width * size;
    const out = new Uint8ClampedArray(width * source.height * size * 4);
    for (let y = 0; y < source.height * size; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const index = pixelAt(source, Math.floor(x / size), Math.floor(y / size));
            if (index === 0)
                continue;
            const [r, g, b] = table[index - 1] ?? [0, 0, 0];
            const at = (y * width + x) * 4;
            out[at] = r;
            out[at + 1] = g;
            out[at + 2] = b;
            out[at + 3] = 255;
        }
    }
    return out;
}
/** Which frame of a looping animation to show at a time in seconds. */
export function frameAt(frames, seconds, fps = 8) {
    if (frames.length === 0)
        throw new Error('an animation needs at least one frame');
    const index = Math.floor(Math.max(0, seconds) * fps) % frames.length;
    return frames[index];
}
