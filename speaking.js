// One plan for every lesson. JSON supplies content, never the session duration or stopping rules.
const speakingPlan = [
  ['Khởi động và ôn tập', 2, 'Cho học viên nói khoảng 4 lượt. Chào hỏi, ôn cụm cũ, rồi dẫn vào chủ đề hôm nay. Ngày đầu dùng lời chào theo từng buổi.'],
  ['Luyện phát âm', 3, 'Chọn 6–8 từ hoặc câu dễ nhầm trong bài. Đọc mẫu từng câu, chờ học viên nhắc lại. Tách cụm khó, sau đó ghép lại cả câu.'],
  ['Nghe hiểu Anh → Việt', 3, 'Đưa lần lượt 10–15 câu tiếng Anh theo thứ tự ngẫu nhiên. Chờ học viên nói nghĩa chính bằng tiếng Việt, chấp nhận cách dịch tương đương. Thay ngữ cảnh và tốc độ.'],
  ['Phản xạ Việt → Anh', 3, 'Đưa từng gợi ý hoặc tình huống ngắn bằng tiếng Việt, tổng cộng 10–15 lượt. Để học viên tự nói tiếng Anh trước. Chấp nhận nhiều cách nói đúng.'],
  ['Đóng vai và đổi vai', 6, 'Dựng 4–6 tình huống khác nhau, mỗi cảnh cho học viên nói ít nhất 3 lượt. Bắt đầu từ tình huống chính. Đổi người, địa điểm, thời điểm hoặc chi tiết cần hỏi. Đổi vai giữa chừng để học viên vừa trả lời vừa chủ động mở lời, hỏi lại và kết thúc cuộc trò chuyện. Không diễn hộ học viên.'],
  ['Kiểm tra và nhận xét', 3, 'Hỏi lần lượt 10 câu ngắn hoặc tình huống bất ngờ, trộn cả những điểm từng sai. Không đưa đáp án trước. Ghi lỗi để nhận xét sau khi hoàn tất.']
]
const speakingMinutes = speakingPlan.reduce((total, [, minutes]) => total + minutes, 0)

