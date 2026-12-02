# DAY 41 — "Dale Is Fine"

Phim ngắn deadpan 2 phút (120 s, 1920×1080, 30fps) về sinh tồn zombie.
Phong cách: **B6 Meme Story Animation** (đầu to vẽ màu, tay chân nét mực đậm, màu mờ ánh sáng mềm, nét "sôi" như vẽ tay, phụ đề Archivo Black trắng viền mực một dòng) đặt trong **không gian 2.5D thật** (phép chiếu phối cảnh, parallax nhiều lớp). Không giọng đọc — chỉ phụ đề, bong bóng thoại, tiếng động và nhạc tổng hợp.

## Cốt truyện

Ngày 41 của tận thế. Dale — áo choàng tắm, cốc cà phê, mặt lạnh tanh — sống theo 5 quy tắc:
1. Bình tĩnh (xác sống Gary dán mặt vào cửa sổ — Dale vẫn nhấp cà phê).
2. Tiết kiệm đồ ăn (còn đúng một lon đậu).
3. Chỉ ra ngoài khi cần (hết cà phê).
4. Lịch sự (trả tiền cho thu ngân xác sống Stan). Người sống sót Priya hoảng loạn: "Sao chúng không ăn anh?!" — "Tự tin."
5. Thích nghi. Đêm đó, đèn phòng tắm chập chờn, gương cho thấy sự thật: Dale đã là xác sống từ lâu (manh mối: da tái, quầng mắt, băng gạc ở tay từ cảnh đầu). Dale kiểm tra mạch… không có. "Hử." Rồi ngồi xem tivi rè cùng Gary.

## Cấu trúc (3 tầng)

| Tầng | File |
|---|---|
| Engine | `src/engine/projection.ts` (phép chiếu, `Board`), `tracks.ts` (keyframe), `Shot.tsx` (dựng shot, bóng tối, chỉnh màu, phụ đề) |
| Kits | `src/kits/Character.tsx` (rig B6 + IK 2 khớp), `Face.tsx` (mặt tham số, 20 preset), `sets/` (phố, phòng khách, siêu thị, phòng tắm), `fx/Bubble.tsx` |
| Film | `src/films/day41/cast.ts`, `shots.ts` (19 shot dạng dữ liệu), `Film.tsx` |

Kỹ thuật chính:
- **Parallax thật**: mọi vật đặt ở toạ độ mét (x, y, z); máy quay trượt/lùi → lớp gần chạy nhanh, lớp xa chạy chậm (s01 trượt ngang, s08/s09 lùi máy theo Dale).
- **Portal**: cửa sổ, cửa chính, cửa kính siêu thị và **gương** là vùng cắt; nhân vật phía sau mặt phẳng tường chỉ hiện trong ô đó. Ảnh trong gương = nhân vật đặt ở z đối xứng qua mặt gương, lật ngang.
- **Nét sắc, không rung**: đã bỏ hiệu ứng "sôi" (displacement) cho dễ nhìn; chỉ giữ vân giấy và hạt phim rất nhẹ, vignette.
- **Nhà đa dạng**: `houseParams()` trong `sets/street.tsx` sinh nhà rộng/hẹp, 1–2 tầng, lớn/nhỏ, mái nhọn/bằng/thấp/hông, có gara, hiên, ống khói, màu sáng/tối; xếp theo bề rộng thật với khoảng hở và độ lùi khác nhau.
- **Âm thanh**: `scripts/audio.py` tổng hợp bằng numpy/scipy — nhạc lounge 90 BPM (Cmaj7–Am7–Dm7–G7), tiếng rên zombie (formant), gõ cửa, nhấp cà phê, lon đậu, chuông thu ngân, đèn chập chờn… Nhạc tắt đột ngột ở cảnh gương (im lặng deadpan), quay lại nhỏ, lọc thấp ở cảnh cuối như phát từ phòng khác.

## Chạy

```bash
npm install
node scripts/stills.mjs s04:120 s15:200     # ảnh soát khung hình → out/stills
node scripts/render.mjs                     # video không tiếng → out/video-silent.mp4
node scripts/export-timeline.mjs            # mốc âm thanh từ shots.ts → out/timeline.json
pip install numpy scipy && python3 scripts/audio.py   # → out/mix.wav
ffmpeg -i out/video-silent.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest out/day41.mp4
```

`scripts/render.mjs` trỏ tới Chromium headless có sẵn trong môi trường cloud (`/opt/pw-browsers/...`); trên máy khác hãy xoá dòng `browserExecutable` để Remotion tự tải.

## Muốn sửa gì

- Đổi chữ phụ đề / thời điểm: `captions` trong từng shot của `shots.ts`.
- Đổi góc máy: `cam: { x, y, z }` (mét; z âm = lùi xa). Keyframe `[[frame, giá trị, "inOut"]]`.
- Đổi biểu cảm: `expr: [[0, "deadpan"], [44, "huh"]]` — danh sách preset trong `src/kits/Face.tsx`.
- Đổi tư thế: `pose` — bảng `POSES` trong `src/kits/Character.tsx` (chỉ cần toạ độ bàn tay/bàn chân, IK tự gập khuỷu).
- Thêm tiếng động: `sfx: [[frame, "tên", âm lượng]]`, rồi chạy lại `export-timeline` + `audio.py`.

Font: Archivo Black (SIL OFL, `public/OFL-ArchivoBlack.txt`).
