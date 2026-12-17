import { describe, expect, it } from 'vitest';
import paris from './fixtures/paris.json';
import { setLang } from './i18n';
import type { Favorite } from './logic';
import { Ride } from './ride';
import type { View } from './screen';
import { memoryKV, Store, DEFAULT_SETTINGS } from './storage';
import type { Fetcher } from './transit';

const NOW = Date.parse((paris as { stopTimes: { place: { departure: string } }[] }).stopTimes[0].place.departure) - 60_000;
const hdv: Favorite = { id: 'hdv', name: 'Hôtel de Ville', lat: 48.8566, lon: 2.3515, role: 'home', walk: 4, lines: '', direction: '' };
const gdl: Favorite = { ...hdv, id: 'gdl', name: 'Gare de Lyon', role: 'work', lat: 48.8446, lon: 2.3751 };

function setup(opts: { online?: () => boolean; favorites?: Favorite[]; here?: { lat: number; lon: number } | null; kv?: ReturnType<typeof memoryKV>; hour?: number } = {}) {
  const views: View[] = [];
  const calls: string[] = [];
  let now = NOW;
  const fetcher: Fetcher = async (url) => {
    calls.push(url);
    if (opts.online && !opts.online()) throw new TypeError('Failed to fetch');
    if (url.includes('map/stops')) return new Response('[]');
    return new Response(JSON.stringify(paris));
  };
  const ride = new Ride({
    store: new Store(opts.kv ?? memoryKV()), fetcher, clock: () => now,
    locate: async () => opts.here ?? null, lang: () => 'en', onView: (v) => views.push(v),
  });
  const settle = () => new Promise((r) => setTimeout(r, 20));
  return { ride, views, calls, settle, advance: (ms: number) => { now += ms; }, settings: { ...DEFAULT_SETTINGS, favorites: opts.favorites ?? [hdv, gdl] } };
}

const morning = new Date(NOW).getHours() < 12;
const firstStop = morning ? 'Hôtel de Ville' : 'Gare de Lyon';
const secondStop = morning ? 'Gare de Lyon' : 'Hôtel de Ville';

describe('the app on the glasses', () => {
  setLang('en', 'en-GB');

  it('first launch without stops explains what to do (never an empty lens)', async () => {
    const s = setup({ favorites: [] });
    await s.ride.start(s.settings);
    await s.settle();
    expect(s.ride.view().list).toContain('Add your stops');
  });

  it('shows departures of the commute stop, scroll goes to the next stop', async () => {
    const s = setup();
    await s.ride.start(s.settings);
    await s.settle();
    const v = s.ride.view();
    expect(v.top).toContain(firstStop);
    expect(v.top).toContain('● live');
    expect(v.list.split('\n').length).toBeGreaterThan(2);
    s.ride.input('next');
    expect(s.ride.view().top).toContain(secondStop);
    s.ride.input('next');
    expect(s.ride.view().top).toContain(firstStop);
  });

  it('network gone: keeps the cached departures with the time of the last update', async () => {
    let online = true;
    const kv = memoryKV();
    const a = setup({ online: () => online, kv });
    await a.ride.start(a.settings);
    await a.settle();
    online = false;
    const b = setup({ online: () => online, kv });
    b.advance(4 * 60_000);
    await b.ride.start(b.settings);
    await b.settle();
    const v = b.ride.view();
    expect(v.top).toMatch(/! offline · \d/);
    expect(v.list.split('\n').length).toBeGreaterThan(1);
    online = true;
    b.ride.tick();
    await b.settle();
    expect(b.ride.view().top).toContain('● live');
  });

  it('no network and no cache: says so and retries by itself', async () => {
    const s = setup({ online: () => false });
    await s.ride.start(s.settings);
    await s.settle();
    expect(s.ride.view().list).toContain('No connection');
    const n = s.calls.length;
    s.advance(15_000);
    s.ride.tick();
    await s.settle();
    expect(s.calls.length).toBeGreaterThan(n);
  });

  it('is light on the API: no refetch within a minute, taps limited', async () => {
    const s = setup();
    await s.ride.start(s.settings);
    await s.settle();
    const n = s.calls.length;
    s.advance(5_000); s.ride.tick(); await s.settle();
    s.ride.input('tap'); await s.settle();
    expect(s.calls.length).toBe(n);
    s.advance(60_000); s.ride.tick(); await s.settle();
    expect(s.calls.length).toBe(n + 1);
  });

  it('position near a favourite puts it first, wherever the user was', async () => {
    const s = setup({ here: { lat: 48.8447, lon: 2.3752 } });
    await s.ride.start(s.settings);
    await s.ride.locate();
    await s.settle();
    expect(s.ride.view().top).toContain('Gare de Lyon');
  });
});
