// Shot: đọc ShotSpec (dữ liệu) → vẽ bối cảnh + nhân vật theo độ sâu + bóng tối + chỉnh màu + thoại + phụ đề.
import React from "react";
import { useCurrentFrame } from "remotion";
import { Cam, F, Item, W, H, proj } from "./projection";
import { NumKey, StepKey, autoBlink, rnd, step, track } from "./tracks";
import { Character, CharacterSpec, POSES, RIG_HEIGHT, lerpPose } from "../kits/Character";
import { PRESETS, blendFace } from "../kits/Face";
import { SetFn, SetState } from "../kits/sets/types";
import { street } from "../kits/sets/street";
import { livingRoom } from "../kits/sets/livingRoom";
import { store } from "../kits/sets/store";
import { bathroom } from "../kits/sets/bathroom";
import { Bubble } from "../kits/fx/Bubble";

const SETS: Record<string, SetFn> = { street, livingRoom, store, bathroom };

type N = NumKey[] | number;
export type ActorSpec = {
  who: string; x: N; z: N; y?: N;
  pose?: StepKey<string>[] | string; expr?: StepKey<string>[] | string;
  look?: N; lookY?: N; facing?: StepKey<"front" | "back">[] | "front" | "back";
  prop?: StepKey<string>[] | string; propHand?: "l" | "r";
  walk?: N; shamble?: number; tremble?: N; stepLen?: number; inPlace?: number;
  clip?: string; flip?: boolean; mode?: "flat" | "silhouette"; show?: N; look2?: never;
  over?: Partial<CharacterSpec>;
};
export type ShotSpec = {
  id: string; frames: number; set: "street" | "livingRoom" | "store" | "bathroom" | "card";
  cam?: { x?: N; y?: N; z?: N; roll?: N };
  light?: N; lamp?: N; tv?: N; door?: N; cupboard?: N; flicker?: N; shake?: N; night?: boolean;
  grade?: "dawn" | "warm" | "night" | "fluoro" | "reveal" | "none";
  actors?: ActorSpec[];
  bubbles?: { who: string; text: string; from: number; to: number; shout?: boolean; side?: number }[];
  captions?: { text: string; from: number; to: number }[];
  card?: { text: string; from: number; size?: number; color?: string; y?: number }[];
  sfx?: [number, string, number?][];
  music?: string;
  note?: string;
};

const GRADES: Record<string, { tint: string; a: number; bloom: number; vig: number }> = {
  dawn: { tint: "#ffb27a", a: 0.16, bloom: 0.16, vig: 0.5 },
  warm: { tint: "#ff9f5a", a: 0.12, bloom: 0.12, vig: 0.5 },
  night: { tint: "#2a3766", a: 0.38, bloom: 0.04, vig: 0.7 },
  fluoro: { tint: "#a9d9a0", a: 0.16, bloom: 0.08, vig: 0.55 },
  reveal: { tint: "#6f9a68", a: 0.3, bloom: 0.02, vig: 0.8 },
  none: { tint: "#000", a: 0, bloom: 0, vig: 0.4 },
};

const pos = (a: ActorSpec, f: number) => ({ x: track(a.x, f), z: track(a.z, f), y: track(a.y, f, 0) });

