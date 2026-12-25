import type { App } from '@/app';

export interface SceneParams { get(name: string): string | null; num(name: string, fallback: number): number }
export type SceneFactory = (app: App, params: SceneParams) => Promise<void>;

/** Test scenes load on demand: ?scene=<name>. Add yours here. */
export const SCENES: Record<string, () => Promise<{ default: SceneFactory }>> = {
  pipeline: () => import('./pipeline'),
};
