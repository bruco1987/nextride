// Placing glyphs at pixel columns in the proportional glasses font: the
// ideographic space and the symbols ○□△◇☆♥■●★ are 20 px, a space 5 px.

import { getTextWidth } from '@evenrealities/pretext';

export const WIDE = '　';
export const CELL = 20;

export interface Placed {
  x: number;
  s: string;
}

export function placeLine(items: Placed[]): string {
  let out = '';
  let px = 0;
  for (const it of [...items].sort((a, b) => a.x - b.x)) {
    const gap = it.x - px;
    if (gap > 0) {
      const wide = Math.floor(gap / 20);
      const narrow = Math.round((gap - wide * 20) / 5);
      out += WIDE.repeat(wide) + ' '.repeat(narrow);
      px += wide * 20 + narrow * 5;
    }
    out += it.s;
    px += getTextWidth(it.s);
  }
  return out;
}

/** Centred in a cell of `w` px starting at x. */
export function centred(x: number, s: string, w = CELL): Placed {
  return { x: x + Math.round((w - getTextWidth(s)) / 2), s };
}

export const width = (s: string) => getTextWidth(s);
