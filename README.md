# Parent English

Ứng dụng học tiếng Anh trong 1 năm (360 ngày) cho người lớn bắt đầu từ số 0, theo giọng Anh–Mỹ. Đích đến là B1 vững, tiến tới B1+. Kế hoạch từng tháng nằm ở [curriculum/KE-HOACH.md](curriculum/KE-HOACH.md). Bài học, hình và âm thanh đã có sẵn, không cần chạy Python.

## Mở bằng một cú nhấp đúp trên Windows

Nhấp đúp **Mo Parent English.cmd** trong thư mục này. Cần có Python 3.9 trở lên. Giữ cửa sổ máy chủ mở trong khi học. Nếu trình duyệt chưa hiện, mở http://127.0.0.1:8080/ sau khi chạy tệp. Biểu tượng loa ở đầu trang chỉ bật hoặc tắt tiếng nút bấm và hiệu ứng, không đổi âm lượng giọng đọc. Trên điện thoại, vuốt trái hoặc phải trên thẻ để chuyển từ.

## Cách mở thủ công

1. Trong File Explorer, vào thư mục Parent English chứa index.html.
2. Bấm thanh địa chỉ, gõ powershell và nhấn Enter.
3. Nếu máy có Python, chạy lệnh dưới đây. Giữ cửa sổ này mở trong lúc học.

    python -B launch.py --no-browser

4. Mở http://127.0.0.1:8080/ trong Edge hoặc Chrome. Bấm Ctrl+C trong PowerShell để dừng. Đừng mở trực tiếp index.html vì trình duyệt có thể chặn tải dữ liệu.
5. Nếu chuyển từ máy tính sang điện thoại, hãy xuất rồi nhập bản sao tiến độ. Mỗi trình duyệt và địa chỉ web có vùng lưu riêng.

## Đưa lên GitHub Pages

1. Trong GitHub Desktop chọn kho Parent English. Nếu chưa có kho, chọn File → Add local repository và chọn thư mục này. Nếu chưa có Git, bấm create a repository và kiểm tra đường dẫn đích.
2. Kiểm tra danh sách Changes có index.html, app.js, speaking.js, cloud.js, style.css, sw.js, manifest.json, mascot.webp, .nojekyll, hai ảnh PNG và các thư mục ui, art, data, audio, curriculum. Để index.html ngay ở gốc kho.
3. Gõ nội dung tóm tắt như “Parent English tháng 1”, bấm Commit to main rồi Publish repository hoặc Push origin nếu đã kết nối GitHub. Nếu dùng Pages miễn phí với kho công khai, chỉ công khai khi bạn đồng ý chia sẻ cả nội dung bài học và âm thanh. Không đưa bản sao tiến độ vào kho.
4. Trên GitHub mở kho → Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.
5. Chờ triển khai xong rồi mở địa chỉ HTTPS hiển thị trong Pages. Nếu trang chưa lên, kiểm tra mục Actions. Mỗi lần thêm bài chỉ cần commit và push lại.

## Cài lên điện thoại

- iPhone dùng Safari mở đường dẫn Pages → Chia sẻ → Thêm vào Màn hình chính → Thêm.
- Android dùng Chrome mở đường dẫn Pages → ⋮ → Cài đặt ứng dụng hoặc Thêm vào màn hình chính.
- Mở từ biểu tượng khi có mạng trước, đợi tải xong. App lưu giao diện, lộ trình 1 năm và tải dần nội dung, hình ảnh, âm thanh của bài đang xem cùng hai ngày kế tiếp. Khi có mạng hãy mở trước bài cần dùng. Nếu thiếu MP3, app thử giọng đọc tiếng Anh của thiết bị. Giọng này có thể cần mạng. Các dịch vụ AI bên ngoài cần kết nối riêng.

## Cách học và sao lưu

- Mỗi ngày có năm phiên, học theo thứ tự A đến E hoặc chia ra trong ngày.
  - **A. Từ vựng và phát âm**: thẻ từ có hình, phiên âm và điểm phát âm của tuần. Ngày ôn có thêm một chủ đề Từ điển hình.
  - **B. Ngữ pháp và mẫu câu**: cần trả lời đúng từng câu, có thể thử lại. Khi sắp xếp, bấm từ đã chọn để bỏ từ đó.
  - **C. Nghe, đọc, viết**: nghe hội thoại, đọc hiểu, viết câu, chép chính tả và tự viết vài câu của mình.
  - **D. Ôn tập**: gặp lại từ cũ sau 1, 3, 7, 14, 30 ngày và nói lại câu cũ từ nghĩa tiếng Việt.
  - **E. Nói với AI**: luyện nói trong ChatGPT, Claude hoặc Gemini.
