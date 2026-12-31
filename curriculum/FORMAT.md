# Định dạng nguồn bài học

Sửa bài trong `m01.txt` … `m12.txt`, rồi chạy:

    python -B build.py --check
    python -B build.py
    python -B voice.py

Mỗi dòng bắt đầu bằng một nhãn, các trường cách nhau bằng `|`.

| Nhãn | Nội dung |
|---|---|
| `@WEEK số\|tên tuần\|tên điểm phát âm\|giải thích\|từ1/từ2; từ3/từ4` | 60 tuần, mỗi tháng 5 tuần |
| `@DAY số` | Bài mới |
| `@STORY số` | Truyện đọc cho ngày ôn (6, 12, 18, 24) và ngày kiểm tra (30) |
| `T`, `H`, `G` | Tên bài, emoji chính, mục tiêu |
| `S tình huống\|vai của AI` | Hiện trong app ở phiên E. Bản tiếng Anh cho AI nằm ở `luyen-noi.txt`, sửa một bên thì sửa cả bên kia |
| `V tiếng Anh\|nghĩa\|hình` | Từ vựng, ít nhất 8. Mỗi từ trong bài một hình khác nhau |
| `P mẫu câu\|nghĩa\|câu đáp` | Ít nhất 4 |
| `N tên\|giải thích\|ví dụ1; ví dụ2` | Ghi nhớ ngữ pháp |
| `X câu có ___\|đáp án\|sai\|sai` | Ít nhất 3 |
| `A câu\|nghĩa`, `B câu\|nghĩa` | Lời thoại hai giọng. Từ tháng 7 bỏ phần nghĩa |
| `Q câu hỏi\|đáp án\|sai\|sai` | Hỏi về hội thoại, ít nhất 2 |
| `R đoạn đọc`, `RV bản dịch` | `RV` chỉ cần ở 3 tháng đầu |
| `RQ câu hỏi\|đáp án\|sai\|sai` | Hỏi về đoạn đọc, ít nhất 2; truyện và mọi bài từ ngày 91 cần 3 |
| `W tiếng Việt\|đáp án\|đáp án khác` | Bài viết, ít nhất 2 |

Ngày 1–4 đã có người học làm rồi: chỉ ghi `S`, `A`/`B`, `Q`, `R`, `RQ`, `W`, `X`. Từ vựng, mẫu câu và bài tập của bốn ngày này giữ nguyên trong `data/`.

Bài tập của phiên B được máy tạo ra từ `V`, `P`, `X`.

## Hình của từ

- Một emoji, ví dụ `🍎`. Hình lấy trong `art/`; `build.py` ghi `missing-art.txt` nếu thiếu tệp.
- Hai emoji cách nhau bằng dấu cách: hình chính và một hình nhỏ ghép thêm.
- `~tên:giá trị`: hình do `ui/drawings.js` vẽ, dùng cho thứ không có emoji. Ví dụ `~num:10`, `~day:T2`, `~month:1-2`, `~clock:4:15`, `~freq:80`, `~prep:under`, `~body:elbow`, `~pillow`.

## Các tệp khác

- `tu-dien-hinh.txt`: 48 khối `@SET số|chủ đề`, mỗi khối 10–12 dòng `V`. Khối thứ n nằm ở ngày ôn thứ n.
- `tu-viet.txt`: mỗi dòng `ngày|đề bài` cho phần tự viết. Ngày không có dòng riêng thì viết theo mẫu câu của bài.
- `luyen-noi.txt`: phần tiếng Anh của prompt luyện nói. Mỗi bài mới một dòng `ngày|tình huống|vai của AI`, mỗi tuần một dòng `@WEEK số|điểm phát âm`. Chỉ viết tiếng Anh; `build.py` báo lỗi nếu có chữ tiếng Việt. Ngày ôn và ngày kiểm tra được ghép tự động.
- `voice.json`: do `voice.py` tạo, nhớ từng tệp âm thanh đang đọc câu gì. Đừng sửa tay.

## Quy ước

- Tiếng Anh–Mỹ: chính tả, từ vựng, phiên âm và giọng đọc. Khi chấm câu gõ, app vẫn nhận chính tả Anh–Anh.
- Cách đọc đặc biệt (tên người Việt, số phòng, năm, từ có hai cách đọc như live, close, read) nằm trong `sound.py`. Phiên âm và âm thanh dùng chung tệp này nên luôn khớp nhau.
