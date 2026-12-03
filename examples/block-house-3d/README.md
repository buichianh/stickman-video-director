# Block House Street (Three.js)

Một con phố 3D: mỗi ngôi nhà chỉ gồm các khối hộp và mái lăng trụ, toàn bộ material được cắt ra từ một ảnh reference. Một stickman đi bộ dọc phố, camera bám theo rồi cẩu lên cao. Kết quả render ra MP4.

```
refs/sample_reference.jpg   ảnh reference (ảnh mẫu, thay bằng ảnh của bạn)
refs/crops.json             tọa độ 4 góc của từng bề mặt trong ảnh
make_textures.py            cắt, nắn phối cảnh -> textures/*.png (+ _normal, _rough)
world.js                    dựng phố dùng chung: nhà khối, ánh sáng, đạo cụ, stickman
scene.js                    phim demo 10 giây (?film=street)
zombie.js                   phim zombie ~50 giây (?film=zombie), camera snap theo lời dẫn
audio/script.json           lời dẫn, mỗi câu một dòng
align.py                    đo thời điểm bắt đầu từng câu -> audio/timings.json
render.mjs                  Chromium headless -> từng frame -> ffmpeg -> out/<film>.mp4
```

## Chạy

```bash
npm install                 # three
npm install playwright      # nếu máy chưa có
python3 make_textures.py    # cắt texture từ refs/crops.json
node render.mjs             # -> out/street.mp4
```

- Xem trước trong trình duyệt: `npx serve .` rồi mở `index.html`.
- Mặc định là bản realistic (PBR, bầu trời vật lý, AO, sương). Mở `index.html?style=toon` để quay về kiểu phẳng có viền đen.
- Render một khung: `node render.mjs --still 3.5`
- Đổi kích thước hoặc fps: `node render.mjs --w 1920 --h 1080 --fps 24`

## Dùng ảnh reference của bạn

1. Chép ảnh vào `refs/`, ví dụ `refs/my_street.jpg`.
2. Sửa `refs/crops.json`: đặt `"source"` là đường dẫn tới ảnh đó. Với mỗi texture, ghi 4 góc của bề mặt trong ảnh theo thứ tự **trên-trái, trên-phải, dưới-phải, dưới-trái** (tọa độ pixel). Bề mặt chụp xiên vẫn dùng được vì script sẽ nắn thẳng lại.

| name | dùng cho | ghi chú |
|---|---|---|
| `facade_a` | mặt tiền nhà mái dốc | kéo dãn 1 lần trên mặt trước |
| `facade_b` | mặt tiền nhà mái bằng (cửa hàng) | kéo dãn 1 lần |
| `wall_a` | tường hông nhà mái dốc | `"seamless": true`, lặp khoảng 2 m một lần |
| `wall_b` | tường hông cửa hàng, ống khói | `"seamless": true` |
| `roof` | ngói mái | `"seamless": true` |

3. Chạy lại `python3 make_textures.py` và `node render.mjs`.

Muốn thêm kiểu nhà mới: thêm một mục vào `crops.json` (ví dụ `facade_c`), rồi dùng tên đó trong `buildRow()` của `scene.js`.

## Phim zombie: "Thị trấn yên bình nhất"

Mỗi câu lời dẫn bắt đầu bằng một cú snap zoom (~0.3 giây) vào nhân vật hoặc đồ vật của câu đó. Từ câu 9 trở đi, cú snap gắt hơn và máy rung mạnh hơn.

```bash
# 1. đặt file giọng đọc vào audio/narration.mp3 (ElevenLabs, giọng "Bao Nguyen – Dramatic Storyteller")
python3 align.py                    # đo khoảng lặng -> audio/timings.json
node render.mjs --film zombie       # -> out/zombie.mp4 (có tiếng nếu có audio/narration.mp3)
```

Chưa có file audio thì `python3 align.py --estimate 48.96` sẽ ước lượng thời điểm từ số chữ của mỗi câu.
Sửa lời dẫn: đổi `audio/script.json`, tạo lại giọng đọc, chạy lại `align.py`. Camera tự canh theo.
