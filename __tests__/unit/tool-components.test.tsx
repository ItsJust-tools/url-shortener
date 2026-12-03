import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Canvas } from '@/tool/components/Canvas';
import CanvasDefault from '@/tool/components/Canvas';
import { Toolbar } from '@/tool/components/Toolbar';
import { Sidebar } from '@/tool/components/Sidebar';
import type { ToolState, Link } from '@/tool/types';
import { DEFAULT_STATE } from '@/tool/types';

function link(slug: string, clicks = 0, lastClickedAt: string | null = null): Link {
  return {
    slug,
    target: `https://example.com/${slug}`,
    label: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    clicks,
    lastClickedAt,
  };
}

function state(partial: Partial<ToolState> = {}): ToolState {
  return { ...DEFAULT_STATE, ...partial };
}

describe('tool components', () => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  describe('Canvas', () => {
    it('exposes the named and default export', () => {
      expect(Canvas).toBeDefined();
      expect(CanvasDefault).toBe(Canvas);
    });

    it('renders empty state with no links', () => {
      render(<Canvas state={state()} onChange={vi.fn()} />);
      expect(screen.getByText(/No short links yet/)).toBeInTheDocument();
      expect(screen.getByTestId('btn-create')).toBeDisabled();
    });

    it('shows a validation error for an invalid URL', () => {
      const onChange = vi.fn();
      render(<Canvas state={state({ input: 'not a url' })} onChange={onChange} />);
      expect(screen.getByTestId('slug-error')).toHaveTextContent(/Invalid URL/);
      expect(screen.getByTestId('btn-create')).toBeDisabled();
    });

    it('shows a slug error for an invalid custom slug', () => {
      render(
        <Canvas
          state={state({ input: 'https://example.com/x', customSlug: 'UPPER_CASE!' })}
          onChange={vi.fn()}
        />
      );
      expect(screen.getByTestId('slug-error')).toHaveTextContent(/Invalid slug/);
    });

    it('creates a short link with an auto-generated slug', () => {
      const onChange = vi.fn();
      const onSaveHistory = vi.fn();
      render(
        <Canvas
          state={state({ input: 'https://example.com/very/long' })}
          onChange={onChange}
          onSaveHistory={onSaveHistory}
        />
      );
      fireEvent.click(screen.getByTestId('btn-create'));
      expect(onSaveHistory).toHaveBeenCalledWith('Shortened: https://example.com/very/long');
      const next = (onChange.mock.calls[0]?.[0] ?? DEFAULT_STATE) as ToolState;
      expect(next.links).toHaveLength(1);
      expect(next.shortLink).toBe(next.links[0]?.slug);
      expect(next.customSlug).toBe(next.links[0]?.slug);
    });

    it('rejects a duplicate custom slug', () => {
      const onChange = vi.fn();
      render(
        <Canvas
          state={state({
            input: 'https://example.com/a',
            customSlug: 'taken',
            links: [link('taken')],
          })}
          onChange={onChange}
        />
      );
      fireEvent.click(screen.getByTestId('btn-create'));
      const next = (onChange.mock.calls[0]?.[0] ?? DEFAULT_STATE) as ToolState;
      expect(next.error).toBe('Slug already in use. Please choose another.');
    });

    it('auto-generates a slug on demand', () => {
      const onChange = vi.fn();
      render(<Canvas state={state()} onChange={onChange} />);
      fireEvent.click(screen.getByTestId('btn-auto-slug'));
      const next = (onChange.mock.calls[0]?.[0] ?? DEFAULT_STATE) as ToolState;
      expect(next.customSlug).toMatch(/^[a-z0-9]{6}$/);
    });

    it('renders link rows, copies and deletes links', async () => {
      const onChange = vi.fn();
      render(
        <Canvas
          state={state({
            input: 'https://example.com/short',
            shortLink: 'abc123',
            links: [link('abc123', 3, '2026-01-02T00:00:00.000Z'), link('def456')],
          })}
          onChange={onChange}
        />
      );

      // short link display + copy button
      expect(screen.getByTestId('short-url-display')).toHaveTextContent('/abc123');
      fireEvent.click(screen.getByTestId('btn-copy-short'));
      await waitFor(() =>
        expect(navigator.clipboard.writeText as ReturnType<typeof vi.fn>).toHaveBeenCalled()
      );
      expect(screen.getByText('Copied!')).toBeInTheDocument();

      // link rows with label/last-clicked branches
      expect(screen.getByTestId('link-slug-abc123')).toHaveTextContent('abc123');
      expect(screen.getByTestId('clicks-abc123')).toHaveTextContent('3');
      expect(screen.getByTestId('clicks-def456')).toHaveTextContent('0');
      expect(screen.getByText(/Last:/)).toBeInTheDocument();

      // delete removes a link
      onChange.mockClear();
      fireEvent.click(screen.getByTestId('delete-def456'));
      const next = (onChange.mock.calls[0]?.[0] ?? DEFAULT_STATE) as ToolState;
      expect(next.links.map((l) => l.slug)).toEqual(['abc123']);

      // clear all
      fireEvent.click(screen.getByTestId('btn-clear-all'));
      const cleared = (onChange.mock.calls[1]?.[0] ?? DEFAULT_STATE) as ToolState;
      expect(cleared.links).toEqual([]);
      expect(cleared.shortLink).toBeNull();
      expect(cleared.input).toBe('');
    });
  });

  describe('Toolbar', () => {
    it('renders clear and stats without copy/reset actions', () => {
      const onClear = vi.fn();
      render(<Toolbar state={state()} onChange={vi.fn()} onClear={onClear} />);
      expect(screen.queryByTestId('btn-copy-result')).not.toBeInTheDocument();
      expect(screen.queryByTestId('btn-reset')).not.toBeInTheDocument();
      expect(screen.getByTestId('toolbar-stats')).toHaveTextContent(/0 links/);
      fireEvent.click(screen.getByTestId('btn-clear'));
      expect(onClear).toHaveBeenCalled();
    });

    it('renders and triggers copy and reset when available', () => {
      const onCopy = vi.fn();
      const onReset = vi.fn();
      render(
        <Toolbar
          state={state({ links: [link('a'), link('b', 1)] })}
          onChange={vi.fn()}
          onClear={vi.fn()}
          onCopy={onCopy}
          onReset={onReset}
        />
      );
      expect(screen.getByTestId('toolbar-stats')).toHaveTextContent(/2 links/);
      expect(screen.getByTestId('toolbar-stats')).toHaveTextContent(/1 click/);
      fireEvent.click(screen.getByTestId('btn-copy-result'));
      expect(onCopy).toHaveBeenCalled();
      fireEvent.click(screen.getByTestId('btn-reset'));
      expect(onReset).toHaveBeenCalled();
    });
  });

  describe('Sidebar', () => {
    it('renders without recent links section when empty', () => {
      render(<Sidebar state={state()} onChange={vi.fn()} />);
      expect(screen.queryByText('Recent Links')).not.toBeInTheDocument();
      expect(screen.queryByText('Most clicked:')).not.toBeInTheDocument();
    });

    it('renders stats, most clicked and recent links with selection', () => {
      const onSelectLink = vi.fn();
      render(
        <Sidebar
          state={state({
            links: [
              link('a', 5),
              link('b', 9),
              link('c', 0, null),
              link('d', 0, null),
              link('e', 0, null),
              link('f', 0, null),
            ],
          })}
          onChange={vi.fn()}
          onSelectLink={onSelectLink}
        />
      );
      expect(screen.getByText('Most clicked:')).toBeInTheDocument();
      expect(screen.getByTestId('sidebar-link-b')).toBeInTheDocument();
      expect(screen.getByText('Total clicks:')).toBeInTheDocument();
      // slice(0,5) — f not shown
      expect(screen.getByTestId('sidebar-link-a')).toBeInTheDocument();
      expect(screen.queryByTestId('sidebar-link-f')).not.toBeInTheDocument();
      expect(screen.getByText('5 click', { exact: false })).toBeInTheDocument();
      fireEvent.click(screen.getByTestId('sidebar-link-b'));
      expect(onSelectLink).toHaveBeenCalledWith('b');
    });
  });
});
