// Khuôn mặt tham số: cảm xúc = MẮT + LÔNG MÀY + MIỆNG.
// Hệ toạ độ: tâm (0,0), 1 đơn vị = nửa bề rộng mặt. Mắt y=0 (x=±0.4), mày ≈ −0.42, miệng ≈ +0.6.
import React from "react";

export type FaceParams = {
  browInner: number; browOuter: number; browY: number; browAsym: number; browW: number;
  eyeOpen: number; pupil: number; lookX: number; lookY: number;
  upperLid: number; lidTilt: number; lowerLid: number; eyeHappy: number; squeeze: number;
  mouthW: number; open: number; curve: number; skew: number; wobble: number; round: number; teeth: number; slack: number;
  tears: number; sweat: number; stress: number; underEye: number; blush: number; blank: number; gloom: number;
};

const Z: FaceParams = {
  browInner: 0, browOuter: 0, browY: 0, browAsym: 0, browW: 1,
  eyeOpen: 1, pupil: 1, lookX: 0, lookY: 0, upperLid: 0.1, lidTilt: 0, lowerLid: 0, eyeHappy: 0, squeeze: 0,
  mouthW: 1, open: 0, curve: 0, skew: 0, wobble: 0, round: 0, teeth: 0, slack: 0,
  tears: 0, sweat: 0, stress: 0, underEye: 0, blush: 0, blank: 0, gloom: 0,
};

const P = (p: Partial<FaceParams>): FaceParams => ({ ...Z, ...p });

// Bộ biểu cảm (tên Anh — nghĩa Việt)
export const PRESETS: Record<string, FaceParams> = {
  neutral: P({}),                                                                  // bình thường
  deadpan: P({ upperLid: 0.5, mouthW: 0.8, browY: 0.04, underEye: 0.35 }),          // mặt lạnh tanh
  sip: P({ upperLid: 0.75, mouthW: 0.5, round: 0.5, open: 0.1, underEye: 0.35 }),   // đang nhấp cà phê
  unimpressed: P({ upperLid: 0.62, lidTilt: -0.1, mouthW: 0.85, curve: -0.12, skew: 0.3, browInner: -0.2, underEye: 0.35 }), // chẳng ấn tượng
  dumbfounded: P({ eyeOpen: 1.15, pupil: 0.6, upperLid: 0, browY: -0.1, browInner: 0.3, open: 0.25, round: 0.6, mouthW: 0.6 }), // đơ người
  surprised: P({ eyeOpen: 1.25, pupil: 0.75, upperLid: 0, browY: -0.14, browInner: 0.4, browOuter: 0.3, open: 0.5, round: 1, mouthW: 0.7 }), // ngạc nhiên
  terror: P({ eyeOpen: 1.3, pupil: 0.45, upperLid: 0, browInner: 0.9, browOuter: -0.2, browY: -0.1, open: 0.8, mouthW: 1.2, curve: -0.6, teeth: 1, sweat: 1, stress: 1, wobble: 0.6 }), // kinh hoàng
  fear: P({ eyeOpen: 1.2, pupil: 0.55, upperLid: 0, browInner: 0.8, browOuter: -0.1, open: 0.3, mouthW: 1, curve: -0.5, wobble: 0.5, sweat: 0.7 }), // sợ
  mad: P({ browInner: -0.9, browOuter: 0.3, lidTilt: 0.5, upperLid: 0.3, mouthW: 1, curve: -0.6, open: 0.15, teeth: 1 }), // giận
  confused: P({ browAsym: 0.7, browInner: 0.2, upperLid: 0.2, mouthW: 0.7, skew: 0.6, curve: -0.2 }), // bối rối
  satisfaction: P({ upperLid: 0.45, eyeHappy: 0.0, curve: 0.45, mouthW: 0.9, browY: 0.02, underEye: 0.3 }), // hài lòng nhẹ
  happy: P({ eyeHappy: 1, curve: 0.9, open: 0.3, mouthW: 1.1, teeth: 1, blush: 0.6 }), // vui
  concern: P({ browInner: 0.6, browOuter: -0.2, upperLid: 0.2, curve: -0.3, mouthW: 0.8 }), // lo lắng
  whatReally: P({ browAsym: 0.9, upperLid: 0.45, lidTilt: -0.1, mouthW: 0.8, skew: -0.5, curve: -0.25, underEye: 0.3 }), // thật á?
  sternness: P({ browInner: -0.5, upperLid: 0.35, lidTilt: 0.3, mouthW: 0.9, curve: -0.2 }), // nghiêm
  huh: P({ eyeOpen: 1.05, pupil: 0.7, upperLid: 0.15, browAsym: 0.4, browY: -0.05, mouthW: 0.55, round: 0.4, open: 0.08, underEye: 0.35 }), // "hử?"
  // Xác sống
  zombie: P({ blank: 1, upperLid: 0.35, lidTilt: -0.2, open: 0.35, slack: 1, mouthW: 0.9, curve: -0.2, teeth: 0.6, underEye: 0.9, gloom: 1, browInner: 0.1 }), // xác sống lờ đờ
  zombieMad: P({ blank: 1, upperLid: 0.25, lidTilt: 0.5, browInner: -0.9, browOuter: 0.3, open: 0.55, mouthW: 1.1, curve: -0.6, teeth: 1, underEye: 0.9, gloom: 1 }), // xác sống gầm
  zombieCurious: P({ blank: 1, upperLid: 0.2, browAsym: 0.8, open: 0.2, round: 0.5, mouthW: 0.7, underEye: 0.9, gloom: 1 }), // xác sống tò mò
  zombieDeadpan: P({ blank: 1, upperLid: 0.55, mouthW: 0.8, underEye: 0.9, gloom: 1 }), // xác sống mặt lạnh
};

