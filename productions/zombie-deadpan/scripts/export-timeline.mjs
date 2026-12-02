// Xuất mốc thời gian âm thanh (sfx + nhạc theo shot) từ shots.ts → out/timeline.json
import { build } from "esbuild";
import fs from "node:fs";
await build({ entryPoints: ["src/films/day41/shots.ts"], bundle: true, format: "esm", platform: "node", outfile: "out/shots.mjs", logLevel: "error" });
const { SHOTS } = await import(new URL("../out/shots.mjs", import.meta.url));
let t = 0; const shots = [];
for (const s of SHOTS) { shots.push({ id: s.id, start: t / 30, dur: s.frames / 30, music: s.music ?? "none", sfx: (s.sfx ?? []).map(([f, n, v]) => [t / 30 + f / 30, n, v ?? 1]) }); t += s.frames; }
fs.writeFileSync("out/timeline.json", JSON.stringify({ total: t / 30, shots }, null, 1));
console.log("total", t / 30, "s");
