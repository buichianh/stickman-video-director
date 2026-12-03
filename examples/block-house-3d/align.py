#!/usr/bin/env python3
"""Find when each narration line starts, so every camera snap lands on its line.

  python3 align.py                         # audio/narration.mp3 -> audio/timings.json
  python3 align.py --estimate 48.96        # no audio yet: guess from word counts

With audio, ffmpeg's silencedetect finds the pauses; the N-1 longest pauses
(N = number of lines in audio/script.json) split the lines.
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
AUDIO = HERE / "audio"


def lines():
    return json.loads((AUDIO / "script.json").read_text())["lines"]


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def from_audio(path, n):
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=noise=-38dB:d=0.25", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    gaps = [(e - s, s, e) for s, e in zip(starts, ends) if s > 0.05]  # skip leading silence
    if len(gaps) < n - 1:
        raise SystemExit(f"only {len(gaps)} pauses found for {n} lines; lower the silence threshold")
    cut = sorted(sorted(gaps, reverse=True)[: n - 1], key=lambda g: g[1])
    first = ends[0] if starts and starts[0] <= 0.05 else 0.0
    return [round(first, 2)] + [round(g[2] - 0.05, 2) for g in cut]


def estimate(total, ls):
    # syllables (= words in Vietnamese) + pauses: ~0.75 s between lines, ~0.5 s per "..."
    words = [len(l.replace("...", " ").split()) for l in ls]
    pause = 0.75 * (len(ls) - 1) + 0.5 * sum(l.count("...") for l in ls) + 0.8
    per = (total - pause) / sum(words)
    t, out = 0.2, []
    for i, (l, w) in enumerate(zip(ls, words)):
        if i == len(ls) - 1:
            t += 0.8  # [pause] before the last line
        out.append(round(t, 2))
        t += w * per + 0.5 * l.count("...") + 0.75
    return out


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", default=str(AUDIO / "narration.mp3"))
    ap.add_argument("--estimate", type=float, help="audio length in seconds, when the file is not here yet")
    a = ap.parse_args()
    ls = lines()
    if a.estimate:
        total, starts, src = a.estimate, estimate(a.estimate, ls), "estimate"
    else:
        total, starts, src = duration(a.audio), from_audio(a.audio, len(ls)), "audio"
    (AUDIO / "timings.json").write_text(json.dumps({"source": src, "audioDuration": total, "starts": starts}, indent=2))
    for s, l in zip(starts, ls):
        print(f"{s:6.2f}s  {l}")
