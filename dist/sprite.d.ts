/**
 * A sprite is a small grid of palette indexes. 0 is transparent. Index n is `colors[n - 1]`.
 * It is plain data: build it from text, change it with the functions below, draw it anywhere.
 */
export interface Sprite {
    width: number;
    height: number;
    pixels: Uint8Array;
    colors: string[];
}
/** The same sprite as text: one character per pixel, and what each character means. */
export interface SpriteText {
    rows: string[];
    colors: Record<string, string>;
}
/**
 * Read a sprite from text. Each character is one pixel. `.` and space are transparent.
 * Every other character must be a key of `colors`. Blank lines around the picture are dropped,
 * and so is the indentation the lines share, so a template string can sit indented in code.
 */
export declare function sprite(text: string | string[], colors: Record<string, string>): Sprite;
/** Write a sprite back out as text, to print, save, or edit by hand. */
export declare function spriteText(source: Sprite): SpriteText;
/** Palette index at a pixel. Anything outside the sprite is transparent. */
export declare function pixelAt(source: Sprite, x: number, y: number): number;
/** Mirror left to right. A character facing right now faces left. */
export declare function flipX(source: Sprite): Sprite;
export declare function flipY(source: Sprite): Sprite;
/** Swap colors, for a second team or a hurt flash. Colors not named stay as they are. */
export declare function recolor(source: Sprite, swaps: Record<string, string>): Sprite;
/** One solid color in the sprite's shape. The quickest test of whether it reads at a glance. */
export declare function silhouette(source: Sprite, color?: string): Sprite;
/**
 * Add a one-pixel outline around the shape. The sprite grows by one pixel on every side.
 * Corners are left open, which keeps the line one pixel thick.
 */
export declare function outline(source: Sprite, color: string): Sprite;
/**
 * RGBA bytes at a whole-number scale. Each sprite pixel becomes a clean square:
 * no smoothing, no fractional sizes, so every pixel on screen is the same size.
 */
export declare function toRGBA(source: Sprite, scale?: number): Uint8ClampedArray;
/** Which frame of a looping animation to show at a time in seconds. */
export declare function frameAt<T>(frames: readonly T[], seconds: number, fps?: number): T;
