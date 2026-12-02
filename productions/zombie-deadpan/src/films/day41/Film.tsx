import React, { useEffect, useState } from "react";
import { AbsoluteFill, Series, continueRender, delayRender, staticFile } from "remotion";
import { Shot } from "../../engine/Shot";
import { CAST } from "./cast";
import { SHOTS } from "./shots";

// Nạp font Archivo Black (phông phụ đề B6) trước khi render
const useFont = () => {
  const [h] = useState(() => delayRender("font"));
  useEffect(() => {
    const ff = new FontFace("Archivo Black", `url(${staticFile("ArchivoBlack.ttf")})`);
    ff.load().then((f) => { (document.fonts as any).add(f); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
};

export const Film: React.FC<{ only?: string }> = ({ only }) => {
  useFont();
  const list = only ? SHOTS.filter((s) => s.id === only) : SHOTS;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Series>
        {list.map((s) => (
          <Series.Sequence key={s.id} durationInFrames={s.frames}>
            <Shot spec={s} cast={CAST} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};
