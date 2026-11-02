// The app's page addresses, so pages can be opened in new tabs, bookmarked
// and reloaded. Both servers answer any address that isn't a file or /api
// with the app itself (wrangler.toml [assets], server/index.ts), and the app
// reads the address to pick the page.
//
//   /                          the start page (Settings > General; the schedule by default)
//   /schedule                  the current season's schedule
//   /schedule/winter-2026      another season's schedule
//   /watchlist                 /watchlist/plan          /explore
//   /collection
//   /collection/interested     /h                       /h/favorites
//   /settings/account          /settings/backup         /settings/general
//   /anime/12345               a show's page (AniList id)

import type { AppView, SettingsTab } from './types';

const VIEW_PATHS: Record<Exclude<AppView, 'schedule'>, string> = {
  watchlist: '/watchlist',
  'watchlist-plan': '/watchlist/plan',
  'discover-season': '/explore',
  'discover-h': '/h',
  'h-favorites': '/h/favorites',
  'collection-favorites': '/collection',
  'collection-interested': '/collection/interested',
  'settings-account': '/settings/account',
  'settings-backup': '/settings/backup',
  'settings-general': '/settings/general',
};

/** Pages the tracker can open on, at "/" (Settings > General). */
export const START_PAGES: { view: AppView; label: string }[] = [
  { view: 'schedule', label: "Schedule (this season's)" },
  { view: 'watchlist', label: 'Watchlist' },
  { view: 'watchlist-plan', label: 'Watchlist: Plan to watch' },
  { view: 'discover-season', label: 'Explore' },
  { view: 'collection-favorites', label: 'Collection' },
];

// Kept in this browser: each device can open on its own page.
const START_PAGE_KEY = 'anime-tracker:start-page';

export function getStartPage(): AppView {
  try {
    const saved = window.localStorage.getItem(START_PAGE_KEY);
    const page = START_PAGES.find((p) => p.view === saved);
    if (page) return page.view;
  } catch {
    // Storage blocked: the default.
  }
  return 'schedule';
}

export function setStartPage(view: AppView): void {
  try {
    window.localStorage.setItem(START_PAGE_KEY, view);
  } catch {
    // Storage blocked: nothing to keep it in.
  }
}

export function settingsView(tab: SettingsTab): AppView {
  return `settings-${tab}`;
}

/** "Winter 2026" → "winter-2026". */
export function seasonSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A page's address. `season` is the schedule's season slug, or null for the current season. */
export function pathFor(view: AppView, season: string | null = null): string {
  if (view === 'schedule') return season ? `/schedule/${season}` : '/schedule';
  return VIEW_PATHS[view];
}

export function detailPath(anilistId: number): string {
  return `/anime/${anilistId}`;
}

export interface Route {
  view: AppView;
  /** AniList id of a show's page opened on top of `view`. */
  detail: number | null;
  /** Schedule season slug; null for the current season. */
  season: string | null;
}

/** The page an address points at: "/" is the start page, anything unknown the schedule. */
export function parsePath(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { view: getStartPage(), detail: null, season: null };
  if (path === '/schedule') return { view: 'schedule', detail: null, season: null };
  const show = /^\/anime\/(\d+)$/.exec(path);
  if (show) return { view: 'schedule', detail: Number(show[1]), season: null };
  const season = /^\/schedule\/([a-z0-9-]+)$/.exec(path);
  if (season) return { view: 'schedule', detail: null, season: season[1] };
  const view = (Object.keys(VIEW_PATHS) as (keyof typeof VIEW_PATHS)[]).find((v) => VIEW_PATHS[v] === path);
  return { view: view ?? 'schedule', detail: null, season: null };
}
