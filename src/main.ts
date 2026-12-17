import './style.css';
import type { EvenAppBridge } from '@evenrealities/even_hub_sdk';
import { drawPicture, LENS } from './art';
import { appLocation, connectBridge, Glasses } from './glasses';
import { getLang, pickLang, setLang, t, type TextKey } from './i18n';
import { formatDistance, type Favorite, type Role } from './logic';
import { Ride } from './ride';
import type { View } from './screen';
import { DEFAULT_SETTINGS, kvFor, memoryKV, Store, type Settings } from './storage';
import { searchStops, type Fetcher, type StopRef } from './transit';
import { within } from './within';

const params = new URLSearchParams(location.search);
/** ?demo=<name>: recorded answers and a fixed position/clock (simulator and store screenshots). */
const DEMO = params.get('demo');
const BOOT_WAIT_MS = 1200;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

let bridge: EvenAppBridge | null = null;
let glasses: Glasses | null = null;
let store: Store;
let settings: Settings = { ...DEFAULT_SETTINGS };
let ride: Ride;
let deviceLocale = navigator.language || 'en-GB';
let fetcher: Fetcher | undefined;
let clock: (() => number) | undefined;
let demoHere: { lat: number; lon: number } | null = null;

// ---------------------------------------------------------------- language

function applyLang() {
  const lang = settings.lang === 'auto' ? pickLang(params.get('lang') ?? deviceLocale) : settings.lang;
  const locale = params.get('lang') ? (lang === 'it' ? 'it-IT' : 'en-GB') : deviceLocale;
  setLang(lang, locale);
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) el.textContent = t(el.dataset.i18n as TextKey);
  $<HTMLInputElement>('search').placeholder = t('p.search');
  $('conn').textContent = bridge ? t('p.glasses.on') : t('p.glasses.off');
}

// ---------------------------------------------------------------- lens preview

function renderPreview(v: View) {
  $('l-top').textContent = v.top;
  $('l-list').textContent = v.list;
  $('l-leave').textContent = v.leave;
  $('l-bottom').textContent = v.bottom;
  drawPicture(v.picture, LENS, $<HTMLCanvasElement>('l-pic'));
}

function onView(v: View) {
  glasses?.show(v);
  renderPreview(v);
}

// ---------------------------------------------------------------- stops on the phone

async function save() {
  await store.saveSettings(settings);
  ride.updateSettings(settings);
  renderStops();
  nearbyShown = '-';
  renderNearby();
}

function addStop(s: StopRef) {
  if (settings.favorites.some((f) => f.id === s.id)) return;
  const roles = new Set(settings.favorites.map((f) => f.role));
  const role: Role = !roles.has('home') ? 'home' : !roles.has('work') ? 'work' : '';
  settings.favorites.push({ id: s.id, name: s.name, lat: s.lat, lon: s.lon, area: s.area, role, walk: 5, lines: '', direction: '' });
  $('results').replaceChildren();
  $<HTMLInputElement>('search').value = '';
  $('search-msg').textContent = '';
  void save();
}

function field(label: string, input: HTMLElement): HTMLLabelElement {
  const l = document.createElement('label');
  l.append(label, input);
  return l;
}

function favCard(f: Favorite): HTMLElement {
  const box = document.createElement('div');
  box.className = 'fav';
  const head = document.createElement('div');
  head.className = 'row';
  const name = document.createElement('div');
  name.innerHTML = '<div class="name"></div><small class="note"></small>';
  name.querySelector('.name')!.textContent = f.name;
  name.querySelector('small')!.textContent = f.area ?? '';
  const rm = document.createElement('button');
  rm.textContent = t('p.remove');
  rm.onclick = () => { settings.favorites = settings.favorites.filter((x) => x !== f); void save(); };
  head.append(name, rm);

  const role = document.createElement('select');
  for (const [v, k] of [['', 'p.role.none'], ['home', 'p.role.home'], ['work', 'p.role.work']] as const) {
    const o = document.createElement('option');
    o.value = v; o.textContent = t(k); role.append(o);
  }
  role.value = f.role;
  role.onchange = () => {
    const r = role.value as Role;
    if (r) for (const o of settings.favorites) if (o !== f && o.role === r) o.role = '';
    f.role = r;
    void save();
  };
  const walk = document.createElement('input');
  walk.type = 'number'; walk.min = '0'; walk.max = '60'; walk.inputMode = 'numeric'; walk.value = String(f.walk);
  walk.onchange = () => { f.walk = Math.max(0, Math.min(60, Math.round(Number(walk.value) || 0))); walk.value = String(f.walk); void save(); };
  const lines = document.createElement('input');
  lines.type = 'text'; lines.value = f.lines;
  lines.onchange = () => { f.lines = lines.value.trim(); void save(); };
  const dir = document.createElement('input');
  dir.type = 'text'; dir.value = f.direction;
  dir.onchange = () => { f.direction = dir.value.trim(); void save(); };

  const grid = document.createElement('div');
  grid.className = 'grid';
  grid.append(field(t('p.role'), role), field(t('p.walk'), walk), field(t('p.lines'), lines), field(t('p.direction'), dir));
  box.append(head, grid);
  return box;
}

function renderStops() {
  $('stops').replaceChildren(...settings.favorites.map(favCard));
  $('stops-empty').hidden = settings.favorites.length > 0;
}

