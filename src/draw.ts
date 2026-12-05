import { type Sprite, toRGBA } from './sprite.ts';

const cache = new WeakMap<Sprite, Map<number, HTMLCanvasElement | OffscreenCanvas>>();

/**
 * Draw a sprite on a 2D canvas at a whole-number scale, top-left corner at (x, y).
 * The scaled picture is built once and reused, and positions snap to whole pixels,
 * so pixels stay square and never blur.
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  scale = 1,
): void {
  const size = Math.max(1, Math.round(scale));
  let scaled = cache.get(sprite);
  if (!scaled) {
    scaled = new Map();
    cache.set(sprite, scaled);
  }
  let picture = scaled.get(size);
  if (!picture) {
    const width = sprite.width * size;
    const height = sprite.height * size;
    picture =
      typeof OffscreenCanvas === 'undefined'
        ? Object.assign(document.createElement('canvas'), { width, height })
        : new OffscreenCanvas(width, height);
    const target = picture.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    const data = target.createImageData(width, height);
    data.data.set(toRGBA(sprite, size));
    target.putImageData(data, 0, 0);
    scaled.set(size, picture);
  }
  ctx.drawImage(picture, Math.round(x), Math.round(y));
}
