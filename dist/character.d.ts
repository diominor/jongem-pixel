import type { Finding } from './critique.ts';
import { type Sprite } from './sprite.ts';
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
export declare function critiqueCharacter(sprite: Sprite): CharacterCritique;
