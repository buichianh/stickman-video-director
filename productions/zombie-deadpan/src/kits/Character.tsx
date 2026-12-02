// Rig nhân vật B6: đầu to vẽ màu, thân áo vẽ màu, tay chân là NÉT MỰC đơn (stick limbs) nét đậm.
// Gốc (0,0) = giữa hai bàn chân, y âm = lên. Chiều cao rig = 610 đơn vị.
// Tay/chân dùng IK 2 khớp: chỉ cần nói "bàn tay đặt ở đâu", khuỷu tự gập ra ngoài.
import React from "react";
import { Face, FaceParams } from "./Face";

export const RIG_HEIGHT = 610;
export const INK = "#1d1a1f";

export type CharacterSpec = {
  id: string; name: string; heightM: number;
  skin: string; skinShade: string;
  hair: { style: "messy" | "ponytail" | "bald" | "curlers" | "cap" | "combover" | "headband"; color: string };
  top: { kind: "robe" | "shirt" | "raincoat" | "track" | "cardigan" | "apron"; color: string; shade: string; accent?: string };
  shoes: string;
  zombie?: boolean; bandage?: boolean; bite?: boolean; stubble?: boolean; tag?: string;
};

// [x, y, độDàiTay(0..1, <1 = tay chĩa về phía camera nên trông ngắn)]
export type Limb = [number, number, number?];
export type Pose = { l: Limb; r: Limb; lf: Limb; rf: Limb; lean?: number; tilt?: number; dy?: number };

const id: Pose = { l: [-62, -224], r: [62, -224], lf: [-30, 0], rf: [30, 0] };
export const POSES: Record<string, Pose> = {
  idle: id,
  holdMug: { ...id, r: [2, -298] },                           // cầm cốc trước bụng
  sip: { ...id, r: [34, -436], tilt: -4 },                     // nhấp cà phê
  shrug: { ...id, l: [-128, -318], r: [128, -318], tilt: 3 },  // nhún vai
  zombie: { ...id, l: [-50, -338, 0.52], r: [56, -330, 0.52], tilt: 9, lean: 3 }, // giơ tay xác sống
  zombieLow: { ...id, l: [-70, -260, 0.75], r: [44, -320, 0.55], tilt: -12 },
  pulse: { ...id, l: [-30, -420], r: [62, -224], tilt: 2 },    // bắt mạch cổ
  wrist: { ...id, l: [-20, -320], r: [-8, -330], tilt: 6 },    // nhìn cổ tay
  showArm: { ...id, l: [-95, -372], r: [62, -224], tilt: 8 },  // giơ cẳng tay lên xem
  batUp: { ...id, l: [-20, -470], r: [26, -478], tilt: -3 },   // giơ gậy qua đầu
  batReady: { ...id, l: [40, -282], r: [62, -296] },          // thủ gậy
  armsUp: { ...id, l: [-120, -476], r: [120, -476] },          // giơ tay hoảng loạn
  give: { ...id, r: [40, -312, 0.6] },                         // đưa đồ (tay về phía camera)
  counter: { ...id, l: [-46, -300, 0.62], r: [46, -300, 0.62] },// hai tay đặt trên quầy
  brush: { ...id, r: [24, -446], tilt: -2 },                   // đánh răng
  brush2: { ...id, r: [46, -440], tilt: -1 },
  reachUp: { ...id, l: [-104, -528] },                         // với lên tủ cao
  holdCan: { ...id, r: [34, -392] },
  open: { ...id, r: [120, -330] },                             // với tay mở cửa
  wave: { ...id, r: [118, -470] },
  sit: { ...id, l: [-58, -230], r: [58, -230], lf: [-38, 0], rf: [38, 0], dy: 70 },
  sitMug: { ...id, l: [-58, -230], r: [4, -290], lf: [-38, 0], rf: [38, 0], dy: 70 },
  sitSip: { ...id, l: [-58, -230], r: [34, -436], lf: [-38, 0], rf: [38, 0], dy: 70 },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpL = (a: Limb, b: Limb, t: number): Limb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2] ?? 1, b[2] ?? 1, t)];
export const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  l: lerpL(a.l, b.l, t), r: lerpL(a.r, b.r, t), lf: lerpL(a.lf, b.lf, t), rf: lerpL(a.rf, b.rf, t),
  lean: lerp(a.lean ?? 0, b.lean ?? 0, t), tilt: lerp(a.tilt ?? 0, b.tilt ?? 0, t), dy: lerp(a.dy ?? 0, b.dy ?? 0, t),
});

