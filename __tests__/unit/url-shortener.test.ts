import { describe, it, expect } from 'vitest';
import {
  validateUrl,
  isValidSlug,
  generateRandomSlug,
  buildShortUrl,
  DEFAULT_STATE,
  MAX_LINKS,
} from '@/tool/types';
import {
  serializeState,
  deserializeState,
  withHistory,
  roundTrips,
  createShortLink,
  recordClick,
  deleteLink,
} from '@/tool/tool-definition';
import type { ToolState } from '@/tool/types';

const state = (patch: Partial<ToolState> = {}): ToolState => ({ ...DEFAULT_STATE, ...patch });

describe('url shortening', () => {
  it('validates empty URL returns error', () => {
    expect(validateUrl('')).toBe('Enter a URL to shorten.');
  });

  it('validates http URL is valid', () => {
    expect(validateUrl('http://example.com')).toBeNull();
  });

  it('validates https URL is valid', () => {
    expect(validateUrl('https://example.com')).toBeNull();
  });

  it('validates URL with path and query', () => {
    expect(validateUrl('https://example.com/path?q=1')).toBeNull();
  });

  it('validates slug with lowercase alphanumeric and hyphens', () => {
    expect(isValidSlug('my-link')).toBe(true);
    expect(isValidSlug('MyLink')).toBe(false);
    expect(isValidSlug('my_link')).toBe(true);
    expect(isValidSlug('my link')).toBe(false);
    expect(isValidSlug('123abc')).toBe(true);
  });

  it('validates slug rejects reserved words', () => {
    const reservedWord = isValidSlug('admin');
    expect(reservedWord).toBe(false);
  });

  it('generates random URL-safe slugs', () => {
    const slug1 = generateRandomSlug(6);
    const slug2 = generateRandomSlug(8);
    expect(typeof slug1).toBe('string');
    expect(typeof slug2).toBe('string');
    expect(slug1.length).toBe(6);
    expect(slug2.length).toBe(8);
    expect(/^[a-z0-9_-]+$/.test(slug1)).toBe(true);
    expect(/^[a-z0-9_-]+$/.test(slug2)).toBe(true);
  });

  it('builds short URL from origin and slug', () => {
    expect(buildShortUrl('https://example.com', 'my-link')).toBe('https://example.com/my-link');
    expect(buildShortUrl('https://example.com/', 'my-link')).toBe('https://example.com/my-link');
  });

  it('serializes and deserializes state round-trips', () => {
    const s = state({
      input: 'https://example.com/url',
      customSlug: 'myslug',
      links: [
        {
          slug: 'a1',
          target: 'https://first.com',
          label: 'First',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 5,
          lastClickedAt: '2024-01-02T00:00:00.000Z',
        },
      ],
    });
    expect(roundTrips(s)).toBe(true);
    const restored = deserializeState(JSON.parse(serializeState(s)));
    expect(restored.success).toBe(true);
    if (!restored.success) throw new Error('expected success');
    expect(restored.data.input).toBe('https://example.com/url');
    expect(restored.data.customSlug).toBe('myslug');
    expect(restored.data.links.length).toBe(1);
    const firstLink = restored.data.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.slug).toBe('a1');
  });

  it('deserializes state with missing fields uses defaults', () => {
    const result = deserializeState({
      input: 'https://test.com',
      links: [
        {
          slug: 'b1',
          target: 'https://test2.com',
          label: '',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 0,
          lastClickedAt: null,
        },
      ],
    });
    expect(result.success).toBe(true);
    if (!result.success) throw new Error('expected success');
    expect(result.data.input).toBe('https://test.com');
    expect(result.data.customSlug).toBe(DEFAULT_STATE.customSlug);
    expect(result.data.links.length).toBe(1);
  });

  it('creates short link successfully', () => {
    const s = state({ input: 'https://example.com/very/long/url/path' });
    const result = createShortLink(s, 'https://mytools.com');
    expect(result.shortLink).toMatch(/^https:\/\/mytools\.com\/[a-z0-9_-]{6}$/);
    expect(result.links.length).toBe(1);
    const firstLink = result.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.target).toBe('https://example.com/very/long/url/path');
  });

  it('creates short link with custom slug', () => {
    const s = state({ input: 'https://example.com/url', customSlug: 'mycustom' });
    const result = createShortLink(s, 'https://mytools.com');
    expect(result.shortLink).toBe('https://mytools.com/mycustom');
    expect(result.links.length).toBe(1);
    const firstLink = result.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.slug).toBe('mycustom');
  });

  it('validates custom slug rejects invalid chars', () => {
    const s = state({ input: 'https://example.com/url', customSlug: 'bad slug!' });
    const result = createShortLink(s, 'https://mytools.com');
    expect(result.shortLink).toBeNull();
    expect(result.error).toBe(
      'Invalid slug. Use lowercase letters, numbers, hyphens, and underscores only.'
    );
  });

  it('prevents duplicate slugs', () => {
    const s1 = state({ input: 'https://first.com', customSlug: 'dup' });
    const r1 = createShortLink(s1, 'https://mytools.com');
    expect(r1.shortLink).toBe('https://mytools.com/dup');
    const s2 = { ...r1, input: 'https://second.com' };
    const r2 = createShortLink(s2, 'https://mytools.com');
    expect(r2.shortLink).toBeNull();
    expect(r2.error).toBe('Slug already in use. Please choose another.');
  });

  it('generates random slug when none provided', () => {
    const s = state({ input: 'https://example.com/url', customSlug: '' });
    const result = createShortLink(s, 'https://mytools.com');
    expect(result.shortLink).toBeTruthy();
    expect(result.error).toBeNull();
  });

  it('records a click on a link', () => {
    const s = state({
      links: [
        {
          slug: 'ck',
          target: 'https://example.com',
          label: '',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 0,
          lastClickedAt: null,
        },
      ],
    });
    const result = recordClick(s, 'ck');
    const firstLink = result.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.clicks).toBe(1);
    expect(firstLink.lastClickedAt).toBeTruthy();
  });

  it('deletes a link by slug', () => {
    const s = state({
      links: [
        {
          slug: 'a',
          target: 'https://first.com',
          label: '',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 0,
          lastClickedAt: null,
        },
        {
          slug: 'b',
          target: 'https://second.com',
          label: '',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 0,
          lastClickedAt: null,
        },
      ],
    });
    const result = deleteLink(s, 'a');
    expect(result.links).toHaveLength(1);
    const firstLink = result.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.slug).toBe('b');
  });

  it('deserializes state from round-trip payload with clicks preserved', () => {
    const original: ToolState = state({
      links: [
        {
          slug: 'ck',
          target: 'https://example.com',
          label: 'test',
          createdAt: '2024-01-01T00:00:00.000Z',
          clicks: 42,
          lastClickedAt: '2024-01-02T00:00:00.000Z',
        },
      ],
    });
    const serialized = serializeState(original);
    const restored = deserializeState(JSON.parse(serialized));
    expect(restored.success).toBe(true);
    if (!restored.success) throw new Error('expected success');
    const firstLink = restored.data.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.clicks).toBe(42);
    expect(firstLink.lastClickedAt).toBe('2024-01-02T00:00:00.000Z');
  });

  it('history withHistory caps at MAX_LINKS and prepends', () => {
    let s = state();
    for (let i = 0; i < MAX_LINKS + 3; i += 1) {
      s = withHistory(s, `entry ${i}`, new Date(2024, 0, 1, 0, 0, i));
    }
    expect(s.links).toHaveLength(MAX_LINKS);
    // withHistory converts entries to Link objects; verify the first link is recent (has target)
    const firstLink = s.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.label).toBe('history');
  });

  it('roundTrips with custom slug and clicks preserved across serialize/deserialize', () => {
    const s = state({
      input: 'https://example.com/url',
      customSlug: 'mycustom',
      links: [
        {
          slug: 'mycustom',
          target: 'https://example.com/url',
          label: 'My Link',
          createdAt: '2024-06-15T10:30:00.000Z',
          clicks: 7,
          lastClickedAt: '2024-06-16T12:00:00.000Z',
        },
      ],
    });
    expect(roundTrips(s)).toBe(true);
    const restored = deserializeState(JSON.parse(serializeState(s)));
    expect(restored.success).toBe(true);
    if (!restored.success) throw new Error('expected success');
    expect(restored.data.customSlug).toBe('mycustom');
    const firstLink = restored.data.links[0];
    if (!firstLink) throw new Error('missing first link');
    expect(firstLink.clicks).toBe(7);
    expect(firstLink.lastClickedAt).toBe('2024-06-16T12:00:00.000Z');
    expect(firstLink.target).toBe('https://example.com/url');
  });
});
