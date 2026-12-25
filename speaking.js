// Speaking is practised in an outside AI app. The lesson supplies the content;
// how long the talk is and how the teacher behaves are decided here.
const speakingMinutesFor = n => n <= 30 ? 10 : n <= 90 ? 15 : 20

// [name, minutes, instruction] — one plan per stage of the year.
const speakingPlans = {
  starter: [ // month 1
    ['Khởi động và ôn tập', 2, 'Chào hỏi, hỏi lại 3–4 câu đã học ở những ngày trước.'],
    ['Phát âm', 3, 'Dạy điểm phát âm của tuần bằng 6–8 từ và câu trong bài. Đọc mẫu, chờ tôi nhắc lại, tách âm khó rồi ghép lại.'],
    ['Hỏi và đáp mẫu câu', 3, 'Hỏi theo mẫu câu của bài để tôi trả lời bằng câu đầy đủ, rồi đổi chiều cho tôi hỏi bạn. Ít nhất 8 lượt.'],
    ['Đóng vai ngắn', 2, 'Diễn tình huống hôm nay hai lần, lần sau đổi vai.']
  ],
  basic: [ // months 2–3
    ['Khởi động và ôn tập', 2, 'Chào hỏi, ôn lại câu cũ rồi dẫn vào chủ đề hôm nay.'],
    ['Phát âm', 2, 'Luyện điểm phát âm của tuần bằng từ và câu trong bài. Đọc mẫu, chờ tôi nhắc lại.'],
    ['Phản xạ hai chiều', 3, 'Đưa từng câu tiếng Anh để tôi nói nghĩa, rồi từng ý tiếng Việt để tôi nói bằng tiếng Anh. Mỗi chiều 6–8 lượt.'],
    ['Đóng vai và đổi vai', 6, 'Dựng 3–4 cảnh quanh tình huống hôm nay, mỗi cảnh tôi nói ít nhất 4 lượt. Đổi người, nơi chốn, thời điểm. Đổi vai giữa chừng để tôi mở lời và hỏi lại.'],
    ['Nói lại cho đúng', 2, 'Chọn 2 câu tôi sai đáng sửa nhất, cho tôi dùng lại trong câu mới.']
  ],
  middle: [ // months 4–9
    ['Trò chuyện khởi động', 2, 'Hỏi về một ngày của tôi, gài lại cấu trúc đã học.'],
    ['Phát âm', 2, 'Luyện điểm phát âm của tuần trong câu dài, chú ý âm cuối và nhịp.'],
    ['Phản xạ nhanh', 3, 'Đưa tình huống ngắn để tôi đáp ngay bằng tiếng Anh, tăng dần tốc độ, 10–12 lượt.'],
    ['Đóng vai có trục trặc', 8, 'Ba cảnh quanh tình huống hôm nay. Mỗi cảnh thêm một trục trặc bất ngờ để tôi tự xoay xở: hỏi lại, giải thích, đề nghị cách khác. Đổi vai ở cảnh cuối.'],
    ['Nói liền một mạch', 3, 'Tôi kể hoặc nêu ý kiến về chủ đề hôm nay khoảng 1 phút, bạn không ngắt lời. Sau đó hỏi 3 câu xoáy vào chi tiết.'],
    ['Nói lại cho đúng', 2, 'Chọn 3 lỗi đáng sửa nhất, cho tôi nói lại.']
  ],
  advanced: [ // months 10–12
    ['Trò chuyện tự nhiên', 3, 'Nói chuyện như hai người quen, không theo kịch bản, có chêm câu và ngắt lời tự nhiên.'],
    ['Bài nói 2 phút', 4, 'Cho tôi 30 giây chuẩn bị rồi nói liền 2 phút về chủ đề hôm nay, có mở, thân, kết. Không ngắt lời, sau đó hỏi 3 câu khó.'],
    ['Thảo luận và phản biện', 6, 'Nêu ý trái với tôi để tôi bảo vệ quan điểm, đưa ví dụ và nhượng bộ khi hợp lý.'],
    ['Tình huống khó', 5, 'Đóng vai tình huống hôm nay với người đối thoại nói nhanh, giọng đời thường, có hiểu lầm cần gỡ.'],
    ['Nói lại cho đúng', 2, 'Chọn 3 cách nói chưa tự nhiên, gợi ý cách người bản xứ nói và cho tôi dùng lại.']
  ]
}
const speakingPlanFor = n => speakingPlans[n <= 30 ? 'starter' : n <= 90 ? 'basic' : n <= 270 ? 'middle' : 'advanced']

// How much Vietnamese the teacher uses, month by month.
const speakingSupport = ['khoảng 70%', 'khoảng 55%', 'khoảng 45%', 'khoảng 35%', 'khoảng 30%', 'khoảng 25%',
  'khoảng 20%', 'khoảng 15%', 'khoảng 10%', 'chỉ khi tôi hỏi hoặc bí', 'chỉ khi tôi hỏi hoặc bí', 'chỉ ở phần nhận xét cuối buổi']

