/**
 * HDR (Radiance RGBE) file writer
 *
 * Writes HDR files from HdrifyImage
 * Implements the Radiance RGBE encoding format
 */

import { ensureNonNegativeFinite, type HdrifyImage } from '../hdrifyImage.js';

/**
 * Write an HDR file buffer from HdrifyImage
 *
 * @param hdrifyImage - HdrifyImage containing image dimensions and pixel data
 * @returns Uint8Array containing HDR file data
 */
export function writeHdr(hdrifyImage: HdrifyImage): Uint8Array {
  ensureNonNegativeFinite(hdrifyImage.data);
  const { width, height, data } = hdrifyImage;

  // Calculate file size: header + pixel data
  // Header: "#?RADIANCE\n# Land of Assets\nFORMAT=32-bit_rle_rgbe\n\n-Y {height} +X {width}\n"
  const header = `#?RADIANCE\n# Land of Assets\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`;
  const headerBytes = new TextEncoder().encode(header);
  const pixelDataSize = width * height * 4; // RGBE = 4 bytes per pixel
  const fileSize = headerBytes.length + pixelDataSize;

  const buffer = new Uint8Array(fileSize);
  buffer.set(headerBytes, 0);

  // Convert Float32Array RGBA to RGBE format
  let pixelOffset = headerBytes.length;
  for (let i = 0; i < width * height; i++) {
    const dataIndex = i * 4; // RGBA format
    const r = data[dataIndex]!;
    const g = data[dataIndex + 1]!;
    const b = data[dataIndex + 2]!;

    // Convert to RGBE
    const { r: re, g: ge, b: be, e } = floatToRGBE(r, g, b);

    buffer[pixelOffset++] = re;
    buffer[pixelOffset++] = ge;
    buffer[pixelOffset++] = be;
    buffer[pixelOffset++] = e;
  }

  return buffer;
}

/**
 * Mantissa encode: decode is (byte+0.5)*factor/255 so encode byte = round(v*255/factor - 0.5)
 * @numeric float64
 * @ensures !(f > 0 && v === 0) || result === 0
 * @ensures !(f > 0 && Number.isFinite(v)) || !Number.isNaN(result)
 */
function toMantissa(v: number, f: number): number {
  return Math.round((v / f) * 255 - 0.5);
}

/**
 * Convert floating point RGB values to RGBE format
 *
 * RGBE format stores high dynamic range values using:
 * - R, G, B: mantissa (8 bits each, 0-255)
 * - E: shared exponent (8 bits, 128-255, representing 2^(E-128))
 *
 * @param r - Red channel value (float)
 * @param g - Green channel value (float)
 * @param b - Blue channel value (float)
 * @returns RGBE values as bytes
 * @numeric float64
 * @requires Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)
 * @ensures result.r >= 0 && result.r <= 255
 * @ensures result.g >= 0 && result.g <= 255
 * @ensures result.b >= 0 && result.b <= 255
 * @ensures result.e === 0 || (result.e >= 128 && result.e <= 255)
 * @ensures r !== 0 || g !== 0 || b !== 0 || (result.r === 0 && result.g === 0 && result.b === 0 && result.e === 0)
 */
function floatToRGBE(r: number, g: number, b: number): { r: number; g: number; b: number; e: number } {
  // Shared exponent: scale is determined by the largest channel so all three mantissas use the same factor
  const max = Math.max(r, g, b);

  if (max < 1e-32) {
    return { r: 0, g: 0, b: 0, e: 0 };
  }

  // Exponent from largest channel so factor >= max and (max/factor)*255 fits in [0,255]
  let exponent = Math.ceil(Math.log2(max)) + 128;
  if (exponent < 128) exponent = 128;
  else if (exponent > 255) exponent = 255;

  let factor = 2 ** (exponent - 128);

  let re = toMantissa(r, factor);
  let ge = toMantissa(g, factor);
  let be = toMantissa(b, factor);

  // Quantization-aware: if the largest channel's rounded mantissa exceeds 255, bump exponent and recompute
  const maxMantissa = Math.max(re, ge, be);
  if (maxMantissa > 255 && exponent < 255) {
    exponent += 1;
    factor = 2 ** (exponent - 128);
    re = toMantissa(r, factor);
    ge = toMantissa(g, factor);
    be = toMantissa(b, factor);
  }

  return {
    r: Math.max(0, Math.min(255, re)),
    g: Math.max(0, Math.min(255, ge)),
    b: Math.max(0, Math.min(255, be)),
    e: exponent,
  };
}
