import type { ToolConfig } from '@itsjust/core';

export const toolConfig: ToolConfig = {
  id: 'url-shortener',
  name: 'URL Shortener',
  description:
    'Shorten long URLs with custom slugs, QR codes, click tracking, and shareable state.',
  version: '1.0.0',
  exportFormats: ['png', 'jpeg', 'webp', 'pdf'],
  features: {
    export: true,
    autoSave: true,
    undoRedo: true,
    sidebar: true,
    statusBar: true,
    darkMode: true,
  },
  theme: {
    accent: '#10b981',
    accentHover: '#059669',
    accentSubtle: 'rgba(16, 185, 129, 0.08)',
    brand: 'URL Shortener',
    icon: '🔗',
  },
};

export default toolConfig;