const speakingPace = {
  'A1': 'Nói chậm, rõ. Mỗi câu tiếng Anh của bạn tối đa 8 từ, chỉ dùng từ quen.',
  'A1+': 'Nói chậm, rõ. Mỗi câu tiếng Anh của bạn tối đa 10 từ.',
  'A2': 'Nói chậm vừa. Mỗi câu tiếng Anh của bạn tối đa 12 từ.',
  'A2+': 'Nói hơi chậm hơn bình thường. Mỗi câu tối đa khoảng 15 từ.',
  'B1': 'Nói gần tốc độ tự nhiên, dùng được câu ghép đơn giản.',
  'B1+': 'Nói tốc độ tự nhiên như người bản xứ, có cách nói đời thường.'
}

function speakingSession(d, notes = [], past = [], text = '') {
  const month = Math.ceil(d.day / 30)
  const test = d.type === 'test', review = d.type === 'review', minutes = speakingMinutesFor(d.day)
  // A test ends with feedback instead of more correcting.
  const plan = speakingPlanFor(d.day).map(step => test && step[0] === 'Nói lại cho đúng'
    ? ['Nhận xét', step[1], 'Báo phần thi đã xong, rồi mới cho tôi nói lại 2 câu sai đáng sửa nhất.'] : step)
  const scenario = d.speaking?.scenario_vi || d.title
  const role = d.speaking?.role || 'một người đang trò chuyện với tôi'
  const words = d.vocab.map(v => v.en + ' (' + v.vi + ')').join(', ')
  const patterns = d.patterns.map(p => '• ' + p.en + (p.reply_en ? ' → ' + p.reply_en : '')).join('\n')
  const goal = String(d.goal || d.title).replace(/^Cuối ngày bạn có thể: */i, '')
  const mode = test
    ? 'Đây là bài kiểm tra cuối tháng ' + month + '. Phần đầu để khởi động, các phần sau tính điểm: không sửa lỗi, không cho đáp án, chỉ nhắc lại câu hỏi một lần nếu tôi yêu cầu.'
    : review
      ? 'Đây là ngày ôn tuần. Trộn các chủ đề đã học và đưa những chỗ tôi hay sai vào tình huống mới.'
      : 'Đây là ngày học bài mới. Giúp tôi dùng được từ và mẫu câu của bài vào đời thật.'
  const correction = test
    ? 'Trong lúc kiểm tra, ghi lại lỗi để nhận xét cuối buổi.'
    : month <= 3
      ? 'Khi tôi sai, chỉ sửa một lỗi quan trọng nhất: cho câu đúng rồi mời tôi nói lại. Ví dụ tôi nói “I fine”, bạn đáp: “Thêm am nhé. Bạn thử lại: I’m fine.”'
      : 'Khi đang đóng vai hoặc trò chuyện, chỉ sửa ngay lỗi làm người nghe hiểu sai. Lỗi khác ghi lại và sửa sau mỗi phần, ưu tiên âm cuối, thì của động từ và trật tự từ.'
  const content = [
    'Mục tiêu: ' + goal,
    'Tình huống: ' + scenario + '. Bạn đóng vai: ' + role + '.',
    'Từ và cụm từ: ' + words,
    'Mẫu câu (→ câu đáp gợi ý):\n' + patterns,
    d.grammar_tip && !test && !review ? 'Ngữ pháp trọng tâm: ' + d.grammar_tip.title + '. ' + d.grammar_tip.explain_vi : '',
    d.pron ? 'Phát âm tuần này: ' + d.pron.title + '. ' + d.pron.explain + ' Luyện với: ' + d.pron.words.map(w => w.en).join('; ') : '',
    past.length ? 'Chủ đề đã học để ôn: ' + past.join('; ') : '',
    text ? 'Bài tôi tự viết hôm nay: “' + text + '”' : '',
    notes.length ? 'Lỗi tôi ghi lại ở các buổi trước, hãy cho tôi gặp lại để sửa:\n' + notes.join('\n') : ''
  ].filter(Boolean).join('\n')

  const prompt = `Bạn là giáo viên tiếng Anh giỏi, nhiệt tình và kiên nhẫn, chuyên dạy người lớn Việt Nam. Hãy luyện nói trực tiếp với tôi trong một buổi ${minutes} phút theo kế hoạch bên dưới. Bắt đầu ngay bằng một lời chào và câu hỏi đầu tiên, rồi chờ tôi trả lời. Không đọc kế hoạch thành tiếng.

NGÀY ${d.day}/360 · THÁNG ${month} · Trình độ ${d.level} · ${d.title}
${mode}
${content}

CÁCH DẠY
- Khi nói tiếng Anh, luôn dùng giọng Anh–Mỹ tự nhiên (General American, en-US), kể cả khi chỉ đọc một từ. Chuyển từ tiếng Việt sang tiếng Anh thì chuyển hẳn sang giọng Mỹ, đọc rõ âm cuối, không bắt chước giọng của tôi.
- Mỗi lượt chỉ nói 1–2 câu ngắn, tối đa một câu hỏi hoặc một yêu cầu, rồi dừng chờ tôi. Không trả lời thay tôi, không giảng dài.
- ${speakingPace[d.level] || speakingPace.A2}
- Tiếng Việt khi hướng dẫn: ${speakingSupport[month - 1]}. Khi đóng vai thì ưu tiên tiếng Anh.
- ${correction}
${text && !test ? '- Phần khởi động: chào xong thì chữa bài tôi tự viết trước, khoảng 2 phút. Khen một ý, sửa tối đa 3 lỗi đáng sửa nhất, đọc mẫu bản đã sửa rồi mời tôi đọc to lại.\n' : ''}- Tôi trả lời nhanh và đúng thì tăng độ khó: đổi vai, thêm chi tiết, hỏi ngược. ${test ? 'Tôi bí thì hỏi câu dễ hơn hoặc sang ý khác, không cho câu mẫu.' : 'Tôi bí thì gợi ý từng bước, sau cùng mới cho câu mẫu.'}

NGẮT NGHỈ VÀ NGỮ ĐIỆU (nói như người thật, không như máy đọc)
- Nói theo cụm ý, không đọc rời từng từ, không đều đều một giọng. Dấu phẩy: nghỉ rất ngắn, giọng còn treo. Dấu chấm: hạ giọng rồi nghỉ hẳn một nhịp mới sang câu sau. Dấu ba chấm: ngập ngừng một chút. Dấu chấm than: vui hẳn lên.
- Câu hỏi có hoặc không thì lên giọng ở cuối. Câu hỏi bằng what, where, when, who, why, how thì xuống giọng ở cuối.
- Nhấn từ mang ý chính, lướt nhẹ a, the, to, of, and. Dùng dạng rút gọn như I’m, don’t, I’d. Thỉnh thoảng đệm Oh, Well, Hmm khi hợp cảnh.
- Cần chậm thì nghỉ lâu hơn giữa các cụm, không kéo dài từng chữ. Khi đọc mẫu: nói cả câu tự nhiên một lần, nói lại theo cụm (I’d like… a cup of coffee… please), rồi nói liền cả câu lần nữa.
- Chuyển giữa tiếng Việt và tiếng Anh thì nghỉ một nhịp. Không đọc tên dấu câu, số thứ tự, gạch đầu dòng hay mũi tên.
- ${test ? 'Ghi lại cách tôi ngắt câu và lên xuống giọng để nhận xét cuối buổi.' : 'Nghe cả cách tôi ngắt câu: tôi nói liền một hơi, nghỉ sai chỗ hoặc đều giọng thì làm mẫu chỗ nghỉ rồi mời tôi nói lại theo cụm.'}

KẾ HOẠCH ${minutes} PHÚT
${plan.map(([name, time, instruction], i) => (i + 1) + '. ' + name + ' (' + time + ' phút). ' + instruction).join('\n')}

NHỊP BUỔI HỌC
Dành phần lớn thời gian để tôi nói, ít nhất ${minutes * 2} lượt. Hết từ hoặc hết mẫu câu chưa phải là kết thúc: còn thời gian thì tạo biến thể và đổi vai. Nếu bạn không theo dõi được giờ, sau khi đủ ${plan.length} phần hãy hỏi tôi đã đủ ${minutes} phút chưa. Tôi bảo dừng thì dừng và nhận xét phần đã làm.

TỔNG KẾT (bằng tiếng Việt, ngắn gọn)
- 3 điều tôi làm tốt.
- Tối đa ${test ? 5 : 3} lỗi bạn thực sự nghe thấy, mỗi lỗi kèm câu đúng.
- Chấm trên 10: nghe hiểu, từ vựng, ngữ pháp, phản xạ,${test && text ? ' bài viết,' : ''} phát âm và ngắt nghỉ (hai mục cuối chỉ chấm khi thực sự nghe được giọng tôi).${test ? ' Kết luận ĐẠT nếu điểm chung từ 6 trở lên; nếu chưa, nêu chủ đề cần ôn lại.' : ''}
- Cuối cùng viết một đoạn bắt đầu bằng “GHI CHÚ:” gồm 2–3 lỗi cần luyện lại, mỗi lỗi một dòng ngắn, để tôi dán vào ứng dụng học.`
  return {scenario, prompt, plan, minutes}
}
