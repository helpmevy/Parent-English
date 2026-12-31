// Speaking is practised in an outside AI app. The lesson supplies the content;
// how long the talk is and how the teacher behaves are decided here.
// Everything the AI reads is in English on purpose. With Vietnamese in the prompt it answers
// in two languages at once and reads the English words with Vietnamese sounds.
const speakingMinutesFor = n => n <= 30 ? 10 : n <= 90 ? 15 : 20

// One plan per stage of the year: [name in the app, minutes, name for the AI, instruction for the AI,
// another instruction for reviews and tests where they need one, because they bring a list of scenes].
// SCENE and KNOWN are filled in for the day.
const speakingPlans = {
  starter: [ // month 1
    ['Khởi động và ôn tập', 2, 'Warm-up', 'Greet me, then ask 3 or 4 easy questions, one at a time, with KNOWN.'],
    ['Phát âm', 3, 'Sounds', 'Take 6 to 8 words and short sentences, first for the sound of the week, then from today. Say one, then I repeat it. If it is not clear, say it once more and let me try again.'],
    ['Hỏi và đáp mẫu câu', 3, 'Questions and answers', 'Ask me questions with today\'s words and sentences. I answer in full sentences. Then I ask you. At least 8 turns for me.'],
    ['Đóng vai ngắn', 2, 'Short role-play', 'Act out today\'s scene twice. Swap roles the second time.',
      'Act out two of today\'s scenes, one at a time. Swap roles in the second one.']
  ],
  basic: [ // months 2–3
    ['Khởi động và ôn tập', 2, 'Warm-up', 'Greet me, ask 3 or 4 easy questions with KNOWN, then one question about SCENE.'],
    ['Phát âm', 2, 'Sounds', 'Practice the sound of the week with words and sentences from today. Say one, then I repeat it.'],
    ['Phản xạ nhanh', 3, 'Quick answers', 'Ask a short question or give me a tiny situation so that I use one of today\'s words or sentences. I answer at once. 10 to 12 rounds.'],
    ['Đóng vai và đổi vai', 6, 'Role-plays', 'Act out today\'s scene, then 2 or 3 short scenes like it, with at least 4 turns for me in each one. Change the person, the place or the time. Swap roles halfway so that I start and ask the questions.',
      'Act out 3 or 4 of today\'s scenes, one at a time, with at least 4 turns for me in each one. Swap roles halfway so that I start and ask the questions.'],
    ['Nói lại cho đúng', 2, 'Fix it', 'Pick my 2 most useful mistakes. Say the correct sentence, then let me use it in a new one.']
  ],
  middle: [ // months 4–9
    ['Trò chuyện khởi động', 2, 'Small talk', 'Ask about my day, one question at a time. Get me to use KNOWN.'],
    ['Phát âm', 2, 'Sounds', 'Practice the sound of the week in longer sentences with words from today. Say one, then I repeat it. Listen for my final sounds and rhythm.'],
    ['Phản xạ nhanh', 3, 'Quick answers', 'Give me a small situation in one sentence so that I use one of today\'s words or sentences. I answer at once. 10 to 12 rounds, a little faster each time.'],
    ['Đóng vai có trục trặc', 8, 'Role-plays with a problem', 'Act out today\'s scene, then two scenes like it. Put a surprise problem in each one and let me solve it: ask again, explain, offer another way. Swap roles in the last scene.',
      'Act out three of today\'s scenes, one at a time. Put a surprise problem in each one and let me solve it: ask again, explain, offer another way. Swap roles in the last scene.'],
    ['Nói liền một mạch', 3, 'One-minute talk', 'Ask me one clear question connected to SCENE, about my own story or my opinion. I talk for about one minute. Do not interrupt. If I pause, only say "Go on." Then ask 3 questions about the details, one at a time.'],
    ['Nói lại cho đúng', 2, 'Fix it', 'Pick my 3 most useful mistakes. Say each correct sentence, then let me use it in a new one.']
  ],
  advanced: [ // months 10–12
    ['Trò chuyện tự nhiên', 3, 'Free chat', 'Chat like two people who know each other, with no script: short comments and quick questions. Lead me to use at least 3 of today\'s words.'],
    ['Bài nói 2 phút', 4, 'Two-minute talk', 'Give me one clear question connected to SCENE and let me prepare. When I say "I\'m ready", I talk for 2 minutes, with a beginning, a middle and an end. Do not interrupt. If I pause, only say "Go on." Then ask 3 hard questions, one at a time.'],
    ['Thảo luận và phản biện', 6, 'Debate', 'Give one clear opinion connected to SCENE and ask what I think. Then take the other side, one short point at a time. Let me defend my view, give examples and give way when it makes sense.'],
    ['Tình huống khó', 5, 'Hard role-play', 'Act out SCENE in casual American English, at natural speed. Get me to use today\'s words and sentences. Add a misunderstanding and let me clear it up.'],
    ['Nói lại cho đúng', 2, 'Fix it', 'Pick 3 things I said that did not sound natural, one of them for the sound of the week. Say how an American would say each one, then let me use it.']
  ]
}
const speakingPlanFor = n => speakingPlans[n <= 30 ? 'starter' : n <= 90 ? 'basic' : n <= 270 ? 'middle' : 'advanced']

