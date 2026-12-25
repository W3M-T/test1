#!/usr/bin/env node
/**
 * Headless screenshots on a software GPU.
 *   node tools/shot.mjs out.png "scene=city&x=0&z=0" [--size 1280x720] [--frames 6] [--dt 0.0167] [--webgpu] [--eval "js"]
 * Several "out.png query" pairs may be given: they run one after another in one browser.
 * Uses the dev server on $PORT (default 5173) and starts one when none is running.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve('playwright', { paths: ['/opt/node22/lib/node_modules', process.cwd()] }));

const args = process.argv.slice(2);
const opt = { size: '1280x720', frames: '6', dt: '0.0167', timeout: '100', eval: '' };
const pos = []; let webgl = true; // WebGL2 compiles about twice as fast on the software GPU
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--webgpu') webgl = false;
  else if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i];
  else pos.push(args[i]);
}
const [w, h] = opt.size.split('x').map(Number);
const port = process.env.PORT ?? '5173';
const base = `http://localhost:${port}/`;
const up = () => fetch(base, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);
let server;
if (!(await up())) {
  server = spawn('npx', ['vite', '--port', port, '--strictPort'], { stdio: 'ignore', detached: true, env: { ...process.env, BR_NO_HMR: '1' } });
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 250));
}
const browser = await chromium.launch({ args: webgl
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  // Without both swiftshader switches the GPU process dies on the first canvas present.
  : ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--ignore-gpu-blocklist'] });
let failed = false;
try {
  for (let i = 0; i < pos.length; i += 2) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const seen = new Set();
    const log = (s) => { s = s.slice(0, 600); if (!seen.has(s) && seen.size < 25) { seen.add(s); console.log('  ' + s); } };
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|powerPreference/.test(m.text())) log(`[${m.type()}] ${m.text()}`); });
    page.on('pageerror', (e) => log(`[pageerror] ${e.message}`));
    const t0 = Date.now();
    await page.goto(`${base}?manual&${webgl ? 'webgl&' : ''}${pos[i + 1] ?? ''}`);
    await page.waitForFunction('window.__ready||window.__error', null, { timeout: opt.timeout * 1000 });
    const err = await page.evaluate('window.__error');
    if (err) { console.log('BOOT FAILED', err); failed = true; await page.close(); continue; }
    const t1 = Date.now();
    const stats = await page.evaluate(async ({ frames, dt, code }) => {
      const g = window.__game; const ms = [];
      for (let f = 0; f < frames; f++) { const t = performance.now(); g.tick(dt); await g.renderer.gpu.backend.device?.queue?.onSubmittedWorkDone?.(); ms.push(Math.round(performance.now() - t)); await new Promise((r) => setTimeout(r)); }
      const extra = code ? await (0, eval)(code) : undefined;
      const i = g.renderer.gpu.info;
      return { drawCalls: i.render.drawCalls, triangles: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries, lastFrameMs: ms.at(-1), firstFrameMs: ms[0], extra };
    }, { frames: +opt.frames, dt: +opt.dt, code: opt.eval });
    mkdirSync(path.dirname(path.resolve(pos[i])), { recursive: true });
    await page.screenshot({ path: pos[i], timeout: 60000 });
    console.log(pos[i], `load ${t1 - t0}ms, total ${Date.now() - t0}ms`, JSON.stringify(stats));
    await page.close();
  }
} catch (e) { console.log('FAILED', e.message); failed = true; }
await browser.close();
if (server) try { process.kill(-server.pid); } catch {}
process.exit(failed ? 1 : 0);
