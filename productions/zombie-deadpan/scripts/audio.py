# Tổng hợp toàn bộ âm thanh "DAY 41" (không giọng nói): nhạc lounge deadpan + tiếng động theo shot.
# Đọc out/timeline.json (xuất từ shots.ts) → out/mix.wav
import json, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(41)
tl = json.load(open("out/timeline.json"))
TOT = tl["total"] + 0.5
N = int(TOT * SR)
mus = np.zeros((N, 2)); fx = np.zeros((N, 2))

def t_(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a=0.005, r=0.1):
    e = np.ones(n); ai = max(1, int(a * SR)); ri = max(1, min(n, int(r * SR)))
    e[:ai] = np.linspace(0, 1, ai); e[-ri:] *= np.linspace(1, 0, ri); return e
def add(buf, t0, x, vol=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    x = x[: len(buf) - i] * vol
    buf[i:i + len(x), 0] += x * (1 - max(0, pan)); buf[i:i + len(x), 1] += x * (1 + min(0, pan))
def mtof(m): return 440 * 2 ** ((m - 69) / 12)

# ---------- Tiếng động ----------
def groan(d=1.4, base=95):
    t = t_(d); f = base * (1 + 0.08 * np.sin(2 * np.pi * 3.1 * t) + 0.05 * np.sin(2 * np.pi * 0.7 * t)) * np.linspace(1.05, 0.85, len(t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = np.sign(np.sin(ph)) * 0.5 + np.sin(2 * ph) * 0.3 + noise(d) * 0.25
    y = bp(src, 300, 700) * 1.2 + bp(src, 850, 1300) * 0.6 + lp(noise(d), 500) * 0.2
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.7
    return y * e * 0.6
def thump():
    t = t_(0.45); y = np.sin(2 * np.pi * (70 - 30 * t) * t) * np.exp(-t * 11) + lp(noise(0.45), 300) * np.exp(-t * 20) * 0.6
    return y * 1.1
def sip():
    d = 0.7; t = t_(d); y = bp(noise(d), 1500, 5000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t))) * np.exp(-((t - 0.3) ** 2) / 0.03)
    return y * 0.7
def creak(d=0.9):
    t = t_(d); f = 220 + 120 * np.sin(2 * np.pi * 1.3 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 31 * t))) ; y = bp(y, 300, 3000)
    return y * env(len(t), 0.05, 0.3) * 0.35
def click():
    t = t_(0.06); return hp(noise(0.06), 2500) * np.exp(-t * 90) * 0.8
def can():
    t = t_(0.5); y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1250, 18), (2730, 25), (3900, 30)]) + hp(noise(0.5), 3000) * np.exp(-t * 60)
    return y * 0.25
def cantap():
    t = t_(0.25); return (np.sin(2 * np.pi * 900 * t) * np.exp(-t * 40) + lp(noise(0.25), 1500) * np.exp(-t * 50)) * 0.3
def scuff():
    d = 0.22; t = t_(d); return bp(noise(d), 300, 2500) * np.exp(-((t - 0.07) ** 2) / 0.002) * 0.35
def runsteps(d=1.6):
    o = np.zeros(int(d * SR))
    for k in range(int(d / 0.17)):
        s = scuff() * 1.3; i = int(k * 0.17 * SR); o[i:i + len(s)] += s[: len(o) - i]
    return o
def bang():
    t = t_(0.8); return (lp(noise(0.8), 900) * np.exp(-t * 9) * 1.2 + np.sin(2 * np.pi * 60 * t) * np.exp(-t * 7)) * 0.9
def stab():
    t = t_(1.6); y = sum(np.sin(2 * np.pi * mtof(m) * t) + 0.3 * np.sin(4 * np.pi * mtof(m) * t) for m in [60, 61, 66, 70])
    return y * np.exp(-t * 2.2) * 0.12
def panic():
    t = t_(2.5); return np.sin(2 * np.pi * (880 + 20 * np.sin(2 * np.pi * 7 * t)) * t) * 0.05 * env(len(t), 0.3, 1)
def swish():
    d = 0.35; t = t_(d); return bp(noise(d), 800, 5000) * np.sin(np.pi * t / d) ** 2 * 0.25
def ding():
    t = t_(1.5); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(1568, 3), (3136, 5), (2093, 4)]) * 0.18
def coin():
    t = t_(0.6); return (np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 12) + np.sin(2 * np.pi * 3700 * t) * np.exp(-t * 15) * 0.6) * 0.18
def printer():
    d = 1.2; t = t_(d); return bp(noise(d), 1200, 4000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * t))) * env(len(t), 0.02, 0.1) * 0.15
