export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

/** AniList-style watch progress. `undefined` on AnimeEntry means "not set yet". */
export type WatchStatus =
  | 'WATCHING'
  | 'COMPLETED'
  | 'DROPPED'
  | 'ON_HOLD'
  | 'PLAN';

export interface AnimeEntry {
  id: string;
  anilistId: number;
  title: string;
  titleEnglish?: string;
  imageUrl: string;
  day: DayOfWeek | null;
  time: string;
  platform: string;
  platformUrl: string;
  /** Free-text user note (e.g. "peak", "ดอง"). Independent of watchStatus. */
  status: string;
  /** Tracked watch state. Auto-flips: PLAN/undefined → WATCHING on first +,
   *  WATCHING → COMPLETED when episodesWatched reaches totalEpisodes. */
  watchStatus?: WatchStatus;
  /** Episodes the user has watched. Defaults to 0 when undefined. */
  episodesWatched?: number;
  /** Total episode count cached from AniList at add-time. Unknown for older
   *  entries — they'll show just the watched count without a denominator. */
  totalEpisodes?: number;
  /** Next-airing episode number (cached). Lets the card compute "ep N aired"
   *  and a "X behind" delta vs episodesWatched. Stale once nextAiringAt < now;
   *  the schedule view triggers a batched refresh against AniList. */
  nextAiringEpisode?: number;
  /** Unix-seconds timestamp for when `nextAiringEpisode` airs. */
  nextAiringAt?: number;
  /** AniList MediaFormat (TV, MOVIE, OVA, SPECIAL, ONA, TV_SHORT, MUSIC).
   *  Drives the schedule grid's "movies go in their own block" grouping. */
  format?: string;
  addedAt: number;
}

export interface Season {
  id: string;
  name: string;
  createdAt: number;
  animes: AnimeEntry[];
}

export interface AppState {
  seasons: Season[];
  activeSeasonId: string | null;
}

export interface AnilistMedia {
  id: number;
  title: {
    romaji: string;
    english: string | null;
    native: string | null;
  };
  coverImage: {
    large: string;
    medium: string;
  };
  format?: string | null;
  episodes?: number | null;
  averageScore?: number | null;
  genres?: string[];
  description?: string | null;
  tags?: { name: string; rank: number; isAdult?: boolean; isMediaSpoiler?: boolean }[];
  startDate?: { year: number | null; month: number | null; day: number | null } | null;
  /** AniList's upcoming-episode field — only present for shows currently
   *  airing (RELEASING). Null for FINISHED / NOT_YET_RELEASED / CANCELLED. */
  nextAiringEpisode?: { episode: number; airingAt: number } | null;
  /** Which AniList season the show is categorized under. Used by the
   *  Discover "Continuing" section to filter out shows that belong to
   *  the currently-viewed season. */
  season?: AnimeSeason | null;
  seasonYear?: number | null;
  /** RELEASING / FINISHED / NOT_YET_RELEASED / CANCELLED / HIATUS. */
  status?: string | null;
  /** Links AniList lists for the show; only the STREAMING ones are used. */
  externalLinks?: AnilistExternalLink[] | null;
}

export interface AnilistExternalLink {
  url: string;
  site: string;
  type?: string | null;
  /** Region / language of the link ("Thai", "English", ...), null = global. */
  language?: string | null;
  icon?: string | null;
  color?: string | null;
  isDisabled?: boolean | null;
}

/** A "where to watch" link: one you added (stream_links table), or one of
 *  AniList's streaming links (`fromAnilist`, read-only, with its icon). */
export interface StreamLink {
  site: string;
  url: string;
  icon?: string;
  color?: string;
  fromAnilist?: boolean;
}

/** Your streaming links per show, keyed by AniList id (stream_links table). */
export type StreamLinksMap = Record<number, StreamLink[]>;

/** AniList's streaming links per show, cached (anilist_link_cache table) so
 *  every card can show them without asking AniList again. `at` = fetched. */
export type AnilistLinksCache = Record<number, { at: number; links: StreamLink[] }>;

/** One entry of AniList's catalogue of streaming services. `url` is a match
 *  pattern ("netflix", "bilibili.tv", "v.qq.com"), not a full address. */
export interface LinkSource {
  site: string;
  url: string;
  icon: string | null;
  color: string | null;
}

/** AniList's streaming-service catalogue, cached (kv_store) — gives your own
 *  links the same brand icon + colour AniList's links have. */
export interface LinkSourcesCache {
  at: number;
  sources: LinkSource[];
}

