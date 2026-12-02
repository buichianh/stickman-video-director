// Bong bóng thoại kiểu truyện tranh, nét mực, bật nhẹ khi xuất hiện.
import React from "react";
export const Bubble: React.FC<{ x: number; y: number; text: string; age: number; side?: number; scale?: number; shout?: boolean }> = ({ x, y, text, age, side = 1, scale = 1, shout }) => {
  const pop = age < 5 ? 0.7 + 0.3 * (age / 5) + (age > 2 ? 0.06 : 0) : 1;
  const fs = 46 * scale;
  const w = Math.max(160, text.length * fs * (text === text.toUpperCase() ? 0.74 : 0.6)) + 60 * scale, h = fs + 56 * scale;
  const bx = x + side * (w * 0.35), by = y - h * 0.5 - 40 * scale;
  const tail = `M${x + side * 10} ${y - 10} L${bx - side * w * 0.12} ${by + h * 0.4} L${bx + side * w * 0.05} ${by + h * 0.4} Z`;
  const r = shout ? 6 : h / 2;
  return (
    <g transform={`translate(${bx} ${by}) scale(${pop}) translate(${-bx} ${-by})`}>
      <path d={tail} fill="#fbf8f0" stroke="#1d1a1f" strokeWidth={6} strokeLinejoin="round" />
      <rect x={bx - w / 2} y={by - h / 2} width={w} height={h} rx={r} fill="#fbf8f0" stroke="#1d1a1f" strokeWidth={6} />
      <path d={tail} fill="#fbf8f0" transform={`translate(0 -6)`} />
      <text x={bx} y={by + fs * 0.36} fontSize={fs} textAnchor="middle" fontFamily="Archivo Black" fill="#1d1a1f">{text}</text>
    </g>
  );
};
