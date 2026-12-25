import type { Quality, TimeOfDay } from '@/core/contracts';
import { App } from '@/app';
import { SCENES, type SceneParams } from '@/scenes';

declare global {
  interface Window { __game?: App; __ready?: boolean; __error?: string }
}

const query = new URLSearchParams(location.search);
const params: SceneParams = {
  get: (n) => query.get(n),
  num: (n, f) => { const v = query.get(n); return v === null || v === '' ? f : Number(v); },
};

async function boot(): Promise<void> {
  const app = new App(document.getElementById('view') as HTMLCanvasElement, { forceWebGL: query.has('webgl') });
  window.__game = app;
  await app.init((query.get('tod') as TimeOfDay) ?? 'night', (query.get('q') as Quality) ?? 'high');
  const name = query.get('scene') ?? 'pipeline';
  const load = SCENES[name];
  if (!load) throw new Error(`Unknown scene "${name}"`);
  await (await load()).default(app, params);
  // ?manual leaves the clock to the test harness, which calls __game.tick().
  if (!query.has('manual')) app.start();
  window.__ready = true;
}

boot().catch((e: unknown) => {
  window.__error = e instanceof Error ? (e.stack ?? e.message) : String(e);
  console.error(e);
});