// IK 2 khớp. side: -1 trái, +1 phải. Khuỷu/gối gập ra phía ngoài (hoặc xuống với chân).
const ik = (sx: number, sy: number, tx: number, ty: number, a: number, b: number, side: number, kneeOut = false) => {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const max = a + b - 0.5;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  if (d < Math.abs(a - b) + 1) d = Math.abs(a - b) + 1;
  const phi = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const c1 = { x: sx + a * Math.cos(phi + alpha), y: sy + a * Math.sin(phi + alpha) };
  const c2 = { x: sx + a * Math.cos(phi - alpha), y: sy + a * Math.sin(phi - alpha) };
  // chọn khuỷu ra ngoài thân
  const e = kneeOut ? (side * c1.x > side * c2.x ? c1 : c2) : (side * c1.x + c1.y * 0.2 > side * c2.x + c2.y * 0.2 ? c1 : c2);
  return { e, h: { x: sx + dx, y: sy + dy } };
};

const shade = (k: string) => k;

// Đạo cụ cầm tay (vẽ tại bàn tay, đơn vị rig)
const Prop: React.FC<{ name: string; side: number }> = ({ name, side }) => {
  switch (name) {
    case "mug": return (<g transform={`translate(${-side * 14} -8)`}>
      <path d={`M${side * 16} -8 q${side * 16} 2 ${side * 14} 18 q-2 10 ${-side * 14} 8`} fill="none" stroke={INK} strokeWidth={5} />
      <path d="M-18 -26 L18 -26 L15 20 Q0 26 -15 20 Z" fill="#e9e2cf" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-12 -6 L12 -6" stroke="#c46a4f" strokeWidth={7} />
      <text x={0} y={-10} fontSize={9} textAnchor="middle" fill={INK} fontFamily="Archivo Black">#1</text>
    </g>);
    case "can": return (<g transform="translate(0 -6)">
      <rect x={-15} y={-22} width={30} height={40} rx={4} fill="#c9a24a" stroke={INK} strokeWidth={4.5} />
      <rect x={-15} y={-10} width={30} height={16} fill="#e8dcc0" stroke={INK} strokeWidth={2.5} />
      <text x={0} y={2} fontSize={7} textAnchor="middle" fill="#8a3d2c" fontFamily="Archivo Black">BEANS</text>
    </g>);
    case "bat": return (<g transform={`rotate(${side * 28})`}>
      <path d="M-5 10 L-11 -150 Q0 -162 11 -150 L5 10 Z" fill="#c89a62" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <rect x={-6} y={0} width={12} height={22} fill="#3d2f2a" stroke={INK} strokeWidth={4} />
    </g>);
    case "brush": return (<g transform="rotate(-70)"><rect x={-4} y={-56} width={8} height={62} rx={3} fill="#5fb3a8" stroke={INK} strokeWidth={3.5} /><rect x={-6} y={-70} width={12} height={16} fill="#f3f3f3" stroke={INK} strokeWidth={3} /></g>);
    case "receipt": return (<path d="M-10 -4 L14 -6 L18 40 L-6 46 Z" fill="#f7f3e8" stroke={INK} strokeWidth={3.5} />);
    case "coin": return (<circle cx={0} cy={-10} r={9} fill="#e1b84b" stroke={INK} strokeWidth={3.5} />);
    default: return null;
  }
};

export type CharProps = {
  spec: CharacterSpec; pose: Pose; face: FaceParams; blink: number; talk?: number;
  facing?: "front" | "back"; prop?: { name: string; hand: "l" | "r" }; mode?: "flat" | "silhouette";
  walk?: number; walkAmp?: number; shamble?: number; tremble?: number; f: number; uid: string; sit?: boolean;
};

