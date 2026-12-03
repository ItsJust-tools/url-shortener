import type { DeserializeResult, Tool } from '@itsjust/core';
import toolConfig from './tool.config';
import {
  DEFAULT_STATE,
  MAX_LINKS,
  validateUrl,
  isValidSlug,
  generateRandomSlug,
  findLinkBySlug,
  slugTaken,
  buildShortUrl,
  type Link,
  type ToolState,
  type HistoryEntry,
} from './types';

/** Serialize tool state into a compact JSON string for share/import. */
export function serializeState(state: ToolState): string {
  return JSON.stringify({
    input: state.input,
    customSlug: state.customSlug,
    customSlugFocused: state.customSlugFocused,
    error: state.error,
    shortLink: state.shortLink,
    links: state.links,
  });
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function validLinks(value: unknown): Link[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is Link =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as Link).slug === 'string' &&
        typeof (entry as Link).target === 'string' &&
        typeof (entry as Link).label === 'string' &&
        typeof (entry as Link).createdAt === 'string' &&
        typeof (entry as Link).clicks === 'number' &&
        (typeof (entry as Link).lastClickedAt === 'string' ||
          (entry as Link).lastClickedAt === null)
    )
    .map((entry) => ({ ...entry }))
    .slice(0, MAX_LINKS);
}

/** Validate and recover tool state from an arbitrary payload. */
export function deserializeState(data: unknown): DeserializeResult<ToolState> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      success: false,
      error: 'Invalid data format: expected URL shortener state object',
    };
  }
  const v = data as Record<string, unknown>;
  const state: ToolState = {
    input: stringOr(v.input, DEFAULT_STATE.input),
    customSlug: stringOr(v.customSlug, DEFAULT_STATE.customSlug),
    customSlugFocused:
      typeof v.customSlugFocused === 'boolean'
        ? v.customSlugFocused
        : DEFAULT_STATE.customSlugFocused,
    error:
      v.error === null || typeof v.error === 'string'
        ? (v.error as string | null)
        : DEFAULT_STATE.error,
    shortLink:
      v.shortLink === null || typeof v.shortLink === 'string'
        ? (v.shortLink as string | null)
        : DEFAULT_STATE.shortLink,
    links: validLinks(v.links),
  };
  return { success: true, data: state };
}

/** Append a link record (used for shareable history snapshots), capped at MAX_LINKS, newest first. */
export function withHistory(state: ToolState, text: string, now = new Date()): ToolState {
  const entry: HistoryEntry = { text, createdAt: now.toISOString() };
  // HistoryEntry has no slug; render it as an ephemeral link row keyed by its timestamp.
  const asLink: Link = {
    slug: `history-${now.getTime().toString(36)}`,
    target: entry.text,
    label: 'history',
    createdAt: entry.createdAt,
    clicks: 0,
    lastClickedAt: null,
  };
  return { ...state, links: [asLink, ...state.links].slice(0, MAX_LINKS) };
}

/** True when a serialized string round-trips back to the same state. */
export function roundTrips(state: ToolState): boolean {
  try {
    const restored = deserializeState(JSON.parse(serializeState(state)));
    return restored.success && JSON.stringify(restored.data) === JSON.stringify(state);
  } catch {
    return false;
  }
}

/** Create a new short link from the current input and custom slug (or auto-generate). */
export function createShortLink(state: ToolState, origin: string): ToolState {
  const urlError = validateUrl(state.input);
  if (urlError) {
    return { ...state, error: urlError, shortLink: null };
  }

  let slug = state.customSlug.trim();
  if (!slug) {
    slug = generateRandomSlug();
    while (slugTaken(state.links, slug)) {
      slug = generateRandomSlug();
    }
  } else if (!isValidSlug(slug)) {
    return {
      ...state,
      error: 'Invalid slug. Use lowercase letters, numbers, hyphens, and underscores only.',
      shortLink: null,
    };
  } else if (slugTaken(state.links, slug)) {
    return { ...state, error: 'Slug already in use. Please choose another.', shortLink: null };
  }

  const shortLink = buildShortUrl(origin, slug);
  const now = new Date().toISOString();
  const newLink: Link = {
    slug,
    target: state.input.trim(),
    label: '',
    createdAt: now,
    clicks: 0,
    lastClickedAt: null,
  };

  return {
    ...state,
    error: null,
    shortLink,
    links: [newLink, ...state.links].slice(0, MAX_LINKS),
  };
}

/** Increment click count for a link by slug. */
export function recordClick(state: ToolState, slug: string): ToolState {
  const index = state.links.findIndex((link) => link.slug === slug);
  if (index < 0) return state;
  const link = state.links[index];
  if (!link) return state;
  const updated = { ...link, clicks: link.clicks + 1, lastClickedAt: new Date().toISOString() };
  const links = [...state.links];
  links[index] = updated;
  return { ...state, links };
}

/** Delete a link by slug. */
export function deleteLink(state: ToolState, slug: string): ToolState {
  return { ...state, links: state.links.filter((link) => link.slug !== slug) };
}

/** Copy text to clipboard with toast feedback. */
export async function copyToClipboard(
  text: string,
  showToast: (msg: string, type: 'success' | 'error') => void
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard', 'success');
  } catch {
    showToast('Failed to copy', 'error');
  }
}

/** Share URL via Web Share API or fallback to clipboard. */
export async function shareUrl(
  url: string,
  title: string,
  showToast: (msg: string, type: 'success' | 'error') => void
): Promise<void> {
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      showToast('Shared successfully', 'success');
    } else {
      await copyToClipboard(url, showToast);
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    showToast('Failed to share', 'error');
  }
}

export {
  validateUrl,
  isValidSlug,
  generateRandomSlug,
  findLinkBySlug,
  slugTaken,
  buildShortUrl,
} from './types';
export type { Link, ToolState, HistoryEntry } from './types';

export const urlShortenerTool: Tool<ToolState> = {
  id: toolConfig.id,
  name: toolConfig.name,
  version: toolConfig.version,
  config: toolConfig,
  initialState: { ...DEFAULT_STATE },
  serialize: serializeState,
  deserialize: deserializeState,
  exporters: [
    { format: 'png', loader: () => import('./exporters/png') },
    { format: 'jpeg', loader: () => import('./exporters/jpeg') },
    { format: 'webp', loader: () => import('./exporters/webp') },
    { format: 'pdf', loader: () => import('./exporters/pdf') },
  ],
};

export default urlShortenerTool;
