// Render the scene frame by frame in headless Chromium, then encode an MP4.
//   node render.mjs                 -> out/street.mp4 (1280x720, 30 fps)
//   node render.mjs --film zombie   -> out/zombie.mp4, narration muxed in if audio/ has it
//   node render.mjs --fps 24 --w 1920 --h 1080 --still 3.5   (single PNG at t=3.5s)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const FPS = Number(arg('fps', 30));
const W = Number(arg('w', 1280));
const H = Number(arg('h', 720));
const STILL = arg('still', null);
const FILM = arg('film', 'street');
const OUT = path.join(ROOT, 'out');
const FRAMES = path.join(OUT, 'frames');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()));
page.on('pageerror', (e) => console.error('[page]', e.message));
await page.goto(`http://localhost:${port}/index.html?render&film=${FILM}&w=${W}&h=${H}`);
await page.waitForFunction(() => window.ready);
await page.evaluate(() => window.ready);

fs.mkdirSync(FRAMES, { recursive: true });
const grab = async (t) => {
  const url = await page.evaluate((t) => { window.renderAt(t); return document.querySelector('canvas').toDataURL('image/png'); }, t);
  return Buffer.from(url.split(',')[1], 'base64');
};

if (STILL !== null) {
  const file = path.join(OUT, `${FILM}_${STILL}.png`);
  fs.writeFileSync(file, await grab(Number(STILL)));
  console.log('wrote', path.relative(ROOT, file));
} else {
  for (const f of fs.readdirSync(FRAMES)) fs.unlinkSync(path.join(FRAMES, f));
  const duration = await page.evaluate(() => window.DURATION);
  const total = Math.round(duration * FPS);
  for (let i = 0; i < total; i++) {
    fs.writeFileSync(path.join(FRAMES, `f_${String(i).padStart(4, '0')}.png`), await grab(i / FPS));
    if (i % 30 === 0) console.log(`frame ${i}/${total}`);
  }
  const mp4 = path.join(OUT, `${FILM}.mp4`);
  const audio = await page.evaluate(() => window.AUDIO);
  const audioFile = audio && path.join(ROOT, audio);
  const audioArgs = audioFile && fs.existsSync(audioFile) ? ['-i', audioFile, '-c:a', 'aac', '-b:a', '192k'] : [];
  if (audio && !audioArgs.length) console.warn(`no ${audio} yet: video is silent`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(FRAMES, 'f_%04d.png'),
    ...audioArgs, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4], { stdio: 'inherit' });
  console.log('wrote', path.relative(ROOT, mp4));
}
await browser.close();
server.close();
