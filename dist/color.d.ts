/** Colors are `#rrggbb` strings everywhere. These helpers read them. */
export declare function rgb(color: string): [number, number, number];
export declare function normalizeColor(color: string): string;
/** Perceived brightness, 0 (black) to 1 (white). */
export declare function luminance(color: string): number;
/** Hue in degrees (0-360) and saturation (0-1). Grey has saturation 0. */
export declare function hueSaturation(color: string): {
    hue: number;
    saturation: number;
};
export declare function hueDistance(a: number, b: number): number;
/** How different two colors look, 0 (same) to about 1 (black against white). */
export declare function colorDistance(a: string, b: string): number;
