'use client';

import React, { useMemo } from 'react';
import type { ToolState, Link } from '../types';
import { validateUrl, isValidSlug, generateRandomSlug, buildShortUrl } from '../types';

interface CanvasProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onSaveHistory?: (text: string) => void;
}

const inputClass =
  'mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

function CopyButton({
  value,
  onClick,
  testid,
}: {
  value: string;
  onClick?: () => void;
  testid?: string;
}) {
  const [copied, setCopied] = React.useState(false);
  const handleCopy = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
      onClick?.();
    } catch {
      // clipboard unavailable; ignore
    }
  }, [value, onClick]);
  return (
    <button
      type="button"
      onClick={handleCopy}
      data-testid={testid}
      className="rounded border border-gray-300 px-2 py-1 text-xs hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
      aria-label="Copy value"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function LinkRow({
  link,
  shortUrl,
  onCopy,
  onDelete,
}: {
  link: Link;
  shortUrl: string;
  onCopy: (t: string) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-gray-200 py-3 last:border-b-0 dark:border-gray-800">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="font-mono text-sm text-emerald-600 dark:text-emerald-400"
            data-testid={`link-slug-${link.slug}`}
          >
            {link.slug}
          </span>
          {link.label ? (
            <span className="text-xs text-gray-500 dark:text-gray-400">— {link.label}</span>
          ) : null}
        </div>
        <div
          className="text-xs text-gray-500 dark:text-gray-400 truncate font-mono mt-1"
          title={link.target}
        >
          {link.target}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
          <span>
            Clicks:{' '}
            <span
              className="font-mono font-semibold text-gray-900 dark:text-gray-100"
              data-testid={`clicks-${link.slug}`}
            >
              {link.clicks}
            </span>
          </span>
          {link.lastClickedAt ? (
            <span>
              Last:{' '}
              <span className="font-mono">{new Date(link.lastClickedAt).toLocaleString()}</span>
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <CopyButton
          value={shortUrl}
          onClick={() => onCopy(shortUrl)}
          testid={`copy-${link.slug}`}
        />
        <button
          type="button"
          onClick={onDelete}
          data-testid={`delete-${link.slug}`}
          aria-label="Delete"
          className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export const Canvas: React.FC<CanvasProps> = ({ state, onChange, onSaveHistory }) => {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://';
  const urlError = useMemo(() => validateUrl(state.input), [state.input]);
  const slugError = useMemo(
    () =>
      state.customSlug && !isValidSlug(state.customSlug)
        ? 'Invalid slug: use lowercase a-z, 0-9, hyphens and underscores'
        : null,
    [state.customSlug]
  );
  const error = urlError || slugError;
  const shortUrl = state.shortLink ? buildShortUrl(origin, state.shortLink) : null;
  const update = (patch: Partial<ToolState>) => onChange({ ...state, ...patch });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    update({ input: e.target.value, error: null });
  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    update({ customSlug: e.target.value, error: null });
  const handleAutoSlug = () => update({ customSlug: generateRandomSlug() });
  const handleDelete = (slug: string) =>
    update({ links: state.links.filter((l) => l.slug !== slug) });

  const handleCreate = () => {
    if (error) return;
    let slug = state.customSlug.trim();
    if (!slug) {
      slug = generateRandomSlug();
      while (state.links.some((l) => l.slug === slug)) {
        slug = generateRandomSlug();
      }
    }
    if (state.links.some((l) => l.slug === slug)) {
      update({ error: 'Slug already in use. Please choose another.', shortLink: null });
      return;
    }
    const newLink: Link = {
      slug,
      target: state.input.trim(),
      label: '',
      createdAt: new Date().toISOString(),
      clicks: 0,
      lastClickedAt: null,
    };
    update({
      input: state.input.trim(),
      customSlug: slug,
      error: null,
      shortLink: slug,
      links: [newLink, ...state.links].slice(0, 100),
    });
    onSaveHistory?.(`Shortened: ${state.input.trim()}`);
  };

  const handleClearAll = () =>
    update({ input: '', customSlug: '', error: null, shortLink: null, links: [] });

  return (
    <div className="p-4" data-testid="url-shortener-canvas">
      {/* Input */}
      <div className="mb-4 space-y-3">
        <div>
          <label
            className="block text-xs font-medium text-gray-700 dark:text-gray-300"
            htmlFor="url-input"
          >
            Long URL to shorten
          </label>
          <input
            id="url-input"
            type="url"
            value={state.input}
            onChange={handleInputChange}
            data-testid="input-url"
            placeholder="https://example.com/very/long/url/that/you/want/to/shorten"
            className={inputClass}
            autoComplete="off"
          />
        </div>

        <div>
          <label
            className="block text-xs font-medium text-gray-700 dark:text-gray-300"
            htmlFor="slug-input"
          >
            Custom slug (optional)
          </label>
          <div className="flex items-center gap-2 mt-1">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 text-sm font-mono">
                {origin}/
              </span>
              <input
                id="slug-input"
                type="text"
                value={state.customSlug}
                onChange={handleSlugChange}
                data-testid="input-slug"
                placeholder="auto-generated"
                className="pl-8 pr-3 py-2 rounded-md border border-gray-300 bg-white text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                autoComplete="off"
                maxLength={64}
              />
            </div>
            <button
              type="button"
              onClick={handleAutoSlug}
              data-testid="btn-auto-slug"
              className="rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 whitespace-nowrap"
            >
              Auto-generate
            </button>
          </div>
          {error ? (
            <p
              className="mt-1 text-xs font-medium text-red-600 dark:text-red-400"
              data-testid="slug-error"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCreate}
            disabled={!state.input.trim() || !!error}
            data-testid="btn-create"
            className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Create Short Link
          </button>
          {shortUrl ? <CopyButton value={shortUrl} testid="btn-copy-short" /> : null}
        </div>

        {shortUrl ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950">
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-200">
              Your short link is ready
            </span>
            <p
              className="break-all font-mono text-sm text-emerald-700 dark:text-emerald-300 mt-1"
              data-testid="short-url-display"
            >
              {shortUrl}
            </p>
          </div>
        ) : null}
      </div>

      {/* Links list */}
      <div data-testid="links-list">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Your Short Links ({state.links.length})
          </h3>
          {state.links.length > 0 ? (
            <button
              type="button"
              onClick={handleClearAll}
              data-testid="btn-clear-all"
              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Clear All
            </button>
          ) : null}
        </div>
        {state.links.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400 py-8 text-center">
            No short links yet. Create your first one above!
          </p>
        ) : (
          <div data-testid="links-container">
            {state.links.map((link) => (
              <LinkRow
                key={link.slug}
                link={link}
                shortUrl={buildShortUrl(origin, link.slug)}
                onCopy={(t) => void navigator.clipboard.writeText(t).catch(() => {})}
                onDelete={() => handleDelete(link.slug)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Canvas;
