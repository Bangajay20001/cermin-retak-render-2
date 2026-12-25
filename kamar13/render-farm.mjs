// Farm render: node render-farm.mjs <start> <end> <outdir>  (1080x1920@60, scene-master.html di folder ini)
import http from 'http'; import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright-core';
const here = path.dirname(fileURLToPath(import.meta.url));
const timing = fs.readFileSync(path.join(here, 'timing.json'), 'utf8');
const srv = http.createServer((q, s) => {
  const p = path.join(here, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));
const exe = process.env.CHROME_PATH || undefined;
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=egl', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.addInitScript(`window.TIMING = ${timing};`);
await pg.goto(`http://localhost:${srv.address().port}/scene-master.html`);
await pg.waitForFunction(() => window.ready, null, { timeout: 120000 });
const a = +process.argv[2], z = +process.argv[3], out = process.argv[4] || 'frames';
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(); let done = 0;
for (let f = a; f <= z; f++) {
  const d = await pg.evaluate(t => window.captureFrame(t, 0.90), f / 60);
  fs.writeFileSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
  if (++done % 100 === 0) console.log(f, done, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
console.log('done', done, ((Date.now() - t0) / 1000).toFixed(1) + 's');
await b.close(); srv.close();