def sigh():
    d = 1.3; t = t_(d); return bp(noise(d), 400, 1600) * np.sin(np.pi * t / d) ** 2 * 0.3
def zap():
    d = 0.18; t = t_(d); return (np.sign(np.sin(2 * np.pi * 120 * t)) * 0.3 + hp(noise(d), 2000) * 0.6) * np.exp(-t * 14) * 0.5
def crow():
    d = 0.9; o = np.zeros(int(d * SR))
    for k in range(2):
        tt = t_(0.32); f = 900 - 300 * tt; ph = 2 * np.pi * np.cumsum(f) / SR
        y = bp(np.sign(np.sin(ph)) + noise(0.32) * 0.4, 600, 2500) * np.sin(np.pi * tt / 0.32) * 0.25
        i = int(k * 0.42 * SR); o[i:i + len(y)] += y[: len(o) - i]
    return o
def titlehit():
    t = t_(2.0); return (np.sin(2 * np.pi * 50 * t) * np.exp(-t * 3) * 0.9 + lp(noise(2.0), 200) * np.exp(-t * 6) * 0.5)
def drone(d=8):
    t = t_(d); y = np.sin(2 * np.pi * 55 * t) + np.sin(2 * np.pi * 58.3 * t) + 0.4 * np.sin(2 * np.pi * 110.5 * t)
    return y * env(len(t), 0.4, 1.5) * 0.18
# Nền kéo dài (theo độ dài còn lại của shot)
def wind(d): return lp(noise(d), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_(d) + 1)) * env(int(d * SR), 0.8, 0.8) * 0.35
def tv(d): return bp(noise(d), 2000, 8000) * env(int(d * SR), 0.05, 0.2) * 0.12
def clock(d):
    o = np.zeros(int(d * SR))
    for k in range(int(d)):
        s = hp(noise(0.03), 3000) * np.exp(-t_(0.03) * 150) * (0.5 if k % 2 else 0.35); i = int(k * SR); o[i:i + len(s)] += s[: len(o) - i]
    return o
def fluoro(d):
    t = t_(d); return (np.sin(2 * np.pi * 120 * t) * 0.6 + np.sin(2 * np.pi * 240 * t) * 0.3) * 0.04 * env(len(t), 0.05, 0.1)
def hum(d):
    t = t_(d); return (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 180 * t)) * 0.035 * env(len(t), 0.05, 0.1)
def brushing(d=6.5):
    d = min(d, 6.5); t = t_(d); return bp(noise(d), 2000, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 2.5 * t)) ** 2 * 0.18 * env(len(t), 0.05, 0.1)
def crickets(d):
    t = t_(d); g = (np.sin(2 * np.pi * 0.6 * t) > 0.3) * (np.sin(2 * np.pi * 30 * t) > 0)
    return np.sin(2 * np.pi * 4300 * t) * g * 0.03

LONG = {"wind": wind, "tv": tv, "clock": clock, "fluoro": fluoro, "hum": hum, "crickets": crickets, "brushing": brushing}
ONE = {"groan": lambda: groan(1.4, 95), "groan2": lambda: groan(1.8, 80), "thump": thump, "sip": sip, "creak": creak, "click": click, "can": can,
       "cantap": cantap, "scuff": scuff, "runsteps": runsteps, "bang": bang, "stab": stab, "panic": panic, "swish": swish, "ding": ding,
       "coin": coin, "print": printer, "sigh": sigh, "zap": zap, "crow": crow, "titlehit": titlehit, "drone": drone}

for s in tl["shots"]:
    end = s["start"] + s["dur"]
    for (t0, name, vol) in s["sfx"]:
        pan = float(rng.uniform(-0.3, 0.3))
        if name in LONG: add(fx, t0, LONG[name](end - t0), vol, pan * 0.3)
        elif name in ONE: add(fx, t0, ONE[name](), vol, pan)
        else: print("thiếu sfx:", name)

# ---------- Nhạc lounge deadpan (90 BPM, Cmaj7–Am7–Dm7–G7) ----------
BPM = 90; beat = 60 / BPM; bar = 4 * beat
CH = [[48, [64, 67, 71, 74]], [45, [64, 67, 72, 76]], [50, [65, 69, 72, 77]], [43, [65, 67, 71, 74]]]
def ep(m, d):  # đàn điện Rhodes đơn giản
    t = t_(d); f = mtof(m)
    y = np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 6)) * np.exp(-t * 2.2) + 0.15 * np.sin(4 * np.pi * f * t) * np.exp(-t * 5)
    return y * env(len(t), 0.004, 0.08)
def bass(m, d):
    t = t_(d); f = mtof(m); y = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 3)
    return lp(y, 600) * env(len(t), 0.004, 0.06)
