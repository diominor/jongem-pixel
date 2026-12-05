/**
 * A small PNG writer with no dependencies. By itself it stores the pixels uncompressed,
 * which is fine for a sprite. Pass a compressor when the picture is large.
 */
export declare function encodePng(rgba: Uint8ClampedArray, width: number, height: number, 
/** Optional zlib compressor, such as Node's `deflateSync`, for much smaller files. */
compress?: (raw: Uint8Array) => Uint8Array): Uint8Array;
