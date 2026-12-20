# Parent English

Ứng dụng học tiếng Anh 180 ngày dành cho người lớn. Đã có đủ ngày 1–180 và 2.404 tệp MP3 Kokoro Heart. Bạn có thể dùng ngay, không cần chạy Python để tạo âm thanh.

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
2. Kiểm tra danh sách Changes có index.html, app.js, speaking.js, style.css, sw.js, manifest.json, mascot.webp, .nojekyll, thư mục ui và art, hai ảnh PNG, các thư mục data và audio, voice.py và README.md. Để index.html ngay ở gốc kho.
3. Gõ nội dung tóm tắt như “Parent English tháng 1”, bấm Commit to main rồi Publish repository hoặc Push origin nếu đã kết nối GitHub. Nếu dùng Pages miễn phí với kho công khai, chỉ công khai khi bạn đồng ý chia sẻ cả nội dung bài học và âm thanh. Không đưa bản sao tiến độ vào kho.
4. Trên GitHub mở kho → Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.
5. Chờ triển khai xong rồi mở địa chỉ HTTPS hiển thị trong Pages. Nếu trang chưa lên, kiểm tra mục Actions. Mỗi lần thêm bài chỉ cần commit và push lại.

## Cài lên điện thoại

- iPhone dùng Safari mở đường dẫn Pages → Chia sẻ → Thêm vào Màn hình chính → Thêm.
- Android dùng Chrome mở đường dẫn Pages → ⋮ → Cài đặt ứng dụng hoặc Thêm vào màn hình chính.
- Mở từ biểu tượng khi có mạng trước, đợi tải xong. App lưu giao diện, lộ trình 180 ngày và tải dần nội dung, hình ảnh, âm thanh của bài đang xem cùng hai ngày kế tiếp. Khi có mạng hãy mở trước bài cần dùng. Nếu thiếu MP3, app thử giọng đọc tiếng Anh của thiết bị. Giọng này có thể cần mạng. Các dịch vụ AI bên ngoài cần kết nối riêng.

## Cách học và sao lưu

- Học bốn phiên theo thời gian bạn muốn. Phiên B cần trả lời đúng từng câu, có thể thử lại. Khi sắp xếp, bấm từ đã chọn để bỏ từ đó. Phiên C ôn từ vựng theo các mốc 1, 3, 7, 14, 30 ngày tính từ phiên A và các bài được chỉ định. Nếu chưa có bài cũ, bạn ôn lại từ hôm nay.
- Phiên D bấm Copy prompt, mở AI, dán nội dung và luyện nói. Quay lại ứng dụng tự đánh giá và bấm Tôi đã nói xong. App không tự gửi thông tin sang AI.
- Đủ 4 phiên sẽ mở bài tiếp theo vào ngày lịch kế tiếp. Tiến độ học được giữ lại nếu bạn bận và bỏ qua một hoặc nhiều ngày. Số phút thống kê là thời lượng theo giáo án của các phiên đã hoàn thành.
- Mỗi tuần vào Cài đặt → Xuất JSON và lưu trong Tệp hoặc ổ đĩa riêng. Đừng xóa dữ liệu trang web trước khi sao lưu. Để khôi phục, mở Cài đặt → Nhập JSON, chọn bản đã lưu rồi xác nhận thay thế. Chỉ dùng bản sao của chính bạn.

## Đóng băng chuỗi điểm danh

- Mỗi chuỗi được bảo vệ tối đa 3 ngày bỏ lỡ, liên tiếp hoặc rải rác. Khi bạn quay lại, app tự dùng 1 lượt cho mỗi ngày nghỉ. Không cần bấm trước và không tự nạp lượt khi sang tháng.
- Ví dụ bạn đã điểm danh 7 ngày, nghỉ 2 ngày rồi quay lại. Chuỗi sẽ là 8 ngày, còn 1 lượt. Nếu hết lượt và bỏ thêm một ngày, lần quay lại sẽ bắt đầu chuỗi mới từ 1 với 3 lượt. Kỷ lục vẫn được lưu.
- Vào **Hôm nay** hoặc **Thống kê** để xem lịch. Các ô xanh băng có ❄ là ngày được bảo vệ. Chạm ngày để xem chi tiết. Mở **Đóng băng chuỗi** để xem số lượt còn lại. Ngày được bảo vệ không tính là đã học, không mở bài mới và không thay đổi lịch ôn.
- Khi nâng cấp từ bản cũ, các khoảng nghỉ trước lần điểm danh gần nhất vẫn được giữ nguyên. Sao lưu JSON bao gồm lịch điểm danh và mốc bắt đầu bảo vệ.

