# Parent English

Ứng dụng học tiếng Anh 180 ngày dành cho người lớn. Đã có ngày 1–30 và 404 bản đọc Kokoro Heart. Bạn có thể dùng ngay, không cần chạy Python để tạo lại âm thanh tháng đầu.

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
2. Kiểm tra danh sách Changes có index.html, app.js, style.css, sw.js, manifest.json, mascot.webp, .nojekyll, thư mục ui và art, hai ảnh PNG, các thư mục data và audio, voice.py và README.md. Để index.html ngay ở gốc kho.
3. Gõ nội dung tóm tắt như “Parent English tháng 1”, bấm Commit to main rồi Publish repository hoặc Push origin nếu đã kết nối GitHub. Nếu dùng Pages miễn phí với kho công khai, chỉ công khai khi bạn đồng ý chia sẻ cả nội dung bài học và âm thanh. Không đưa bản sao tiến độ vào kho.
4. Trên GitHub mở kho → Settings → Pages → Build and deployment → Deploy from a branch → main → / (root) → Save.
5. Chờ triển khai xong rồi mở địa chỉ HTTPS hiển thị trong Pages. Nếu trang chưa lên, kiểm tra mục Actions. Mỗi lần thêm bài chỉ cần commit và push lại.

## Cài lên điện thoại

- iPhone dùng Safari mở đường dẫn Pages → Chia sẻ → Thêm vào Màn hình chính → Thêm.
- Android dùng Chrome mở đường dẫn Pages → ⋮ → Cài đặt ứng dụng hoặc Thêm vào màn hình chính.
- Mở từ biểu tượng khi có mạng trước, đợi tải xong. App lưu giao diện, dữ liệu tháng đầu và tải dần âm thanh của bài đang xem cùng hai ngày kế tiếp. Khi có mạng hãy mở trước bài cần dùng. Nếu thiếu MP3, app thử giọng đọc tiếng Anh của thiết bị. Giọng này có thể cần mạng. Các dịch vụ AI bên ngoài cần kết nối riêng.

## Cách học và sao lưu

- Học bốn phiên theo thời gian bạn muốn. Phiên B cần trả lời đúng từng câu, có thể thử lại. Khi sắp xếp, bấm từ đã chọn để bỏ từ đó. Phiên C ôn từ vựng theo các mốc 1, 3, 7, 14, 30 ngày tính từ phiên A và các bài được chỉ định. Nếu chưa có bài cũ, bạn ôn lại từ hôm nay.
- Phiên D bấm Copy prompt, mở AI, dán nội dung và luyện nói. Quay lại ứng dụng tự đánh giá và bấm Tôi đã nói xong. App không tự gửi thông tin sang AI.
- Đủ 4 phiên sẽ mở bài tiếp theo vào ngày lịch kế tiếp. Bỏ ngày chỉ làm ngắt chuỗi. Số phút thống kê là thời lượng theo giáo án của các phiên đã hoàn thành.
- Mỗi tuần vào Cài đặt → Xuất JSON và lưu trong Tệp hoặc ổ đĩa riêng. Đừng xóa dữ liệu trang web trước khi sao lưu. Để khôi phục, mở Cài đặt → Nhập JSON, chọn bản đã lưu rồi xác nhận thay thế. Chỉ dùng bản sao của chính bạn.

## Thêm ngày học

1. Chép file mới vào data, ví dụ day-031.json, day-032.json. Giữ đúng cấu trúc như day-001.json, đúng số ngày và mã âm thanh riêng. Chỉ dùng lại mã nếu nội dung giống nhau. Không cần sửa roadmap.json hay code.
2. Tạo âm thanh theo hướng dẫn bên dưới. Nếu chưa tạo, trình duyệt sẽ thử giọng dự phòng.
3. Commit và push cả data và audio. Khi Pages triển khai xong, tải lại app khi có mạng và mở tháng tương ứng. App dò file khi mở tháng hoặc đến ngày học. Nếu chưa có dữ liệu, ô vẫn ghi Sắp ra mắt.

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

App không chạy đồng hồ. Nếu AI không biết thời gian thực, AI sẽ hỏi bạn đã đủ 20 phút chưa. Bạn có thể yêu cầu đổi vai và tiếp tục hoặc chủ động dừng. Phút thống kê vẫn tính theo giáo án.
