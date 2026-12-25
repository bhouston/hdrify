export interface IccTag {
  signature: string;
  data: Uint8Array;
}
export interface IccProfile {
  header: Uint8Array;
  tags: IccTag[];
}
export const signature = (b: Uint8Array, off: number) => String.fromCharCode(...b.subarray(off, off + 4));
export const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

/**
 * Read ICC v2/v4 profile data, validating the header and tag bounds.
 * Tag payloads are retained opaquely, including LUT, CMYK, gray, multichannel,
 * and unknown/private tags. Parsing a profile does not evaluate curves or transform pixels.
 * Returned byte arrays do not alias the input.
 *
 * @param bytes - Complete raw ICC profile bytes, without JPEG APP2 framing.
 * @returns Header bytes and ordered tag payloads for inspection or editing.
 * @throws If the header, declared size, or tag bounds are invalid.
 */
export function readIccProfile(bytes: Uint8Array): IccProfile {
  if (bytes.length < 132 || signature(bytes, 36) !== 'acsp') throw new Error('ICC: invalid profile header');
  const d = view(bytes),
    size = d.getUint32(0),
    count = d.getUint32(128);
  if (size < 132 || size > bytes.length || count > (size - 132) / 12) throw new Error('ICC: truncated profile');
  // ICC tags may share or overlap ranges. Own one bounded copy, not one potentially large copy per tag.
  const owned = new Uint8Array(bytes.subarray(0, size));
  const tags: IccTag[] = [];
  for (let i = 0; i < count; i++) {
    const p = 132 + 12 * i,
      off = d.getUint32(p + 4),
      len = d.getUint32(p + 8);
    if (off < 132 + count * 12 || off > size || len > size - off) throw new Error('ICC: invalid tag bounds');
    tags.push({ signature: signature(bytes, p), data: owned.subarray(off, off + len) });
  }
  return { header: owned.subarray(0, 128), tags };
}
