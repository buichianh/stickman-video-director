#!/usr/bin/env python3
"""Find when each narration line starts, so every camera snap lands on its line.

  python3 align.py                         # audio/narration.mp3 -> audio/timings.json
  python3 align.py --estimate 48.96        # no audio yet: guess from word counts

With audio, ffmpeg's silencedetect lists the pauses, and the sentence breaks are
the N-1 pauses that make each line's length best fit its word count.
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


def from_audio(path, ls):
    """Pick which pauses are sentence breaks. Pauses inside a sentence (commas,
    "...") can be as long as the breaks, so choose the n-1 cuts that make each
    line's length best match its word count, preferring longer pauses."""
    total = duration(path)
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=noise=-38dB:d=0.2", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    pauses = [(e, e - s) for s, e in zip(starts, ends) if s > 0.05 and e < total - 0.3]
    first = ends[0] if starts and starts[0] <= 0.05 else 0.0
    n = len(ls)
    if len(pauses) < n - 1:
        raise SystemExit(f"only {len(pauses)} pauses found for {n} lines; lower the silence threshold")
    words = [len(l.replace("...", " ").split()) for l in ls]
    rate = (total - first) / sum(words)
    exp = [w * rate for w in words]
    cand = [(first, 0.0)] + pauses          # candidate line starts (time, pause length)
    INF = float("inf")
    # best[i][j]: line i starts at cand[j]
    best = [[INF] * len(cand) for _ in range(n)]
    back = [[-1] * len(cand) for _ in range(n)]
    best[0][0] = 0.0
    for i in range(1, n):
        for j in range(1, len(cand)):
            for k in range(j):
                if best[i - 1][k] == INF:
                    continue
                d = cand[j][0] - cand[k][0]
                cost = best[i - 1][k] + (d - exp[i - 1]) ** 2 / exp[i - 1] - 2.0 * cand[j][1]
                if cost < best[i][j]:
                    best[i][j], back[i][j] = cost, k
    def total_cost(j):
        last = total - cand[j][0]
        return best[n - 1][j] + (last - exp[n - 1]) ** 2 / exp[n - 1]
    j = min(range(len(cand)), key=total_cost)
    idx = [j]
    for i in range(n - 1, 0, -1):
        j = back[i][j]
        idx.append(j)
    idx.reverse()
    return [round(max(0.0, cand[j][0] - (0.05 if j else 0)), 2) for j in idx]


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
        total, starts, src = duration(a.audio), from_audio(a.audio, ls), "audio"
    (AUDIO / "timings.json").write_text(json.dumps({"source": src, "audioDuration": total, "starts": starts}, indent=2))
    for s, l in zip(starts, ls):
        print(f"{s:6.2f}s  {l}")
