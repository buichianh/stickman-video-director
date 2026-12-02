// Phép chiếu phối cảnh: thế giới 3D (mét) → màn hình 2D (pixel).
// Giống nhìn qua khung cửa sổ: vật càng xa (dz lớn) thì càng nhỏ và càng "dịch chậm" khi máy quay trượt ngang → đó chính là parallax.
import React from "react";

export const W = 1920, H = 1080;
export const F = 1300;           // tiêu cự (pixel)
export const CX = 960, HY = 560; // tâm ảnh và đường chân trời

export type Cam = { x: number; y: number; z: number; roll?: number };
export type Item = { z: number; el: React.ReactNode };

export const proj = (c: Cam, X: number, Y: number, Z: number) => {
  const dz = Z - c.z;
  return { x: CX + (F * (X - c.x)) / dz, y: HY - (F * (Y - c.y)) / dz, dz };
};

// Mặt phẳng cắt gần: vật sau lưng/ sát camera bị bỏ.
export const nearZ = (c: Cam) => c.z + 0.25;

// Đa giác 3D → chuỗi điểm SVG
export const poly = (c: Cam, pts: [number, number, number][]) =>
  pts.map(([x, y, z]) => { const p = proj(c, x, y, Math.max(z, c.z + 0.05)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");

// Đoạn thẳng 3D
export const seg = (c: Cam, a: [number, number, number], b: [number, number, number]) => {
  const p = proj(c, ...a), q = proj(c, ...b);
  return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
};

// "Tấm bìa" đặt trong 3D: vẽ con bên trong bằng đơn vị cm, gốc (0,0) tại điểm (X,Y,Z), y âm = lên.
// Nét vẽ cũng thu nhỏ theo độ sâu → vật gần nét đậm, vật xa nét mảnh (đúng chất tranh vẽ tay).
export const Board: React.FC<{ c: Cam; x: number; y: number; z: number; children: React.ReactNode; flip?: boolean }> = ({ c, x, y, z, children, flip }) => {
  const p = proj(c, x, y, z);
  if (p.dz <= 0.25) return null;
  const s = F / p.dz / 100;
  return React.createElement("g", { transform: `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(${(flip ? -s : s).toFixed(5)} ${s.toFixed(5)})` }, children);
};
export const board = (c: Cam, x: number, y: number, z: number, el: React.ReactNode, flip = false): Item | null =>
  z - c.z > 0.25 ? { z, el: React.createElement(Board as any, { c, x, y, z, flip, key: `${x}:${y}:${z}` }, el) } : null;