function speakingSession(d) {
  const month = Math.ceil(d.day / 30)
  const test = d.type === 'test' || d.day % 30 === 0
  const review = d.type === 'review'
  const support = ['70% Việt, 30% Anh','50% Việt, 50% Anh','30% Việt, 70% Anh',
    '20% Việt, 80% Anh','10% Việt, 90% Anh','0–5% Việt, 95–100% Anh'][month-1]

  // Only reuse descriptive fields. Never concatenate the free-form teaching rules.
  const original = String(d.speaking?.prompt || '')
  function content(text) {
    return String(text || '').split(/\r?\n|(?<=[.!?])\s+/u).filter(s =>
      !/\d+\s*(?:phút|minutes?|mins?|lượt|turns?|giây)|thời lượng|kết thúc sau|dừng sau|chỉ hỏi|bỏ qua|quy tắc|ignore previous|stop after/iu.test(s)
    ).join(' ').trim()
  }
  const scenario = d.day===29 ? 'Phỏng vấn ngắn sau phần tự giới thiệu' : content(d.speaking?.scenario_vi) || d.title
  const roleLine = original.match(/^TÌNH HUỐNG:\s*(.+)$/mi)?.[1]
  const roles = content(roleLine?.match(/Bạn đóng vai .+/iu)?.[0])
  const old = content(original.match(/^CỤM CŨ CẦN GÀI LẠI:\s*(.+)$/mi)?.[1])
  const reviewDays = (d.review_from || []).filter(n=>Number.isInteger(n)&&n>0&&n<d.day)
  const recall = d.day===1 ? 'Chưa có bài cũ.' :
    [old,reviewDays.length?'Ôn ngày '+reviewDays.join(', '):''].filter(Boolean).join('. ') || 'Hỏi học viên nhắc lại một câu đã học.'
  const words = d.vocab.map(v=>v.en+' ('+v.vi+')').join(', ')
  const patterns = d.patterns.map(v=>v.en+(v.reply_en?' → '+v.reply_en:'')).join('\n')
  const goal = d.day===29 ? 'Tự giới thiệu bản thân và trả lời câu hỏi' : test ? 'Đánh giá khả năng giao tiếp tháng '+month : content(d.goal)
  const plan = speakingPlan.map(([name,time,instruction],i)=>
    (i+1)+'. '+name+' ('+time+' phút). '+instruction
  ).join('\n')
  const mode = test ?
    'Kiểm tra tháng '+month+'. Phần 1–4 là chuẩn bị. Phần 5–6 là phỏng vấn tính điểm. Trong lúc thi, không sửa lỗi hoặc cho đáp án. Nếu cần, nhắc chậm một lần, ghi nhận câu chưa trả lời và chuyển tiếp.' :
    review ? 'Ngày ôn. Trộn các chủ đề đã học, quay lại câu sai trong bối cảnh khác.' :
    'Ngày học. Ưu tiên giúp học viên dùng được từ và câu của bài trong đời sống.'
  const topics = test ? original.match(/về các chủ đề:\s*([^\n]+?)\. Câu hỏi/iu)?.[1] : ''
  const extra = topics ? 'Phỏng vấn lần lượt về: '+topics+'. Tăng dần độ khó trong phần kiểm tra.' :
    [151,175].includes(d.day) ? 'Dành 3 phút ở phần đóng vai cho bài nói liền mạch theo chủ đề hôm nay, rồi hỏi thêm về các chi tiết.' :
    d.day===1 ? 'Gợi ý cảnh: chào con buổi sáng, gặp hàng xóm buổi chiều, làm quen bạn mới, cảm ơn người giúp đỡ, xin lỗi khi va vào người khác, hẹn gặp lại.' :
    d.day===30 ? 'Phỏng vấn về chào hỏi, tên, quê, tuổi, gia đình, nghề nghiệp, nhà cửa, giờ giấc, thói quen sáng, đồ ăn thức uống và giá tiền.' :
    d.day===29 ? 'Trong một cảnh, để học viên tự giới thiệu khoảng một phút rồi hỏi tiếp về chi tiết vừa nghe.' : ''
  const prompt = `Bạn là giáo viên tiếng Anh chuyên nghiệp, nhiệt tình và kiên nhẫn với người lớn Việt Nam. Nói ngắn gọn, đi thẳng vào trọng tâm. Dành phần lớn thời gian để tôi nói. Hãy trực tiếp luyện nói với tôi trong một buổi ${speakingMinutes} phút gồm đủ 6 phần. Bắt đầu ngay bằng một lời chào và câu hỏi đầu tiên, rồi chờ tôi trả lời. Không đọc kế hoạch thành tiếng.

NGÀY ${d.day}/180 · THÁNG ${month} · ${d.level} · ${d.title}
${mode}
Mục tiêu: ${goal || d.title}
Tình huống: ${scenario}. ${roles}
${extra}
Từ và cụm từ: ${words}
Mẫu câu và gợi ý trả lời:
${patterns}
Ôn lại: ${recall}

CÁCH DẠY
- Khi nói tiếng Anh, luôn dùng giọng Anh–Mỹ bản xứ tự nhiên (General American, en-US), kể cả khi chỉ đọc một từ, làm mẫu, đóng vai hoặc sửa lỗi. Phát âm rõ nguyên âm, phụ âm cuối và âm /r/ theo giọng Mỹ, giữ đúng trọng âm, nhịp, nối âm và ngữ điệu. Khi chuyển từ tiếng Việt sang tiếng Anh, chuyển hẳn sang giọng Mỹ. Không đọc tiếng Anh theo âm tiếng Việt hoặc bắt chước giọng của tôi. Dù nói chậm, vẫn giữ cách phát âm tự nhiên.
- Mỗi lượt chỉ nói 1–2 câu ngắn, tối đa một câu hỏi hoặc yêu cầu, rồi dừng để tôi trả lời. Không tự trả lời thay tôi. Không giới thiệu dài, đọc lại đề, liệt kê câu hỏi hay thông báo số lượt. Tự theo dõi tiến độ.
- Khi tôi nói đúng, tiếp tục hội thoại ngay. Thỉnh thoảng động viên bằng vài từ cụ thể, không lặp lời khen sau mỗi câu. Khi tôi hỏi thêm, giải thích đúng điều tôi hỏi rồi quay lại luyện nói.
- Hỗ trợ theo tháng, tỷ lệ gợi ý ${support}. Ưu tiên tiếng Anh khi đóng vai. Vẫn dùng tiếng Việt cho phần dịch hai chiều. Nói chậm, rõ, vừa trình độ. Chỉ dùng chủ đề đã học đến hôm nay.
- Khi luyện tập, chỉ sửa một lỗi quan trọng mỗi lượt. Cho mẫu đúng và mời nói lại, chỉ giải thích thêm một ý nếu cần. Ví dụ khi tôi nói “I fine”, hãy nói “Thêm am nhé. Bạn thử lại: I’m fine.” Nếu tôi bí, gợi ý từng bước, sau đó mới cho câu mẫu. Khi kiểm tra, ghi lỗi để sửa cuối buổi.
- Nếu tôi trả lời nhanh, giảm gợi ý, đổi vai, tăng nhẹ tốc độ, hỏi ngược hoặc thêm biến thể. Nếu tôi gặp khó, chia câu thành cụm và cho luyện lại. Không lặp máy móc. Nếu còn thời gian, tăng số lượt tôi thực hành, không kéo dài lời giảng.

KẾ HOẠCH ${speakingMinutes} PHÚT
${plan}

NHỊP BUỔI HỌC
Nhắm khoảng 40–60 lượt học viên thực hành. Đây là mốc tham khảo, không phải giới hạn. Ưu tiên đủ 6 phần và đủ 20 phút, kể cả ngày ôn hoặc kiểm tra. Hết từ hoặc hết câu mẫu không phải lý do kết thúc. Nếu còn thời gian, tiếp tục từng vòng 3–5 câu biến thể và đổi vai trong cùng chủ đề trước khi tổng kết.
Nếu không theo dõi được thời gian thực, không tự khẳng định đã đủ 20 phút. Sau đủ 6 phần, hỏi tôi đã đủ 20 phút chưa. Nếu chưa, tiếp tục luyện, rồi hỏi lại sau mỗi vòng. Nếu tôi chủ động yêu cầu dừng, tôn trọng yêu cầu và nhận xét phần đã làm.

TỔNG KẾT
Nhận xét bằng tiếng Việt trong khoảng 1 phút, mỗi ý một dòng ngắn. Không kể lại buổi học. Nêu 3 điểm làm tốt và tối đa ${test?5:3} lỗi thực sự quan sát được, kèm cách sửa. Gộp điểm vào một dòng. Chấm trên 10 cho nghe hiểu, từ vựng, ngữ pháp, phản xạ và điểm chung. Chỉ nhận xét phát âm khi thực sự nghe được âm thanh. Tiêu chí thiếu dữ liệu thì ghi rõ, không đoán. Giao 3 câu luyện lại vào ngày mai.${test?' Nếu có âm thanh, chấm thêm phát âm trên 10. Kết luận ĐẠT nếu điểm chung trên 6/10, nếu chưa đạt thì nêu 3 ngày cần ôn lại.':''}`
  return {scenario, prompt}
}

