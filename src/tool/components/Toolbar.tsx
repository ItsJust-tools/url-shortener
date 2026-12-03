'use client';

import React from 'react';
import type { ToolState } from '../types';

interface ToolbarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onClear: () => void;
  onCopy?: () => void;
  onReset?: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ state, onChange, onClear, onCopy, onReset }) => {
  const totalClicks = state.links.reduce((sum, link) => sum + link.clicks, 0);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
      <div
        className="flex items-center gap-2"
        role="group"
        aria-label="URL Shortener tool controls"
      >
        <button
          type="button"
          onClick={onClear}
          data-testid="btn-clear"
          className="rounded-md bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          Clear
        </button>
        {onCopy && state.links.length > 0 ? (
          <button
            type="button"
            onClick={onCopy}
            data-testid="btn-copy-result"
            className="rounded-md bg-emerald-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
          >
            Copy Links
          </button>
        ) : null}
        {onReset ? (
          <button
            type="button"
            onClick={onReset}
            data-testid="btn-reset"
            className="rounded-md bg-red-100 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-200 dark:bg-red-900 dark:text-red-300 dark:hover:bg-red-800"
          >
            Reset
          </button>
        ) : null}
      </div>
      <span
        className="hidden font-mono text-xs text-gray-500 sm:block dark:text-gray-400"
        data-testid="toolbar-stats"
      >
        {state.links.length} link{state.links.length === 1 ? '' : 's'} · {totalClicks} click
        {totalClicks === 1 ? '' : 's'}
      </span>
    </div>
  );
};

export default Toolbar;
