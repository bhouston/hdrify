import { FLOAT, HALF, UINT } from './exrConstants.js';
import type { ExrChannel } from './exrTypes.js';

/**
 * PIZ applies a separate wavelet to each 16-bit word of a sample.
 * @ensures result === 1 || result === 2
 * @ensures (result === 1) === (pixelType === 1)
 */
function wordsPerSample(pixelType: number): number {
  if (pixelType === HALF) return 1;
  if (pixelType === FLOAT || pixelType === UINT) return 2;
  throw new Error(`Unknown pixel type: ${pixelType}`);
}

/** Offsets and lengths in 16-bit words, in header order. */
export function pizLayout(channels: ExrChannel[], width: number, height: number) {
  let rowWords = 0;
  const planes = channels.map(({ pixelType }) => {
    const stride = wordsPerSample(pixelType);
    const lineWords = width * stride;
    const start = rowWords * height;
    rowWords += lineWords;
    return { start, stride, lineWords };
  });
  return { planes, totalWords: rowWords * height };
}
