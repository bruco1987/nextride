// Pure logic: which stops to show and in what order, the "leave in" time,
// freshness. No DOM, no network: all of it is tested.

import { distanceM, type Board, type Departure, type StopRef } from './transit';

export type Role = '' | 'home' | 'work';

export interface Favorite {
  id: string;
  name: string;
  lat: number;
  lon: number;
  area?: string;
  role: Role;
  /** Minutes on foot from where you usually start to this stop. */
  walk: number;
  /** Only these lines (comma separated, empty = all). */
  lines: string;
  /** Only departures whose destination contains this (empty = all). */
  direction: string;
}

export interface Page {
  kind: 'fav' | 'near';
  stopId: string;
  name: string;
  walk: number;
  lines: string;
  direction: string;
  role: Role;
  /** Metres from the wearer, when the position is known. */
  distance?: number;
}

export const WALK_M_PER_MIN = 80;
/** A favourite this close is "the stop you are at". */
export const HERE_M = 400;
/** Data older than this is shown as not fresh. */
export const STALE_MS = 3 * 60_000;

export const walkFromDistance = (m: number) => Math.max(1, Math.ceil(m / WALK_M_PER_MIN));

function favPage(f: Favorite, here: { lat: number; lon: number } | null): Page {
  const distance = here ? Math.round(distanceM(here, f)) : undefined;
  return { kind: 'fav', stopId: f.id, name: f.name, walk: f.walk, lines: f.lines, direction: f.direction, role: f.role, distance };
}

/**
 * Order of the stops on the lens. The app guides: no menu to pick from.
 * 1. a favourite within 400 m (you are there: walk time from distance);
 * 2. otherwise the nearest stop, when the position is known;
 * 3. the commute: before noon the "home" stop, after noon the "work" stop;
 * 4. the other favourites, then the nearest stop if not shown yet.
 */
export function orderPages(favs: Favorite[], nearby: (StopRef & { distance: number })[], here: { lat: number; lon: number } | null, hour: number): Page[] {
  const pages = favs.map((f) => favPage(f, here));
  const commuteRole: Role = hour < 12 ? 'home' : 'work';
  const rank = (p: Page) => (p.role === commuteRole ? 0 : p.role ? 1 : 2);
  pages.sort((a, b) => rank(a) - rank(b));
  const out: Page[] = [];
  const close = pages.filter((p) => p.distance !== undefined && p.distance <= HERE_M).sort((a, b) => a.distance! - b.distance!)[0];
  if (close) out.push({ ...close, walk: walkFromDistance(close.distance!) });
  const near = nearby.find((n) => !pages.some((p) => p.stopId === n.id || p.name.toLowerCase() === n.name.toLowerCase()));
  const nearPage: Page | null = near
    ? { kind: 'near', stopId: near.id, name: near.name, walk: walkFromDistance(near.distance), lines: '', direction: '', role: '', distance: near.distance }
    : null;
  if (!close && nearPage) out.push(nearPage);
  for (const p of pages) if (p !== close) out.push(p);
  if (close && nearPage) out.push(nearPage);
  return out;
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();

export function applyFilters(deps: Departure[], page: Pick<Page, 'lines' | 'direction'>): Departure[] {
  const lines = page.lines.split(/[,;]+/).map(norm).filter(Boolean);
  const dir = norm(page.direction);
  return deps.filter((d) => (!lines.length || lines.includes(norm(d.line))) && (!dir || norm(d.headsign).includes(dir)));
}

/** Whole minutes until t (rounded down: "4" means you have at least 4 minutes). */
export const minutesUntil = (t: number, now: number) => Math.max(0, Math.floor((t - now) / 60_000));

export const delayMin = (d: Departure) => (d.live ? Math.round((d.time - d.scheduled) / 60_000) : 0);

export interface Leave {
  dep: Departure;
  /** Minutes before you must walk out; 0 = go now. */
  leaveIn: number;
}

/** The first departure you can still catch on foot, and when to leave for it. */
export function leaveFor(deps: Departure[], walk: number, now: number): Leave | null {
  for (const d of deps) {
    if (d.cancelled) continue;
    const m = (d.time - now) / 60_000;
    if (m < walk) continue;
    return { dep: d, leaveIn: Math.max(0, Math.floor(m - walk)) };
  }
  return null;
}

export type Freshness = 'live' | 'timetable' | 'stale' | 'offline' | 'none';

/** What the top bar says about the data: live, timetable only, old, or offline (cache). */
export function freshness(board: Board | undefined, lastError: boolean, now: number): Freshness {
  if (!board) return lastError ? 'offline' : 'none';
  if (lastError) return 'offline';
  if (now - board.fetchedAt > STALE_MS) return 'stale';
  return board.departures.some((d) => d.live) ? 'live' : 'timetable';
}

/** Units for distances: imperial only where people walk in feet. */
export function imperial(locale: string): boolean {
  return /^en-(US|LR|MM)$/i.test(locale.replace('_', '-'));
}

export function formatDistance(m: number, locale: string): string {
  if (imperial(locale)) {
    const ft = m * 3.28084;
    return ft < 1000 ? `${Math.round(ft / 10) * 10} ft` : `${(m / 1609.34).toFixed(1)} mi`;
  }
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

export function formatClock(t: number, locale: string, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat(locale.replace('_', '-'), { hour: 'numeric', minute: '2-digit', timeZone }).format(t).replace(/\s/g, ' ');
  } catch {
    const d = new Date(t);
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}