def vib(m, d):
    t = t_(d); f = mtof(m); return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 8)) * np.exp(-t * 1.6) * (1 + 0.25 * np.sin(2 * np.pi * 5 * t)) * env(len(t), 0.003, 0.1)
def brush(d=0.25):
    t = t_(d); return bp(noise(d), 2500, 9000) * np.exp(-t * 18)
def hat():
    t = t_(0.05); return hp(noise(0.05), 7000) * np.exp(-t * 80)
MEL = [(0, 76, 1.5), (1.5, 74, 0.5), (2, 71, 2), (4, 72, 1), (5, 76, 3), (8, 77, 1.5), (9.5, 76, 0.5), (10, 74, 2), (12, 71, 4)]
def lounge_bar(k):
    o = np.zeros((int(bar * SR) + SR * 3, 2))
    root, notes = CH[k % 4]
    for b, dur in [(0, 1.4), (1.5, 1.2), (3, 0.9)]:
        for j, m in enumerate(notes): add(o, b * beat + j * 0.012, ep(m, dur * beat + 1.2), 0.07, -0.25 + j * 0.15)
    for b, m in enumerate([root, root + 7, root + 12, root + 7 if k % 2 else root + 4]): add(o, b * beat, bass(m - 12 + 12, beat * 0.95), 0.32)
    for b in [1, 3]: add(o, b * beat, brush(), 0.12, 0.2)
    for e in range(8): add(o, e * beat / 2 + (0.06 if e % 2 else 0), hat(), 0.05 if e % 2 else 0.08, -0.3)
    for (bt, m, d) in MEL:
        if int(bt // 4) == (k % 4) and (k // 4) % 2 == 1: add(o, (bt % 4) * beat, vib(m, d * beat + 0.8), 0.09, 0.3)
    return o
def ambient_pad(d):
    t = t_(d); y = (np.sin(2 * np.pi * 55 * t) + np.sin(2 * np.pi * 82.4 * t) * 0.6 + np.sin(2 * np.pi * 110.8 * t) * 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.1 * t))
    return lp(y, 400) * 0.06

# Cổng nhạc theo shot (cắt cụt ở cảnh gương — im lặng deadpan)
gate_l = np.zeros(N); gate_a = np.zeros(N)
for s in tl["shots"]:
    i0, i1 = int(s["start"] * SR), int((s["start"] + s["dur"]) * SR)
    if s["music"] == "lounge": gate_l[i0:i1] = 0.55 if s["id"] == "s18" else 1
    if s["music"] == "end": gate_l[i0:i1] = 1
    if s["music"] == "ambient": gate_a[i0:i1] = 1
def smooth(x, k):  # trung bình trượt bằng tổng tích luỹ (nhanh)
    c = np.cumsum(np.concatenate([np.zeros(k), x, np.zeros(k)])); y = (c[k:] - c[:-k]) / k
    return y[k // 2: k // 2 + len(x)]
gate_l = smooth(gate_l, int(0.03 * SR)); gate_a = smooth(gate_a, SR)
lounge = np.zeros((N + SR * 4, 2))
nb = int(TOT / bar) + 1
for b in range(nb): add(lounge, b * bar, lounge_bar(b)[:, 0], 1, -0.1)
# (kênh phải dùng bản trễ nhẹ cho rộng âm)
lounge[:, 1] = np.roll(lounge[:, 0], int(0.012 * SR))
lounge = lounge[:N]
# s18: nhạc nghe như phát từ phòng khác (lọc thấp)
s18 = next(s for s in tl["shots"] if s["id"] == "s18")
a, b_ = int(s18["start"] * SR), int((s18["start"] + s18["dur"]) * SR)
for c in range(2): lounge[a:b_, c] = lp(lounge[a:b_, c], 1400)
mus += lounge * gate_l[:, None]
pad = ambient_pad(TOT)[:N]; mus[:, 0] += pad * gate_a; mus[:, 1] += pad * gate_a
# hợp âm kết
endshot = tl["shots"][-1]
fin = sum(ep(m, 4) for m in [48, 60, 64, 67, 71, 74]) * 0.06
add(mus, endshot["start"] + 2.8, fin, 1)
# fade out cuối
fo = int(1.2 * SR); mus[N - fo - int(0.5 * SR):N - int(0.5 * SR)] *= np.linspace(1, 0, fo)[:, None]; mus[N - int(0.5 * SR):] = 0

mix = mus * 0.9 + fx
mix = np.tanh(mix * 1.4) / np.tanh(1.4)  # giới hạn mềm
mix *= 0.89 / max(1e-6, np.abs(mix).max())
wavfile.write("out/mix.wav", SR, (mix * 32767).astype(np.int16))
print("ok", mix.shape[0] / SR, "s")