- App ghi lại số câu đúng ngay lần đầu của phiên B và C. Từ 80% thì đi tiếp; dưới 60% nên ôn lại.
- Ở phiên E, bấm ChatGPT hoặc Claude: ứng dụng mở một đoạn chat mới với prompt của bài điền sẵn. Bấm gửi, bật chế độ nói rồi chào “Hello!”. Gemini không nhận prompt qua link nên phải dán: bài đã tự chép prompt, giữ ngón tay ở ô nhập, chọn Dán rồi gửi. ChatGPT hay Claude mở ra mà ô chat trống thì cũng dán như vậy, vào đoạn chat mới (đoạn cũ còn tiếng Việt dễ kéo lệch giọng AI). Nói xong, thoát chế độ nói và nhắn “notes” để AI viết nhận xét. Quay lại app tự đánh giá, dán đoạn NOTES rồi bấm Tôi đã nói xong. App chỉ chuyển prompt sang ứng dụng khi bạn bấm nút. Prompt gồm cả bài tự viết hôm nay và lỗi đã ghi. Trên iPhone cần cài sẵn ứng dụng; nếu chưa có, dùng dòng “Mở bản web” bên dưới.
- Đủ 5 phiên sẽ mở bài tiếp theo vào ngày lịch kế tiếp. Muốn học nhanh hơn, bấm **Học thêm bài** ngay sau khi xong: mỗi ngày học được tối đa 3 bài, chuỗi vẫn cộng 1 ngày. Tiến độ học được giữ lại nếu bạn bận và bỏ qua một hoặc nhiều ngày. Số phút thống kê là thời lượng theo giáo án của các phiên đã hoàn thành.
- Mỗi tuần vào Cài đặt → Xuất JSON và lưu trong Tệp hoặc ổ đĩa riêng. Đừng xóa dữ liệu trang web trước khi sao lưu. Để khôi phục, mở Cài đặt → Nhập JSON, chọn bản đã lưu rồi xác nhận thay thế. Chỉ dùng bản sao của chính bạn.

## Tài khoản gia đình

Bản chạy trên Cloudflare có tài khoản cho từng người (cloud.js trên điện thoại, worker.js trên máy chủ). Bản GitHub Pages không có tài khoản, tiến độ chỉ nằm trên máy.

- Lần đầu mở app, chọn tên và nhập mật khẩu. Từ đó máy luôn mở tài khoản của người đó. Máy đã đăng nhập từ trước được hỏi lại một lần “Máy này của ai?”.
- **Cài đặt → tên của bạn** để sửa tên, ảnh, mật khẩu hoặc đăng xuất. Đổi mật khẩu thì các máy khác đang mở tài khoản đó phải đăng nhập lại.
- **Cài đặt → Thêm người học** tạo tài khoản riêng cho người mới, tối đa 10 tài khoản. Máy đang dùng vẫn giữ tài khoản của mình. Người mới quét mã QR trên máy của họ, thêm app vào màn hình chính rồi chọn tên và nhập mật khẩu.
- **Cài đặt → Cài app trên máy khác** có mã QR và nút copy link của chính địa chỉ đang mở. Ai có link này đều tạo được tài khoản, nên chỉ gửi cho người trong nhà.
- **Thống kê → Cả nhà học tới đâu** cho biết mỗi người đã xong bao nhiêu bài, lần học gần nhất và chuỗi ngày. Ghi chú và bài viết của người khác không được gửi về máy.

## Đóng băng chuỗi điểm danh

- Chuỗi bắt đầu tính khi học xong phiên đầu tiên. Trước khi xong bài 1, chỉ ngày học xong ít nhất một phiên mới được tính. Từ bài 2 trở đi, mở app là được điểm danh.
- Mỗi chuỗi được bảo vệ tối đa 3 ngày bỏ lỡ, liên tiếp hoặc rải rác. Khi bạn quay lại, app tự dùng 1 lượt cho mỗi ngày nghỉ. Không cần bấm trước và không tự nạp lượt khi sang tháng.
- Ví dụ bạn đã điểm danh 7 ngày, nghỉ 2 ngày rồi quay lại. Chuỗi sẽ là 8 ngày, còn 1 lượt. Nếu hết lượt và bỏ thêm một ngày, lần quay lại sẽ bắt đầu chuỗi mới từ 1 với 3 lượt. Kỷ lục vẫn được lưu.
- Vào **Hôm nay** hoặc **Thống kê** để xem lịch. Các ô xanh băng có ❄ là ngày được bảo vệ. Chạm ngày để xem chi tiết. Mở **Đóng băng chuỗi** để xem số lượt còn lại. Ngày được bảo vệ không tính là đã học, không mở bài mới và không thay đổi lịch ôn.
- Muốn hoàn thành một ngày còn dở trong lịch, chạm vào ngày đó rồi bấm **Học lại**. Ngày học nhiều bài thì mỗi bài có một nút. Phiên đã xong trong ngày đó được giữ, học nốt các phiên còn lại là ngày chuyển sang Hoàn thành. Ngày đã hoàn thành cũng học lại được, bắt đầu lại từ đầu. Học lại không đổi chuỗi ngày.
- Khi nâng cấp từ bản cũ, các khoảng nghỉ trước lần điểm danh gần nhất vẫn được giữ nguyên. Sao lưu JSON bao gồm lịch điểm danh và mốc bắt đầu bảo vệ.

## Cập nhật bài học

