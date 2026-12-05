/**
 * A small PNG writer with no dependencies. By itself it stores the pixels uncompressed,
 * which is fine for a sprite. Pass a compressor when the picture is large.
 */
export function encodePng(rgba, width, height, 
/** Optional zlib compressor, such as Node's `deflateSync`, for much smaller files. */
compress) {
    if (rgba.length !== width * height * 4)
        throw new Error('rgba does not match width x height');
    const stride = width * 4 + 1;
    const raw = new Uint8Array(stride * height);
    for (let y = 0; y < height; y += 1) {
        raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * stride + 1);
    }
    const data = compress ? compress(raw) : stored(raw);
    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header.set([8, 6, 0, 0, 0], 8);
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    const parts = [chunk('IHDR', header), chunk('IDAT', data), chunk('IEND', new Uint8Array(0))];
    const out = new Uint8Array(signature.length + parts.reduce((sum, part) => sum + part.length, 0));
    out.set(signature);
    let offset = signature.length;
    for (const part of parts) {
        out.set(part, offset);
        offset += part.length;
    }
    return out;
}
/** A zlib stream made of stored blocks, each at most 65535 bytes. */
function stored(raw) {
    const blocks = Math.max(1, Math.ceil(raw.length / 65535));
    const data = new Uint8Array(2 + raw.length + blocks * 5 + 4);
    data[0] = 0x78;
    data[1] = 0x01;
    let at = 2;
    for (let block = 0; block < blocks; block += 1) {
        const chunk = raw.subarray(block * 65535, (block + 1) * 65535);
        data[at] = block === blocks - 1 ? 1 : 0;
        data[at + 1] = chunk.length & 255;
        data[at + 2] = chunk.length >> 8;
        data[at + 3] = ~chunk.length & 255;
        data[at + 4] = (~chunk.length >> 8) & 255;
        data.set(chunk, at + 5);
        at += 5 + chunk.length;
    }
    let a = 1;
    let b = 0;
    for (const byte of raw) {
        a = (a + byte) % 65521;
        b = (b + a) % 65521;
    }
    new DataView(data.buffer).setUint32(at, ((b << 16) | a) >>> 0);
    return data;
}
function chunk(type, body) {
    const out = new Uint8Array(12 + body.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, body.length);
    for (let i = 0; i < 4; i += 1)
        out[4 + i] = type.charCodeAt(i);
    out.set(body, 8);
    view.setUint32(8 + body.length, crc32(out.subarray(4, 8 + body.length)));
    return out;
}
let table = null;
function crc32(bytes) {
    if (!table) {
        table = new Uint32Array(256);
        for (let n = 0; n < 256; n += 1) {
            let c = n;
            for (let k = 0; k < 8; k += 1)
                c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
            table[n] = c >>> 0;
        }
    }
    let crc = 0xffffffff;
    for (const byte of bytes)
        crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
}