export interface ReleaseDate {
  year: number | null;
  month: number | null;
  day: number | null;
}

export type AnimeSeason = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';

export interface AnimeSeasonRef {
  season: AnimeSeason;
  year: number;
  name: string;
}

export interface DiscoverItem {
  anilistId: number;
  title: string;
  titleEnglish?: string;
  imageUrl: string;
  description?: string;
  tags: string[];
  format?: string;
  episodes?: number;
  averageScore?: number;
  startDate?: ReleaseDate | null;
  /** Carries airing data through to the schedule card when added from Discover,
   *  so the "X behind" indicator works immediately without a fresh API call. */
  nextAiringEpisode?: number;
  nextAiringAt?: number;
  /** AniList airing status (RELEASING, FINISHED, ...). */
  status?: string;
  /** AniList's streaming links. Undefined on items cached before this field
   *  existed — Explore refetches those. */
  streamLinks?: StreamLink[];
}

export interface DiscoverCacheEntry {
  fetchedAt: number;
  /** null = "all seasons of this year" — the dropdown's blank option. */
  season: AnimeSeason | null;
  year: number;
  tags: string[];
  items: DiscoverItem[];
}

export interface DiscoverCache {
  /** LRU-ordered, most-recently-used first. Capped to a small N (e.g. 4). */
  entries: DiscoverCacheEntry[];
}

export type DiscoverVariant = 'season' | 'h' | 'collection';

export type AppView =
  | 'schedule'
  | 'watchlist'
  | 'watchlist-plan'
  | 'discover-season'
  | 'discover-h'
  | 'h-favorites'
  | 'collection-favorites'
  | 'collection-interested'
  | 'settings-account'
  | 'settings-backup'
  | 'settings-general';

/** The Settings page's tabs. The PC version (no sign-in) has no Account tab. */
export type SettingsTab = 'account' | 'backup' | 'general';

/** H favorites live in their own DB table — separate from CollectionEntry. */
/** An H favorite: tracked like a Collection show (status, episodes, your
 *  score), kept apart from the Collection. */
export interface HFavoriteEntry extends Omit<DiscoverItem, 'description' | 'averageScore' | 'status'> {
  addedAt: number;
  watchStatus?: WatchStatus;
  episodesWatched?: number;
  /** Your own 1–5 rating. */
  userScore?: number;
}

export type CollectionSection = 'favorites' | 'interested';

/** Lightweight projection of an AnimeEntry's watch progress — what the
 *  Collection page needs to mirror progress that lives on the Schedule.
 *  Looked up by anilistId. */
export interface ScheduleProgress {
  watchStatus?: WatchStatus;
  episodesWatched?: number;
  totalEpisodes?: number;
}

/** A Favorites / Interested show. AniList's synopsis, score and airing status
 *  aren't kept: the Collection doesn't show them (a show's page loads them). */
export interface CollectionEntry extends Omit<DiscoverItem, 'description' | 'averageScore' | 'status'> {
  addedAt: number;
  section: CollectionSection;
  startDate?: ReleaseDate | null;
  /** True when `tags` holds the FULL tag list (not just top 5).
   *  Older entries lack this flag → enrichment job fetches the full list. */
  tagsFull?: boolean;
  // ---- watch progress, stored on the collection entry so favorites /
  // interested items can be tracked even when they're not on any schedule.
  // When the same anilistId IS on the schedule, App.tsx broadcasts edits
  // to both sides so they stay in sync. `totalEpisodes` isn't stored
  // because it's the AniList episode count and lives on `episodes`.
  watchStatus?: WatchStatus;
  episodesWatched?: number;
  /** Your own 1–5 rating, replaces AniList's average score on the
   *  Collection card. Optional — undefined = unrated. */
  userScore?: number;
}

export type CollectionSort =
  | 'RELEASED_NEW'
  | 'RELEASED_OLD'
  | 'ADDED_NEW'
  | 'ADDED_OLD'
  | 'TITLE_AZ'
  | 'TITLE_ZA'
  | 'SCORE_DESC';

export interface AnilistTag {
  id: number;
  name: string;
  category: string | null;
  isAdult: boolean;
}

export type HDateSort = 'NEW' | 'OLD' | null;
export type HPopularitySort = 'POPULAR' | 'LEAST_POPULAR' | null;

export interface HPrefs {
  dateSort: HDateSort;
  popularitySort: HPopularitySort;
  tags: string[];
  excludeUnreleased: boolean;
}

export interface AnilistSearchResponse {
  data: {
    Page: {
      media: AnilistMedia[];
    };
  };
  errors?: { message: string }[];
}
