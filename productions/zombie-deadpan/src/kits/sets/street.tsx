// Bối cảnh PHỐ NGOẠI Ô sau ngày tận thế: đường ngang (z 9..15) + đường dọc tiến về camera (x ±3.5).
// Nhiều lớp độ sâu: trời (∞) → thành phố khói (z 90) → nhà (z 22) → cây (z 19) → xe (z 11–14) → hàng rào tiền cảnh (z 2.5–4).
import React from "react";
import { Board, Cam, Item, board, poly, proj, W, H } from "../../engine/projection";
import { SetFn } from "./types";
import { INK, ink, Planks } from "./paint";

// Nhà đa dạng: rộng/hẹp, thấp/cao (1–2 tầng), lớn/nhỏ, mái nhọn/mái bằng/mái thấp, màu sáng/tối.
// Thông số sinh ổn định từ chỉ số (cùng i → cùng căn nhà ở mọi shot).
const WALLS = ["#c9a98a", "#9fb3a6", "#d6c49a", "#b89c9c", "#a7b0c4", "#c7b08f", "#ece3cf", "#f0e6c8", "#dfe7e2", "#e9d6cf", "#8c7a6e", "#6f7d86"];
const ROOFS = ["#6d5a59", "#5b6170", "#7a4b3e", "#4d4a52", "#8a7d6b", "#556457"];
type HouseP = { w: number; h: number; floors: number; roof: "gable" | "flat" | "low" | "hip"; roofH: number; wall: string; roofC: string; garage: boolean; chimney: boolean; porch: boolean; z: number };
export const houseParams = (i: number): HouseP => {
  const r = (k: number) => { const v = Math.sin(i * 91.7 + k * 13.3) * 43758.5; return v - Math.floor(v); };
  const size = r(1);                                   // lớn ↔ nhỏ
  const floors = r(2) > 0.55 ? 2 : 1;                  // cao ↔ thấp
  const w = 460 + r(3) * 620 + size * 160;             // hẹp ↔ rộng (cm)
  const h = (floors === 2 ? 560 : 300) + size * 90 + r(4) * 60;
  const roofs: HouseP["roof"][] = ["gable", "gable", "flat", "low", "hip"];
  const roof = roofs[Math.floor(r(5) * roofs.length)];
  const roofH = roof === "flat" ? 30 : roof === "low" ? 90 + r(6) * 40 : 150 + r(6) * 160;
  return { w, h, floors, roof, roofH, wall: WALLS[Math.floor(r(7) * WALLS.length)], roofC: ROOFS[Math.floor(r(8) * ROOFS.length)],
    garage: w > 860 && r(9) > 0.3, chimney: roof !== "flat" && r(10) > 0.5, porch: r(11) > 0.55, z: 21.2 + r(12) * 2.6 };
};
// Xếp nhà dọc phố theo bề rộng thật, có khe hở ngẫu nhiên
const HOUSES = (() => {
  const o: { i: number; x: number; p: HouseP }[] = [];
  for (const dir of [1, -1]) {
    let x = dir > 0 ? 0 : -1;
    for (let k = 0; k < 9; k++) {
      const i = dir > 0 ? k : -k - 1;
      const p = houseParams(i + 20);
      const half = p.w / 200;
      x += dir * half; o.push({ i, x, p }); x += dir * (half + 1.2 + Math.abs(Math.sin(i * 7.1)) * 2.4);
    }
  }
  return o;
})();

