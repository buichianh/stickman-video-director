// Bảng màu & nét vẽ chung cho các bối cảnh (B6: màu mờ, nét mực dày không đều, ánh sáng mềm).
import React from "react";
export const INK = "#1d1a1f";
export const ink = (w: number, extra: any = {}) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const, ...extra });
export const Planks: React.FC<{ w: number; h: number; n?: number; color?: string; seed?: number }> = ({ w, h, n = 3, color = "#a77b52", seed = 1 }) => (
  <g>{Array.from({ length: n }).map((_, i) => {
    const y = -h * (0.2 + (0.6 * i) / Math.max(1, n - 1));
    const a = ((i * 37 + seed * 13) % 17) - 8;
    return <g key={i} transform={`translate(0 ${y}) rotate(${a})`}>
      <rect x={-w * 0.62} y={-11} width={w * 1.24} height={22} fill={color} {...ink(4)} />
      <circle cx={-w * 0.5} cy={0} r={3} fill={INK} /><circle cx={w * 0.5} cy={0} r={3} fill={INK} />
    </g>;
  })}</g>
);
