// Đường ray dữ liệu: mọi chuyển động là hàm thuần của frame.
export type Ease = "linear" | "inOut" | "out" | "in" | "snap";
export type NumKey = [number, number, Ease?];
export type StepKey<T> = [number, T];

const ease = (e: Ease | undefined, t: number) => {
  switch (e) {
    case "linear": return t;
    case "out": return 1 - (1 - t) * (1 - t) * (1 - t);
    case "in": return t * t * t;
    case "snap": return t < 1 ? 0 : 1;
    default: return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // inOut
  }
};

// track: nội suy giữa các khoá số. Ease của khoá đích quyết định kiểu chuyển.
export const track = (v: NumKey[] | number | undefined, f: number, def = 0): number => {
  if (v === undefined) return def;
  if (typeof v === "number") return v;
  if (v.length === 0) return def;
  if (f <= v[0][0]) return v[0][1];
  for (let i = 1; i < v.length; i++) {
    const [f1, v1, e] = v[i];
    const [f0, v0] = v[i - 1];
    if (f <= f1) {
      if (e === "snap") return f < f1 ? v0 : v1;
      const t = f1 === f0 ? 1 : (f - f0) / (f1 - f0);
      return v0 + (v1 - v0) * ease(e, t);
    }
  }
  return v[v.length - 1][1];
};

// step: giá trị rời rạc (tư thế, biểu cảm). Trả cả giá trị trước để trộn mượt.
export const step = <T,>(v: StepKey<T>[] | T | undefined, f: number, def: T): { cur: T; prev: T; since: number } => {
  if (v === undefined) return { cur: def, prev: def, since: 9999 };
  if (!Array.isArray(v) || (v.length && !Array.isArray(v[0]))) return { cur: v as T, prev: v as T, since: 9999 };
  const arr = v as StepKey<T>[];
  let cur = arr[0][1], prev = arr[0][1], since = f - arr[0][0];
  for (let i = 0; i < arr.length; i++) {
    if (f >= arr[i][0]) { prev = i > 0 ? arr[i - 1][1] : arr[i][1]; cur = arr[i][1]; since = f - arr[i][0]; }
  }
  return { cur, prev, since };
};

// Hash giả ngẫu nhiên ổn định
export const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Chớp mắt tự nhiên: trả 0..1 (1 = nhắm)
export const autoBlink = (f: number, seed: number) => {
  const period = 95 + Math.floor(rnd(seed) * 70);
  const ph = (f + Math.floor(rnd(seed + 9) * period)) % period;
  if (ph < 3) return ph / 3; if (ph < 6) return 1 - (ph - 3) / 3; return 0;
};
