// KỊCH BẢN "DAY 41" — mỗi shot là dữ liệu. Frame tính từ đầu shot, 30fps.
// Muốn sửa: đổi số trong cam (máy quay), actors (ai, ở đâu, tư thế, biểu cảm), captions (phụ đề), sfx (âm thanh).
import { ShotSpec, ActorSpec } from "../../engine/Shot";
import { NumKey } from "../../engine/tracks";
import { DALE_TRUE } from "./cast";

// Xác sống lết: tay giơ, bước ngắn, lắc lư
const Z = (who: string, x: any, z: any, extra: Partial<ActorSpec> = {}): ActorSpec =>
  ({ who, x, z, pose: "zombie", expr: "zombie", walk: 0.9, shamble: 1, stepLen: 0.55, inPlace: 0.25, ...extra });

// Tiếng bước chân đều đặn
const steps = (from: number, to: number, every: number, name = "scuff", vol = 0.5): [number, string, number][] => {
  const o: [number, string, number][] = [];
  for (let f = from; f < to; f += every) o.push([Math.round(f), name, vol]);
  return o;
};
// Xen kẽ hai tư thế (đánh răng…)
const alt = (a: string, b: string, from: number, to: number, every: number): [number, string][] => {
  const o: [number, string][] = [];
  for (let f = from, i = 0; f < to; f += every, i++) o.push([f, i % 2 ? b : a]);
  return o;
};

// Đèn chập chờn; khi tối, gương lộ "Dale thật". Từ frame 176 đèn sáng lại nhưng gương giữ sự thật.
const flick: NumKey[] = [[0, 1], [140, 0, "snap"], [146, 1, "snap"], [152, 0, "snap"], [155, 1, "snap"], [168, 0, "snap"], [176, 1, "snap"]];
const showNormal: NumKey[] = [[0, 1], [140, 0, "snap"], [146, 1, "snap"], [152, 0, "snap"], [155, 1, "snap"], [168, 0, "snap"]];
const showTrue: NumKey[] = [[0, 0], [140, 1, "snap"], [146, 0, "snap"], [152, 1, "snap"], [155, 0, "snap"], [168, 1, "snap"]];