const House: React.FC<{ p: HouseP; graffiti?: string; seed: number }> = ({ p, graffiti, seed }) => {
  const { w, h, roofH } = p;
  const winRows = p.floors === 2 ? [-h * 0.74, -h * 0.32] : [-h * 0.55];
  const usable = w - (p.garage ? 300 : 0);
  const nWin = Math.max(1, Math.floor(usable / 230));
  const x0 = -w / 2 + (p.garage ? 300 : 0);
  const doorX = x0 + usable * (seed % 2 ? 0.3 : 0.62);
  const roofPath = p.roof === "flat" ? `M${-w / 2 - 16} ${-h} L${-w / 2 - 16} ${-h - roofH} L${w / 2 + 16} ${-h - roofH} L${w / 2 + 16} ${-h} Z`
    : p.roof === "hip" ? `M${-w / 2 - 30} ${-h} L${-w / 4} ${-h - roofH} L${w / 4} ${-h - roofH} L${w / 2 + 30} ${-h} Z`
    : `M${-w / 2 - 30} ${-h} L0 ${-h - roofH} L${w / 2 + 30} ${-h} Z`;
  return <g>
    {p.chimney && <rect x={w * 0.22} y={-h - roofH * 0.85} width={50} height={roofH * 0.6} fill="#8a5a4a" {...ink(6)} />}
    <path d={roofPath} fill={p.roofC} {...ink(7)} />
    {p.roof === "flat" && <rect x={-w / 2 - 16} y={-h - roofH - 14} width={w + 32} height={14} fill="#8d8680" {...ink(4)} />}
    <rect x={-w / 2} y={-h} width={w} height={h} fill={p.wall} {...ink(7)} />
    {Array.from({ length: Math.floor(h / 46) }).map((_, k) => <line key={k} x1={-w / 2} x2={w / 2} y1={-h + 46 * k + 20} y2={-h + 46 * k + 20} stroke={INK} strokeWidth={1.5} opacity={0.16} />)}
    {p.floors === 2 && <rect x={-w / 2} y={-h * 0.52} width={w} height={12} fill="#00000022" />}
    <rect x={-w / 2} y={-h} width={w} height={h} fill="url(#wallShade)" />
    {winRows.map((wy, ri) => Array.from({ length: nWin }).map((_, k) => {
      const wx = x0 + (usable / nWin) * (k + 0.5);
      if (ri === winRows.length - 1 && Math.abs(wx - doorX) < 110) return null;
      const ww = 120 + ((seed + k) % 3) * 20, wh = 100;
      const boarded = (seed * 3 + k + ri) % 3 !== 1;
      return <g key={`${ri}${k}`} transform={`translate(${wx} ${wy})`}>
        <rect x={-ww / 2} y={-wh / 2} width={ww} height={wh} fill="#2c2a33" {...ink(5)} />
        {boarded ? <Planks w={ww - 10} h={-wh * 0.3} n={2} seed={seed + k} /> : <line x1={0} y1={-wh / 2} x2={0} y2={wh / 2} {...ink(4)} />}
      </g>;
    }))}
    {p.garage && <g><rect x={-w / 2 + 30} y={-230} width={240} height={230} fill="#d8d2c6" {...ink(6)} />
      {[1, 2, 3, 4].map((k) => <line key={k} x1={-w / 2 + 30} x2={-w / 2 + 270} y1={-230 + k * 46} y2={-230 + k * 46} {...ink(3)} />)}
      <path d={`M${-w / 2 + 60} -60 l60 -40 l40 30`} stroke="#b3412f" strokeWidth={6} fill="none" /></g>}
    <rect x={doorX - 55} y={-230} width={110} height={230} fill={seed % 2 ? "#7b4a3a" : "#4f5d6e"} {...ink(6)} />
    {seed % 3 === 1 && <path d={`M${doorX - 55} -230 L${doorX + 40} -10 L${doorX + 55} 0`} stroke={INK} strokeWidth={6} fill="none" />}
    {p.porch && <g><rect x={doorX - 110} y={-270} width={220} height={22} fill={p.roofC} {...ink(5)} />{[-100, 100].map((d) => <rect key={d} x={doorX + d - 6} y={-250} width={12} height={250} fill="#e8e0cf" {...ink(3.5)} />)}</g>}
    {graffiti && <text x={0} y={-h * 0.82} fontSize={Math.min(70, w / 7)} textAnchor="middle" fill="#b3412f" fontFamily="Archivo Black" opacity={0.85} transform={`rotate(-4)`}>{graffiti}</text>}
    <rect x={-w / 2 - 20} y={-12} width={w + 40} height={20} fill="#8c7f72" {...ink(5)} />
  </g>;
};

const Tree: React.FC<{ i: number }> = ({ i }) => <g>
  <path d="M-16 0 L-10 -260 L10 -260 L16 0Z" fill="#5c4a3f" {...ink(6)} />
  <path d="M-8 -200 L-70 -300 M6 -230 L60 -330" {...ink(8)} />
  {i % 2 === 0 && <ellipse cx={0} cy={-360} rx={150} ry={120} fill="#7d8f6a" {...ink(6)} />}
  {i % 2 === 0 && <ellipse cx={40} cy={-390} rx={70} ry={50} fill="#9aaa7f" opacity={0.6} />}
</g>;

