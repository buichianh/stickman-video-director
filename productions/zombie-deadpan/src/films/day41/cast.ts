// DÀN DIỄN VIÊN — "DAY 41" (phim deadpan sinh tồn zombie)
import { CharacterSpec } from "../../kits/Character";

const ZS = { skin: "#a8b68e", skinShade: "#7c8a68", zombie: true };

export const CAST: Record<string, CharacterSpec> = {
  // Dale: áo choàng tắm, dép lê, râu lún phún, băng gạc ở cẳng tay (manh mối!)
  dale: { id: "dale", name: "Dale", heightM: 1.75, skin: "#e2d0b4", skinShade: "#b7a084", hair: { style: "messy", color: "#4b3a2f" },
    top: { kind: "robe", color: "#7d95b0", shade: "#5a6f8b", accent: "#45597a" }, shoes: "#8a6d86", bandage: true, stubble: true },
  // Gary: xác sống dán mặt vào cửa sổ, sau này thành bạn xem TV
  gary: { id: "gary", name: "Gary", heightM: 1.8, ...ZS, hair: { style: "combover", color: "#3e342c" },
    top: { kind: "shirt", color: "#d8d2c0", shade: "#aea78f", accent: "#8a3b3b" }, shoes: "#3b3a3f" },
  jog: { id: "jog", name: "Jogger", heightM: 1.78, ...ZS, skin: "#a3b48b", hair: { style: "headband", color: "#6b4a2b" },
    top: { kind: "track", color: "#5f86a8", shade: "#456a8c", accent: "#f1ede2" }, shoes: "#e6e1d6" },
  nana: { id: "nana", name: "Nana", heightM: 1.55, ...ZS, skin: "#b3bb98", hair: { style: "curlers", color: "#b9b3ad" },
    top: { kind: "cardigan", color: "#c992a8", shade: "#a26e85" }, shoes: "#7b5a4a" },
  stan: { id: "stan", name: "Stan", heightM: 1.76, ...ZS, hair: { style: "cap", color: "#3f6d4e" }, tag: "STAN",
    top: { kind: "apron", color: "#e0cf8c", shade: "#bba763", accent: "#3f6d4e" }, shoes: "#3b3a3f" },
  z1: { id: "z1", name: "Zed", heightM: 1.82, ...ZS, skin: "#9fae88", hair: { style: "messy", color: "#2f2a28" },
    top: { kind: "shirt", color: "#b8695a", shade: "#8e4c40", accent: "#2f3c5a" }, shoes: "#3b3a3f" },
  z2: { id: "z2", name: "Barb", heightM: 1.66, ...ZS, hair: { style: "ponytail", color: "#8a5a3a" },
    top: { kind: "track", color: "#8e6aa0", shade: "#6c4f80", accent: "#e9d8f0" }, shoes: "#d8d2c6" },
  priya: { id: "priya", name: "Priya", heightM: 1.66, skin: "#c99a74", skinShade: "#a0755a", hair: { style: "ponytail", color: "#2a2124" },
    top: { kind: "raincoat", color: "#e7c24a", shade: "#c19a2c" }, shoes: "#a84a3a" },
};

// Dale thật sự (trong gương): da xám xanh, vết cắn
export const DALE_TRUE = { skin: "#a9b98f", skinShade: "#7d8e6c", bite: true };