export const SHOTS: ShotSpec[] = [
  // 1. Toàn cảnh phố, máy trượt ngang → parallax nhiều lớp
  { id: "s01", frames: 240, set: "street", grade: "dawn", music: "ambient",
    cam: { x: [[0, -16], [240, -5.5, "linear"]], y: 1.75, z: -4 },
    actors: [
      Z("z1", [[0, -21], [240, -17.5]], 12.2),
      Z("nana", [[0, -9], [240, -11.5]], 10.4, { expr: "zombieDeadpan" }),
      Z("jog", [[0, -5], [240, -3.6]], 13.6),
      Z("z2", [[0, -17], [240, -15]], 9.4),
      Z("gary", [[0, -1], [240, 1.2]], 14.2),
    ],
    captions: [{ text: "DAY 41.", from: 20, to: 100 }, { text: "THE WORLD ENDED ON A TUESDAY.", from: 115, to: 232 }],
    sfx: [[0, "wind", 1], [12, "crow", 0.6], [45, "groan", 0.5], [150, "groan2", 0.45], [200, "crow", 0.4]] },

  // 2. Thẻ tên phim
  { id: "s02", frames: 90, set: "card", music: "ambient",
    card: [{ text: "DALE IS FINE.", from: 8, size: 132 }], sfx: [[8, "titlehit", 0.9]] },

  // 3. Phòng khách, buổi sáng: Dale ngồi sofa, tivi rè
  { id: "s03", frames: 240, set: "livingRoom", grade: "warm", music: "lounge",
    cam: { x: [[0, 0.7], [240, 0.45]], y: 1.3, z: [[0, -1.9], [240, -0.5, "linear"]] },
    light: 0.82, tv: 0.7, lamp: 0.4,
    actors: [{ who: "dale", x: 0.42, z: 4.72, pose: [[0, "sitMug"], [150, "sitSip"], [190, "sitMug"]], prop: "mug", expr: [[0, "deadpan"], [150, "sip"], [190, "deadpan"]], look: -0.7 }],
    captions: [{ text: "DALE LIVES ALONE.", from: 20, to: 110 }, { text: "DALE HAS A ROUTINE.", from: 125, to: 232 }],
    sfx: [[0, "tv", 0.35], [0, "clock", 0.3], [158, "sip", 0.8]] },

  // 4. Cận Dale — xác sống Gary dán mặt vào cửa sổ phía sau. Dale không phản ứng.
  { id: "s04", frames: 210, set: "livingRoom", grade: "warm", music: "lounge",
    cam: { x: 0.2, y: 1.12, z: [[0, 3.05], [210, 3.3, "linear"]] },
    light: 0.82, tv: 0.7, lamp: 0.4,
    shake: [[0, 0], [95, 0], [96, 0.5, "snap"], [102, 0], [120, 0], [121, 0.5, "snap"], [127, 0], [145, 0], [146, 0.6, "snap"], [152, 0]],
    actors: [
      { who: "gary", x: -1.5, z: 6.35, y: 0.22, clip: "window", pose: "zombie", expr: "zombieMad", look: 0.9, show: [[0, 0], [88, 1, "snap"]], tremble: 0.5 },
      { who: "dale", x: 0.42, z: 4.72, pose: [[0, "sitMug"], [40, "sitSip"], [78, "sitMug"], [172, "sitSip"], [205, "sitMug"]], prop: "mug",
        expr: [[0, "deadpan"], [40, "sip"], [78, "deadpan"], [172, "sip"]], look: [[0, -0.5], [60, 0]] },
    ],
    captions: [{ text: "7:00 AM — COFFEE.", from: 12, to: 84 }, { text: "7:01 AM — GARY.", from: 150, to: 206 }],
    sfx: [[48, "sip", 0.8], [90, "groan", 0.8], [96, "thump", 1], [121, "thump", 1], [146, "thump", 1], [178, "sip", 0.8]] },

  // 5. Cận cửa sổ: Gary gầm… rồi chán.
  { id: "s05", frames: 150, set: "livingRoom", grade: "warm", music: "lounge",
    cam: { x: -1.45, y: 1.5, z: [[0, 4.15], [150, 4.4, "linear"]] },
    light: 0.82, tv: 0.7, lamp: 0.4,
    actors: [{ who: "gary", x: -1.5, z: 6.35, y: 0.22, clip: "window", pose: [[0, "zombie"], [75, "zombieLow"]], expr: [[0, "zombieMad"], [60, "zombieCurious"], [105, "zombieDeadpan"]], look: [[0, 0.9], [100, 0.3]] }],
    captions: [{ text: "RULE 1: STAY CALM.", from: 70, to: 146 }],
    sfx: [[4, "groan2", 0.9], [18, "thump", 0.9], [36, "thump", 0.8], [100, "sigh", 0.6]] },

  // 6. Tủ bếp: còn đúng một lon đậu.
  { id: "s06", frames: 180, set: "livingRoom", grade: "warm", music: "lounge",
    cam: { x: -3.5, y: 1.62, z: 3.76 },
    light: 0.85, lamp: 0.4, cupboard: [[0, 0], [22, 0], [44, 1], [95, 1], [96, 2, "snap"]],
    actors: [{ who: "dale", x: -3.3, z: 5.3, facing: [[0, "back"], [100, "front"]], pose: [[0, "idle"], [14, "reachUp"], [96, "holdCan"]], prop: [[0, ""], [100, "can"]], expr: "deadpan" }],
    captions: [{ text: "RULE 2: RATION FOOD.", from: 12, to: 96 }, { text: "HE HAS ONE CAN.", from: 112, to: 176 }],
    sfx: [[24, "creak", 0.6], [88, "can", 0.8], [140, "cantap", 0.5]] },

  // 7. Cửa chính mở — ánh sáng ngoài trời, xác sống lảng vảng. Dale bước ra.
  { id: "s07", frames: 150, set: "livingRoom", grade: "warm", music: "lounge",
    cam: { x: 2.3, y: 1.45, z: 1.35 }, light: 0.72, lamp: 0.3,
    door: [[0, 0], [14, 0], [52, 1]],
    actors: [
      Z("z1", [[0, 3.6], [150, 3.0]], 10.5, { clip: "door" }),
      Z("nana", [[0, 2.4], [150, 2.9]], 12.5, { clip: "door" }),
      { who: "dale", x: 3.05, z: [[0, 5.0], [62, 5.0], [148, 7.4, "linear"]], facing: "back", pose: [[0, "idle"], [8, "open"], [52, "holdMug"]], prop: "mug", walk: [[0, 0], [62, 0], [64, 1]], clip: "door" },
    ],
    captions: [{ text: "RULE 3: ONLY GO OUT IF NECESSARY.", from: 10, to: 82 }, { text: "HE WAS OUT OF COFFEE.", from: 92, to: 148 }],
    sfx: [[2, "click", 0.7], [7, "click", 0.7], [12, "click", 0.7], [16, "creak", 0.9], [30, "wind", 0.8], [60, "groan", 0.5], ...steps(66, 148, 19)] },

  // 8. Giữa phố: Dale đi về phía camera, xác sống xung quanh mặc kệ. Máy lùi → chiều sâu.
  { id: "s08", frames: 300, set: "street", grade: "dawn", music: "lounge",
    cam: { x: [[0, 0.4], [300, 0.1]], y: 1.55, z: [[0, -3.2], [300, 1.0, "linear"]] },
    actors: [
      { who: "dale", x: [[0, 0.1], [300, -0.15]], z: [[0, 13], [300, 5.0, "linear"]], walk: 1, pose: "holdMug", prop: "mug", expr: "deadpan", stepLen: 1.1 },
      Z("jog", [[0, 1.2], [300, 1.15]], [[0, 14.2], [300, 6.3, "linear"]], { walk: 1, inPlace: 0 }),
      Z("z1", [[0, -7.5], [300, -2.6]], 9.6, { look: [[0, 1], [150, 0.4]] }),
      Z("nana", [[0, 5.6], [300, 2.8]], 8.1, { expr: [[0, "zombie"], [150, "zombieCurious"], [200, "zombie"]], look: [[0, -1]] }),
      Z("z2", [[0, 9], [300, 4.8]], 11.6),
      Z("gary", [[0, -4.5], [300, -6.2]], 12.8),
    ],
    captions: [{ text: "THEY NEVER REALLY BOTHERED HIM.", from: 40, to: 150 }, { text: "HE ASSUMED IT WAS HIS PERSONALITY.", from: 165, to: 292 }],
    sfx: [[0, "wind", 0.8], [30, "groan", 0.6], [120, "groan2", 0.5], [210, "groan", 0.6], [250, "crow", 0.4], ...steps(0, 300, 21)] },

  // 9. Hai "người" đi cạnh nhau. Chào buổi sáng.
  { id: "s09", frames: 150, set: "street", grade: "dawn", music: "lounge",
    cam: { x: 0.55, y: 1.45, z: [[0, 5.3], [150, 4.0, "linear"]] },
    actors: [
      { who: "dale", x: 0.05, z: [[0, 7.9], [150, 6.6, "linear"]], walk: 1, pose: "holdMug", prop: "mug", expr: "deadpan", look: [[0, 0], [40, 0], [48, 1], [100, 1], [108, 0]], stepLen: 1.1 },
      Z("jog", 1.05, [[0, 8.05], [150, 6.75, "linear"]], { walk: 1, inPlace: 0, look: [[0, 0], [20, -1], [130, -1], [140, 0]] }),
    ],
    bubbles: [{ who: "dale", text: "Morning.", from: 54, to: 92 }, { who: "jog", text: "Hhhrnn.", from: 98, to: 136 }],
    sfx: [[0, "wind", 0.6], [100, "groan", 0.7], ...steps(0, 150, 21)] },

  // 10. Siêu thị: thu ngân xác sống Stan.
  { id: "s10", frames: 240, set: "store", grade: "fluoro", music: "lounge",
    cam: { x: 1.0, y: 1.55, z: [[0, -1.3], [240, -0.6, "linear"]] },
    flicker: [[0, 1], [70, 0, "snap"], [74, 1, "snap"], [160, 0, "snap"], [163, 1, "snap"], [167, 0, "snap"], [171, 1, "snap"]],
    actors: [
      { who: "stan", x: -1.25, z: 3.85, pose: "counter", expr: "zombieDeadpan", look: [[0, 0], [40, 0.5]] },
      { who: "dale", x: -0.15, z: 2.75, facing: "back", pose: [[0, "idle"], [44, "give"], [76, "idle"]], prop: [[0, "can"], [62, ""]] },
      Z("nana", [[0, 1.1], [240, 2.3]], 6.6),
      Z("z1", -3.7, 6.2, { walk: 0.5 }),
    ],
    bubbles: [{ who: "dale", text: "Just the beans.", from: 40, to: 96 }, { who: "stan", text: "Hhhrnn.", from: 104, to: 140, side: -1 }, { who: "dale", text: "Keep the change.", from: 152, to: 204 }],
    captions: [{ text: "RULE 4: BE POLITE.", from: 208, to: 238 }],
    sfx: [[0, "fluoro", 0.5], [62, "can", 0.8], [70, "zap", 0.4], [106, "groan", 0.6], [146, "ding", 0.8], [160, "zap", 0.4], [196, "coin", 0.7]] },

  // 11. Người sống sót Priya xông vào.
  { id: "s11", frames: 180, set: "store", grade: "fluoro", music: "lounge",
    cam: { x: 1.6, y: 1.55, z: -0.7 }, shake: [[0, 0], [40, 0], [41, 1, "snap"], [52, 0]],
    actors: [
      { who: "priya", x: [[0, 4.3], [48, 3.6], [180, 3.4]], z: [[0, 11], [48, 6.4, "out"], [180, 6.3]], pose: [[0, "batUp"], [60, "batReady"]], prop: "bat", expr: "terror", walk: [[0, 1], [48, 1], [54, 0]], tremble: 1, clip: "door", look: -1 },
      { who: "stan", x: -1.25, z: 3.85, pose: "counter", expr: [[0, "zombieDeadpan"], [52, "zombieMad"]], look: [[0, 0], [50, 1]] },
      { who: "dale", x: -0.15, z: 2.75, facing: [[0, "back"], [78, "front"]], pose: "idle", expr: "deadpan", look: 1 },
      Z("nana", [[0, 2.3], [180, 2.9]], [[0, 6.6], [180, 6.4]], { expr: [[0, "zombie"], [50, "zombieMad"]], look: 1 }),
      Z("z1", [[0, -3.7], [180, -2.2]], 6.2, { expr: [[0, "zombie"], [55, "zombieMad"]], look: 1 }),
    ],
    captions: [{ text: "OTHER SURVIVORS WERE LESS CALM.", from: 84, to: 176 }],
    sfx: [[0, "fluoro", 0.5], [6, "runsteps", 0.7], [40, "bang", 1], [42, "stab", 0.8], [58, "groan2", 0.8], [70, "groan", 0.7], [96, "groan2", 0.6]] },

  // 12. Cận Priya
  { id: "s12", frames: 120, set: "store", grade: "fluoro", music: "lounge",
    cam: { x: 3.2, y: 1.4, z: [[0, 4.6], [120, 4.8]] }, shake: 0.15,
    actors: [{ who: "priya", x: 3.4, z: 6.3, pose: "batReady", prop: "bat", expr: "terror", tremble: 1.3, look: -1 }],
    bubbles: [{ who: "priya", text: "HOW ARE THEY NOT EATING YOU?!", from: 8, to: 116, shout: true, side: -1 }],
    sfx: [[0, "fluoro", 0.5], [6, "panic", 0.7], [30, "groan", 0.5]] },

  // 13. Cận Dale: "Tự tin."
  { id: "s13", frames: 120, set: "store", grade: "fluoro", music: "lounge",
    cam: { x: -0.05, y: 1.38, z: 1.15 },
    actors: [
      { who: "stan", x: -1.0, z: 3.85, pose: "counter", expr: "zombieMad", look: 1 },
      { who: "dale", x: -0.15, z: 2.75, pose: [[0, "idle"], [44, "shrug"], [86, "idle"]], expr: [[0, "deadpan"], [44, "unimpressed"], [90, "deadpan"]], look: 0.8 },
    ],
    bubbles: [{ who: "dale", text: "Confidence.", from: 30, to: 112 }],
    sfx: [[0, "fluoro", 0.5], [44, "swish", 0.6]] },

  // 14. Đám xác sống đuổi Priya ra ngoài. Stan đưa hoá đơn.
  { id: "s14", frames: 180, set: "store", grade: "fluoro", music: "lounge",
    cam: { x: 1.3, y: 1.55, z: [[0, -0.9], [180, -0.6]] },
    actors: [
      { who: "priya", x: [[0, 3.4], [40, 4.3]], z: [[0, 6.3], [44, 11, "in"]], walk: 1, pose: "batUp", prop: "bat", expr: "terror", clip: "door", show: [[0, 1], [46, 0, "snap"]] },
      Z("nana", [[0, 2.9], [180, 4.2]], [[0, 6.4], [180, 9.6]], { clip: "door", expr: "zombieMad", walk: 1 }),
      Z("z1", [[0, -2.2], [180, 2.6]], [[0, 6.2], [180, 7.6]], { expr: "zombieMad", walk: 1 }),
      { who: "stan", x: -1.25, z: 3.85, pose: [[0, "counter"], [92, "give"]], prop: [[0, ""], [96, "receipt"]], expr: "zombieDeadpan", look: [[0, 1], [70, 0]] },
      { who: "dale", x: -0.15, z: 2.75, facing: [[0, "front"], [66, "back"]], pose: "idle", expr: "deadpan", look: 1 },
    ],
    captions: [{ text: "SHE WAS FINE.", from: 60, to: 112 }, { text: "PROBABLY.", from: 120, to: 176 }],
    sfx: [[0, "fluoro", 0.5], [2, "runsteps", 0.6], [20, "groan2", 0.8], [40, "groan", 0.6], [90, "print", 0.7]] },

  // 15. Phòng tắm, đêm. Đèn chập chờn… gương cho thấy sự thật.
  { id: "s15", frames: 300, set: "bathroom", grade: "night", music: "none", night: true,
    cam: { x: 0.8, y: 1.55, z: [[0, -0.7], [300, -0.35, "linear"]] },
    light: 0.5, flicker: flick,
    actors: [
      { who: "dale", x: -0.22, z: 0.95, facing: "back", pose: [...alt("brush", "brush2", 0, 196, 6), [196, "idle"]], prop: [[0, "brush"], [196, ""]] },
      { who: "dale", x: -0.22, z: 2.25, flip: true, clip: "mirror", pose: [...alt("brush", "brush2", 0, 196, 6), [196, "idle"]], prop: [[0, "brush"], [196, ""]],
        expr: "deadpan", show: showNormal },
      { who: "dale", over: DALE_TRUE, x: -0.22, z: 2.25, flip: true, clip: "mirror", pose: [...alt("brush", "brush2", 0, 196, 6), [196, "idle"]], prop: [[0, "brush"], [196, ""]],
        expr: [[0, "deadpan"], [200, "huh"]], show: showTrue },
    ],
    captions: [{ text: "DAY 41. 11 PM.", from: 15, to: 92 }],
    sfx: [[0, "hum", 0.6], [0, "brushing", 0.7], [140, "zap", 0.9], [152, "zap", 0.7], [168, "zap", 0.9], [176, "drone", 0.9]] },

  // 16. Qua vai Dale: kiểm tra vết băng… rồi mạch.
  { id: "s16", frames: 210, set: "bathroom", grade: "reveal", music: "none", night: true,
    cam: { x: 0.62, y: 1.52, z: 0.05 }, light: 0.5,
    actors: [
      { who: "dale", x: -0.22, z: 0.95, facing: "back", pose: [[0, "idle"], [20, "showArm"], [88, "pulse"], [176, "idle"]] },
      { who: "dale", over: DALE_TRUE, x: -0.22, z: 2.25, flip: true, clip: "mirror", pose: [[0, "idle"], [20, "showArm"], [88, "pulse"], [176, "idle"]],
        expr: [[0, "huh"], [26, "dumbfounded"], [60, "deadpan"], [96, "deadpan"], [150, "huh"]], look: [[0, 0], [24, 0.8], [70, 0]] },
    ],
    captions: [{ text: "DALE CHECKED HIS PULSE.", from: 96, to: 158 }, { text: "HE DID NOT FIND ONE.", from: 166, to: 207 }],
    sfx: [[0, "hum", 0.6], [0, "drone", 0.35], [22, "swish", 0.5], [90, "swish", 0.4], [110, "clock", 0.6]] },

  // 17. Cận gương: "Hử."
  { id: "s17", frames: 120, set: "bathroom", grade: "reveal", music: "none", night: true,
    cam: { x: -0.2, y: 1.62, z: [[0, 1.0], [120, 1.08]] }, light: 0.5,
    actors: [{ who: "dale", over: DALE_TRUE, x: -0.22, z: 2.25, flip: true, clip: "mirror", pose: [[0, "idle"], [62, "shrug"], [100, "idle"]], expr: [[0, "deadpan"], [44, "huh"], [90, "deadpan"]] }],
    captions: [{ text: "HUH.", from: 50, to: 116 }],
    sfx: [[0, "hum", 0.6], [62, "swish", 0.5]] },

  // 18. Đêm, phòng khách: Dale và Gary ngồi xem tivi rè cùng nhau.
  { id: "s18", frames: 300, set: "livingRoom", grade: "night", music: "lounge", night: true,
    cam: { x: [[0, 0.8], [300, 0.55]], y: 1.2, z: [[0, 2.5], [300, -0.6, "inOut"]] },
    light: 0.38, tv: 1, lamp: 0.8,
    actors: [
      { who: "dale", x: 0.25, z: 4.72, pose: [[0, "sitMug"], [210, "sitSip"], [246, "sitMug"]], prop: "mug", expr: [[0, "deadpan"], [210, "sip"], [246, "satisfaction"]], look: -0.7 },
      { who: "gary", x: 1.12, z: 4.74, pose: "sit", expr: "zombieDeadpan", look: -0.7 },
    ],
    captions: [{ text: "RULE 5: ADAPT.", from: 50, to: 160 }],
    bubbles: [{ who: "dale", text: "Good show.", from: 255, to: 298 }],
    sfx: [[0, "tv", 0.5], [0, "crickets", 0.5], [218, "sip", 0.8]] },

  // 19. Kết
  { id: "s19", frames: 120, set: "card", music: "end",
    card: [{ text: "DAY 43.", from: 8, size: 110, y: 500 }, { text: "STILL FINE.", from: 44, size: 110, y: 630 }, { text: "THE END", from: 84, size: 44, y: 790, color: "#b3412f" }],
    sfx: [[8, "titlehit", 0.7], [44, "titlehit", 0.7], [84, "ding", 0.5]] },
];

export const TOTAL = SHOTS.reduce((a, s) => a + s.frames, 0);
