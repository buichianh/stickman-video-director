import React from "react";
import { Composition } from "remotion";
import { Film } from "./films/day41/Film";
import { SHOTS, TOTAL } from "./films/day41/shots";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="DayFortyOne" component={Film} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
    {SHOTS.map((s) => (
      <Composition key={s.id} id={`shot-${s.id}`} component={Film as any} defaultProps={{ only: s.id }} durationInFrames={s.frames} fps={30} width={1920} height={1080} />
    ))}
  </>
);