Nội dung nằm trong thư mục curriculum, xem cách ghi ở [curriculum/FORMAT.md](curriculum/FORMAT.md). Đừng sửa trực tiếp trong data vì lần tạo sau sẽ ghi đè.

1. Sửa tệp của tháng cần đổi, ví dụ curriculum/m05.txt. Không đổi thứ tự hay số ngày của những bài đã học, vì tiến độ lưu theo số ngày.
2. Mở PowerShell tại Parent English rồi chạy lần lượt:

    python -B build.py --check
    python -B build.py
    python -B voice.py

3. Commit và push. Khi Pages triển khai xong, mở lại app lúc có mạng.

build.py kiểm tra lỗi rồi tạo bài học, phiên âm và bài tập trong data. voice.py chỉ đọc lại câu mới hoặc câu đã sửa, và xóa âm thanh không còn bài nào dùng. Điện thoại giữ lại âm thanh đã tải: khi đọc lại một câu của bài đã đăng, tăng số trong tên parent-english-v7 ở sw.js để máy tải bản mới. Nếu câu nào chưa có MP3, app dùng giọng đọc của thiết bị.

## Âm thanh

Giọng Kokoro chạy ngay trên máy này, mô hình nằm trong thư mục giọng đọc của ChivasEnglish. Tạo lại toàn bộ 360 ngày mất vài giờ; có thể dừng giữa chừng rồi chạy tiếp. Trên máy Windows mới, cài Python 3.12 bản 64 bit từ https://www.python.org/downloads/, chọn Add Python to PATH, rồi:

    python -m venv "$HOME\parent-voice"
    & "$HOME\parent-voice\Scripts\python.exe" -m pip install kokoro-onnx==0.6.1 lameenc
    & "$HOME\parent-voice\Scripts\python.exe" voice.py

Tải hai tệp kokoro-v1.0.int8.onnx và voices-v1.0.bin từ https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 và chỉ thư mục chứa chúng bằng biến môi trường KOKORO_DIR.

Hội thoại có giọng nam và nữ, đổi giọng từ tháng 4 để quen nhiều người nói. Tốc độ chậm ở 3 tháng đầu rồi nhanh dần. Nút Chậm phát lại ở 0,75×.

## Thư viện và hình ảnh

- [daisyUI 5.8.3](https://github.com/saadeghi/daisyui) cho vòng tiến độ, thanh tiến độ, nhãn và công tắc.
- [Lucide](https://github.com/lucide-icons/lucide) cho biểu tượng điều hướng và hành động.
- [qrcode-generator 2.0.4](https://github.com/kazuhikoarase/qrcode-generator) vẽ mã QR ngay trên máy, giấy phép MIT.
- [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) bản WebP từ [LobeHub](https://github.com/lobehub/fluent-emoji), giấy phép MIT. Những thứ không có emoji (số, giờ, vị trí, đồ trong nhà) do ui/drawings.js vẽ.
- Be Vietnam Pro qua Fontsource. Giấy phép của các thư viện nằm trong ui.
- Linh vật được tạo riêng bằng AI. Hiệu ứng nút bấm dùng Web Audio. Để dùng offline, mở trước khi có mạng và đợi trình duyệt lưu dữ liệu.

## Buổi luyện nói

Phiên E dài 10 phút ở tháng 1, 15 phút ở tháng 2–3 và 20 phút từ tháng 4. Mỗi chặng có một kế hoạch riêng, nằm trong speaking.js. App ghép tình huống, từ, câu, điểm phát âm, bài tự viết hôm nay và lỗi đã ghi ở các buổi trước thành một prompt.

Prompt có ba luật chính: AI chỉ nói tiếng Anh, phát âm chuẩn Mỹ (General American), mỗi lượt chỉ nói một câu ngắn rồi chờ người học. Giọng thực tế vẫn phụ thuộc ứng dụng và chế độ nói.

Prompt viết hoàn toàn bằng tiếng Anh là có chủ ý. Khi prompt có tiếng Việt, AI trả lời trộn hai thứ tiếng trong một câu và dễ đọc “nice to meet you” thành “nai tu mít diu”. Đừng thêm tiếng Việt hay phiên âm bồi vào đó. Phần tiếng Anh của từng ngày nằm ở curriculum/luyen-noi.txt. Ghi chú của người học cũng vậy: app chỉ đưa phần tiếng Anh vào prompt, ví dụ “I fine → I'm fine”; câu tiếng Việt vẫn lưu trên máy nhưng không gửi cho AI.

Người học điều khiển AI bằng bốn câu: “Vietnamese, please.” để nghe một câu giải thích tiếng Việt, “American accent, please.” để AI đọc lại cho chuẩn, “Let's continue.” để nói tiếp khi AI dừng sớm, “Let's stop.” để kết thúc. ChatGPT và Claude có mục chọn ngôn ngữ trong cài đặt giọng nói, nên chọn English.

App không chạy đồng hồ, AI cũng có thể không biết giờ. Cô giáo AI tên Lisa. Hết các phần, Lisa tự mở rộng câu chuyện để bạn nói thêm, chỉ dừng khi bạn yêu cầu. Phút thống kê tính theo giáo án.
