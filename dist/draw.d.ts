import { type Sprite } from './sprite.ts';
/**
 * Draw a sprite on a 2D canvas at a whole-number scale, top-left corner at (x, y).
 * The scaled picture is built once and reused, and positions snap to whole pixels,
 * so pixels stay square and never blur.
 */
export declare function drawSprite(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, sprite: Sprite, x: number, y: number, scale?: number): void;