const Car: React.FC<{ burnt?: boolean; color?: string }> = ({ burnt, color = "#7e8fa3" }) => <g>
  <path d="M-220 -40 L-210 -110 L-120 -120 L-80 -175 L90 -175 L140 -120 L215 -105 L225 -40 Z" fill={burnt ? "#3d3735" : color} {...ink(7)} />
  <path d="M-70 -165 L-110 -122 L-10 -122 L-10 -165Z M5 -165 L5 -122 L120 -122 L82 -165Z" fill={burnt ? "#1f1c1d" : "#c8d6de"} {...ink(5)} />
  {[-140, 140].map((x) => <g key={x}><circle cx={x} cy={-38} r={40} fill="#262326" {...ink(6)} /><circle cx={x} cy={-38} r={16} fill="#8d8a88" /></g>)}
  {burnt && <path d="M-200 -80 q40 -20 80 0 q40 20 90 -6" {...ink(4)} fill="none" opacity={0.6} />}
  {!burnt && <path d="M30 -110 L60 -60 L20 -50" {...ink(4)} fill="none" />}
</g>;

const Lamp: React.FC = () => <g>
  <rect x={-8} y={-520} width={16} height={520} fill="#4a4a52" {...ink(5)} />
  <path d="M0 -520 Q40 -560 90 -540" {...ink(8)} fill="none" />
  <path d="M70 -545 L110 -545 L104 -520 L76 -520Z" fill="#3a3940" {...ink(4)} />
</g>;

