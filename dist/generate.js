import { colorDistance, hueDistance, hueSaturation, luminance } from "./color.js";
import { palette as namedPalette } from "./palettes.js";
import { outline, pixelAt } from "./sprite.js";
/**
 * Half of each shape, one character per pixel. The other half is its mirror image.
 * `.` empty, `?` body or empty (the seed decides), `#` always body, `o` an accent such as
 * a cockpit or an eye.
 */
const MASKS = {
    ship: [
        '.....?',
        '....?#',
        '....?#',
        '...?#o',
        '...?#o',
        '..?###',
        '.??###',
        '.?####',
        '??##?#',
        '?##??#',
        '???.??',
        '.?...?',
    ],
    creature: [
        '...???',
        '..?###',
        '.?####',
        '.?####',
        '?#####',
        '?##o##',
        '?##o##',
        '.?####',
        '.?#??#',
        '.??..?',
    ],
    robot: [
        '..???',
        '.?###',
        '.?#o#',
        '.?###',
        '..?##',
        '??###',
        '?####',
        '??###',
        '.?###',
        '..##?',
        '..##.',
        '.?##.',
    ],
};
export const SPRITE_KINDS = Object.keys(MASKS);
export function isSpriteKind(value) {
    return Object.hasOwn(MASKS, value);
}
function mulberry32(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** A dark, a middle, and a light shade of one hue from the palette, plus an outline and an accent. */
export function pickRamp(colors, random) {
    const byLight = [...colors].sort((a, b) => luminance(a) - luminance(b));
    const line = byLight[0];
    const vivid = colors.filter((color) => {
        const light = luminance(color);
        return hueSaturation(color).saturation > 0.25 && light > 0.25 && light < 0.7;
    });
    const mid = (vivid.length > 0 ? vivid : colors)[Math.floor(random() * (vivid.length || colors.length))];
    const hue = hueSaturation(mid).hue;
    const nearest = (wanted, pool) => pool.sort((a, b) => hueDistance(hueSaturation(a).hue, hue) / 180 + Math.abs(luminance(a) - wanted) -
        (hueDistance(hueSaturation(b).hue, hue) / 180 + Math.abs(luminance(b) - wanted)))[0];
    const dark = nearest(luminance(mid) - 0.2, colors.filter((c) => c !== line && luminance(c) < luminance(mid) - 0.07)) ?? line;
    const light = nearest(luminance(mid) + 0.25, colors.filter((c) => luminance(c) > luminance(mid) + 0.1)) ?? byLight[byLight.length - 1];
    // The accent is an eye or a cockpit: it has to stand out from the body, so take the bright
    // color that differs most from the middle shade.
    const accent = colors
        .filter((c) => c !== light && c !== mid && luminance(c) > 0.45)
        .sort((x, y) => colorDistance(y, mid) - colorDistance(x, mid))[0] ?? byLight[byLight.length - 1];
    return { line, dark, mid, light, accent };
}
/**
 * Make a small symmetric sprite from a mask and a seed, in the manner of the classic
 * procedural sprite generators: random body cells, mirrored, then shaded and outlined.
 * Good for enemies, pickups, and placeholders. A named character still wants a hand.
 */
export function generateSprite(options = {}) {
    const mask = MASKS[options.kind ?? 'ship'];
    const random = mulberry32((options.seed ?? 1) * 2246822519);
    const colors = typeof options.palette === 'object' ? options.palette : namedPalette(options.palette);
    const ramp = pickRamp(colors, random);
    const half = mask[0].length;
    const width = half * 2;
    const height = mask.length;
    // 0 empty, 1 body, 2 accent.
    const cells = new Uint8Array(width * height);
    mask.forEach((row, y) => {
        [...row].forEach((char, x) => {
            const value = char === '#' ? 1 : char === 'o' ? 2 : char === '?' && random() < 0.55 ? 1 : 0;
            cells[y * width + x] = value;
            cells[y * width + (width - 1 - x)] = value;
        });
    });
    const filled = (x, y) => x >= 0 && y >= 0 && x < width && y < height && cells[y * width + x] !== 0;
    // Drop cells that would be loose pixels or one-pixel spikes.
    // Each pass decides from the grid as it stood, so both halves lose the same cells.
    for (let pass = 0; pass < 4; pass += 1) {
        const drop = [];
        for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
                if (!filled(x, y))
                    continue;
                const sides = Number(filled(x - 1, y)) + Number(filled(x + 1, y)) + Number(filled(x, y - 1)) + Number(filled(x, y + 1));
                if (sides < 2)
                    drop.push(y * width + x);
            }
        }
        for (const at of drop)
            cells[at] = 0;
    }
    const palette = [ramp.dark, ramp.mid, ramp.light, ramp.accent];
    const pixels = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            if (!filled(x, y))
                continue;
            if (cells[y * width + x] === 2)
                pixels[y * width + x] = 4;
            // Light from the top left: edges that face it are light, edges that face away are dark.
            else if (!filled(x, y - 1) || !filled(x - 1, y))
                pixels[y * width + x] = 3;
            else if (!filled(x, y + 1) || !filled(x + 1, y))
                pixels[y * width + x] = 1;
            else
                pixels[y * width + x] = 2;
        }
    }
    const body = { width, height, pixels, colors: palette };
    // A single lit pixel between two unlit ones is noise. Fold it into the middle shade.
    for (let pass = 0, changed = true; changed && pass < 8; pass += 1) {
        changed = false;
        for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
                const own = pixelAt(body, x, y);
                if (own === 0 || own === 4)
                    continue;
                const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dx, dy]) => pixelAt(body, x + dx, y + dy));
                if (around.includes(own))
                    continue;
                // Join whichever shade surrounds it most.
                const next = [2, 3, 1].find((shade) => shade !== own && around.includes(shade));
                if (next === undefined)
                    continue;
                pixels[y * width + x] = next;
                changed = true;
            }
        }
    }
    return outline(body, ramp.line);
}