export const Shot: React.FC<{ spec: ShotSpec; cast: Record<string, CharacterSpec> }> = ({ spec, cast }) => {
  const f = useCurrentFrame();
  const sid = spec.id;
  const LB = 64; // thanh đen điện ảnh

  if (spec.set === "card") {
    return (
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <defs>
          <filter id={`${sid}grain`} x={0} y={0} width={W} height={H} filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={1} seed={Math.floor(f / 2)} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 0" /></filter>
        </defs>
        <rect width={W} height={H} fill="#141216" />
        {(spec.card ?? []).filter((l) => f >= l.from).map((l, i) => (
          <text key={i} x={W / 2} y={l.y ?? 560} fontSize={l.size ?? 96} textAnchor="middle" fontFamily="Archivo Black" fill={l.color ?? "#f3eddc"}>{l.text}</text>
        ))}
        <rect width={W} height={H} filter={`url(#${sid}grain)`} opacity={0.08} />
      </svg>
    );
  }

  // ---- Camera ----
  const cam: Cam = { x: track(spec.cam?.x, f, 0), y: track(spec.cam?.y, f, 1.4), z: track(spec.cam?.z, f, -3), roll: track(spec.cam?.roll, f, 0) };
  const shake = track(spec.shake, f, 0);
  const sx = shake ? (rnd(f * 1.3) - 0.5) * 26 * shake : 0, sy = shake ? (rnd(f * 2.1 + 5) - 0.5) * 20 * shake : 0;

  const st: SetState = {
    f, light: track(spec.light, f, 1), tv: track(spec.tv, f, 0), door: track(spec.door, f, 0), lamp: track(spec.lamp, f, 0),
    flicker: track(spec.flicker, f, 1), cupboard: track(spec.cupboard, f, 0), night: !!spec.night,
  };
  const set = SETS[spec.set](cam, st);

  // ---- Nhân vật ----
  const portalActors: Record<string, React.ReactNode[]> = {};
  const items: Item[] = [...set.items];
  const heads: Record<string, { x: number; y: number }> = {};
  (spec.actors ?? []).forEach((a, i) => {
    if (track(a.show, f, 1) < 0.5) return;
    const base = cast[a.who];
    const ch: CharacterSpec = { ...base, ...(a.over ?? {}) } as CharacterSpec;
    const p0 = pos(a, f);
    const pp = proj(cam, p0.x, p0.y, p0.z);
    if (pp.dz <= 0.3) return;
    const sc = (F * ch.heightM) / pp.dz / RIG_HEIGHT;
    // pha bước chân theo quãng đường đã đi → chân không trượt
    let dist = 0;
    for (let k = 1; k <= f; k++) { const q0 = pos(a, k - 1), q1 = pos(a, k); dist += Math.hypot(q1.x - q0.x, q1.z - q0.z); }
    dist += (a.inPlace ?? 0) * f / 30;
    const phase = (dist / (a.stepLen ?? 1.2)) * Math.PI * 2;
    const ps = step(a.pose, f, "idle");
    const tp = Math.min(1, ps.since / 7);
    const pose = lerpPose(POSES[ps.prev] ?? POSES.idle, POSES[ps.cur] ?? POSES.idle, tp < 1 ? 0.5 - Math.cos(tp * Math.PI) / 2 : 1);
    const es = step(a.expr, f, "neutral");
    const te = Math.min(1, es.since / 6);
    let fp = blendFace(PRESETS[es.prev] ?? PRESETS.neutral, PRESETS[es.cur] ?? PRESETS.neutral, te);
    fp = { ...fp, lookX: track(a.look, f, fp.lookX), lookY: track(a.lookY, f, fp.lookY) };
    const talking = (spec.bubbles ?? []).some((b) => b.who === a.who && f >= b.from && f < b.from + Math.min(b.to - b.from, 8 + b.text.length * 2.2));
    const talk = talking ? (Math.sin(f * 1.1) + 1) / 2 : 0;
    const prop = step(a.prop, f, "");
    const facing = step<"front" | "back">(a.facing as any, f, "front").cur;
    const el = (
      <g key={`${sid}a${i}`} transform={`translate(${pp.x.toFixed(2)} ${pp.y.toFixed(2)}) scale(${(a.flip ? -sc : sc).toFixed(5)} ${sc.toFixed(5)})`}>
        <ellipse cx={0} cy={0} rx={95} ry={16} fill="#000" opacity={0.22} />
        <Character spec={ch} pose={pose} face={fp} blink={autoBlink(f, i * 7 + 3)} talk={talk} facing={facing}
          prop={prop.cur ? { name: prop.cur, hand: a.propHand ?? "r" } : undefined} mode={a.mode}
          walk={phase} walkAmp={track(a.walk, f, 0)} shamble={a.shamble} tremble={track(a.tremble, f, 0)} f={f} uid={`${sid}c${i}`} />
      </g>
    );
    heads[a.who] = { x: pp.x, y: pp.y - sc * (RIG_HEIGHT - (pose.dy ?? 0)) };
    const portal = a.clip ? set.portals?.[a.clip] : undefined;
    if (portal && (portal.z === undefined || p0.z > portal.z)) (portalActors[a.clip!] ??= []).push({ z: p0.z, el } as any);
    else items.push({ z: p0.z, el });
  });
  items.sort((a, b) => b.z - a.z);

  const portals = Object.entries(set.portals ?? {}).map(([name, pt]) => {
    const acts = ((portalActors[name] ?? []) as any[]).sort((a, b) => b.z - a.z).map((x) => x.el);
    return (
      <g key={name}>
        <defs><clipPath id={`${sid}p${name}`}><polygon points={pt.clip} /></clipPath></defs>
        <g clipPath={`url(#${sid}p${name})`}>{pt.bg}{acts}</g>
      </g>
    );
  });

  const g = GRADES[spec.grade ?? "warm"];
  const dark = (1 - st.light) * 0.93;
  const boilSeed = Math.floor(f / 4); // nét "sôi" như vẽ tay, đổi mỗi 4 frame

  return (
    <svg width={W} height={H} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="skyDawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8e9bb2" /><stop offset="0.55" stopColor="#e3b99a" /><stop offset="1" stopColor="#f2d6b3" /></linearGradient>
        <radialGradient id="sunGlow"><stop offset="0" stopColor="#fff3d6" stopOpacity="0.95" /><stop offset="0.3" stopColor="#ffd9a0" stopOpacity="0.5" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></radialGradient>
        <linearGradient id="wallShade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.12" /><stop offset="1" stopColor="#000" stopOpacity="0.22" /></linearGradient>
        <linearGradient id="wallShadeV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.18" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.15" /></linearGradient>
        <linearGradient id="floorShade" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.25" /><stop offset="1" stopColor="#000" stopOpacity="0.05" /></linearGradient>
        <linearGradient id="mirrorSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dff" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0.2" /></linearGradient>
        <radialGradient id="tvGlow"><stop offset="0" stopColor="#bfe6ef" stopOpacity="0.5" /><stop offset="1" stopColor="#bfe6ef" stopOpacity="0" /></radialGradient>
        <radialGradient id="lampGlow"><stop offset="0" stopColor="#ffe2a3" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe2a3" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${sid}hole`}><stop offset="0" stopColor="#000" /><stop offset="0.45" stopColor="#000" stopOpacity="0.85" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${sid}vig`} cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity={g.vig} /></radialGradient>
        <radialGradient id={`${sid}bloom`} cx="0.3" cy="0.2" r="0.8"><stop offset="0" stopColor="#fff4dc" stopOpacity={g.bloom} /><stop offset="1" stopColor="#fff4dc" stopOpacity="0" /></radialGradient>
        <filter id={`${sid}boil`} x={0} y={0} width={W} height={H} filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency={0.022} numOctaves={2} seed={boilSeed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={4.5} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={`${sid}grain`} x={0} y={0} width={W} height={H} filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency={0.9} numOctaves={1} seed={Math.floor(f / 2)} />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0.9 0" />
        </filter>
        <filter id={`${sid}paper`} x={0} y={0} width={W} height={H} filterUnits="userSpaceOnUse">
          <feTurbulence type="fractalNoise" baseFrequency={0.035} numOctaves={3} seed={7} />
          <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.48  0 0 0 0 0.4  0 0 0 0.8 0" />
        </filter>
        <mask id={`${sid}dk`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
          <rect width={W} height={H} fill="#fff" />
          {(set.holes ?? []).map((h, i) => <circle key={i} cx={h.x} cy={h.y} r={Math.max(1, h.r)} fill={`url(#${sid}hole)`} />)}
        </mask>
      </defs>
      <rect width={W} height={H} fill="#111" />
      <g transform={`translate(${sx} ${sy}) rotate(${cam.roll ?? 0} ${W / 2} ${H / 2}) ${cam.roll ? `translate(${W / 2} ${H / 2}) scale(1.08) translate(${-W / 2} ${-H / 2})` : ""}`}>
        <g filter={`url(#${sid}boil)`}>
          {set.back}
          {portals}
          {items.map((it, i) => <React.Fragment key={i}>{it.el}</React.Fragment>)}
        </g>
        {dark > 0.005 && <rect width={W} height={H} fill="#0b0c16" opacity={dark} mask={`url(#${sid}dk)`} />}
        {set.lightShapes}
      </g>
      {/* chỉnh màu kiểu tranh vẽ: tint + bloom + giấy + vignette + hạt */}
      <rect width={W} height={H} fill={g.tint} opacity={g.a} style={{ mixBlendMode: "multiply" }} />
      <rect width={W} height={H} fill={`url(#${sid}bloom)`} style={{ mixBlendMode: "screen" }} />
      <rect width={W} height={H} filter={`url(#${sid}paper)`} opacity={0.1} style={{ mixBlendMode: "multiply" }} />
      <rect width={W} height={H} fill={`url(#${sid}vig)`} />
      <rect width={W} height={H} filter={`url(#${sid}grain)`} opacity={0.06} style={{ mixBlendMode: "overlay" }} />
      {/* thoại */}
      {(spec.bubbles ?? []).filter((b) => f >= b.from && f < b.to && heads[b.who]).map((b, i) => (
        <Bubble key={i} x={heads[b.who].x} y={Math.max(220, heads[b.who].y)} text={b.text} age={f - b.from} side={b.side ?? 1} shout={b.shout} />
      ))}
      <rect width={W} height={LB} fill="#0a090b" />
      <rect y={H - LB} width={W} height={LB} fill="#0a090b" />
      {/* phụ đề B6: Archivo Black, trắng, viền mực, cắt cứng theo cụm nghĩa */}
      {(spec.captions ?? []).filter((c) => f >= c.from && f < c.to).map((c, i) => (
        <text key={i} x={W / 2} y={H - LB - 46} fontSize={62} textAnchor="middle" fontFamily="Archivo Black" fill="#ffffff" stroke="#171319" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke">{c.text}</text>
      ))}
    </svg>
  );
};
