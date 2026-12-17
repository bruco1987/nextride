import { describe, expect, it } from 'vitest';
import { applyFilters, delayMin, formatDistance, freshness, imperial, leaveFor, minutesUntil, orderPages, walkFromDistance, type Favorite } from './logic';
import type { Board, Departure } from './transit';

const fav = (id: string, lat: number, lon: number, role: Favorite['role'] = '', extra: Partial<Favorite> = {}): Favorite =>
  ({ id, name: id, lat, lon, role, walk: 5, lines: '', direction: '', ...extra });
const NOW = Date.parse('2026-12-17T08:00:00Z');
const dep = (min: number, extra: Partial<Departure> = {}): Departure =>
  ({ line: '4', headsign: 'Centro', mode: 'bus', time: NOW + min * 60_000, scheduled: NOW + min * 60_000, live: false, cancelled: false, ...extra });

describe('order of the stops on the lens', () => {
  const home = fav('Home', 45.0, 9.0, 'home');
  const work = fav('Work', 45.1, 9.1, 'work');
  const other = fav('Other', 45.2, 9.2);

  it('commute: home stop in the morning, work stop in the afternoon', () => {
    expect(orderPages([other, work, home], [], null, 8).map((p) => p.stopId)).toEqual(['Home', 'Work', 'Other']);
    expect(orderPages([other, work, home], [], null, 17).map((p) => p.stopId)).toEqual(['Work', 'Home', 'Other']);
  });

  it('a favourite within 400 m comes first, with the walk from the real distance', () => {
    const here = { lat: 45.2009, lon: 9.2 }; // ~100 m from Other
    const pages = orderPages([home, work, other], [], here, 8);
    expect(pages[0].stopId).toBe('Other');
    expect(pages[0].walk).toBe(2);
  });

  it('otherwise the nearest stop first; a stop already in the favourites is not repeated', () => {
    const near = [{ id: 'n1', name: 'Home', lat: 45.0, lon: 9.0, modes: [], distance: 30 }, { id: 'n2', name: 'Piazza', lat: 45.5, lon: 9.5, modes: [], distance: 120 }];
    const pages = orderPages([work], near, { lat: 45.5, lon: 9.5 }, 8);
    expect(pages.map((p) => p.stopId)).toEqual(['n1', 'Work']);
    const pages2 = orderPages([home, work], near, { lat: 45.5, lon: 9.5 }, 8);
    expect(pages2.map((p) => p.stopId)).toEqual(['n2', 'Home', 'Work']);
    expect(pages2[0]).toMatchObject({ kind: 'near', walk: 2 });
  });

  it('no favourites and no position: nothing (the lens explains what to do)', () => {
    expect(orderPages([], [], null, 8)).toEqual([]);
  });
});

describe('leave in', () => {
  it('first departure you can still catch on foot', () => {
    const deps = [dep(2), dep(6, { cancelled: true }), dep(9), dep(15)];
    expect(leaveFor(deps, 5, NOW)).toMatchObject({ leaveIn: 4, dep: { time: NOW + 9 * 60_000 } });
    expect(leaveFor(deps, 0, NOW)!.leaveIn).toBe(2);
    expect(leaveFor(deps, 9, NOW)!.leaveIn).toBe(0);
    expect(leaveFor(deps, 20, NOW)).toBeNull();
  });

  it('minutes and delays', () => {
    expect(minutesUntil(NOW + 59_000, NOW)).toBe(0);
    expect(minutesUntil(NOW + 4.9 * 60_000, NOW)).toBe(4);
    expect(minutesUntil(NOW - 60_000, NOW)).toBe(0);
    expect(delayMin(dep(5, { live: true, scheduled: NOW + 2 * 60_000 }))).toBe(3);
    expect(delayMin(dep(5, { live: false, scheduled: NOW + 2 * 60_000 }))).toBe(0);
    expect(walkFromDistance(10)).toBe(1);
    expect(walkFromDistance(400)).toBe(5);
  });

  it('line and direction filters ignore case and accents', () => {
    const deps = [dep(1, { line: 'M1', headsign: 'Rho Fieramilano' }), dep(2, { line: '4', headsign: 'Città Studi' }), dep(3, { line: '14', headsign: 'Centro' })];
    expect(applyFilters(deps, { lines: 'm1, 14', direction: '' }).map((d) => d.line)).toEqual(['M1', '14']);
    expect(applyFilters(deps, { lines: '', direction: 'citta' }).map((d) => d.line)).toEqual(['4']);
    expect(applyFilters(deps, { lines: '', direction: '' })).toHaveLength(3);
  });
});

describe('freshness and formats', () => {
  const board = (live: boolean, age: number): Board => ({ stopName: 'X', departures: [dep(3, { live })], alerts: [], fetchedAt: NOW - age });
  it('live, timetable, stale, offline', () => {
    expect(freshness(board(true, 0), false, NOW)).toBe('live');
    expect(freshness(board(false, 0), false, NOW)).toBe('timetable');
    expect(freshness(board(true, 5 * 60_000), false, NOW)).toBe('stale');
    expect(freshness(board(true, 0), true, NOW)).toBe('offline');
    expect(freshness(undefined, true, NOW)).toBe('offline');
    expect(freshness(undefined, false, NOW)).toBe('none');
  });
  it('local units', () => {
    expect(imperial('en-US')).toBe(true);
    expect(imperial('en_US')).toBe(true);
    expect(imperial('en-GB')).toBe(false);
    expect(formatDistance(240, 'it-IT')).toBe('240 m');
    expect(formatDistance(1530, 'de-DE')).toBe('1.5 km');
    expect(formatDistance(100, 'en-US')).toBe('330 ft');
  });
});
