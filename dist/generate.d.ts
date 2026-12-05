import { type PaletteName } from './palettes.ts';
import { type Sprite } from './sprite.ts';
/**
 * Half of each shape, one character per pixel. The other half is its mirror image.
 * `.` empty, `?` body or empty (the seed decides), `#` always body, `o` an accent such as
 * a cockpit or an eye.
 */
declare const MASKS: {
    readonly ship: readonly [".....?", "....?#", "....?#", "...?#o", "...?#o", "..?###", ".??###", ".?####", "??##?#", "?##??#", "???.??", ".?...?"];
    readonly creature: readonly ["...???", "..?###", ".?####", ".?####", "?#####", "?##o##", "?##o##", ".?####", ".?#??#", ".??..?"];
    readonly robot: readonly ["..???", ".?###", ".?#o#", ".?###", "..?##", "??###", "?####", "??###", ".?###", "..##?", "..##.", ".?##."];
};
export type SpriteKind = keyof typeof MASKS;
export declare const SPRITE_KINDS: SpriteKind[];
export declare function isSpriteKind(value: string): value is SpriteKind;
export interface GenerateOptions {
    kind?: SpriteKind;
    /** Same kind, seed, and palette give the same sprite. */
    seed?: number;
    /** A palette name, or your own list of `#rrggbb` colors. */
    palette?: PaletteName | readonly string[];
}
/** A dark, a middle, and a light shade of one hue from the palette, plus an outline and an accent. */
export declare function pickRamp(colors: readonly string[], random: () => number): {
    line: string;
    dark: string;
    mid: string;
    light: string;
    accent: string;
};
/**
 * Make a small symmetric sprite from a mask and a seed, in the manner of the classic
 * procedural sprite generators: random body cells, mirrored, then shaded and outlined.
 * Good for enemies, pickups, and placeholders. A named character still wants a hand.
 */
export declare function generateSprite(options?: GenerateOptions): Sprite;
export {};
