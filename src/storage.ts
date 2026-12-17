import type { EvenAppBridge } from '@evenrealities/even_hub_sdk';
import type { Lang } from './i18n';
import type { Favorite } from './logic';
import type { Board } from './transit';

// Inside the Even app data goes to the app's own storage (it survives WebView
// restarts); in a plain browser it falls back to localStorage.

export interface Settings {
  lang: 'auto' | Lang;
  favorites: Favorite[];
  useLocation: boolean;
}

export interface Cache {
  boards: Record<string, Board>;
  here?: { lat: number; lon: number; at: number };
}

export const DEFAULT_SETTINGS: Settings = { lang: 'auto', favorites: [], useLocation: true };
const KEY = 'nextride.settings';
const CACHE = 'nextride.cache';
const MAX_BOARDS = 12;

export interface KV {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export function kvFor(bridge: EvenAppBridge | null): KV {
  if (bridge) {
    return {
      get: async (k) => (await bridge.getLocalStorage(k)) || null,
      set: async (k, v) => { await bridge.setLocalStorage(k, v); },
    };
  }
  return {
    get: async (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: async (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
}

export function memoryKV(init: Record<string, string> = {}): KV {
  const m = new Map(Object.entries(init));
  return { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, v); } };
}

async function read<T>(kv: KV, key: string, fallback: T): Promise<T> {
  try {
    const raw = await kv.get(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

export class Store {
  constructor(private kv: KV) {}

  loadSettings = () => read<Settings>(this.kv, KEY, DEFAULT_SETTINGS);
  loadCache = () => read<Cache>(this.kv, CACHE, { boards: {} });

  async saveSettings(s: Settings) {
    try { await this.kv.set(KEY, JSON.stringify(s)); } catch { /* not saved */ }
  }

  /** Keeps the newest boards only, without departures already gone. */
  async saveCache(c: Cache, now = Date.now()) {
    const entries = Object.entries(c.boards)
      .sort((a, b) => b[1].fetchedAt - a[1].fetchedAt)
      .slice(0, MAX_BOARDS)
      .map(([k, b]) => [k, { ...b, departures: b.departures.filter((d) => d.time > now - 60_000).slice(0, 30) }] as const);
    try { await this.kv.set(CACHE, JSON.stringify({ ...c, boards: Object.fromEntries(entries) })); } catch { /* not saved */ }
  }
}
