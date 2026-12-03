/* eslint-disable react/display-name -- anonymous mock components in vi.mock factories */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ReactNode } from 'react';
import ToolClient from '@/app/tool-client';
import ToolClientWrapper from '@/app/tool-client-wrapper';
import { compressToEncodedURIComponent } from 'lz-string';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/dynamic', () => ({
  default: () => () => <div data-testid="dynamic-tool-client">dynamic-tool-client</div>,
}));

const mockSetData = vi.fn();
const mockToast = vi.fn();
const mockHandleExport = vi.fn();
const mockImport = vi.fn();

const mockState = {
  input: 'https://example.com/long-url',
  customSlug: '',
  customSlugFocused: false,
  error: null,
  shortLink: null,
  links: [],
};

vi.mock('@itsjust/core', () => {
  const ToolShell = ({
    toolbar,
    sidebar,
    canvas,
    statusBar,
    children,
  }: Record<string, unknown>) => (
    <div>
      <div>{toolbar as ReactNode}</div>
      <div>{sidebar as ReactNode}</div>
      <div>{canvas as ReactNode}</div>
      <div>{statusBar as ReactNode}</div>
      <div>{children as ReactNode}</div>
    </div>
  );
  ToolShell.Toolbar = ({ children }: { children?: ReactNode }) => (
    <div data-testid="legacy-toolbar">{children}</div>
  );
  ToolShell.Body = ({ children }: { children?: ReactNode }) => (
    <div data-testid="legacy-body">{children}</div>
  );
  ToolShell.Sidebar = ({ children }: { children?: ReactNode }) => (
    <div data-testid="legacy-sidebar">{children}</div>
  );
  ToolShell.Canvas = ({ children }: { children?: ReactNode }) => (
    <div data-testid="legacy-canvas">{children}</div>
  );
  ToolShell.StatusBar = ({ children }: { children?: ReactNode }) => (
    <div data-testid="legacy-statusbar">{children}</div>
  );

  return {
    ToolShell,
    ImportExport: ({ onShare }: { onShare?: () => void }) => (
      <button type="button" onClick={onShare}>
        trigger-share
      </button>
    ),
    useTool: () => ({
      state: {
        data: mockState,
        setData: mockSetData,
        isDirty: false,
        lastSaved: 'just now',
      },
      toast: mockToast,
      supportedFormats: ['png'],
      handleExport: mockHandleExport,
      importFromFile: mockImport,
      isImporting: false,
    }),
  };
});

vi.mock('@/tool', () => ({
  toolConfig: {
    id: '1795322001',
    name: 'URL Shortener',
    version: '1.0.0',
    features: { sidebar: true },
    theme: { brand: 'URL Shortener' },
  },
  templateBaseVersion: '1.1.0',
  Canvas: () => <div>canvas</div>,
  Toolbar: () => <div>toolbar</div>,
  Sidebar: () => <div>sidebar</div>,
}));

vi.mock('@/tool/tool-definition', () => ({
  urlShortenerTool: {
    serialize: (state: unknown) => JSON.stringify(state),
    deserialize: () => ({ success: true, data: { ...mockState, input: 'From Shared Url' } }),
  },
}));

describe('app client and help page', () => {
  beforeEach(() => {
    mockSetData.mockReset();
    mockToast.mockReset();
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    Object.defineProperty(navigator, 'share', {
      writable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    window.history.replaceState(null, '', 'http://localhost:3000/');
  });

  it('renders dynamic tool client wrapper', () => {
    render(<ToolClientWrapper />);
    expect(screen.getByTestId('dynamic-tool-client')).toBeInTheDocument();
  });

  it('renders shell sections, status bar and legacy sections', () => {
    render(<ToolClient />);

    // content renders via the primary props AND the legacy static sections
    expect(screen.getAllByText('toolbar')).toHaveLength(2);
    expect(screen.getAllByText('canvas')).toHaveLength(2);
    expect(screen.getAllByText('sidebar')).toHaveLength(2);
    expect(screen.getAllByText('input')).toHaveLength(2);
    expect(screen.getAllByText('Saved just now')).toHaveLength(2);
    expect(screen.getAllByText('Tool v1.0.0')).toHaveLength(2);
    expect(screen.getByTestId('legacy-body')).toBeInTheDocument();
    expect(screen.getByTestId('legacy-statusbar')).toBeInTheDocument();
  });

  it('loads state from a valid shared URL query param', async () => {
    const encoded = compressToEncodedURIComponent(JSON.stringify(mockState));
    window.history.replaceState(
      null,
      '',
      `http://localhost:3000/?state=${encodeURIComponent(encoded)}`
    );
    render(<ToolClient />);
    await vi.waitFor(() =>
      expect(mockSetData).toHaveBeenCalledWith(
        expect.objectContaining({ input: 'From Shared Url' })
      )
    );
    expect(mockToast).toHaveBeenCalledWith('Loaded state from shared URL', 'success');
  });

  it('shows an error toast for an invalid shared URL query param', async () => {
    window.history.replaceState(
      null,
      '',
      'http://localhost:3000/?state=' + encodeURIComponent('{not json')
    );
    render(<ToolClient />);
    await vi.waitFor(() => expect(mockToast).toHaveBeenCalledWith(expect.any(String), 'error'));
    expect(mockSetData).not.toHaveBeenCalled();
  });

  it('picks up the input from the #url= hash', async () => {
    window.history.replaceState(null, '', 'http://localhost:3000/#url=https%3A%2F%2Fexample.com');
    render(<ToolClient />);
    await vi.waitFor(() => expect(mockSetData).toHaveBeenCalledWith(expect.any(Function)));
    const updater = (mockSetData.mock.calls[0]?.[0] ?? (() => ({ input: '' }))) as (
      prev: unknown
    ) => { input: string };
    expect(updater(mockState)).toMatchObject({ input: 'https://example.com' });
  });

  it('handles the share flow in tool client', async () => {
    render(<ToolClient />);

    expect(screen.getAllByText('toolbar')).toHaveLength(2);
    fireEvent.click(screen.getAllByText('trigger-share')[0]!);

    await vi.waitFor(() => expect(mockToast).toHaveBeenCalled());
  });
});