export const street: SetFn = (c, st) => {
  const items: Item[] = [];
  const push = (it: Item | null) => it && items.push(it);
  const f = st.f;
  // ---- Nền: trời + thành phố xa + mặt đất ----
  const hz = proj(c, 0, 0, 2000).y;            // đường chân trời thực
  const city = proj(c, 0, 0, 90);
  const back = (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="url(#skyDawn)" />
      <circle cx={proj(c, 140, 30, 400).x} cy={proj(c, 140, 30, 400).y} r={260} fill="url(#sunGlow)" />
      {/* khói bốc từ thành phố xa — trôi chậm */}
      <Board c={c} x={-30} y={0} z={95}>
        {[-1800, -600, 900, 2100].map((x, i) => <path key={i} d={`M${x} -900 C${x - 200 + Math.sin((f + i * 40) / 40) * 60} -1600 ${x + 300} -2200 ${x + 120 + ((f * 0.8) % 400)} -3200`} stroke="#5e5560" strokeWidth={260} fill="none" opacity={0.22} strokeLinecap="round" />)}
      </Board>
      <Board c={c} x={0} y={0} z={90}>
        <path d="M-9000 0 L-9000 -500 L-7400 -500 L-7400 -1400 L-6600 -1400 L-6600 -800 L-5200 -800 L-5200 -2100 L-4300 -2100 L-4300 -1100 L-3000 -1100 L-3000 -1700 L-1800 -1700 L-1800 -2600 L-1100 -2600 L-1100 -900 L200 -900 L200 -2000 L1300 -2000 L1300 -1300 L2600 -1300 L2600 -2900 L3300 -2900 L3300 -1000 L4700 -1000 L4700 -1800 L6000 -1800 L6000 -700 L7600 -700 L7600 -1500 L9000 -1500 L9000 0Z" fill="#8d8396" opacity={0.75} />
      </Board>
      <polygon points={poly(c, [[-400, 0, c.z + 0.3], [400, 0, c.z + 0.3], [400, 0, 600], [-400, 0, 600]])} fill="#9a9070" />
      <rect x={0} y={hz - 4} width={W} height={10} fill="#b9a98c" opacity={0.5} />
      {/* bãi cỏ phía sau đường */}
      <polygon points={poly(c, [[-120, 0, 15], [120, 0, 15], [120, 0, 40], [-120, 0, 40]])} fill="#8c9468" />
      {/* đường ngang */}
      <polygon points={poly(c, [[-120, 0, 9], [120, 0, 9], [120, 0, 15], [-120, 0, 15]])} fill="#5f5b61" />
      {Array.from({ length: 40 }).map((_, i) => <polygon key={i} points={poly(c, [[-118 + i * 6, 0, 11.92], [-116 + i * 6, 0, 11.92], [-116 + i * 6, 0, 12.08], [-118 + i * 6, 0, 12.08]])} fill="#d9c98a" opacity={0.7} />)}
      {/* đường dọc tiến về camera */}
      <polygon points={poly(c, [[-3.5, 0, c.z + 0.3], [3.5, 0, c.z + 0.3], [3.5, 0, 9], [-3.5, 0, 9]])} fill="#625e64" />
      {Array.from({ length: 6 }).map((_, i) => <polygon key={i} points={poly(c, [[-0.08, 0, i * 1.6], [0.08, 0, i * 1.6], [0.08, 0, i * 1.6 + 0.8], [-0.08, 0, i * 1.6 + 0.8]])} fill="#d9c98a" opacity={0.7} />)}
      {/* vỉa hè */}
      {[-1, 1].map((s) => <polygon key={s} points={poly(c, [[s * 3.5, 0, c.z + 0.3], [s * 5, 0, c.z + 0.3], [s * 5, 0, 9], [s * 3.5, 0, 9]])} fill="#a39c90" />)}
      <polygon points={poly(c, [[-120, 0, 15], [120, 0, 15], [120, 0, 16.4], [-120, 0, 16.4]])} fill="#a39c90" />
      {/* vết loang, rác */}
      <ellipse cx={proj(c, 6, 0, 12.5).x} cy={proj(c, 6, 0, 12.5).y} rx={Math.max(1, 900 / (12.5 - c.z))} ry={Math.max(1, 90 / (12.5 - c.z))} fill="#4a3a3a" opacity={0.35} />
    </g>
  );
  // ---- Nhà ----
  for (const hs of HOUSES) push(board(c, hs.x, 0, hs.p.z, <House p={hs.p} seed={hs.i + 20} graffiti={hs.i === -2 ? "NO BRAINS" : hs.i === 3 ? "HELP?" : hs.i === 1 ? "BRB" : hs.i === -5 ? "CLOSED (FOREVER)" : undefined} />));
  for (let i = -8; i <= 8; i++) push(board(c, i * 7.3 + 3, 0, 18.6, <Tree i={i + 8} />));
  for (let i = -4; i <= 4; i++) push(board(c, i * 14 + 6, 0, 16.2, <Lamp />));
  push(board(c, 9, 0, 11.6, <Car burnt />));
  push(board(c, -15, 0, 13.6, <Car color="#9a7f6b" />));
  push(board(c, 26, 0, 12.4, <Car color="#7e8fa3" />));
  // biển báo
  push(board(c, 4.4, 0, 8.6, <g><rect x={-5} y={-260} width={10} height={260} fill="#55555c" {...ink(4)} /><rect x={-60} y={-300} width={120} height={50} fill="#3f7a52" {...ink(4)} /><text x={0} y={-266} fontSize={22} textAnchor="middle" fill="#f3efe2" fontFamily="Archivo Black">ELM ST</text></g>));
  // ---- Tiền cảnh: hàng rào, hộp thư, thùng rác, bụi cây ----
  for (const [x0, x1] of [[-16, -5], [5, 16]]) {
    for (let x = x0; x < x1; x += 0.45) {
      push(board(c, x, 0, 3.2, <path d="M-8 0 L-8 -90 L0 -102 L8 -90 L8 0Z" fill="#e8e0cf" {...ink(3.5)} />));
    }
    push(board(c, (x0 + x1) / 2, 0, 3.19, <g><rect x={-((x1 - x0) * 50)} y={-72} width={(x1 - x0) * 100} height={9} fill="#d8cfbd" {...ink(3)} /><rect x={-((x1 - x0) * 50)} y={-32} width={(x1 - x0) * 100} height={9} fill="#d8cfbd" {...ink(3)} /></g>));
  }
  push(board(c, -5.4, 0, 4.4, <g><rect x={-5} y={-110} width={10} height={110} fill="#5a4a3c" {...ink(4)} /><path d="M-26 -110 L-26 -150 Q0 -170 26 -150 L26 -110Z" fill="#4c6b8a" {...ink(4)} /><text x={0} y={-124} fontSize={11} textAnchor="middle" fill="#fff" fontFamily="Archivo Black">#1</text></g>));
  push(board(c, 6.3, 0, 5.2, <g transform="rotate(80)"><rect x={-40} y={-100} width={80} height={100} fill="#6a7b6c" {...ink(5)} /></g>));
  push(board(c, -2.6, 0, 1.7, <g><ellipse cx={0} cy={-30} rx={90} ry={50} fill="#5f6e4d" {...ink(5)} /><ellipse cx={-30} cy={-50} rx={40} ry={26} fill="#7f8f63" opacity={0.7} /></g>));
  push(board(c, 8.5, 0, 2.0, <g><ellipse cx={0} cy={-40} rx={110} ry={60} fill="#5a6a49" {...ink(5)} /></g>));
  // giấy bay
  for (let k = 0; k < 4; k++) {
    const px = ((f * 0.04 + k * 7) % 30) - 15, pz = 7 + k * 1.7;
    push(board(c, px, 0.2 + Math.abs(Math.sin(f / 20 + k)) * 0.6, pz, <rect x={-14} y={-10} width={28} height={20} fill="#f2ecdf" {...ink(2)} transform={`rotate(${(f * 3 + k * 50) % 360})`} />));
  }
  return { back, items, holes: [], lightShapes: null };
};
