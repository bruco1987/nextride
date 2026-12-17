import { describe, expect, it } from 'vitest';
import milano from './fixtures/milano.json';
import paris from './fixtures/paris.json';
import berlin from './fixtures/berlin.json';
import mapstops from './fixtures/mapstops-milano.json';
import geocode from './fixtures/geocode.json';
import { boardUrl, modeOf, nearbyUrl, parseNearby, parseSearch, parseStopTimes, tidyName, getJson, fetchBoard, TransitError } from './transit';

const firstTime = (j: unknown) => Date.parse((j as { stopTimes: { place: { departure: string } }[] }).stopTimes[0].place.departure);

describe('Transitous answers', () => {
  it('turns stoptimes into a clean board, soonest first', () => {
    const now = firstTime(milano) - 60_000;
    const b = parseStopTimes(milano, now);
    expect(b.stopName).toBe('Duomo M1');
    expect(b.departures.length).toBeGreaterThan(5);
    for (let i = 1; i < b.departures.length; i++) expect(b.departures[i].time).toBeGreaterThanOrEqual(b.departures[i - 1].time);
    expect(b.departures[0].mode).toBe('metro');
    expect(b.departures[0].headsign).toMatch(/^[A-Z]/);
    expect(b.fetchedAt).toBe(now);
  });

  it('marks live data (Berlin) and keeps only alerts in force now (Paris)', () => {
    const bb = parseStopTimes(berlin, firstTime(berlin) - 60_000);
    expect(bb.departures.some((d) => d.live)).toBe(true);
    const now = firstTime(paris) - 60_000;
    const pb = parseStopTimes(paris, now);
    expect(pb.alerts.length).toBeGreaterThan(0);
    expect(pb.alerts.join(' ')).not.toContain('04/01 au 17/04'); // starts in January 2027
    expect(pb.alerts.every((a) => !a.includes('<'))).toBe(true);
  });

  it('drops departures already gone and arrivals at the terminus', () => {
    const later = firstTime(milano) + 10 * 60_000;
    const b = parseStopTimes(milano, later);
    expect(b.departures.every((d) => d.time >= later - 30_000)).toBe(true);
    const fake = { stopTimes: [{ place: { name: 'X', departure: new Date(later + 60_000).toISOString(), pickupType: 'NOT_ALLOWED' }, displayName: '1' }] };
    expect(parseStopTimes(fake, later).departures).toHaveLength(0);
  });

  it('cancelled and delayed trips', () => {
    const now = Date.parse('2026-12-17T10:00:00Z');
    const fake = { stopTimes: [
      { place: { name: 'A', departure: '2026-12-17T10:05:00Z', scheduledDeparture: '2026-12-17T10:02:00Z' }, realTime: true, displayName: '7', headsign: 'NORD', mode: 'BUS' },
      { place: { name: 'A', departure: '2026-12-17T10:06:00Z' }, tripCancelled: true, displayName: '8', headsign: 'Sud', mode: 'TRAM' },
    ] };
    const [a, b] = parseStopTimes(fake, now).departures;
    expect(a).toMatchObject({ line: '7', headsign: 'Nord', live: true, cancelled: false, mode: 'bus' });
    expect(a.time - a.scheduled).toBe(3 * 60_000);
    expect(b.cancelled).toBe(true);
  });

  it('nearby: one stop per name, nearest first', () => {
    const here = { lat: 45.4642, lon: 9.19 };
    const list = parseNearby(mapstops, here);
    expect(list.length).toBeGreaterThan(1);
    expect(new Set(list.map((s) => s.name.toLowerCase())).size).toBe(list.length);
    for (let i = 1; i < list.length; i++) expect(list[i].distance).toBeGreaterThanOrEqual(list[i - 1].distance);
    expect(parseSearch(geocode)[0]).toMatchObject({ name: 'S+U Alexanderplatz Bhf (Berlin)', area: 'Berlin' });
  });

  it('names, modes and URLs', () => {
    expect(tidyName('rho fieramilano')).toBe('Rho Fieramilano');
    expect(tidyName('S+U Alexanderplatz')).toBe('S+U Alexanderplatz');
    expect(modeOf('SUBWAY')).toBe('metro');
    expect(modeOf('REGIONAL_RAIL')).toBe('train');
    expect(modeOf('FUNICULAR')).toBe('other');
    expect(boardUrl('it-X_DUOMO M1', 'it')).toBe('https://api.transitous.org/api/v1/stoptimes?stopId=it-X_DUOMO%20M1&n=20&language=it');
    expect(nearbyUrl({ lat: 45, lon: 9 }, 450)).toMatch(/map\/stops\?min=44\.99\d+,8\.99\d+&max=45\.00\d+,9\.00\d+$/);
  });

  it('network errors become TransitError (and time out)', async () => {
    await expect(getJson('x', async () => new Response('', { status: 503 }))).rejects.toBeInstanceOf(TransitError);
    await expect(getJson('x', async () => { throw new TypeError('Failed to fetch'); })).rejects.toBeInstanceOf(TransitError);
    const hang = (_u: string, i?: RequestInit) => new Promise<Response>((_, rej) => i?.signal?.addEventListener('abort', () => rej(new Error('aborted'))));
    await expect(getJson('x', hang, 30)).rejects.toBeInstanceOf(TransitError);
    const b = await fetchBoard('s', 'en', async () => new Response(JSON.stringify(milano)), firstTime(milano));
    expect(b.departures.length).toBeGreaterThan(0);
  });
});