export const face = (name: string, over: Partial<FaceParams> = {}): FaceParams => ({ ...(PRESETS[name] ?? PRESETS.neutral), ...over });

export const blendFace = (a: FaceParams, b: FaceParams, t: number): FaceParams => {
  const o: any = {};
  for (const k of Object.keys(Z)) o[k] = (a as any)[k] + ((b as any)[k] - (a as any)[k]) * t;
  return o;
};

const INK = "#1d1a1f";

export const Face: React.FC<{ p: FaceParams; uid: string; skin: string; skinShade: string; blink: number; talk?: number; mouthJitter?: number }> = ({ p, uid, skin, skinShade, blink, talk = 0 }) => {
  const els: React.ReactNode[] = [];
  const lidBase = Math.min(1, p.upperLid + blink * (1 - p.upperLid));
  // ---- Mắt ----
  for (const s of [-1, 1]) {
    const cx = s * 0.4, cy = 0;
    const rx = 0.2, ry = 0.23 * p.eyeOpen;
    const id = `${uid}e${s}`;
    if (p.squeeze > 0.5) {
      els.push(<path key={id + "sq"} d={`M${cx - s * 0.16} ${-0.12} L${cx + s * 0.1} 0 L${cx - s * 0.16} 0.12`} fill="none" stroke={INK} strokeWidth={0.07} strokeLinecap="round" strokeLinejoin="round" />);
      continue;
    }
    if (p.eyeHappy > 0.5) {
      els.push(<path key={id + "h"} d={`M${cx - 0.17} 0.06 Q${cx} -0.2 ${cx + 0.17} 0.06`} fill="none" stroke={INK} strokeWidth={0.07} strokeLinecap="round" />);
      continue;
    }
    // Đường mí trên: nghiêng theo lidTilt (dương = phía trong thấp → giận; âm = buồn)
    const lidIn = cy - ry + 2 * ry * Math.min(1, lidBase + p.lidTilt * 0.4);
    const lidOut = cy - ry + 2 * ry * Math.min(1, lidBase - p.lidTilt * 0.25);
    const inX = cx - s * rx * 1.4, outX = cx + s * rx * 1.4;
    els.push(
      <g key={id}>
        <defs><clipPath id={id}><ellipse cx={cx} cy={cy} rx={rx} ry={Math.max(0.02, ry)} /></clipPath></defs>
        {p.underEye > 0 && <path d={`M${cx - 0.2} ${0.2} Q${cx} ${0.34} ${cx + 0.2} ${0.2}`} fill="none" stroke={p.gloom > 0.5 ? "#4a3a52" : skinShade} strokeWidth={0.05 + 0.05 * p.underEye} opacity={0.35 + 0.5 * p.underEye} strokeLinecap="round" />}
        <ellipse cx={cx} cy={cy} rx={rx} ry={Math.max(0.02, ry)} fill={p.blank > 0.5 ? "#e8edd6" : "#fbf8f0"} />
        <g clipPath={`url(#${id})`}>
          {p.blank < 0.5 ? (
            <circle cx={cx + p.lookX * 0.09} cy={cy + p.lookY * 0.1} r={0.075 * p.pupil + 0.02} fill={INK} />
          ) : (
            <circle cx={cx + p.lookX * 0.06} cy={cy + p.lookY * 0.06} r={0.035} fill="#9aa08a" />
          )}
          <polygon points={`${inX},${cy - ry - 0.5} ${outX},${cy - ry - 0.5} ${outX},${lidOut} ${inX},${lidIn}`} fill={skin} />
          <polygon points={`${inX},${cy - ry - 0.5} ${outX},${cy - ry - 0.5} ${outX},${lidOut} ${inX},${lidIn}`} fill={skinShade} opacity={0.35} />
          {p.lowerLid > 0 && <rect x={cx - 0.3} y={cy + ry - 2 * ry * p.lowerLid * 0.5} width={0.6} height={1} fill={skin} />}
        </g>
        <ellipse cx={cx} cy={cy} rx={rx} ry={Math.max(0.02, ry)} fill="none" stroke={INK} strokeWidth={0.045} />
        <line x1={inX * 0.7 + cx * 0.3} y1={lidIn} x2={outX * 0.7 + cx * 0.3} y2={lidOut} stroke={INK} strokeWidth={lidBase > 0.05 ? 0.06 : 0} strokeLinecap="round" />
      </g>
    );
  }
  // ---- Lông mày ----
  for (const s of [-1, 1]) {
    const asym = s > 0 ? p.browAsym : 0;
    const yIn = -0.43 + p.browY - p.browInner * 0.13 - asym * 0.12;
    const yOut = -0.45 + p.browY - p.browOuter * 0.1 - asym * 0.16;
    els.push(<path key={`b${s}`} d={`M${s * 0.17} ${yIn} Q${s * 0.4} ${Math.min(yIn, yOut) - 0.06} ${s * 0.62} ${yOut}`} fill="none" stroke={INK} strokeWidth={0.085 * p.browW} strokeLinecap="round" />);
  }
  // ---- Miệng ----
  const mx = p.skew * 0.12, my = 0.64 + p.slack * 0.06;
  const hw = 0.3 * p.mouthW * (1 - 0.45 * p.round);
  const op = Math.max(0, p.open + talk * 0.18);
  const lY = my - p.curve * 0.08 + p.skew * 0.04, rY = my - p.curve * 0.08 - p.skew * 0.04;
  const midY = my + p.curve * 0.1;
  if (op < 0.04) {
    els.push(<path key="m" d={`M${mx - hw} ${lY} Q${mx} ${midY + p.wobble * 0.03} ${mx + hw} ${rY}`} fill="none" stroke={INK} strokeWidth={0.065} strokeLinecap="round" />);
  } else {
    const h = op * 0.32;
    const d = p.round > 0.6
      ? `M${mx} ${my - h * 0.55} C${mx + hw * 1.3} ${my - h * 0.55} ${mx + hw * 1.3} ${my + h * 0.7} ${mx} ${my + h * 0.7} C${mx - hw * 1.3} ${my + h * 0.7} ${mx - hw * 1.3} ${my - h * 0.55} ${mx} ${my - h * 0.55}Z`
      : `M${mx - hw} ${lY} Q${mx} ${midY - h * 0.35} ${mx + hw} ${rY} Q${mx + hw * 0.6} ${midY + h} ${mx} ${midY + h} Q${mx - hw * 0.6} ${midY + h} ${mx - hw} ${lY}Z`;
    els.push(
      <g key="m">
        <defs><clipPath id={`${uid}m`}><path d={d} /></clipPath></defs>
        <path d={d} fill="#3b1f24" />
        <g clipPath={`url(#${uid}m)`}>
          {p.teeth > 0 && <rect x={mx - hw} y={Math.min(lY, rY) - 0.3} width={hw * 2} height={0.3 + 0.07 * p.teeth} fill={p.gloom > 0.5 ? "#d8d1a8" : "#f6f1e6"} />}
          <ellipse cx={mx} cy={midY + h} rx={hw * 0.55} ry={h * 0.45} fill="#b5545e" />
        </g>
        <path d={d} fill="none" stroke={INK} strokeWidth={0.055} strokeLinejoin="round" />
      </g>
    );
  }
  // ---- Phụ kiện ----
  if (p.blush > 0) for (const s of [-1, 1]) els.push(<ellipse key={`bl${s}`} cx={s * 0.55} cy={0.32} rx={0.15} ry={0.07} fill="#e48a83" opacity={0.45 * p.blush} />);
  if (p.stress > 0) els.push(<path key="st" d="M-0.18 -0.7 Q0 -0.76 0.18 -0.7 M-0.13 -0.62 Q0 -0.67 0.13 -0.62" fill="none" stroke={INK} strokeWidth={0.035} opacity={p.stress} />);
  if (p.sweat > 0) els.push(<path key="sw" d="M0.78 -0.5 Q0.7 -0.32 0.78 -0.28 Q0.86 -0.32 0.78 -0.5Z" fill="#bfe1f2" stroke={INK} strokeWidth={0.03} opacity={p.sweat} />);
  if (p.tears > 0) for (const s of [-1, 1]) els.push(<path key={`t${s}`} d={`M${s * 0.42} 0.2 Q${s * 0.47} 0.5 ${s * 0.42} 0.7`} fill="none" stroke="#8fc8e8" strokeWidth={0.07} opacity={p.tears} strokeLinecap="round" />);
  return <g>{els}</g>;
};