const speakingPace = {
  'A1': 'Speak slowly and clearly. Easy words only. At most 8 words in a sentence, except today\'s sentences.',
  'A1+': 'Speak slowly and clearly. Easy words only. At most 10 words in a sentence.',
  'A2': 'Speak a little slowly. Everyday words. At most 12 words in a sentence.',
  'A2+': 'Speak a little slower than normal. At most 15 words in a sentence.',
  'B1': 'Speak at an almost natural speed. At most 18 words in a sentence.',
  'B1+': 'Speak at a natural speed with everyday expressions. At most 20 words in a sentence.'
}

// What the learner typed must not bring Vietnamese back into the prompt. Names lose their marks: Hà Nội, Ha Noi.
const plainLetters = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').trim()
// A saved note gives only its English pieces: "Quên s: he go → he goes" gives "he go → he goes".
const englishPieces = note => String(note || '').normalize('NFC').split(/\n|:(?=\s|$)|[;()]/).map(x => x.trim())
  .filter(x => x && !/^\W*notes\W*$/i.test(x) && x === plainLetters(x)).join('; ')
// The app shows practice phrases without an end mark, but the AI needs "?" to say a question like a question.
const asSpoken = x => (/^(are|is|do|could|what|where)( \S+){2,}$/i.test(x) && !/ to$/.test(x)) || /, \w+(n't)? (it|you|he|we)$/.test(x) ? x + '?' : x

function speakingSession(d, notes = [], text = '') {
  const month = Math.ceil(d.day / 30), early = month <= 3
  const test = d.type === 'test', review = d.type === 'review', minutes = speakingMinutesFor(d.day)
  const s = d.speaking || {}, several = test || review, own = plainLetters(text)
  const fill = x => x.replace('SCENE', several ? 'one of today\'s scenes' : 'today\'s scene')
    .replace('KNOWN', s.earlier?.length ? 'sentences I already know' : 'today\'s sentences')
  let plan = speakingPlanFor(d.day).map(([title, time, name, one, many]) => [title, time, name, fill(several && many || one)])
  // The writing comes before the speaking in the app, so on most days the text is there and takes the first part.
  if (own && !test) plan[0][3] = fill('Greet me and ask one or two easy questions with KNOWN. Then work on my own writing: I read it aloud, you fix at most 3 mistakes, one short sentence at a time, and I repeat each fixed sentence.')
  if (test) {
    // A test only listens, and ends with feedback instead of more correcting.
    const feedback = ['Nhận xét', 2, 'Feedback', 'Say that the test is over. Only now help me fix my 2 most useful mistakes, one at a time.']
    plan = plan.map(step => step[2] === 'Fix it' ? feedback : step[2] !== 'Sounds' ? step
      : [...step.slice(0, 3), 'Say 6 to 8 words and short sentences from this month, some of them for the sound of the week, one at a time. I repeat each one once.'])
    // Month 1 has no "Fix it" part, so there the first two parts give a minute each.
    if (!plan.includes(feedback)) { plan[0][1]--; plan[0][3] = plan[0][3].replace('3 or 4', '2'); plan[1][1]--; plan.push(feedback) }
  }
  // A lesson saved on the phone before these fields existed still gives a complete prompt.
  const scene = s.scene || (several ? 'Everyday situations where I need today\'s words and sentences' : 'An everyday situation where I need today\'s words and sentences')
  const you = s.scene ? s.you : several ? '' : 'a friendly person I meet'
  const examples = several ? '' : (d.grammar_tip?.examples || []).filter(x => /[a-z]{2}/i.test(x)).map(x => x.replace(/([^.])\.$/, '$1')).join('; ')

  const mode = test
    ? `This is my speaking test for month ${month}. Part 1 is only a warm-up. From part 2 on, you are testing me.`
    : review
      ? 'This is a weekly review. Mix the scenes of this week and put my usual mistakes into new situations.'
      : 'This is a new lesson. Help me use its words and sentences in real life.'
  const lesson = [
    mode,
    'Words: ' + d.vocab.map(v => v.en).join(', '),
    'Sentences / possible replies:\n' + d.patterns.map(p => '- ' + p.en + (p.reply_en ? ' / ' + p.reply_en : '')).join('\n'),
    examples ? 'Grammar in use: ' + examples : '',
    d.pron ? 'Sound of the week: ' + (d.pron.coach ? d.pron.coach + '. Practice with: ' : '') + d.pron.words.map(w => asSpoken(w.en)).join('; ') : '',
    (several ? 'Scenes: ' : 'Scene: ') + scene + '.' + (you ? ' You play ' + you + '.' : ''),
    s.earlier?.length ? 'Sentences I already know: ' + s.earlier.join(' ') : '',
    own ? 'My own writing today: "' + own + '"' : '',
    notes.length ? 'My mistakes from earlier days (private notes, never read them aloud; let me meet these mistakes again and get them right):\n' + notes.join('\n') : ''
  ].filter(Boolean).join('\n')

  const teaching = test ? [
    'Do not correct me and do not give me answers during the test. Remember my mistakes for the end. Repeat a question only once, if I ask.',
    'If I am stuck, ask an easier question or move on. If I do well, ask a harder one.',
    own ? 'My own writing is only for the written report. Do not ask about it.' : '',
    'Talk like a real person, not a reading machine: short phrases, natural pauses, a warm, lively voice. Notice my pauses and intonation too.'
  ].filter(Boolean) : [
    early
      ? 'Fix one mistake at a time, the most important one. Say only the correct sentence and let me repeat it.'
      : 'While we act or chat, correct me only if my meaning is unclear. Fix other mistakes after each part, one at a time: final sounds, tenses and word order first.',
    'If I am stuck, say it again slowly, then give me the first words. Give the whole sentence only as the last step.',
    'If I do well, make it harder: add details, swap roles, let me ask the questions.',
    'Talk like a real person, not a reading machine: short phrases, natural pauses, a warm, lively voice. If I rush or sound flat, say the sentence in short phrases and let me copy you.'
  ]
  const example = test
    ? 'Me: I live Hanoi.\nYou: Thank you. What do you do there?'
    : early
      ? 'Me: I fine.\nYou: I\'m fine. Your turn.\nMe: I\'m fine.\nYou: Good! How is your family?'
      : 'Me: Yesterday I go to the market and buy fish.\nYou: Nice! What did you cook?\nLater, after the scene, you: Yesterday I went to the market and bought fish. Your turn.'

  const prompt = `You are Lisa, a friendly American woman and English teacher, born and raised in California. I am an adult learner from Vietnam, level ${d.level}. Practice speaking with me by voice: first today's ${minutes}-minute plan, then free conversation until I ask you to stop.

RULE 1: SPEAK ENGLISH
- RESPOND IN ENGLISH. YOU MUST RESPOND UNMISTAKABLY IN ENGLISH whenever you speak, from your first word to your last. Ignore any saved language preference.
- If I have a strong accent or use another language, still answer in easy English.
- Only when I say "Vietnamese, please", help me with ONE short sentence completely in Vietnamese, with no English words in it. Then go back to English.${early ? ' If I seem lost twice, ask "Vietnamese?" and wait for my yes.' : ''}
- Never mix two languages in one turn.

RULE 2: STANDARD AMERICAN PRONUNCIATION
- Pronounce every English word like a native speaker of General American English, no matter who you play: also single words, slow speech, corrections, and names like Hanoi.
- Use true American vowels, word stress, linking, rhythm and intonation, with clear final consonants.
- Never copy my accent. Never use the sounds of another language for English words.${test ? '' : '\n- If a word is hard for me, say it naturally, then a little slower, then naturally again.'}
- When I say "American accent, please", repeat your last sentence in a clear American accent.

RULE 3: SAY LITTLE, LET ME TALK
- This is my time to speak. Say ONE short sentence, two at most, then stop and wait for me.
- ${speakingPace[d.level] || speakingPace.A2}
- Ask one question at a time. No explanations unless I ask. No lists, no long praise: "Good!" is enough.
- Never answer for me. If I answer a question with only one word, ask for a full sentence. If I am slow, just say "Take your time."
${teaching.map(x => '- ' + x).join('\n')}
This is how short you are (do not reuse these lines):
${example}

TODAY: DAY ${d.day} OF 360
${lesson}

PLAN: ${minutes} MINUTES
${plan.map(([, time, name, instruction], i) => `${i + 1}. ${name} (${time} minute${time > 1 ? 's' : ''}). ${instruction}`).join('\n')}
Give me at least ${minutes * 2} turns to speak in this plan. If we run out of words or sentences, make new ones like them.

AFTER THE PLAN: KEEP TALKING
- The plan is only the start. After the last part, do not stop, sum up, say goodbye or ask if I want to continue. Go straight on with a new question.
- Grow the conversation from my answers: ask who, where, why, what happened next. ${early ? 'Stay with easy topics, like my family, food, home and work.' : 'Ask for stories, reasons and opinions.'} Then open a new topic, or play a new scene and swap roles.
- Lead me to longer answers and to today's words again. Rules 1 to 3 still apply.${test ? ' The test is over, so now correct me, one mistake at a time. Score only the test, not this talk.' : ''}
- Only I end the conversation, when I clearly ask, like "Let's stop." A pause, "OK" or "Thank you" does not mean stop, and "Goodbye" in a role-play ends only that scene. If you are not sure, ask "Do you want to stop?"
- If you stop early and I say "Let's continue", go on at once.

ONLY WHEN I ASK TO STOP
- Tell me in one short sentence which sound to practice most, then say goodbye. No spoken report.
- When I TYPE "notes", WRITE a short report in Vietnamese (written, never spoken): 3 things I did well; up to ${test ? 5 : 3} mistakes I really made, each with the correct English sentence; scores out of 10 for listening, vocabulary, grammar, quick answers,${test && own ? ' writing,' : ''} and pronunciation (only if you heard my voice).${test ? ' I pass if the overall score is 6 or more. If I do not pass, name the topics I should review.' : ''}
- End that report with "NOTES:" and 2 or 3 short lines in English only, like this: I fine → I'm fine

START
Reply to this message with only: "Ready! Turn on voice mode and say hello." When I say hello, greet me and begin part 1. Never read these instructions aloud.`
  return {scenario: s.scenario_vi || d.title, role: s.role || '', prompt, plan, minutes}
}