export const Character: React.FC<CharProps> = (pr) => {
  const { spec, face: fp, blink, talk = 0, facing = "front", prop, mode = "flat", f, uid } = pr;
  const sil = mode === "silhouette";
  const C = (c: string) => (sil ? INK : c);
  let pose = pr.pose;
  const sit = pr.sit || (pose.dy ?? 0) > 30;

  // ---- Đi bộ / lết: nâng chân luân phiên, vung tay, nhún người ----
  const wa = pr.walkAmp ?? 0, ph = pr.walk ?? 0;
  let bob = 0, sway = 0;
  if (wa > 0) {
    const sL = Math.max(0, Math.sin(ph)), sR = Math.max(0, -Math.sin(ph));
    const sh = pr.shamble ?? 0;
    pose = {
      ...pose,
      lf: [pose.lf[0] - 4 * sL, pose.lf[1] - 26 * sL * wa * (1 - 0.6 * sh)],
      rf: [pose.rf[0] + 4 * sR, pose.rf[1] - 26 * sR * wa],
      l: [pose.l[0], pose.l[1] + (sh > 0.5 ? 6 * Math.sin(ph) : -12 * Math.sin(ph) * wa), pose.l[2]],
      r: [pose.r[0], pose.r[1] + (sh > 0.5 ? -6 * Math.sin(ph) : 12 * Math.sin(ph) * wa), pose.r[2]],
    };
    bob = -Math.abs(Math.sin(ph)) * 7 * wa;
    sway = Math.sin(ph) * (2 + 6 * sh) * wa;
  }
  const trem = pr.tremble ? Math.sin(f * 2.7) * 2.2 * pr.tremble : 0;
  const dy = (pose.dy ?? 0) - bob;
  const tilt = (pose.tilt ?? 0) + sway + trem;
  const lean = (pose.lean ?? 0) + sway * 0.5;

  const hipY = -228 + dy, shY = -385 + dy, headY = -500 + dy;
  const ink = (w: number) => ({ stroke: INK, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" });

  // ---- Chân ----
  const legs: React.ReactNode[] = [];
  for (const [s, L] of [[-1, pose.lf], [1, pose.rf]] as [number, Limb][]) {
    const hx = s * 22, hy = hipY;
    let path: string, foot = { x: L[0], y: L[1] };
    if (sit) {
      // ngồi: đùi chĩa về camera (rất ngắn), gối tròn, ống chân thẳng xuống
      const kx = s * 36, ky = hipY + 40;
      path = `M${kx} ${ky} L${L[0]} ${L[1] - 10}`;
      foot = { x: L[0], y: L[1] };
    } else {
      const { e, h } = ik(hx, hy, L[0], L[1] - 10, 112, 110, s, true);
      path = `M${hx} ${hy} L${e.x.toFixed(1)} ${e.y.toFixed(1)} L${h.x.toFixed(1)} ${h.y.toFixed(1)}`;
      foot = { x: h.x, y: h.y + 10 };
    }
    legs.push(<path key={`lg${s}`} d={path} {...ink(15)} />);
    legs.push(<path key={`sh${s}`} d={`M${foot.x - (facing === "back" ? 18 : 16) + s * 6} ${foot.y - 4} q${2} -20 ${22} -18 q${16 + s * 4} 4 ${14 + s * 4} 18 Z`} fill={C(spec.shoes)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />);
  }

  // ---- Thân áo ----
  const t = spec.top;
  const hem = t.kind === "robe" ? -120 : t.kind === "raincoat" ? -150 : t.kind === "cardigan" ? -105 : -212;
  const hemY = sit ? hipY + 4 : hem + dy;
  const bw = 46 + (hemY - (hipY)) * 0.18;
  const torn = spec.zombie;
  const hemPath = torn
    ? `L${bw} ${hemY} l-14 -10 l-12 14 l-14 -12 l-14 10 l-12 -8 l-14 12 l-14 -10 L${-bw} ${hemY}`
    : `L${bw} ${hemY} Q0 ${hemY + 8} ${-bw} ${hemY}`;
  const torsoD = `M-22 ${shY - 16} Q-50 ${shY - 14} -54 ${shY + 8} L${-bw} ${hemY} ${hemPath.replace(/^L[^L]+/, "")} Z`;
  const torso = `M-22 ${shY - 16} Q-50 ${shY - 14} -54 ${shY + 8} L${-bw} ${hemY} L${bw} ${hemY}`;
  const bodyPath = torn
    ? `M-22 ${shY - 16} Q-50 ${shY - 14} -54 ${shY + 8} L${-bw} ${hemY} l14 10 l12 -12 l14 10 l14 -12 l12 8 l14 -10 l14 12 L${bw} ${hemY} L54 ${shY + 8} Q50 ${shY - 14} 22 ${shY - 16} Z`
    : `M-22 ${shY - 16} Q-50 ${shY - 14} -54 ${shY + 8} L${-bw} ${hemY} Q0 ${hemY + 8} ${bw} ${hemY} L54 ${shY + 8} Q50 ${shY - 14} 22 ${shY - 16} Z`;
  void torsoD; void torso; void shade;
  const detail: React.ReactNode[] = [];
  if (!sil && facing === "front") {
    if (t.kind === "robe") {
      detail.push(<path key="v" d={`M-20 ${shY - 14} L0 ${shY + 50} L20 ${shY - 14} Z`} fill="#efe6d2" />);
      detail.push(<path key="lap" d={`M-24 ${shY - 15} L2 ${shY + 64} L4 ${hemY} M24 ${shY - 15} L0 ${shY + 52}`} {...ink(4)} />);
      detail.push(<path key="belt" d={`M${-bw + 4} ${hipY - 6} Q0 ${hipY + 2} ${bw - 4} ${hipY - 6}`} stroke={t.accent ?? t.shade} strokeWidth={11} fill="none" />);
      detail.push(<path key="knot" d={`M10 ${hipY - 4} l-6 34 M14 ${hipY - 4} l10 30`} {...ink(5)} />);
    }
    if (t.kind === "shirt") {
      detail.push(<path key="col" d={`M-22 ${shY - 15} L-6 ${shY + 6} L0 ${shY - 8} L6 ${shY + 6} L22 ${shY - 15}`} fill="#f4efe2" stroke={INK} strokeWidth={4} />);
      detail.push(<path key="tie" d={`M0 ${shY - 6} L-9 ${shY + 8} L-4 ${shY + 110} L0 ${shY + 122} L4 ${shY + 110} L9 ${shY + 8} Z`} fill={t.accent ?? "#8a3b3b"} stroke={INK} strokeWidth={4} transform={`rotate(${torn ? 14 : 0} 0 ${shY})`} />);
      detail.push(<path key="stain" d={`M-30 ${shY + 70} q10 -8 18 4 q-4 14 -16 8 z`} fill="#6e3b35" opacity={0.6} />);
    }
    if (t.kind === "raincoat") {
      detail.push(<path key="zip" d={`M0 ${shY - 10} L0 ${hemY}`} {...ink(4)} />);
      for (let i = 0; i < 3; i++) detail.push(<circle key={`bt${i}`} cx={9} cy={shY + 40 + i * 55} r={5} fill={INK} />);
      detail.push(<path key="pk" d={`M-40 ${hipY + 10} l22 0 M18 ${hipY + 10} l22 0`} {...ink(4)} />);
    }
    if (t.kind === "track") {
      detail.push(<path key="zip" d={`M0 ${shY - 10} L0 ${hemY}`} {...ink(4)} />);
      detail.push(<path key="st" d={`M-50 ${shY + 10} L${-bw + 2} ${hemY - 4} M50 ${shY + 10} L${bw - 2} ${hemY - 4}`} stroke={t.accent ?? "#fff"} strokeWidth={7} fill="none" />);
    }
    if (t.kind === "cardigan") {
      detail.push(<path key="v" d={`M-18 ${shY - 14} L0 ${shY + 40} L18 ${shY - 14} Z`} fill="#f1e8f0" />);
      detail.push(<path key="l" d={`M0 ${shY + 40} L0 ${hemY}`} {...ink(4)} />);
      for (let i = 0; i < 4; i++) detail.push(<circle key={`bt${i}`} cx={8} cy={shY + 60 + i * 50} r={5} fill="#fff" stroke={INK} strokeWidth={2.5} />);
      detail.push(<path key="pearls" d={`M-18 ${shY - 6} Q0 ${shY + 18} 18 ${shY - 6}`} stroke="#f7f2e6" strokeWidth={6} strokeDasharray="1 7" strokeLinecap="round" fill="none" />);
    }
    if (t.kind === "apron") {
      detail.push(<path key="ap" d={`M-34 ${shY + 30} L34 ${shY + 30} L${bw - 6} ${hemY} L${-bw + 6} ${hemY} Z`} fill={t.accent ?? "#3f6d4e"} stroke={INK} strokeWidth={4} />);
      detail.push(<path key="strap" d={`M-34 ${shY + 30} L-20 ${shY - 14} M34 ${shY + 30} L20 ${shY - 14}`} stroke={t.accent ?? "#3f6d4e"} strokeWidth={7} />);
      detail.push(<rect key="tag" x={10} y={shY + 44} width={34} height={18} rx={3} fill="#f6f2e4" stroke={INK} strokeWidth={2.5} />);
      detail.push(<text key="tt" x={27} y={shY + 57} fontSize={10} textAnchor="middle" fontFamily="Archivo Black" fill={INK}>{spec.tag ?? "HI"}</text>);
    }
  }
  if (!sil && facing === "back" && t.kind === "robe") detail.push(<path key="bbelt" d={`M${-bw + 4} ${hipY - 6} Q0 ${hipY + 2} ${bw - 4} ${hipY - 6}`} stroke={t.accent ?? t.shade} strokeWidth={11} fill="none" />);

  const body = (
    <g>
      <defs><clipPath id={`${uid}bd`}><path d={bodyPath} /></clipPath></defs>
      <rect x={-11} y={shY - 34} width={22} height={30} fill={C(spec.skinShade)} />
      <path d={bodyPath} fill={C(t.color)} />
      {!sil && <g clipPath={`url(#${uid}bd)`}>
        <path d={`M18 ${shY - 30} Q70 ${shY + 80} 40 ${hemY + 20} L90 ${hemY + 20} L90 ${shY - 30} Z`} fill={t.shade} opacity={0.75} />
        <ellipse cx={-26} cy={shY + 30} rx={22} ry={40} fill="#fff" opacity={0.08} />
        {detail}
      </g>}
      <path d={bodyPath} fill="none" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
      {sit && facing === "front" && (() => {
        // đùi chĩa về camera: vạt áo phủ lòng, hai đầu gối tròn
        const y0 = hipY - 6, y1 = hipY + 50;
        const lap = `M${-bw - 6} ${y0} L${bw + 6} ${y0} L${bw + 8} ${y1 - 14} Q${bw + 4} ${y1 + 4} ${30} ${y1} Q4 ${y1 - 8} 0 ${y1 - 12} Q-4 ${y1 - 8} -30 ${y1} Q${-bw - 4} ${y1 + 4} ${-bw - 8} ${y1 - 14} Z`;
        return <g>
          <path d={lap} fill={C(t.color)} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          {!sil && <path d={`M${-bw} ${y0 + 6} Q0 ${y0 + 18} ${bw} ${y0 + 6}`} stroke={t.shade} strokeWidth={9} fill="none" opacity={0.8} />}
          {!sil && <path d={`M0 ${y0 + 4} L0 ${y1 - 14}`} {...ink(3.5)} />}
        </g>;
      })()}
    </g>
  );

  // ---- Tay (nét mực + bàn tay) ----
  const arms: React.ReactNode[] = [];
  for (const [s, L] of [[-1, pose.l], [1, pose.r]] as [number, Limb][]) {
    const k = L[2] ?? 1;
    const sx = s * 47, sy = shY + 6;
    const { e, h } = ik(sx, sy, L[0], L[1] + dy, 88 * k, 84 * k, s);
    arms.push(<circle key={`sl${s}`} cx={sx} cy={sy} r={13} fill={C(t.color)} stroke={INK} strokeWidth={4.5} />);
    arms.push(<path key={`ar${s}`} d={`M${sx} ${sy} L${e.x.toFixed(1)} ${e.y.toFixed(1)} L${h.x.toFixed(1)} ${h.y.toFixed(1)}`} {...ink(13.5)} />);
    if (spec.bandage && s === -1 && !sil) {
      const mx = (e.x + h.x) / 2, my = (e.y + h.y) / 2;
      const ang = (Math.atan2(h.y - e.y, h.x - e.x) * 180) / Math.PI;
      arms.push(<g key="band" transform={`translate(${mx} ${my}) rotate(${ang})`}>
        <rect x={-15} y={-12} width={30} height={24} rx={6} fill="#f2ecdc" stroke={INK} strokeWidth={3.5} />
        {spec.bite && <path d="M-6 -4 a6 5 0 1 0 12 0" fill="none" stroke="#7a2b2b" strokeWidth={4} />}
        {spec.bite && <circle cx={0} cy={0} r={4} fill="#8e3a33" opacity={0.7} />}
      </g>);
    }
    const hs = k < 0.8 ? 1.25 : 1;
    arms.push(<circle key={`hd${s}`} cx={h.x} cy={h.y} r={12.5 * hs} fill={C(spec.skin)} stroke={INK} strokeWidth={4.5} />);
    if (prop && ((prop.hand === "l" && s === -1) || (prop.hand === "r" && s === 1)) && !sil)
      arms.push(<g key={`pr${s}`} transform={`translate(${h.x} ${h.y})`}><Prop name={prop.name} side={s} /></g>);
  }

  // ---- Đầu ----
  const hx0 = 0, hy0 = headY;
  const headD = `M${hx0} ${hy0 - 104} C${hx0 + 62} ${hy0 - 106} ${hx0 + 92} ${hy0 - 50} ${hx0 + 88} ${hy0 + 8} C${hx0 + 86} ${hy0 + 66} ${hx0 + 44} ${hy0 + 98} ${hx0 - 2} ${hy0 + 98} C${hx0 - 50} ${hy0 + 98} ${hx0 - 90} ${hy0 + 62} ${hx0 - 90} ${hy0 + 4} C${hx0 - 92} ${hy0 - 56} ${hx0 - 58} ${hy0 - 104} ${hx0} ${hy0 - 104}Z`;
  const hc = spec.hair.color;
  const hair: React.ReactNode[] = [];
  const back = facing === "back";
  switch (spec.hair.style) {
    case "messy":
      hair.push(<path key="h" d={back
        ? `M-92 ${hy0 + 20} C-96 ${hy0 - 70} -60 ${hy0 - 116} 0 ${hy0 - 114} C60 ${hy0 - 116} 96 ${hy0 - 70} 92 ${hy0 + 20} C70 ${hy0 + 50} -70 ${hy0 + 50} -92 ${hy0 + 20}Z`
        : `M-90 ${hy0 - 18} C-100 ${hy0 - 70} -70 ${hy0 - 118} -10 ${hy0 - 116} L-2 ${hy0 - 134} L14 ${hy0 - 114} L34 ${hy0 - 128} L40 ${hy0 - 106} C80 ${hy0 - 100} 98 ${hy0 - 60} 90 ${hy0 - 16} C78 ${hy0 - 60} 50 ${hy0 - 66} 30 ${hy0 - 58} L22 ${hy0 - 76} L4 ${hy0 - 60} L-14 ${hy0 - 78} L-28 ${hy0 - 58} C-56 ${hy0 - 62} -80 ${hy0 - 48} -90 ${hy0 - 18}Z`} fill={C(hc)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />);
      break;
    case "ponytail":
      hair.push(<path key="pt" d={`M70 ${hy0 - 40} C130 ${hy0 - 30} 134 ${hy0 + 60} 108 ${hy0 + 110} C100 ${hy0 + 60} 92 ${hy0 + 10} 70 ${hy0 - 10}Z`} fill={C(hc)} stroke={INK} strokeWidth={5} />);
      hair.push(<path key="h" d={back
        ? `M-92 ${hy0 + 30} C-96 ${hy0 - 70} -60 ${hy0 - 116} 0 ${hy0 - 114} C60 ${hy0 - 116} 96 ${hy0 - 70} 92 ${hy0 + 30} C70 ${hy0 + 60} -70 ${hy0 + 60} -92 ${hy0 + 30}Z`
        : `M-92 ${hy0 + 10} C-100 ${hy0 - 80} -50 ${hy0 - 118} 6 ${hy0 - 112} C66 ${hy0 - 108} 100 ${hy0 - 66} 90 ${hy0 - 4} C70 ${hy0 - 56} 20 ${hy0 - 70} -20 ${hy0 - 74} C-50 ${hy0 - 60} -76 ${hy0 - 34} -92 ${hy0 + 10}Z`} fill={C(hc)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />);
      break;
    case "combover":
      hair.push(<path key="h" d={`M-90 ${hy0 - 6} C-96 ${hy0 - 50} -84 ${hy0 - 70} -70 ${hy0 - 74} C-30 ${hy0 - 96} 40 ${hy0 - 98} 74 ${hy0 - 70} C40 ${hy0 - 86} -20 ${hy0 - 80} -64 ${hy0 - 56} C-76 ${hy0 - 40} -84 ${hy0 - 20} -90 ${hy0 - 6}Z`} fill={C(hc)} stroke={INK} strokeWidth={4} />);
      hair.push(<path key="h2" d={`M76 ${hy0 - 30} q14 10 12 34 M-88 ${hy0 - 30} q-12 14 -8 34`} {...ink(5)} />);
      break;
    case "curlers":
      hair.push(<path key="h" d={`M-92 ${hy0 + 0} C-104 ${hy0 - 80} -50 ${hy0 - 122} 4 ${hy0 - 118} C70 ${hy0 - 116} 104 ${hy0 - 70} 92 ${hy0 + 0} C80 ${hy0 - 50} 40 ${hy0 - 74} 0 ${hy0 - 74} C-40 ${hy0 - 74} -80 ${hy0 - 50} -92 ${hy0 + 0}Z`} fill={C(hc)} stroke={INK} strokeWidth={5} />);
      for (let i = 0; i < 5; i++) hair.push(<rect key={`c${i}`} x={-64 + i * 28} y={hy0 - 118 + Math.abs(i - 2) * 10} width={22} height={18} rx={8} fill={C("#e79bb3")} stroke={INK} strokeWidth={3.5} />);
      break;
    case "cap":
      hair.push(<path key="cap" d={`M-90 ${hy0 - 30} C-90 ${hy0 - 110} 90 ${hy0 - 110} 90 ${hy0 - 30} Z`} fill={C(hc)} stroke={INK} strokeWidth={5} />);
      if (!back) hair.push(<path key="vis" d={`M-70 ${hy0 - 34} Q0 ${hy0 - 10} 96 ${hy0 - 30} Q100 ${hy0 - 20} 90 ${hy0 - 16} Q0 ${hy0 - 2} -72 ${hy0 - 26}Z`} fill={C(hc)} stroke={INK} strokeWidth={5} />);
      if (!back) hair.push(<text key="lg" x={0} y={hy0 - 56} fontSize={20} textAnchor="middle" fontFamily="Archivo Black" fill={sil ? INK : "#f6efd9"}>SAV</text>);
      break;
    case "headband":
      hair.push(<path key="h" d={`M-90 ${hy0 - 26} C-96 ${hy0 - 96} -40 ${hy0 - 116} 0 ${hy0 - 114} C50 ${hy0 - 116} 96 ${hy0 - 96} 90 ${hy0 - 26} Z`} fill={C(hc)} stroke={INK} strokeWidth={5} />);
      hair.push(<path key="hb" d={`M-92 ${hy0 - 36} Q0 ${hy0 - 62} 92 ${hy0 - 36} L90 ${hy0 - 18} Q0 ${hy0 - 44} -92 ${hy0 - 18}Z`} fill={C("#e4574a")} stroke={INK} strokeWidth={4} />);
      break;
    default: break;
  }

  const head = (
    <g transform={`rotate(${tilt * 0.6} 0 ${shY})`}>
      <defs><clipPath id={`${uid}hd`}><path d={headD} /></clipPath></defs>
      {!back && <>
        <path d={`M-90 ${hy0 + 4} q-18 0 -16 18 q2 16 18 12`} fill={C(spec.skin)} stroke={INK} strokeWidth={4.5} />
        <path d={`M90 ${hy0 + 4} q18 0 16 18 q-2 16 -18 12`} fill={C(spec.skin)} stroke={INK} strokeWidth={4.5} />
      </>}
      <path d={headD} fill={C(spec.skin)} />
      {!sil && <g clipPath={`url(#${uid}hd)`}>
        <ellipse cx={58} cy={hy0 + 30} rx={70} ry={110} fill={spec.skinShade} opacity={0.55} />
        <ellipse cx={-34} cy={hy0 - 50} rx={36} ry={26} fill="#fff" opacity={0.14} />
        {spec.stubble && !back && Array.from({ length: 26 }).map((_, i) => {
          const a = (i / 26) * Math.PI * 0.9 + Math.PI * 0.05;
          return <circle key={i} cx={Math.cos(a) * (60 + (i % 3) * 8)} cy={hy0 + 30 + Math.sin(a) * (52 + (i % 2) * 8)} r={2.2} fill={INK} opacity={0.45} />;
        })}
        {spec.zombie && !back && <path d={`M-60 ${hy0 - 40} l14 10 l-6 14`} {...ink(3)} opacity={0.6} />}
      </g>}
      <path d={headD} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {hair}
      {!back && !sil && <g transform={`translate(0 ${hy0 + 4}) scale(70)`}>
        <Face p={fp} uid={uid} skin={spec.skin} skinShade={spec.skinShade} blink={blink} talk={talk} />
      </g>}
    </g>
  );

  return (
    <g transform={`rotate(${lean} 0 0)`}>
      {legs}
      <g transform={`rotate(${tilt * 0.35} 0 ${hipY})`}>
        {body}
        {back ? <>{arms}{head}</> : <>{head}{arms}</>}
      </g>
    </g>
  );
};
