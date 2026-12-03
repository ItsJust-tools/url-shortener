import { DEFAULT_STATE, type ToolState } from './types';

export { DEFAULT_STATE };
export function isState(value: unknown): value is ToolState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<ToolState>;
  return typeof v.input === 'string' && DEFAULT_STATE !== undefined;
}
