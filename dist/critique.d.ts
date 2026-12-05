import { type Sprite } from './sprite.ts';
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
/** Measure one sprite against the checks. */
export declare function critique(sprite: Sprite, options?: CritiqueOptions): Critique;
/** Checks across the frames of one animation. */
export declare function critiqueFrames(frames: readonly Sprite[]): Finding[];
/** Checks across all the sprites of one game: do they look like they belong together? */
export declare function critiqueSet(sprites: Record<string, Sprite>, options?: {
    maxColors?: number;
}): Finding[];
/** For each visible pixel, how many steps it is from the nearest transparent one. */
