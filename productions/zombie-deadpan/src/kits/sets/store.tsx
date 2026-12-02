// SIÊU THỊ "SAVE-MART" hậu tận thế: tường sau z=8, kệ gần trống, quầy thu ngân, cửa kính (portal "door", mặt phẳng z=8).
import React from "react";
import { Item, board, poly, proj, W, H } from "../../engine/projection";
import { SetFn } from "./types";
import { INK, ink } from "./paint";
import { rnd } from "../../engine/tracks";

const BZ = 8, XW = 5.5, HT = 3.2;

const Shelf: React.FC<{ seed: number; sign: string }> = ({ seed, sign }) => (
  <g>
    <rect x={-100} y={-200} width={200} height={200} fill="#c9c2b2" {...ink(5)} />
    {[0, 1, 2, 3].map((k) => <g key={k}>
      <rect x={-96} y={-196 + k * 48} width={192} height={44} fill="#a8a192" />
      <rect x={-100} y={-156 + k * 48} width={200} height={8} fill="#e6e0d2" {...ink(3)} />
      {Array.from({ length: 5 }).map((_, i) => rnd(seed * 11 + k * 5 + i) > 0.78
        ? <rect key={i} x={-88 + i * 36} y={-188 + k * 48} width={22} height={30} rx={3} fill={["#c9504a", "#e0b44c", "#5d8fb0", "#7aa36a"][(i + k) % 4]} {...ink(2.5)} />
        : null)}
    </g>)}
    <rect x={-70} y={-245} width={140} height={34} fill="#f3eddc" {...ink(3.5)} />
    <text x={0} y={-221} fontSize={15} textAnchor="middle" fontFamily="Archivo Black" fill="#8a3d2c">{sign}</text>
  </g>
);

