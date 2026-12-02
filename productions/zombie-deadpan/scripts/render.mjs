// Render toàn phim (không tiếng) → out/video-silent.mp4
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const BROWSER = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const id = process.argv[2] ?? "DayFortyOne";
const out = process.argv[3] ?? "out/video-silent.mp4";
const composition = await selectComposition({ serveUrl, id, browserExecutable: BROWSER });
let last = 0;
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, browserExecutable: BROWSER, concurrency: 4, crf: 18, muted: true,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p >= last + 5) { last = p; console.log(`${p}%`); } } });
console.log("done", out);
