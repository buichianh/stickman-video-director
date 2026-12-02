// Render ảnh tĩnh để soát khung hình: node scripts/stills.mjs s01:0,120 s04:100 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const BROWSER = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const scale = Number(process.env.SCALE ?? 0.5);
for (const arg of process.argv.slice(2)) {
  const [id, frames] = arg.split(":");
  const comp = await selectComposition({ serveUrl, id: `shot-${id}`, browserExecutable: BROWSER });
  for (const fr of frames.split(",").map(Number)) {
    await renderStill({ composition: comp, serveUrl, frame: fr, output: `out/stills/${id}_${String(fr).padStart(3, "0")}.png`, scale, browserExecutable: BROWSER });
    console.log("ok", id, fr);
  }
}