export const store: SetFn = (c, st) => {
  const items: Item[] = [];
  const push = (it: Item | null) => it && items.push(it);
  const p = (x: number, y: number, z: number) => proj(c, x, y, z);
  const wall = (x0: number, y0: number, x1: number, y1: number, z = BZ) => poly(c, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
  const fl = st.flicker;
  const back = (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#2a2a2c" />
      <polygon points={poly(c, [[-XW, HT, -4], [XW, HT, -4], [XW, HT, BZ], [-XW, HT, BZ]])} fill="#d7d9cf" />
      <polygon points={poly(c, [[-XW, 0, -4], [-XW, 0, BZ], [-XW, HT, BZ], [-XW, HT, -4]])} fill="#bfc4b5" />
      <polygon points={poly(c, [[XW, 0, -4], [XW, 0, BZ], [XW, HT, BZ], [XW, HT, -4]])} fill="#bfc4b5" />
      <polygon points={wall(-XW, 0, XW, HT)} fill="#cfd3c3" />
      <polygon points={wall(-XW, 1.0, XW, 1.18, BZ - 0.01)} fill="#5b8a6a" />
      <polygon points={wall(-XW, 0, XW, HT)} fill="url(#wallShadeV)" />
      <polygon points={poly(c, [[-XW, 0, c.z + 0.3], [XW, 0, c.z + 0.3], [XW, 0, BZ], [-XW, 0, BZ]])} fill="#d9d4c4" />
      {Array.from({ length: 23 }).map((_, i) => { const x = -XW + i * 0.5; const a = p(x, 0, Math.max(c.z + 0.3, -4)), b = p(x, 0, BZ); return <line key={`a${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b6b09f" strokeWidth={1.5} />; })}
      {Array.from({ length: 24 }).map((_, i) => { const z = -4 + i * 0.5; if (z < c.z + 0.3) return null; const a = p(-XW, 0, z), b = p(XW, 0, z); return <line key={`b${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b6b09f" strokeWidth={1.5} />; })}
      <polygon points={poly(c, [[-XW, 0, c.z + 0.3], [XW, 0, c.z + 0.3], [XW, 0, BZ], [-XW, 0, BZ]])} fill="url(#floorShade)" />
      {/* đèn tuýp trần — chập chờn */}
      {[-2.5, 0, 2.5].map((x, i) => [1.5, 4.5, 7].map((z, j) => <polygon key={`${i}${j}`} points={poly(c, [[x - 0.7, HT - 0.01, z], [x + 0.7, HT - 0.01, z], [x + 0.7, HT - 0.01, z + 0.18], [x - 0.7, HT - 0.01, z + 0.18]])} fill={i === 2 && j === 1 ? (fl > 0.5 ? "#f4fbe9" : "#8e938a") : "#f4fbe9"} stroke={INK} strokeWidth={1.5} />))}
      {/* khung cửa kính */}
      <polygon points={wall(3.4, 0, 4.9, 2.3, BZ - 0.005)} fill="none" stroke="#5a5d60" strokeWidth={Math.max(2, 70 / (BZ - c.z))} />
      <polygon points={wall(-4.8, 2.35, -1.2, 2.85, BZ - 0.01)} fill="#b3412f" stroke={INK} strokeWidth={2} />
    </g>
  );
  const outside = <g>
    <rect x={0} y={0} width={W} height={H} fill="#e8e2cf" />
    <rect x={0} y={p(0, 0, BZ + 8).y} width={W} height={H} fill="#9a9070" />
    <rect x={0} y={0} width={W} height={H} fill="#fff8e0" opacity={0.3} />
  </g>;
  const portals = { door: { clip: wall(3.45, 0, 4.85, 2.28, BZ), bg: outside, z: BZ } };
  push(board(c, -3.1, 2.62, BZ - 0.02, <text x={0} y={0} fontSize={38} textAnchor="middle" fontFamily="Archivo Black" fill="#f3eddc">SAVE-MART · WE ARE OPEN (?)</text>));
  push(board(c, -3.0, 0, BZ - 0.5, <Shelf seed={1} sign="SOUP: GONE" />));
  push(board(c, -0.6, 0, BZ - 0.5, <Shelf seed={2} sign="TP: LOL" />));
  push(board(c, 1.8, 0, BZ - 0.5, <Shelf seed={3} sign="SNACKS (1)" />));
  push(board(c, -4.4, 0, 5.2, <Shelf seed={4} sign="BATTERIES?" />));
  // kính cửa: phản chiếu mờ trước người ngoài cửa
  push({ z: BZ - 0.01, el: <polygon key="gl" points={wall(3.45, 0, 4.85, 2.28, BZ - 0.01)} fill="#dff0f2" opacity={0.18} stroke={INK} strokeWidth={2} /> });
  push(board(c, 4.15, 1.45, BZ - 0.02, <g><rect x={-30} y={-14} width={60} height={28} fill="#f3eddc" {...ink(2.5)} /><text x={0} y={6} fontSize={13} textAnchor="middle" fontFamily="Archivo Black" fill="#3f6d4e">OPEN</text></g>));
  // quầy thu ngân
  push(board(c, -0.9, 0, 3.3, <g>
    <rect x={-120} y={-100} width={240} height={100} fill="#6d8c74" {...ink(5)} />
    <rect x={-126} y={-108} width={252} height={14} fill="#e2ddd0" {...ink(4)} />
    <rect x={-120} y={-60} width={240} height={10} fill="#4f6b56" />
    <g transform="translate(70 -108)"><path d="M-34 0 L-30 -46 L30 -46 L34 0Z" fill="#45474c" {...ink(4)} /><rect x={-22} y={-40} width={44} height={20} fill="#9fd0a8" {...ink(2.5)} /><text x={0} y={-25} fontSize={11} textAnchor="middle" fontFamily="Archivo Black" fill={INK}>$0.99</text></g>
    <g transform="translate(-60 -108)"><rect x={-26} y={-34} width={52} height={34} fill="#e8d9b8" {...ink(3)} /><text x={0} y={-12} fontSize={9} textAnchor="middle" fontFamily="Archivo Black" fill={INK}>TIP JAR</text></g>
  </g>));
  const holes = [-2.5, 0, 2.5].flatMap((x) => [2, 5].map((z) => { const q = p(x, HT, z); return { x: q.x, y: q.y + 200, r: 900 / Math.max(0.5, z - c.z) }; }));
  return { back, items, portals, holes, lightShapes: null };
};
