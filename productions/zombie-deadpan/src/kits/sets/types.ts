// Hợp đồng giữa Engine (Shot) và mọi bối cảnh.
import React from "react";
import { Cam, Item } from "../../engine/projection";

export type SetState = { f: number; light: number; tv: number; door: number; lamp: number; flicker: number; cupboard: number; night: boolean };
export type Hole = { x: number; y: number; r: number; soft?: number };
export type SetOutput = {
  back: React.ReactNode;                     // vẽ trước tiên (trời, sàn, tường)
  items: Item[];                             // vật trong không gian, sắp theo độ sâu cùng nhân vật
  portals?: Record<string, { clip: string; bg?: React.ReactNode; flip?: boolean; z?: number }>; // ô cửa / gương (toạ độ màn hình)
  holes?: Hole[];                            // vùng sáng khoét trong bóng tối
  lightShapes?: React.ReactNode;             // vệt sáng vẽ đè lên bóng tối
  front?: React.ReactNode;                   // tiền cảnh sát ống kính
};
export type SetFn = (cam: Cam, st: SetState) => SetOutput;
