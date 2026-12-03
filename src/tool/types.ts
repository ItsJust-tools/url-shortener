export interface Link {
  /** Short slug used as the path segment. */
  slug: string;
  /** Original long URL. */
  target: string;
  /** Optional human readable label for the link. */
  label: string;
  /** ISO timestamp when the link was created. */
  createdAt: string;
  /** Number of times the short link has been followed. */
  clicks: number;
  /** ISO timestamp of the last click, or null. */
  lastClickedAt: string | null;
}

export interface ToolState {
  /** The long URL being shortened. */
  input: string;
  /** Optional custom slug the user wants to use. */
  customSlug: string;
  /** Whether the custom slug field is focused/active. */
  customSlugFocused: boolean;
  /** Error message when input/slug is invalid, or null. */
  error: string | null;
  /** The generated short link (slug), once created. */
  shortLink: string | null;
  /** All stored links, newest first. */
  links: Link[];
}

export interface HistoryEntry {
  /** Short human readable description of the link. */
  text: string;
  /** ISO timestamp when the entry was saved. */
  createdAt: string;
}

/** Valid slug characters: lowercase alphanumerics, hyphen and underscore. */
export const SLUG_PATTERN = /^[a-z0-9_-]+$/;

/** Maximum number of links stored in state. */
export const MAX_LINKS = 100;

/** Default tool state. */
export const DEFAULT_STATE: ToolState = {
  input: '',
  customSlug: '',
  customSlugFocused: false,
  error: null,
  shortLink: null,
  links: [],
};

/** Validate a custom slug: non-empty, matches SLUG_PATTERN, not a reserved word. */
export function isValidSlug(slug: string): boolean {
  if (!slug || slug.length > 64) return false;
  if (!SLUG_PATTERN.test(slug)) return false;
  const reserved = new Set([
    'api',
    'auth',
    'login',
    'logout',
    'register',
    'admin',
    'dashboard',
    'settings',
    'account',
    'profile',
    'short',
    'links',
    'new',
    'create',
    'delete',
    'update',
    'edit',
    'remove',
    'health',
    'favicon.ico',
  ]);
  return !reserved.has(slug);
}

/** Validate a long URL string. Returns null when valid, otherwise an error message. */
export function validateUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return 'Enter a URL to shorten.';
  try {
    const url = new URL(raw);
    if (!/^https?:$/i.test(url.protocol)) {
      return 'Only http:// and https:// URLs are supported.';
    }
    if (!/^[a-zA-Z0-9.\-]+(\[[0-9a-fA-F:]+\])?$/.test(url.hostname)) {
      return 'Invalid URL: hostname contains unsupported characters.';
    }
    return null;
  } catch {
    return 'Invalid URL. Please enter a full URL such as https://example.com/page.';
  }
}

/** Generate a random URL-safe slug of the given length. */
export function generateRandomSlug(length = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

/** Find a link by its slug. */
export function findLinkBySlug(links: Link[], slug: string): Link | undefined {
  return links.find((link) => link.slug === slug);
}

/** Check whether a slug is already taken. */
export function slugTaken(links: Link[], slug: string): boolean {
  return links.some((link) => link.slug === slug);
}

/** Build the short URL from a base origin and a slug. */
export function buildShortUrl(origin: string, slug: string): string {
  return `${origin.endsWith('/') ? origin.slice(0, -1) : origin}/${slug}`;
}
