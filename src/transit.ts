// Transitous (MOTIS 2 API): departures, nearby stops and stop search.
// Free, worldwide, community-run: https://transitous.org (attribution required,
// open-source and non-commercial use only, light on resources).

export const API = 'https://api.transitous.org/api/v1';
export const SOURCES_URL = 'https://transitous.org/sources/';

export type Mode = 'bus' | 'tram' | 'metro' | 'train' | 'ferry' | 'other';

export interface Departure {
  line: string;
  headsign: string;
  mode: Mode;
  /** Expected departure (real-time when live), ms since epoch. */
  time: number;
  scheduled: number;
  live: boolean;
  cancelled: boolean;
}

export interface Board {
  stopName: string;
  departures: Departure[];
  /** Service alerts in force now (headers only). */
  alerts: string[];
  /** When the data arrived (ms since epoch). */
  fetchedAt: number;
}

export interface StopRef {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Town or district, for the phone list. */
  area?: string;
  modes: Mode[];
}

export function modeOf(m: string | undefined): Mode {
  switch ((m ?? '').toUpperCase()) {
    case 'BUS': case 'COACH': case 'TROLLEYBUS': return 'bus';
    case 'TRAM': case 'CABLE_CAR': return 'tram';
    case 'SUBWAY': case 'METRO': return 'metro';
    case 'RAIL': case 'REGIONAL_RAIL': case 'REGIONAL_FAST_RAIL': case 'HIGHSPEED_RAIL': case 'LONG_DISTANCE':
    case 'NIGHT_RAIL': case 'SUBURBAN': case 'MONORAIL': return 'train';
    case 'FERRY': return 'ferry';
    default: return 'other';
  }
}

