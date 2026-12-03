'use client';

import React from 'react';
import type { ToolState, Link } from '../types';

interface SidebarProps {
  state: ToolState;
  onChange: (next: ToolState) => void;
  onSelectLink?: (slug: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ state, onChange, onSelectLink }) => {
  const totalClicks = state.links.reduce((sum, link) => sum + link.clicks, 0);

  return (
    <div
      className="h-full space-y-6 overflow-y-auto p-4 text-sm"
      data-testid="url-shortener-sidebar"
    >
      {/* Statistics */}
      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Statistics</h3>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-300">Total links:</span>
            <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
              {state.links.length}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600 dark:text-gray-300">Total clicks:</span>
            <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
              {totalClicks}
            </span>
          </div>
          {(() => {
            if (state.links.length === 0) return null;
            let most: Link = state.links[0]!;
            for (const link of state.links) {
              if (link.clicks > most.clicks) most = link;
            }
            return (
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-300">Most clicked:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {most.slug}
                </span>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Recent Links */}
      {state.links.length > 0 ? (
        <div>
          <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Recent Links</h3>
          <ul className="space-y-1 text-xs">
            {state.links.slice(0, 5).map((link) => (
              <li
                key={link.slug}
                className="rounded border border-gray-200 p-2 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800 cursor-pointer"
                onClick={() => onSelectLink?.(link.slug)}
                data-testid={`sidebar-link-${link.slug}`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 truncate">
                    {link.slug}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {link.clicks} click{link.clicks === 1 ? '' : 's'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Tips */}
      <div>
        <h3 className="mb-2 font-medium text-gray-900 dark:text-gray-100">Tips</h3>
        <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-300">
          <li>Leave the slug field empty to auto-generate one.</li>
          <li>Custom slugs must be lowercase, alphanumeric, hyphens, or underscores.</li>
          <li>Click counts track locally in your browser.</li>
          <li>Share short links to let others click through.</li>
          <li>Links persist in localStorage across sessions.</li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
