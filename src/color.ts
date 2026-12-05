/** Colors are `#rrggbb` strings everywhere. These helpers read them. */

export function rgb(color: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(color);
  if (!match) throw new Error(`"${color}" is not a #rrggbb color`);
  const value = Number.parseInt(match[1] as string, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function normalizeColor(color: string): string {
  const [r, g, b] = rgb(color);
  return `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** Perceived brightness, 0 (black) to 1 (white). */
export function luminance(color: string): number {
  const [r, g, b] = rgb(color);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Hue in degrees (0-360) and saturation (0-1). Grey has saturation 0. */
export function hueSaturation(color: string): { hue: number; saturation: number } {
  const [r, g, b] = rgb(color).map((part) => part / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return { hue: 0, saturation: 0 };
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  const lightness = (max + min) / 2;
  return {
    hue: (hue * 60 + 360) % 360,
    saturation: delta / (1 - Math.abs(2 * lightness - 1)),
  };
}

export function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/** How different two colors look, 0 (same) to about 1 (black against white). */
export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  // Weighted RGB distance: cheap, and close enough to the eye for telling near-twins apart.
  const mean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const squared = (2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db;
  return Math.sqrt(squared) / 765;
}
