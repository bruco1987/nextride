// What the wearer sees. Every view is measured in the tests: each line fits
// its box and uses only glyphs of the glasses font.

import { getTextWidth } from '@evenrealities/pretext';
import { pictureKey, type Icon } from './art';
import { t } from './i18n';
import { applyFilters, delayMin, formatClock, formatDistance, freshness, leaveFor, minutesUntil, type Page } from './logic';
import { BOTTOM_PX, LEAVE_PX, LIST_PX, LIST_ROWS, TOP_PX, type View } from './screen';
import { placeLine } from './text';
import type { Board, Departure } from './transit';

export interface LensState {
  pages: Page[];
  idx: number;
  board?: Board;
  /** The last fetch for this stop failed. */
  error: boolean;
  /** Waiting for the position (only when there are no stops yet). */
  locating: boolean;
  now: number;
  locale: string;
}

const W = (s: string) => getTextWidth(s);

/** Cuts s with "…" so that it fits in px. */
export function fit(s: string, px: number): string {
  if (W(s) <= px) return s;
  let out = s;
  while (out.length > 1 && W(out + '…') > px) out = out.slice(0, -1);
  return out.trimEnd() + '…';
}

/** Left text and right text on one line of px. */
export function leftRight(left: string, right: string, px: number): string {
  const r = right ? W(right) : 0;
  const l = fit(left, right ? px - r - 12 : px);
  // placeLine rounds gaps to 5 px spaces: keep a little margin on the right.
  return right ? placeLine([{ x: 0, s: l }, { x: px - r - 6, s: right }]) : l;
}

const CENTRE = (s: string, px: number) => placeLine([{ x: Math.max(0, Math.floor((px - W(s)) / 2)), s }]);

export function minutesText(d: Departure, now: number, locale: string): string {
  if (d.cancelled) return t('g.cancelled');
  const m = minutesUntil(d.time, now);
  if (m < 1) return t('g.now');
  if (m >= 60) return formatClock(d.time, locale);
  return `${m} min`;
}

export function row(d: Departure, now: number, locale: string, px = LIST_PX): string {
  const mins = minutesText(d, now, locale);
  const delay = delayMin(d);
  const mark = d.cancelled ? '' : delay >= 1 ? `+${delay}` : d.live ? '•' : '';
  const line = fit(d.line, 58);
  const minsX = px - W(mins) - 6;
  const markX = minsX - 10 - (mark ? W(mark) : 0);
  const headX = 66;
  const head = fit(d.headsign, (mark ? markX : minsX) - headX - 10);
  const items = [{ x: 0, s: line }, { x: headX, s: head }, { x: minsX, s: mins }];
  if (mark) items.push({ x: markX, s: mark });
  return placeLine(items);
}

/** With a line filter, only alerts that name one of those lines. */
export function alertsFor(page: Pick<Page, 'lines'>, alerts: string[]): string[] {
  const lines = page.lines.split(/[,;]+/).map((l) => l.trim().toLowerCase()).filter(Boolean);
  if (!lines.length) return alerts;
  return alerts.filter((a) => {
    const words = a.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    return lines.some((l) => words.includes(l));
  });
}

function iconOf(d?: Departure): Icon {
  return d?.mode ?? 'other';
}

function status(s: LensState): string {
  const f = freshness(s.board, s.error, s.now);
  const when = s.board ? formatClock(s.board.fetchedAt, s.locale) : '';
  switch (f) {
    case 'live': return t('g.live', { t: when });
    case 'timetable': return t('g.timetable', { t: when });
    case 'stale': return t('g.stale', { t: when });
    case 'offline': return s.board ? t('g.offline', { t: when }) : t('g.noconn1');
    case 'none': return t('g.loading');
  }
}

function bottom(left: string, s: LensState): string {
  const n = s.pages.length;
  const right = n > 1 ? `${s.idx + 1}/${n}` : '';
  return leftRight(left, right, BOTTOM_PX);
}

export function lensView(s: LensState): View {
  const page = s.pages[s.idx];
  if (!page) {
    const top = leftRight(t('g.title'), '', TOP_PX);
    if (s.locating) {
      return { top, picture: pictureKey('pin', '', ''), list: `\n${t('g.locating')}`, leave: '', bottom: bottom(t('g.keys'), s) };
    }
    return { top, picture: pictureKey('pin', '', ''), list: `\n${fit(t('g.nostops1'), LIST_PX)}\n${fit(t('g.nostops2'), LIST_PX)}`, leave: '', bottom: bottom(t('g.src'), s) };
  }
  const top = leftRight(page.name, status(s), TOP_PX);
  const sub = page.kind === 'near' && page.distance !== undefined
    ? t('g.near', { d: formatDistance(page.distance, s.locale) })
    : t('g.walk', { n: page.walk });
  if (!s.board) {
    if (s.error) {
      return { top, picture: pictureKey('off', '', ''), list: `\n${t('g.noconn1')}\n${t('g.noconn2')}`, leave: fit(sub, LEAVE_PX), bottom: bottom(t('g.keys'), s) };
    }
    return { top, picture: pictureKey('other', '', ''), list: `\n${t('g.wait1')}`, leave: fit(sub, LEAVE_PX), bottom: bottom(t('g.keys'), s) };
  }
  const deps = applyFilters(s.board.departures.filter((d) => d.time >= s.now - 30_000), page);
  const alert = alertsFor(page, s.board.alerts)[0];
  const foot = bottom(alert ? `! ${alert}` : t('g.keys'), s);
  if (!deps.length) {
    const msg = page.lines || page.direction ? t('g.nodeps.filter') : t('g.nodeps');
    return { top, picture: pictureKey('other', '-', ''), list: `\n${fit(msg, LIST_PX)}`, leave: fit(sub, LEAVE_PX), bottom: foot };
  }
  const list = deps.slice(0, LIST_ROWS).map((d) => row(d, s.now, s.locale)).join('\n');
  const lv = leaveFor(deps, page.walk, s.now);
  if (!lv) {
    return { top, picture: pictureKey(iconOf(deps[0]), '-', ''), list, leave: `${fit(t('g.nocatch'), LEAVE_PX)}\n${fit(sub, LEAVE_PX)}`, bottom: foot };
  }
  const icon = iconOf(lv.dep);
  const picture = lv.leaveIn === 0
    ? pictureKey(icon, '', t('g.go'))
    : lv.leaveIn > 99
      ? pictureKey(icon, formatClock(lv.dep.time - page.walk * 60_000, s.locale), t('g.leave'))
      : pictureKey(icon, String(lv.leaveIn), t('g.leave'));
  const what = fit(`${lv.dep.line} → ${lv.dep.headsign}`, LEAVE_PX);
  return { top, picture, list, leave: `${what}\n${fit(sub, LEAVE_PX)}`, bottom: foot };
}

export { CENTRE };