## Cập nhật bài học

1. Thay bài tương ứng trong data, ví dụ day-031.json. Nếu đổi tên bài, cập nhật cả data/roadmap.json. Giữ đúng cấu trúc như day-001.json, đúng số ngày và mã âm thanh riêng. Chỉ dùng lại mã nếu nội dung giống nhau. Giữ đúng thứ tự từ ngày 1 đến ngày 180.
2. Tạo âm thanh theo hướng dẫn bên dưới. Nếu chưa tạo, trình duyệt sẽ thử giọng dự phòng.
3. Commit và push cả data và audio. Khi Pages triển khai xong, tải lại app khi có mạng và mở tháng tương ứng. App tải nội dung khi đến ngày học.

## Sinh MP3 Heart cho bài mới

Máy hiện tại đã có mô hình trong thư mục giọng đọc ChivasEnglish. Mở PowerShell tại Parent English rồi chạy lệnh sau.

    python -B voice.py

Trên máy Windows mới, cài Python 3.12 bản 64 bit từ https://www.python.org/downloads/ và chọn Add Python to PATH. Mở lại PowerShell tại Parent English. Lần đầu chạy các lệnh sau.

    python -m venv "$HOME\parent-voice"
    & "$HOME\parent-voice\Scripts\python.exe" -m pip install kokoro-onnx==0.6.1 lameenc
    & "$HOME\parent-voice\Scripts\python.exe" voice.py

Các lần sau chỉ cần lệnh cuối. Khi thiếu MP3, script sử dụng mô hình cục bộ hoặc tải mô hình và giọng từ https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 vào thư mục người dùng. Có thể chỉ định thư mục chứa hai file kokoro-v1.0.int8.onnx và voices-v1.0.bin bằng biến môi trường KOKORO_DIR. Chờ chạy xong rồi kiểm tra audio. Script bỏ qua file đã có. Nếu sửa lời thoại, hãy xóa riêng MP3 tương ứng trước khi chạy lại và dùng mã mới nếu cần tránh bản cũ trên thiết bị.

Mỗi câu trả lời mẫu có hậu tố -reply. Nút Chậm dùng phát lại 0,75× để tránh lưu hai bộ MP3.


## Thư viện và hình ảnh

- [daisyUI 5.8.3](https://github.com/saadeghi/daisyui) cho vòng tiến độ, thanh tiến độ, nhãn và công tắc.
- [Lucide](https://github.com/lucide-icons/lucide) cho biểu tượng điều hướng và hành động.
- [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) bản WebP từ [LobeHub](https://github.com/lobehub/fluent-emoji). Nếu ngày mới có hình chưa đóng gói, app dùng emoji của thiết bị.
- Be Vietnam Pro qua Fontsource. Giấy phép của các thư viện nằm trong ui.
- Linh vật được tạo riêng bằng AI. Hiệu ứng nút bấm dùng Web Audio. Để dùng offline, mở trước khi có mạng và đợi trình duyệt lưu dữ liệu.

## Buổi luyện nói 20 phút

Phiên D dùng cùng một kế hoạch cho ngày 1–180, gồm khởi động, phát âm, hai chiều phản xạ, đóng vai và kiểm tra. Các phần lần lượt dài 2, 3, 3, 3, 6 và 3 phút. Ứng dụng lấy chủ đề, tình huống, từ, câu và mục ôn từ JSON rồi tạo prompt ngay lúc mở phiên. Phần hướng dẫn tự do trong speaking.prompt và số phút trong speaking.minutes không quyết định thời lượng, số lượt hay điều kiện kết thúc. Khi thêm ngày mới, hãy ghi rõ tình huống trong speaking.scenario_vi.

Giáo viên AI được yêu cầu nhiệt tình, chuyên nghiệp, nói ngắn gọn. Khi nói tiếng Anh, AI được yêu cầu chuyển sang giọng Mỹ tự nhiên (General American, en-US), kể cả khi vừa giải thích bằng tiếng Việt. Giọng thực tế phụ thuộc dịch vụ và chế độ thoại. Mỗi lượt chỉ đưa một câu hỏi hoặc yêu cầu rồi chờ học viên thực hành.

App không chạy đồng hồ. Nếu AI không biết thời gian thực, AI sẽ hỏi bạn đã đủ 20 phút chưa. Bạn có thể yêu cầu đổi vai và tiếp tục hoặc chủ động dừng. Phút thống kê vẫn tính theo giáo án.