/** "rho fieramilano" / "RHO FIERAMILANO" → "Rho Fieramilano"; mixed case is left alone. */
export function tidyName(s: string | undefined): string {
  const v = (s ?? '').replace(/\s+/g, ' ').trim();
  if (v.length < 4 || (v !== v.toLowerCase() && v !== v.toUpperCase())) return v;
  return v.toLowerCase().replace(/(^|[\s\-/(.'])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}

const stripHtml = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

interface RawPeriod { start?: string; end?: string }
interface RawAlert { headerText?: string; descriptionText?: string; impactPeriod?: RawPeriod[]; communicationPeriod?: RawPeriod[] }
interface RawPlace {
  name?: string; departure?: string; scheduledDeparture?: string; cancelled?: boolean;
  pickupType?: string; alerts?: RawAlert[]; lat?: number; lon?: number; stopId?: string;
}
interface RawStopTime {
  place?: RawPlace; mode?: string; realTime?: boolean; headsign?: string; tripTo?: { name?: string };
  displayName?: string; routeShortName?: string; tripShortName?: string; routeLongName?: string;
  cancelled?: boolean; tripCancelled?: boolean;
}

function inForce(a: RawAlert, now: number): boolean {
  const periods = a.impactPeriod?.length ? a.impactPeriod : a.communicationPeriod ?? [];
  if (!periods.length) return true;
  return periods.some((p) => (!p.start || Date.parse(p.start) <= now) && (!p.end || Date.parse(p.end) >= now));
}

export function lineLabel(st: RawStopTime): string {
  const raw = (st.displayName || st.routeShortName || st.tripShortName || st.routeLongName || '').trim();
  return raw.length > 7 ? raw.slice(0, 7) : raw;
}

/** Turns a stoptimes answer into a board: future departures only, soonest first. */
export function parseStopTimes(json: unknown, now: number): Board {
  const list = ((json as { stopTimes?: RawStopTime[] })?.stopTimes ?? []) as RawStopTime[];
  const departures: Departure[] = [];
  const seen = new Set<string>();
  const alerts: string[] = [];
  let stopName = '';
  for (const st of list) {
    const p = st.place ?? {};
    if (!stopName && p.name) stopName = tidyName(p.name);
    for (const a of p.alerts ?? []) {
      const h = stripHtml(a.headerText || a.descriptionText || '');
      if (h && inForce(a, now) && !alerts.includes(h)) alerts.push(h);
    }
    if (p.pickupType === 'NOT_ALLOWED') continue;
    const time = Date.parse(p.departure ?? p.scheduledDeparture ?? '');
    const scheduled = Date.parse(p.scheduledDeparture ?? p.departure ?? '');
    if (!Number.isFinite(time) || time < now - 30_000) continue;
    const d: Departure = {
      line: lineLabel(st),
      headsign: tidyName(st.headsign || st.tripTo?.name || ''),
      mode: modeOf(st.mode),
      time,
      scheduled: Number.isFinite(scheduled) ? scheduled : time,
      live: !!st.realTime,
      cancelled: !!(st.cancelled || st.tripCancelled || p.cancelled),
    };
    const key = d.line + '|' + d.headsign + '|' + d.scheduled;
    if (seen.has(key)) continue;
    seen.add(key);
    departures.push(d);
  }
  departures.sort((a, b) => a.time - b.time);
  return { stopName, departures, alerts: alerts.slice(0, 3), fetchedAt: now };
}

const toRad = (d: number) => (d * Math.PI) / 180;
export function distanceM(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6_371_000;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

interface RawStop { name?: string; stopId?: string; id?: string; lat?: number; lon?: number; modes?: string[]; parentId?: string;
  areas?: { name?: string; default?: boolean; adminLevel?: number }[] }

function toStop(r: RawStop): StopRef | null {
  const id = r.stopId ?? r.id;
  if (!id || typeof r.lat !== 'number' || typeof r.lon !== 'number') return null;
  const area = r.areas?.find((a) => a.default)?.name;
  return { id, name: tidyName(r.name), lat: r.lat, lon: r.lon, area, modes: [...new Set((r.modes ?? []).map(modeOf))] };
}

/** Nearest stops, one per name (the platforms of a stop share it), nearest first. */
export function parseNearby(json: unknown, here: { lat: number; lon: number }, max = 5): (StopRef & { distance: number })[] {
  const out = new Map<string, StopRef & { distance: number }>();
  for (const r of (Array.isArray(json) ? json : []) as RawStop[]) {
    const s = toStop(r);
    if (!s || !s.name) continue;
    const distance = Math.round(distanceM(here, s));
    const key = s.name.toLowerCase();
    const old = out.get(key);
    if (!old || distance < old.distance) out.set(key, { ...s, distance });
  }
  return [...out.values()].sort((a, b) => a.distance - b.distance).slice(0, max);
}

export function parseSearch(json: unknown): StopRef[] {
  return ((Array.isArray(json) ? json : []) as RawStop[]).map(toStop).filter((s): s is StopRef => !!s).slice(0, 10);
}

// ---------------------------------------------------------------- network

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export class TransitError extends Error {}

export async function getJson(url: string, fetcher: Fetcher = fetch, timeoutMs = 8000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetcher(url, { signal: ctrl.signal, referrerPolicy: 'unsafe-url' });
    if (!res.ok) throw new TransitError('HTTP ' + res.status);
    return JSON.parse(await res.text());
  } catch (e) {
    throw e instanceof TransitError ? e : new TransitError(String((e as Error)?.message ?? e));
  } finally {
    clearTimeout(timer);
  }
}

export const lang2 = (l: string) => (l === 'it' ? 'it' : 'en');

export function boardUrl(stopId: string, lang: string): string {
  return `${API}/stoptimes?stopId=${encodeURIComponent(stopId)}&n=20&language=${lang2(lang)}`;
}

export function nearbyUrl(here: { lat: number; lon: number }, radiusM: number): string {
  const dLat = radiusM / 111_320;
  const dLon = radiusM / (111_320 * Math.max(0.2, Math.cos(toRad(here.lat))));
  const f = (n: number) => n.toFixed(5);
  return `${API}/map/stops?min=${f(here.lat - dLat)},${f(here.lon - dLon)}&max=${f(here.lat + dLat)},${f(here.lon + dLon)}`;
}

export function searchUrl(text: string, lang: string, near?: { lat: number; lon: number } | null): string {
  let u = `${API}/geocode?text=${encodeURIComponent(text)}&type=STOP&language=${lang2(lang)}`;
  if (near) u += `&place=${near.lat.toFixed(4)},${near.lon.toFixed(4)}`;
  return u;
}

export async function fetchBoard(stopId: string, lang: string, fetcher?: Fetcher, now = Date.now()): Promise<Board> {
  return parseStopTimes(await getJson(boardUrl(stopId, lang), fetcher), now);
}

/** Stops within ~450 m, widened to ~1.5 km when nothing is that close. */
export async function fetchNearby(here: { lat: number; lon: number }, fetcher?: Fetcher) {
  for (const r of [450, 1500]) {
    const found = parseNearby(await getJson(nearbyUrl(here, r), fetcher), here);
    if (found.length) return found;
  }
  return [];
}

export async function searchStops(text: string, lang: string, near?: { lat: number; lon: number } | null, fetcher?: Fetcher) {
  return parseSearch(await getJson(searchUrl(text, lang, near), fetcher));
}