function stopItem(s: StopRef & { distance?: number }): HTMLLIElement {
  const li = document.createElement('li');
  const txt = document.createElement('div');
  txt.textContent = s.name;
  const small = document.createElement('small');
  small.textContent = [s.area, s.distance !== undefined ? formatDistance(s.distance, deviceLocale) : ''].filter(Boolean).join(' · ');
  txt.append(small);
  const b = document.createElement('button');
  const have = settings.favorites.some((f) => f.id === s.id);
  b.textContent = have ? '✓' : t('p.add');
  b.disabled = have;
  b.onclick = () => addStop(s);
  li.append(txt, b);
  return li;
}

let nearbyShown = '-';
function renderNearby() {
  const list = settings.useLocation ? ride.nearby : [];
  const sig = list.map((s) => s.id).join() + '|' + settings.favorites.map((f) => f.id).join() + getLang();
  if (sig === nearbyShown) return;
  nearbyShown = sig;
  $('nearby').replaceChildren(...list.map(stopItem));
  $('nearby-title').hidden = false;
  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'note';
    li.textContent = t('p.nearby.none');
    $('nearby').replaceChildren(li);
  }
}

async function search(e: Event) {
  e.preventDefault();
  const text = $<HTMLInputElement>('search').value.trim();
  if (text.length < 2) return;
  $('search-msg').textContent = '…';
  try {
    const found = await searchStops(text, getLang(), ride.here, fetcher);
    $('results').replaceChildren(...found.map(stopItem));
    $('search-msg').textContent = found.length ? '' : t('p.search.none');
  } catch {
    $('search-msg').textContent = t('p.search.err');
  }
}

// ---------------------------------------------------------------- demo

async function setupDemo(name: string) {
  const rec = (await (await fetch(new URL(`demo/${encodeURIComponent(name)}.json`, location.href).href)).json()) as {
    now: number; here: { lat: number; lon: number } | null; settings: Partial<Settings>; responses: Record<string, unknown>;
  };
  const start = performance.now();
  const offset = Number(params.get('t') ?? 0) * 60_000;
  clock = () => rec.now + offset + (performance.now() - start);
  demoHere = rec.here;
  const offline = params.has('offline');
  fetcher = async (url) => {
    const key = url.replace(/&language=\w+/, '');
    if (offline && !url.includes('geocode')) throw new Error('offline');
    const body = rec.responses[key];
    if (body === undefined) return new Response('[]', { status: 404 });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  settings = { ...DEFAULT_SETTINGS, ...rec.settings };
  if (offline) {
    // Pretend an earlier visit filled the cache, then the network dropped.
    const kv = memoryKV();
    const s = new Store(kv);
    const r = new Ride({ store: s, fetcher: async (u, i) => (await setupFetch(rec, u, i)), clock: () => rec.now + offset - 3 * 60_000, locate: async () => demoHere, lang: getLang, onView: () => undefined });
    await r.start(settings);
    await r.locate();
    await r.refreshCurrent(true);
    await new Promise((res) => setTimeout(res, 300));
    store = s;
  }
}

async function setupFetch(rec: { responses: Record<string, unknown> }, url: string, _i?: RequestInit): Promise<Response> {
  const body = rec.responses[url.replace(/&language=\w+/, '')];
  return new Response(JSON.stringify(body ?? []), { status: body === undefined ? 404 : 200 });
}

// ---------------------------------------------------------------- start

async function locate(): Promise<{ lat: number; lon: number } | null> {
  if (DEMO) return demoHere;
  if (bridge) return appLocation(bridge);
  if (!navigator.geolocation) return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => resolve(null),
      { timeout: 6000, maximumAge: 120_000 },
    );
  });
}

async function main() {
  $('version').textContent = __APP_VERSION__;
  bridge = await connectBridge(DEMO ? 1500 : 2500);
  store = new Store(kvFor(DEMO ? null : bridge));
  if (bridge) {
    type Info = { locale?: string; language?: string } | null;
    const info = await within(bridge.getDeviceInfo() as unknown as Promise<Info>, BOOT_WAIT_MS, null);
    deviceLocale = info?.locale ?? info?.language ?? deviceLocale;
  }
  if (DEMO) await setupDemo(DEMO);
  else settings = await within(store.loadSettings(), BOOT_WAIT_MS, { ...DEFAULT_SETTINGS });
  if (DEMO && !params.has('offline')) store = new Store(memoryKV());
  applyLang();

  ride = new Ride({ store, fetcher, clock, locate, lang: getLang, onView });
  await ride.start(settings);

  if (bridge) {
    glasses = new Glasses(bridge);
    glasses.onInput((i) => {
      if (i === 'exit') void glasses?.close();
      else ride.input(i);
    });
    try {
      await glasses.open(() => ride.view());
      console.log('glasses page open');
    } catch (e) {
      console.error('glasses open failed', String(e));
      $('conn').textContent = t('p.err.screen');
    }
  } else {
    $('peek-btns').hidden = false;
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-in]')) {
      b.onclick = () => ride.input(b.dataset.in as 'tap' | 'next' | 'previous');
    }
  }
  ride.run();

  // Phone UI
  renderStops();
  renderNearby();
  setInterval(renderNearby, 3000);
  $('search-form').addEventListener('submit', (e) => void search(e));
  const useloc = $<HTMLInputElement>('useloc');
  useloc.checked = settings.useLocation;
  useloc.onchange = () => { settings.useLocation = useloc.checked; void save(); };
  const lang = $<HTMLSelectElement>('lang');
  lang.value = settings.lang;
  lang.onchange = () => { settings.lang = lang.value as Settings['lang']; applyLang(); renderStops(); void save(); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') ride.input('foreground');
  });
}

window.addEventListener('error', (e) => console.error('error', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('rejection', String(e.reason)));
void main().then(() => console.log('started', bridge ? 'glasses' : 'browser'), (e) => console.error('start failed', String(e)));
