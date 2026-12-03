/* eslint-disable @typescript-eslint/no-unused-vars */
export { default as toolConfig } from './tool.config';
export { templateBaseVersion } from './template-metadata';
export { templateMetadata, getPublicSiteUrl } from './template-metadata';
export {
  urlShortenerTool,
  serializeState,
  deserializeState,
  withHistory,
  roundTrips,
  createShortLink,
  recordClick,
  deleteLink,
} from './tool-definition';
export {
  validateUrl,
  isValidSlug,
  generateRandomSlug,
  findLinkBySlug,
  slugTaken,
  buildShortUrl,
  DEFAULT_STATE,
  MAX_LINKS,
} from './types';
export type { Link, ToolState, HistoryEntry } from './types';
export { Canvas } from './components/Canvas';
export { Sidebar } from './components/Sidebar';
export { Toolbar } from './components/Toolbar';
