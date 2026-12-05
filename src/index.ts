export { colorDistance, hueSaturation, luminance, normalizeColor } from './color.ts';
export type { CharacterCritique } from './character.ts';
export { critiqueCharacter } from './character.ts';
export type { Critique, CritiqueOptions, Finding, Level, OutlineStyle } from './critique.ts';
export { critique, critiqueFrames, critiqueSet } from './critique.ts';
export { drawSprite } from './draw.ts';
export type { GenerateOptions, SpriteKind } from './generate.ts';
export { generateSprite, isSpriteKind, pickRamp, SPRITE_KINDS } from './generate.ts';
export type { PaletteName } from './palettes.ts';
export { isPaletteName, PALETTE_NAMES, palette } from './palettes.ts';
export { encodePng } from './png.ts';
export type { Sprite, SpriteText } from './sprite.ts';
export {
  flipX,
  flipY,
  frameAt,
  outline,
  pixelAt,
  recolor,
  silhouette,
  sprite,
  spriteText,
  toRGBA,
} from './sprite.ts';
