import { getAdvW, getTextWidth } from '@evenrealities/pretext';
import { describe, expect, it } from 'vitest';
import paris from './fixtures/paris.json';
import milano from './fixtures/milano.json';
import { allKeys, dict, setLang, type Lang } from './i18n';
import { lensView, type LensState } from './lensview';
import type { Page } from './logic';
import { BOTTOM_PX, LEAVE_PX, LEAVE_ROWS, LIST_PX, LIST_ROWS, TOP_PX, type View } from './screen';
import { parseStopTimes } from './transit';

const first = (j: unknown) => Date.parse((j as { stopTimes: { place: { departure: string } }[] }).stopTimes[0].place.departure);
const page = (extra: Partial<Page> = {}): Page => ({ kind: 'fav', stopId: 's', name: 'Hôtel de Ville', walk: 4, lines: '', direction: '', role: 'home', ...extra });

function glyphsOk(s: string) {
  for (const ch of s.replace(/[\n　 ]/g, '')) expect(getAdvW(ch.codePointAt(0)!), `glyph "${ch}" missing in "${s}"`).toBeGreaterThan(0);
}

function check(v: View) {
  const boxes: [string, number, number][] = [[v.top, TOP_PX, 1], [v.list, LIST_PX, LIST_ROWS], [v.leave, LEAVE_PX, LEAVE_ROWS], [v.bottom, BOTTOM_PX, 1]];
  for (const [text, px, rows] of boxes) {
    const lines = text.split('\n');
    expect(lines.length, text).toBeLessThanOrEqual(rows);
    for (const l of lines) expect(getTextWidth(l), l).toBeLessThanOrEqual(px);
    glyphsOk(text);
  }
  expect(v.picture).toMatch(/^\w+\|/);
  expect(v.list.trim().length + v.leave.trim().length).toBeGreaterThan(0); // never an empty lens
}

const LOCALES: Record<Lang, string[]> = { en: ['en-US', 'en-GB'], it: ['it-IT'] };

describe('every lens view fits and uses only glasses glyphs', () => {
  for (const lang of ['en', 'it'] as const) {
    for (const locale of LOCALES[lang]) {
      it(`${lang} ${locale}`, () => {
        setLang(lang, locale);
        const states: LensState[] = [];
        const base = { idx: 0, error: false, locating: false, locale };
        states.push({ ...base, pages: [], now: 0 });
        states.push({ ...base, pages: [], locating: true, now: 0 });
        states.push({ ...base, pages: [page()], now: 0 });
        states.push({ ...base, pages: [page(), page({ stopId: 't' })], error: true, now: 0 });
        for (const fx of [paris, milano]) {
          for (const offset of [-60_000, 5 * 60_000, 40 * 60_000, 3 * 3600_000]) {
            const now = first(fx) + offset;
            const board = parseStopTimes(fx, now);
            for (const p of [page(), page({ kind: 'near', distance: 230, name: 'Piazzale della Stazione Centrale Nord' }), page({ lines: '99' }), page({ walk: 0 }), page({ walk: 200 })]) {
              states.push({ ...base, pages: [p, page()], idx: 0, board, now });
              states.push({ ...base, pages: [p], board: { ...board, fetchedAt: now - 10 * 60_000 }, error: true, now });
            }
          }
        }
        for (const s of states) check(lensView(s));
      });
    }
  }

  it('the leave picture counts down and says GO at zero', () => {
    setLang('en', 'en-GB');
    const now = Date.parse('2026-12-17T08:00:00Z');
    const mk = (min: number) => ({ line: '1', headsign: 'La Défense', mode: 'metro' as const, time: now + min * 60_000, scheduled: now + min * 60_000, live: true, cancelled: false });
    const board = { stopName: 'X', departures: [mk(7), mk(12)], alerts: ['Line 1: works this weekend'], fetchedAt: now };
    const v = lensView({ pages: [page()], idx: 0, board, error: false, locating: false, now, locale: 'en-GB' });
    expect(v.picture).toBe('metro|3|LEAVE IN');
    expect(v.leave).toContain('1 → La Défense');
    expect(v.bottom).toContain('! Line 1');
    expect(v.top).toContain('● live');
    const go = lensView({ pages: [page({ walk: 7 })], idx: 0, board, error: false, locating: false, now, locale: 'en-GB' });
    expect(go.picture).toBe('metro||GO NOW');
  });

  it('alerts follow the line filter', async () => {
    const { alertsFor } = await import('./lensview');
    const a = ['Bus 57 : Travaux', 'Ligne 1 : trafic perturbé'];
    expect(alertsFor({ lines: '' }, a)).toEqual(a);
    expect(alertsFor({ lines: '1' }, a)).toEqual(['Ligne 1 : trafic perturbé']);
    expect(alertsFor({ lines: '14' }, a)).toEqual([]);
  });

  it('every glasses text exists in both languages with glasses glyphs only', () => {
    for (const l of ['en', 'it'] as const) for (const k of allKeys) if (k.startsWith('g.')) glyphsOk(dict(l)[k]);
  });
});
