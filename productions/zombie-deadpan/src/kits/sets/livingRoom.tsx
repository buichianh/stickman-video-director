// PHÒNG KHÁCH CỦA DALE: tường sau z=6, rộng x ±4.5, cao 2.7m.
// Cửa sổ đóng ván (portal "window"), cửa chính xoay 3D thật (portal "door"), tủ bếp mở được, tivi rè.
import React from "react";
import { Cam, Item, board, poly, proj, W, H } from "../../engine/projection";
import { SetFn } from "./types";
import { INK, ink, Planks } from "./paint";
import { rnd } from "../../engine/tracks";

const BZ = 6, XW = 4.5, HT = 2.7;

export const livingRoom: SetFn = (c, st) => {
  const items: Item[] = [];
  const push = (it: Item | null) => it && items.push(it);
  const f = st.f;
  const p = (x: number, y: number, z: number) => proj(c, x, y, z);
  const wallPts = (x0: number, y0: number, x1: number, y1: number, z = BZ) => poly(c, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]);

  // ---- vỏ phòng ----
  const back = (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#2b2428" />
      <polygon points={poly(c, [[-XW, HT, -4], [XW, HT, -4], [XW, HT, BZ], [-XW, HT, BZ]])} fill="#cbb995" />
      <polygon points={poly(c, [[-XW, 0, -4], [-XW, 0, BZ], [-XW, HT, BZ], [-XW, HT, -4]])} fill="#bda57e" />
      <polygon points={poly(c, [[XW, 0, -4], [XW, 0, BZ], [XW, HT, BZ], [XW, HT, -4]])} fill="#bda57e" />
      <polygon points={wallPts(-XW, 0, XW, HT)} fill="#d8c49c" />
      {Array.from({ length: 19 }).map((_, i) => { const x = -XW + i * 0.5; const a = p(x, 0, BZ), b = p(x, HT, BZ); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#b9a37a" strokeWidth={Math.max(1, 14 / (BZ - c.z))} opacity={0.55} />; })}
      <polygon points={wallPts(-XW, 0, XW, HT)} fill="url(#wallShadeV)" />
      {/* chân tường */}
      <polygon points={wallPts(-XW, 0, XW, 0.12, BZ - 0.01)} fill="#7c5e45" stroke={INK} strokeWidth={1.5} />
      {/* sàn gỗ */}
      <polygon points={poly(c, [[-XW, 0, c.z + 0.3], [XW, 0, c.z + 0.3], [XW, 0, BZ], [-XW, 0, BZ]])} fill="#8b6a4e" />
      {Array.from({ length: 16 }).map((_, i) => { const x = -XW + i * 0.6; const a = p(x, 0, Math.max(c.z + 0.3, -4)), b = p(x, 0, BZ); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#6f513a" strokeWidth={2} />; })}
      <polygon points={poly(c, [[-XW, 0, c.z + 0.3], [XW, 0, c.z + 0.3], [XW, 0, BZ], [-XW, 0, BZ]])} fill="url(#floorShade)" />
      {/* góc phòng */}
      {[-XW, XW].map((x) => { const a = p(x, 0, BZ), b = p(x, HT, BZ); return <line key={x} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={3} opacity={0.5} />; })}
      {/* thảm */}
      <polygon points={poly(c, [[-1.6, 0.003, 2.6], [2.6, 0.003, 2.6], [2.6, 0.003, 4.9], [-1.6, 0.003, 4.9]])} fill="#9b4f45" stroke={INK} strokeWidth={2} />
      <polygon points={poly(c, [[-1.3, 0.004, 2.85], [2.3, 0.004, 2.85], [2.3, 0.004, 4.65], [-1.3, 0.004, 4.65]])} fill="none" stroke="#d9b56c" strokeWidth={3} />
      {/* khung cửa sổ (nền ngoài vẽ trong portal) */}
      <polygon points={wallPts(-2.35, 0.95, -0.65, 2.1, BZ - 0.005)} fill="none" stroke={INK} strokeWidth={Math.max(2, 50 / (BZ - c.z))} />
      {/* khung cửa ra vào */}
      <polygon points={wallPts(2.55, 0, 3.6, 2.12, BZ - 0.005)} fill="none" stroke="#6b4c37" strokeWidth={Math.max(2, 70 / (BZ - c.z))} />
    </g>
  );

  // ---- portal: cửa sổ & cửa chính ----
  const outside = (night: boolean, z0: number) => {
    const gy = p(0, 0, z0 + 10).y;
    return <g>
      <rect x={0} y={0} width={W} height={H} fill={night ? "#1e2740" : "#b9c2c4"} />
      {night && <circle cx={p(-1.4, 4.6, BZ + 30).x} cy={p(-1.4, 4.6, BZ + 30).y} r={30} fill="#eae6cf" />}
      <rect x={0} y={gy} width={W} height={H} fill={night ? "#1b2030" : "#8c9468"} />
      <polygon points={poly(c, [[-30, 0, BZ + 9], [30, 0, BZ + 9], [30, 3.2, BZ + 9], [-30, 3.2, BZ + 9]])} fill={night ? "#262c3d" : "#a9a08c"} />
    </g>;
  };
  const portals: Record<string, { clip: string; bg?: React.ReactNode; z?: number }> = {
    window: { clip: wallPts(-2.3, 1.0, -0.7, 2.05, BZ), bg: outside(st.night, BZ), z: BZ },
    door: { z: BZ, clip: wallPts(2.6, 0, 3.55, 2.1, BZ), bg: <g>{outside(st.night, BZ)}<rect x={0} y={0} width={W} height={H} fill="#fff6dc" opacity={0.35 * st.door} /></g> },
  };

  // ván đóng cửa sổ (trước người xác sống bên ngoài)
  push({ z: BZ - 0.02, el: <g key="pl">{[1.22, 1.5, 1.8].map((y, i) => <polygon key={i} points={poly(c, [[-2.45, y - 0.09 + i * 0.02, BZ - 0.02], [-0.55, y - 0.04, BZ - 0.02], [-0.55, y + 0.08, BZ - 0.02], [-2.45, y + 0.05 + i * 0.02, BZ - 0.02]])} fill={["#a77b52", "#b48a5e", "#9d734d"][i]} stroke={INK} strokeWidth={Math.max(1.5, 22 / (BZ - c.z))} strokeLinejoin="round" />)}</g> });

  // cánh cửa chính: xoay quanh bản lề phải (x=3.55), mở vào trong phòng (về phía camera)
  {
    const a = (st.door * 100 * Math.PI) / 180, w = 0.95, hx = 3.55;
    const fx = hx - Math.cos(a) * w, fz = BZ - Math.sin(a) * w;
    push({ z: BZ - Math.sin(a) * w * 0.5 - 0.01, el: <g key="door">
      <polygon points={poly(c, [[fx, 0, fz], [hx, 0, BZ], [hx, 2.1, BZ], [fx, 2.1, fz]])} fill="#7a5038" stroke={INK} strokeWidth={Math.max(2, 26 / (BZ - c.z))} strokeLinejoin="round" />
      {(() => { const k = p(fx + (hx - fx) * 0.12, 1.0, fz + (BZ - fz) * 0.12); return <circle cx={k.x} cy={k.y} r={Math.max(2, 40 / (BZ - c.z))} fill="#d9b56c" stroke={INK} strokeWidth={2} />; })()}
      {/* xích cửa & ổ khoá — Dale cẩn thận */}
      {[0.9, 1.15, 1.4].map((y) => { const k = p(fx + (hx - fx) * 0.08, y, fz + (BZ - fz) * 0.08); return <rect key={y} x={k.x - 6} y={k.y - 4} width={12} height={8} fill="#c7c2b8" stroke={INK} strokeWidth={1.5} />; })}
    </g> });
  }

  // lịch "DAY 41" & tranh treo lệch
  push(board(c, 0.25, 1.95, BZ - 0.01, <g>
    <rect x={-34} y={-10} width={68} height={70} fill="#f3ecdb" {...ink(3)} />
    <rect x={-34} y={-10} width={68} height={16} fill="#b3412f" {...ink(3)} />
    <text x={0} y={30} fontSize={17} textAnchor="middle" fontFamily="Archivo Black" fill={INK}>DAY</text>
    <text x={0} y={52} fontSize={20} textAnchor="middle" fontFamily="Archivo Black" fill={INK}>41</text>
  </g>));
  push(board(c, 1.35, 1.95, BZ - 0.01, <g transform="rotate(-7)"><rect x={-55} y={-4} width={110} height={44} fill="#e9dcc0" {...ink(4)} /><text x={0} y={25} fontSize={12} textAnchor="middle" fontFamily="Archivo Black" fill="#6a4c3b">LIVE LAUGH LOVE</text></g>));
  // tally marks
  push(board(c, 0.25, 1.15, BZ - 0.01, <g>{Array.from({ length: 8 }).map((_, i) => <g key={i} transform={`translate(${(i % 4) * 28 - 42} ${Math.floor(i / 4) * 30})`}>
    {[0, 6, 12, 18].map((x) => <line key={x} x1={x - 10} y1={-12} x2={x - 10} y2={12} stroke={INK} strokeWidth={2.5} />)}<line x1={-14} y1={8} x2={12} y2={-8} stroke={INK} strokeWidth={2.5} /></g>)}</g>));

  // tủ bếp treo tường (góc trái) — cánh mở bằng co giãn ngang
  push(board(c, -3.6, 1.25, BZ - 0.02, <g>
    <rect x={-50} y={-80} width={100} height={80} fill="#5c4637" {...ink(4)} />
    <rect x={-44} y={-74} width={88} height={68} fill="#3a2d26" />
    <line x1={-44} y1={-40} x2={44} y2={-40} stroke="#7c6250" strokeWidth={4} />
    {st.cupboard < 1.5 && <g transform="translate(-8 -42) scale(0.6)"><rect x={-15} y={-22} width={30} height={40} rx={4} fill="#c9a24a" {...ink(4.5)} /><rect x={-15} y={-10} width={30} height={16} fill="#e8dcc0" /><text x={0} y={2} fontSize={7} textAnchor="middle" fill="#8a3d2c" fontFamily="Archivo Black">BEANS</text></g>}
    <g transform={`translate(-50 0) scale(${Math.max(0.02, Math.cos((Math.min(1, st.cupboard) * 115 * Math.PI) / 180))} 1)`}>
      <rect x={0} y={-80} width={100} height={80} fill="#8a6a50" {...ink(4)} />
      <rect x={12} y={-68} width={76} height={56} fill="none" {...ink(2.5)} />
      <circle cx={84} cy={-40} r={4} fill="#d9b56c" {...ink(1.5)} />
    </g>
    {/* bàn bếp phía dưới */}
  </g>));
  push(board(c, -3.6, 0, BZ - 0.3, <g><rect x={-70} y={-92} width={140} height={92} fill="#9a7a5d" {...ink(5)} /><rect x={-74} y={-98} width={148} height={10} fill="#d7cbb3" {...ink(4)} /><rect x={-60} y={-80} width={55} height={70} fill="none" {...ink(2.5)} /><rect x={5} y={-80} width={55} height={70} fill="none" {...ink(2.5)} /></g>));

  // sofa
  push(board(c, 0.7, 0, 4.95, <g>
    <path d="M-120 -95 Q-120 -110 -100 -110 L100 -110 Q120 -110 120 -95 L120 -45 L-120 -45 Z" fill="#6f7f5e" {...ink(5)} />
    <rect x={-120} y={-52} width={240} height={40} rx={8} fill="#7d8e69" {...ink(5)} />
    {[-1, 1].map((s) => <rect key={s} x={s > 0 ? 100 : -134} y={-78} width={34} height={70} rx={12} fill="#66764f" {...ink(5)} />)}
    <line x1={0} y1={-108} x2={0} y2={-52} {...ink(3)} />
    <rect x={-120} y={-14} width={240} height={14} fill="#4e5a3e" {...ink(4)} />
    <path d="M60 -95 q20 -10 40 0 l-4 30 l-34 2 z" fill="#c6ad7c" {...ink(3)} />
  </g>));
  // đèn cây
  push(board(c, 2.35, 0, 5.4, <g>
    <rect x={-4} y={-150} width={8} height={150} fill="#3c3a3e" {...ink(3)} />
    <ellipse cx={0} cy={-2} rx={22} ry={6} fill="#3c3a3e" {...ink(3)} />
    <path d="M-28 -150 L28 -150 L18 -190 L-18 -190 Z" fill={st.lamp > 0.5 ? "#f6dc9c" : "#cdbb92"} {...ink(3.5)} />
  </g>));
  // tivi (nhìn từ góc chéo), màn hình nhiễu
  {
    const noise: React.ReactNode[] = [];
    if (st.tv > 0.02) for (let i = 0; i < 26; i++) {
      const r = rnd(i * 13 + Math.floor(f / 2) * 7.1);
      noise.push(<rect key={i} x={-46 + rnd(i + f * 0.31) * 80} y={-112 + r * 60} width={6 + rnd(i * 3 + f) * 20} height={2.5} fill="#e9f1f3" opacity={0.5 * st.tv} />);
    }
    push(board(c, -2.9, 0, 3.7, <g>
      <rect x={-60} y={-62} width={120} height={62} fill="#5a4636" {...ink(4)} />
      <path d="M-56 -125 L50 -120 L54 -64 L-56 -62 Z" fill="#2f2c30" {...ink(4)} />
      <path d="M-50 -118 L44 -114 L47 -70 L-50 -68 Z" fill={st.tv > 0.02 ? "#a9c6cc" : "#262a2c"} {...ink(2.5)} />
      {noise}
      <path d="M-20 -125 L-36 -160 M6 -124 L20 -158" {...ink(2.5)} />
    </g>));
  }
  // cây chết
  push(board(c, -1.0, 0, 5.6, <g><path d="M-22 0 L-26 -48 L26 -48 L22 0Z" fill="#a0603e" {...ink(3.5)} /><path d="M0 -48 Q-6 -80 -30 -96 M0 -60 Q14 -90 6 -110" {...ink(3)} fill="none" /><path d="M-30 -96 l-8 6 M6 -110 l6 8" {...ink(2.5)} /></g>));

  // ---- ánh sáng ----
  const holes = [] as { x: number; y: number; r: number }[];
  const tvp = p(-2.9, 0.95, 3.7), lp = p(2.35, 1.7, 5.4);
  if (st.tv > 0.02) holes.push({ x: tvp.x, y: tvp.y, r: (900 / (3.7 - c.z)) * st.tv });
  if (st.lamp > 0.02) holes.push({ x: lp.x, y: lp.y, r: (700 / (5.4 - c.z)) * st.lamp });
  if (st.door > 0.02) { const d = p(3.1, 1.0, BZ); holes.push({ x: d.x, y: d.y, r: (1100 / (BZ - c.z)) * st.door }); }
  const wp = p(-1.5, 1.5, BZ); holes.push({ x: wp.x, y: wp.y, r: 500 / (BZ - c.z) });
  const lightShapes = <g>
    {st.door > 0.02 && <polygon points={poly(c, [[2.6, 0.005, BZ], [3.55, 0.005, BZ], [3.2, 0.005, BZ - 3.2], [1.6, 0.005, BZ - 3.2]])} fill="#fff1c9" opacity={0.28 * st.door} />}
    {st.tv > 0.02 && <circle cx={tvp.x} cy={tvp.y} r={600 / (3.7 - c.z)} fill="url(#tvGlow)" opacity={st.tv} />}
    {st.lamp > 0.02 && <circle cx={lp.x} cy={lp.y} r={500 / (5.4 - c.z)} fill="url(#lampGlow)" opacity={st.lamp} />}
  </g>;
  return { back, items, portals, holes, lightShapes };
};
