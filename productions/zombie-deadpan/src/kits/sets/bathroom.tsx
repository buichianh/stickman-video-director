// PHÒNG TẮM ban đêm: tường gạch z=1.6, gương (portal "mirror", lật ngang), bồn rửa, bóng đèn trần chập chờn.
import React from "react";
import { Item, board, poly, proj, W, H } from "../../engine/projection";
import { SetFn } from "./types";
import { INK, ink } from "./paint";

export const MIRROR_Z = 1.6;
const BZ = MIRROR_Z, XW = 1.6, HT = 2.6;

export const bathroom: SetFn = (c, st) => {
  const items: Item[] = [];
  const push = (it: Item | null) => it && items.push(it);
  const p = (x: number, y: number, z: number) => proj(c, x, y, z);
  const wall = (x0: number, y0: number, x1: number, y1: number, z = BZ) => poly(c, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);
  const tiles = (z: number, tone: string) => <g>
    {Array.from({ length: 14 }).map((_, i) => { const x = -XW + i * 0.25; const a = p(x, 0, z), b = p(x, HT, z); return <line key={`v${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone} strokeWidth={2} />; })}
    {Array.from({ length: 11 }).map((_, i) => { const y = i * 0.25; const a = p(-XW, y, z), b = p(XW, y, z); return <line key={`h${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={tone} strokeWidth={2} />; })}
  </g>;
  const back = (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#1f2226" />
      <polygon points={poly(c, [[-XW, 0, -2], [-XW, 0, BZ], [-XW, HT, BZ], [-XW, HT, -2]])} fill="#8fa6a0" />
      <polygon points={poly(c, [[XW, 0, -2], [XW, 0, BZ], [XW, HT, BZ], [XW, HT, -2]])} fill="#8fa6a0" />
      <polygon points={wall(-XW, 0, XW, HT)} fill="#a9c0b8" />
      {tiles(BZ, "#8aa29a")}
      <polygon points={wall(-XW, 0, XW, HT)} fill="url(#wallShadeV)" />
      <polygon points={poly(c, [[-XW, 0, c.z + 0.3], [XW, 0, c.z + 0.3], [XW, 0, BZ], [-XW, 0, BZ]])} fill="#cfc8b8" />
      {/* khung gương */}
      <polygon points={wall(-0.58, 1.08, 0.58, 2.02, BZ - 0.004)} fill="#5e5348" stroke={INK} strokeWidth={4} />
    </g>
  );
  // Thế giới trong gương: phòng phản chiếu (tường sau ảo ở z = BZ + (BZ - camZ) xa hơn)
  const mbg = <g>
    <rect x={0} y={0} width={W} height={H} fill="#5f6f6b" />
    <polygon points={poly(c, [[-XW, 0, BZ + 2.6], [XW, 0, BZ + 2.6], [XW, HT, BZ + 2.6], [-XW, HT, BZ + 2.6]])} fill="#7f948c" />
    <rect x={0} y={0} width={W} height={H} fill="url(#mirrorSheen)" />
  </g>;
  const portals = { mirror: { clip: wall(-0.54, 1.12, 0.54, 1.98, BZ), bg: mbg, flip: true, z: BZ } };
  // vệt bóng gương (vẽ đè lên nhân vật trong gương)
  push({ z: BZ - 0.003, el: <g key="sheen"><polygon points={poly(c, [[-0.4, 1.98, BZ - 0.003], [-0.22, 1.98, BZ - 0.003], [-0.5, 1.12, BZ - 0.003], [-0.54, 1.12, BZ - 0.003], [-0.54, 1.3, BZ - 0.003]])} fill="#ffffff" opacity={0.12} /></g> });
  // bồn rửa
  push(board(c, 0, 0, BZ - 0.28, <g>
    <rect x={-70} y={-86} width={140} height={86} fill="#e9e4d8" {...ink(4)} />
    <rect x={-76} y={-92} width={152} height={12} fill="#f5f2ea" {...ink(3.5)} />
    <path d="M-4 -92 L-4 -112 Q-4 -120 10 -120 L22 -120" fill="none" {...ink(5)} />
    <g transform="translate(-50 -92)"><rect x={-10} y={-26} width={20} height={26} fill="#77a6b6" {...ink(2.5)} /><path d="M-2 -26 l-4 -18 M3 -26 l6 -16" {...ink(2.5)} /></g>
  </g>));
  // bóng đèn trần
  const bulb = p(0, 2.3, BZ - 0.3);
  push(board(c, 0, 2.6, BZ - 0.3, <g><line x1={0} y1={0} x2={0} y2={20} {...ink(2)} /><circle cx={0} cy={28} r={9} fill={st.flicker > 0.5 ? "#fff6cf" : "#8d8670"} {...ink(2)} /></g>));
  const holes = [{ x: bulb.x, y: bulb.y + 80, r: (1100 / Math.max(0.5, BZ - 0.3 - c.z)) * (0.55 + 0.45 * st.flicker) }];
  const lightShapes = <circle cx={bulb.x} cy={bulb.y} r={400 / Math.max(0.5, BZ - c.z)} fill="url(#lampGlow)" opacity={0.6 * st.flicker} />;
  return { back, items, portals, holes, lightShapes };
};
