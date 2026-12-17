// The app's brain, shared by the glasses and the phone preview: which stop is
// on the lens, when to fetch, what to show when the network is gone.

import { getLocale } from './i18n';
import { lensView } from './lensview';
import { orderPages, type Page } from './logic';
import type { View } from './screen';
import type { Cache, Settings, Store } from './storage';
import { distanceM, fetchBoard, fetchNearby, type Board, type Fetcher, type StopRef } from './transit';

/** Refetch the stop on the lens this often (Transitous asks to be light). */
export const REFRESH_MS = 60_000;
/** Redraw (minutes go down) this often. */
export const TICK_MS = 15_000;
/** Ask for the position again after this. */
export const LOCATE_MS = 3 * 60_000;
/** A tap refreshes, but not more often than this. */
const MIN_REFRESH_MS = 10_000;

export interface RideDeps {
  store: Store;
  fetcher?: Fetcher;
  clock?: () => number;
  /** Position of the phone, or null. */
  locate: () => Promise<{ lat: number; lon: number } | null>;
  lang: () => string;
  onView: (v: View) => void;
}

export class Ride {
  settings!: Settings;
  cache: Cache = { boards: {} };
  pages: Page[] = [];
  idx = 0;
  nearby: (StopRef & { distance: number })[] = [];
  here: { lat: number; lon: number } | null = null;
  private errors = new Set<string>();
  private inflight = new Map<string, Promise<void>>();
  private locating = false;
  private lastLocate = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastView: View | null = null;
  private fixed = false;

  constructor(private d: RideDeps) {}

  private now = () => (this.d.clock ? this.d.clock() : Date.now());

  /** Shows the cached screen at once, then position and fresh data. */
  async start(settings: Settings) {
    this.settings = settings;
    this.cache = await this.d.store.loadCache();
    if (this.cache.here && this.now() - this.cache.here.at < 30 * 60_000) this.here = { lat: this.cache.here.lat, lon: this.cache.here.lon };
    this.locating = this.settings.useLocation && !this.settings.favorites.length && !this.here;
    this.rebuild();
    this.render();
    void this.refreshCurrent();
    void this.locate();
  }

  /** Starts the timers (the glasses screen is open). */
  run() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  tick() {
    const page = this.current;
    if (page) {
      const b = this.cache.boards[page.stopId];
      if (!b || this.now() - b.fetchedAt >= REFRESH_MS - 2000 || this.errors.has(page.stopId)) void this.refreshCurrent();
    }
    if (this.settings.useLocation && this.now() - this.lastLocate > LOCATE_MS) void this.locate();
    this.render();
  }

  get current(): Page | undefined {
    return this.pages[this.idx];
  }

  /** New settings from the phone: same stop stays on the lens if it is still there. */
  updateSettings(s: Settings) {
    this.settings = s;
    if (!s.useLocation) { this.here = null; this.nearby = []; }
    this.rebuild();
    this.render();
    void this.refreshCurrent();
    if (s.useLocation && !this.here) void this.locate();
  }

  private rebuild() {
    const keep = this.current?.stopId;
    const hour = new Date(this.now()).getHours();
    this.pages = orderPages(this.settings.favorites, this.settings.useLocation ? this.nearby : [], this.settings.useLocation ? this.here : null, hour);
    const i = keep ? this.pages.findIndex((p) => p.stopId === keep) : -1;
    this.idx = i >= 0 ? i : 0;
  }

  async locate() {
    if (!this.settings.useLocation) return;
    this.lastLocate = this.now();
    let here: { lat: number; lon: number } | null = null;
    try { here = await this.d.locate(); } catch { here = null; }
    if (!here) {
      this.locating = false;
      this.render();
      return;
    }
    const moved = !this.here || distanceM(this.here, here) > 120 || !this.nearby.length;
    this.here = here;
    this.cache.here = { ...here, at: this.now() };
    if (moved) {
      try {
        this.nearby = await fetchNearby(here, this.d.fetcher);
      } catch {
        // Keep the old list; favourites still work.
      }
    }
    this.locating = false;
    // The first position decides the first stop: jump to the top of the new order.
    const firstFix = !this.fixed;
    this.fixed = true;
    const before = this.current?.stopId;
    this.rebuild();
    if (firstFix && this.pages[0] && this.pages[0].stopId !== before) this.idx = 0;
    this.render();
    void this.refreshCurrent();
    void this.d.store.saveCache(this.cache, this.now());
  }

  /** Fetches the stop on the lens; the next one too, so scrolling is instant. */
  async refreshCurrent(force = false) {
    const page = this.current;
    if (!page) return;
    await this.fetch(page.stopId, force);
    const next = this.pages[(this.idx + 1) % this.pages.length];
    if (next && next.stopId !== page.stopId && !this.cache.boards[next.stopId]) void this.fetch(next.stopId, false);
  }

  private fetch(stopId: string, force: boolean): Promise<void> {
    const old = this.cache.boards[stopId];
    if (old && !force && this.now() - old.fetchedAt < REFRESH_MS - 2000 && !this.errors.has(stopId)) return Promise.resolve();
    if (old && force && this.now() - old.fetchedAt < MIN_REFRESH_MS) return Promise.resolve();
    let p = this.inflight.get(stopId);
    if (p) return p;
    p = (async () => {
      try {
        const board: Board = await fetchBoard(stopId, this.d.lang(), this.d.fetcher, this.now());
        if (!board.stopName && old) board.stopName = old.stopName;
        this.cache.boards[stopId] = board;
        this.errors.delete(stopId);
        void this.d.store.saveCache(this.cache, this.now());
      } catch {
        this.errors.add(stopId);
      } finally {
        this.inflight.delete(stopId);
        this.render();
      }
    })();
    this.inflight.set(stopId, p);
    return p;
  }

  input(i: 'tap' | 'next' | 'previous' | 'foreground') {
    const n = this.pages.length;
    if (i === 'next' && n) this.idx = (this.idx + 1) % n;
    if (i === 'previous' && n) this.idx = (this.idx - 1 + n) % n;
    this.render();
    if (i === 'tap') void this.refreshCurrent(true);
    else if (i === 'foreground') { this.tick(); void this.locate(); }
    else void this.refreshCurrent();
  }

  view(): View {
    const page = this.current;
    return lensView({
      pages: this.pages,
      idx: this.idx,
      board: page ? this.cache.boards[page.stopId] : undefined,
      error: page ? this.errors.has(page.stopId) : false,
      locating: this.locating,
      now: this.now(),
      locale: getLocale(),
    });
  }

  render() {
    const v = this.view();
    const l = this.lastView;
    if (l && l.top === v.top && l.list === v.list && l.leave === v.leave && l.bottom === v.bottom && l.picture === v.picture) return;
    this.lastView = v;
    this.d.onView(v);
  }
}
