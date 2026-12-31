"""Build the 360 lessons from curriculum/*.txt.

    python -B build.py --check     validate the sources only
    python -B build.py             write data/*.json and update ui/assets.js

Source format: see curriculum/FORMAT.md
"""
import json, random, re, sys, unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import sound

root = Path(__file__).resolve().parent
src = root / 'curriculum'
data = root / 'data'
CHECK = '--check' in sys.argv
TOTAL = 360

STAGES = [
    ('Nền tảng', 'A1', 'Phát âm đúng và nói được câu đơn giản về bản thân, gia đình, sinh hoạt.'),
    ('Giao tiếp hằng ngày', 'A2', 'Kể chuyện đã qua, lên kế hoạch, đi lại, mua sắm, khám bệnh.'),
    ('Tự lập', 'B1', 'Làm việc, dùng công nghệ, nêu ý kiến, xử lý tình huống khó.'),
    ('Thành thạo', 'B1+', 'Trò chuyện tự nhiên, thuyết trình, thương lượng, sống một ngày bằng tiếng Anh.'),
]
MONTHS = [
    ('Chào hỏi và bản thân', 'A1'), ('Sinh hoạt hằng ngày', 'A1'), ('Chuyện đã qua', 'A1+'),
    ('Kế hoạch và du lịch', 'A2'), ('Trải nghiệm và ý kiến', 'A2'), ('Dịch vụ và thay đổi', 'A2+'),
    ('Công việc và công nghệ', 'A2+'), ('Giả định và xã hội', 'B1'), ('Con người, tiền bạc, văn hóa', 'B1'),
    ('Trò chuyện tự nhiên', 'B1'), ('Thuyết trình và công việc', 'B1+'), ('Tổng hợp và thành thạo', 'B1+'),
]
# Dialogues where speaker A is a man and B a woman. In all the others A is a woman and B a man.
MAN_FIRST = {2, 7, 10, 35, 43, 63, 67, 69, 87, 88, 100, 131, 135, 164, 175, 176, 202, 218, 279, 323}
NAMES = {'I', 'Vietnam', 'Vietnamese', 'English', 'Hanoi', 'Hue', 'Tet', 'Mr', 'Mrs', 'Ms', 'Dr'}
errors, warnings = [], []


def fail(where, message):
    errors.append(f'{where}: {message}')


# ---------- parsing ----------
def parse():
    days, weeks, stories = {}, {}, {}
    block = None
    for path in sorted(src.glob('m[0-9][0-9].txt')):
        for number, raw in enumerate(path.read_text(encoding='utf-8-sig').splitlines(), 1):
            line = raw.strip()
            if not line or line.startswith('#'):
                continue
            where = f'{path.name}:{number}'
            if line.startswith('@WEEK '):
                f = line[6:].split('|')
                if len(f) != 5:
                    fail(where, 'WEEK needs 5 fields')
                    continue
                n = int(f[0])
                words = [w.strip() for w in re.split(r'[;/]', f[4]) if w.strip()]
                weeks[n] = {'title': f[1].strip(), 'pron': {'title': f[2].strip(), 'explain': f[3].strip(), 'words': words}}
                block = None
                continue
            if line.startswith('@DAY ') or line.startswith('@STORY '):
                kind, n = line[1:].split()
                n = int(n)
                store = days if kind == 'DAY' else stories
                if n in store:
                    fail(where, f'duplicate {kind} {n}')
                block = store[n] = {'V': [], 'P': [], 'X': [], 'D': [], 'Q': [], 'RQ': [], 'W': []}
                continue
            if block is None:
                fail(where, 'line outside a block')
                continue
            tag, _, rest = line.partition(' ')
            f = [x.strip() for x in rest.split('|')]
            if tag in ('T', 'H', 'G', 'R', 'RV'):
                block[tag] = rest.strip()
            elif tag == 'S' and len(f) == 2:
                block['S'] = f
            elif tag == 'V' and len(f) == 3:
                block['V'].append(f)
            elif tag == 'P' and len(f) == 3:
                block['P'].append(f)
            elif tag == 'N' and len(f) == 3:
                block['N'] = f
            elif tag == 'X' and len(f) >= 3 and '___' in f[0]:
                block['X'].append(f)
            elif tag in ('A', 'B') and len(f) in (1, 2):
                block['D'].append([tag] + f + [''] * (2 - len(f)))
            elif tag in ('Q', 'RQ') and len(f) >= 3:
                block[tag].append(f)
            elif tag == 'W' and len(f) >= 2:
                block['W'].append(f)
            else:
                fail(where, f'bad line: {line[:60]}')
    return days, weeks, stories


def entries(name):
    for number, raw in enumerate((src / name).read_text(encoding='utf-8-sig').splitlines(), 1):
        if raw.strip() and not raw.startswith('#'):
            yield f'{name}:{number}', raw.strip()


def parse_sets():
    """Picture words for the review days: {day: {'title': ..., 'V': [[en, vi, picture]]}}"""
    sets, block = {}, None
    for where, line in entries('tu-dien-hinh.txt'):
        tag, _, rest = line.partition(' ')
        f = [x.strip() for x in rest.split('|')]
        if tag == '@SET' and len(f) == 2:
            block = sets[int(f[0])] = {'title': f[1], 'V': []}
        elif tag == 'V' and len(f) == 3 and block:
            block['V'].append(f)
        else:
            fail(where, f'bad line: {line[:60]}')
    return sets


def parse_topics():
    """Writing topics: {day: topic}"""
    topics = {}
    for where, line in entries('tu-viet.txt'):
        n, _, text = line.partition('|')
        if not n.isdigit() or not text or int(n) in topics:
            fail(where, f'bad topic: {line[:60]}')
            continue
        topics[int(n)] = text.strip()
    return topics


def parse_talks():
    """What the AI partner reads, in English: {day: [scene, its role]} and {week: note about the sound}"""
    talks, coach = {}, {}
    for where, line in entries('luyen-noi.txt'):
        f = [x.strip() for x in line.split('|')]
        week = re.fullmatch(r'@WEEK (\d+)', f[0])
        store, n = (coach, int(week[1])) if week else (talks, int(f[0]) if f[0].isdigit() else 0)
        if len(f) != (2 if week else 3) or not all(f) or n in store:
            fail(where, f'bad line: {line[:60]}')
            continue
        # Vietnamese here would bring back the Vietnamese accent.
        if 'đ' in line.lower() or any(unicodedata.combining(c) for c in unicodedata.normalize('NFD', line)):
            fail(where, 'write this file in English only')
        store[n] = f[1] if week else f[1:]
    if sorted(talks) != [n for n in range(1, TOTAL + 1) if kind_of(n) == 'learn']:
        fail('luyen-noi.txt', 'needs one scene for every new lesson')
    if sorted(coach) != list(range(1, 61)):
        fail('luyen-noi.txt', 'needs one sound note for every week')
    return talks, coach


def kind_of(n):
    r = n % 30
    return 'test' if r == 0 else 'review' if r in (6, 12, 18, 24) else 'learn'


def validate(days, weeks, stories, sets, topics):
    seen = {}
    for n, b in sorted(days.items()):
        w = f'day {n}'
        if kind_of(n) != 'learn':
            fail(w, 'review/test days are generated; use @STORY')
        need = ['S', 'R'] if n <= 4 else ['T', 'H', 'G', 'S', 'N', 'R']
        for key in need:
            if key not in b:
                fail(w, f'missing {key}')
        if n > 4:
            if len(b['V']) < 8:
                fail(w, f'only {len(b["V"])} vocab')
            if len(b['P']) < 4:
                fail(w, f'only {len(b["P"])} patterns')
            if len(b['X']) < 3:
                fail(w, f'only {len(b["X"])} gaps')
            vis = [v[1] for v in b['V']]
            if len(set(vis)) != len(vis):
                fail(w, 'duplicate Vietnamese meaning')
            for v in b['V']:
                seen.setdefault(v[0].lower(), []).append(n)
            pictures = [v[2] for v in b['V']]
            if len(set(pictures)) != len(pictures):
                fail(w, 'two words share one picture')
        if len(b['D']) < 4:
            fail(w, 'dialogue needs 4+ lines')
        if len(b['Q']) < 2 or len(b['RQ']) < 2:
            fail(w, 'needs 2+ listening and reading questions')
        if n > 90 and len(b['RQ']) < 3:
            fail(w, 'needs 3 reading questions from month 4')
        if len(b['W']) < 2:
            fail(w, 'needs 2+ writing items')
        for q in b['Q'] + b['RQ']:
            if len(set(x.lower() for x in q[1:])) != len(q) - 1:
                fail(w, f'repeated option: {q[0]}')
        for x in b['X']:
            if len(set(x[1:])) != len(x) - 1:
                fail(w, f'repeated gap option: {x[0]}')
    for n, b in sorted(stories.items()):
        if kind_of(n) == 'learn':
            fail(f'story {n}', 'stories belong to review/test days')
        if 'R' not in b or len(b['RQ']) < 3:
            fail(f'story {n}', 'needs R and 3+ RQ')
    if sorted(sets) != [n for n in range(1, TOTAL + 1) if kind_of(n) == 'review']:
        fail('tu-dien-hinh.txt', 'needs one set for every review day')
    taught = {}
    for n, s in sorted(sets.items()):
        for column, label in ((0, 'word'), (1, 'meaning'), (2, 'picture')):
            values = [v[column].lower() for v in s['V']]
            if len(set(values)) != len(values):
                fail(f'set {n}', f'repeated {label}')
        if not 10 <= len(s['V']) <= 13:
            fail(f'set {n}', f'{len(s["V"])} words')
        for v in s['V']:
            if v[0].lower() in taught:
                fail(f'set {n}', f'{v[0]} is already in set {taught[v[0].lower()]}')
            taught[v[0].lower()] = n
            for d in seen.get(v[0].lower(), []):
                if any(clash({'en': 'a', 'vi': v[1]}, {'en': 'b', 'vi': x[1]}) for x in days[d]['V'] if x[0].lower() == v[0].lower()):
                    warnings.append(f'set {n}: "{v[0]}" is also a word of day {d}')
    for n in range(91, TOTAL + 1):
        if kind_of(n) != 'review' and n not in topics:
            fail(f'day {n}', 'no writing topic in tu-viet.txt')
    repeated = {k: v for k, v in seen.items() if len(v) > 1}
    if repeated:
        warnings.append(f'{len(repeated)} vocabulary items are taught on more than one day')


# ---------- IPA (local espeak through the Kokoro tokenizer) ----------
VOWELS = 'aɑɒæʌɔəɚɛɜeiɪoʊu'
ONSETS = set('pl bl kl gl fl sl pr br tr dr kr gr fr θr ʃr sp st sk sm sn sf sw tw dw kw gw θw '
             'pj bj tj dj kj mj fj hj nj vj spr str skr spl skw'.replace('g', 'ɡ').split())
FIXED = {'thirteen': 'θɜːrˈtiːn', 'fourteen': 'fɔːrˈtiːn', 'fifteen': 'fɪfˈtiːn', 'sixteen': 'sɪkˈstiːn',
         'seventeen': 'sevənˈtiːn', 'eighteen': 'eɪˈtiːn', 'nineteen': 'naɪnˈtiːn', 'a': 'ə', 'the': 'ðə',
         'worthwhile': 'wɜːrθˈwaɪl', 'into': 'ˈɪntuː', 'any': 'ˈɛni', "it'll": 'ˈɪtəl',
         'want': 'wɑːnt', 'wanted': 'ˈwɑːntɪd', 'quality': 'ˈkwɑːləti', 'qualification': 'ˌkwɑːlɪfɪˈkeɪʃən',
         'wallet': 'ˈwɑːlɪt', 'swallow': 'ˈswɑːloʊ', 'curiosity': 'ˌkjʊriˈɑːsəti', 'blossom': 'ˈblɑːsəm',
         'costume': 'ˈkɑːstuːm', 'honk': 'hɑːŋk', 'donkey': 'ˈdɑːŋki', 'monster': 'ˈmɑːnstər',
         'posture': 'ˈpɑːstʃər', 'pagoda': 'pəˈɡoʊdə', 'expectations': 'ˌɛkspɛkˈteɪʃənz',
         'inconvenience': 'ˌɪnkənˈviːniəns'}


def dictionary_style(word):
    """Small letters the way American learner's dictionaries print them: lɔːŋ, ˈzɪroʊ, ˈvɪdioʊ, ɪkˈspɛkt."""
    word = re.sub('iər(?=[oiɪ])', 'ɪr', word)
    word = re.sub('ɔ(?![ːɪ])', 'ɔː', word)
    word = re.sub('(?<![aeɔ])ɪ(?=[əoeɑæ])', 'i', word)
    word = re.sub('^ɛŋ(?=ˈ)', 'ɪn', word)
    word = re.sub(f'^ɛ(?=[^{VOWELS}ˌ]*ˈ)', 'ɪ', word)
    return re.sub('^ɪksˈk', 'ɪkˈsk', word)


def tidy_word(word):
    word = (word.replace('ɜː', 'ɜːr').replace('ɜːrr', 'ɜːr').replace('ɹ', 'r').replace('ɾ', 't')
            .replace('ɚ', 'ər').replace('rr', 'r').replace('ww', 'w').replace('ᵻ', 'ɪ').replace('ɐ', 'ə').replace('ɫ', 'l').replace('ʔn', 'tən').replace('ʔ', 't'))
    nuclei = len(re.findall(f'[{VOWELS}]+', word.replace('ː', '')))
    if nuclei < 2:
        return dictionary_style(word.replace('ˈ', '').replace('ˌ', ''))
    out = word
    for mark in 'ˈˌ':
        start = 0
        while True:
            i = out.find(mark, start)
            if i < 0:
                break
            j = i
            while j > 0 and out[j - 1] not in VOWELS + 'ːˈˌ':
                j -= 1
            cluster = out[j:i]
            if j:
                for size in range(min(3, len(cluster)), 0, -1):
                    tail = cluster[-size:]
                    if size == 1 and tail != 'ŋ' or tail in ONSETS:
                        j = i - size
                        break
                else:
                    j = i
                # keep affricates whole
                if out[j - 1:j + 1] in ('tʃ', 'dʒ'):
                    j -= 1
            out = out[:j] + mark + out[j:i] + out[i + 1:]
            start = i + 1
    return dictionary_style(out)


def make_ipa(phrases):
    """Each word on its own, so weak forms and joined words do not hide the letters."""
    try:
        read = lambda w: sound.tokenizer().phonemize(w, 'en-us')
        read('test')
    except Exception as e:  # build still works, cards just show no IPA
        warnings.append(f'no IPA: {e}')
        return {}
    out = {}
    for phrase in sorted(set(phrases)):
        if phrase.lower() in sound.SAY_ALONE:
            out[phrase] = tidy_word(sound.SAY_ALONE[phrase.lower()])
            continue
        plain = re.sub(r'\bused to\b', 'yoost to', re.sub(r'\b([Ee])xcuse me\b', r'\1xcuze me', sound.respell(phrase)))
        sounds = []
        for w in re.split(r'[\s/-]+', plain):
            key = re.sub(r"[^a-z']", '', w.lower())
            if key in FIXED:
                sounds.append(FIXED[key])
            elif re.search(r'[A-Za-z0-9]', w):
                clean = re.sub(r'[.,!?;:"()…]', '', w)
                spoken = sound.SAY.get(clean) or read(clean)
                sounds.append(' '.join(tidy_word(p) for p in spoken.split()))
        if sounds:
            out[phrase] = ' '.join(sounds)
    return out


# ---------- exercises ----------
def senses(vi):
    return [s.strip().lower() for s in re.split(r'[,;]', re.sub(r'\(.*?\)', '', vi)) if s.strip()]


def clash(a, b):
    """True when both words could be the right answer: same English or overlapping Vietnamese."""
    if a['en'].lower() == b['en'].lower():
        return True
    return any(f' {x} ' in f' {y} ' or f' {y} ' in f' {x} ' for x in senses(a['vi']) for y in senses(b['vi']))


def options(rng, v, vocab, field, k=2, alike=False):
    """The right answer and k wrong ones. `alike` picks words that look and sound close."""
    pool = [x for x in vocab if not clash(v, x) and x[field] != v[field]]
    if alike:
        near = lambda x: SequenceMatcher(None, v['en'].lower(), x['en'].lower()).ratio()
        pool = sorted(pool, key=near, reverse=True)[:k + 2]
    out = [v[field]] + [x[field] for x in rng.sample(pool, min(k, len(pool)))]
    rng.shuffle(out)
    return out


def pairs_of(rng, vocab, size=5):
    picked = []
    for v in rng.sample(vocab, len(vocab)):
        if len(picked) < size and not any(clash(v, x) for x in picked):
            picked.append(v)
    return {'type': 'match', 'pairs': [[v['en'], v['vi']] for v in picked]}


def picture_of(v):
    return ' '.join([v['emoji']] + v.get('scene', []))


def picture_exercises(rng, vocab, choose, translate=1, matches=1):
    """Hear a word, tap its picture."""
    deck = rng.sample(vocab, len(vocab))
    shown = [{**v, 'picture': picture_of(v)} for v in deck]
    out = [{'type': 'picture_choose', 'audio_id': v['id'], 'say': v['en'], 'vi': 'Nghe rồi chọn hình đúng',
            'options': options(rng, v, shown, 'picture', 3), 'answer': v['picture'], 'show': f"{v['en']}: {v['vi']}"}
           for v in shown[:choose]]
    out += [{'type': 'translate_choose', 'vi': v['vi'], 'options': options(rng, v, vocab, 'en'), 'answer': v['en']}
            for v in deck[choose:choose + translate]]
    return out + [pairs_of(rng, vocab) for _ in range(matches)]


def arrange(sentence, proper):
    words = sentence.rstrip('.!?').replace(',', '').split()
    first = words[0]
    bare = re.sub(r"[^A-Za-z]", '', first.split("'")[0])
    if bare not in proper and first != 'I' and not first.startswith("I'"):
        words[0] = first[0].lower() + first[1:]
    return words


def usable(patterns, low=3, high=8):
    return [p for p in patterns if '...' not in p['en'] and low <= len(p['en'].split()) <= high]


TIME = (r'(?:right now|now|today|tonight|tomorrow|yesterday|sometimes|usually|please|at (?:night|noon|home)|after (?:work|lunch|dinner|class|school)|'
        r'(?:every|this|next|last) (?:day|night|morning|afternoon|evening|week|weekend|month|year|summer|sunday|monday|friday|saturday)|'
        r'in the (?:morning|afternoon|evening)|on (?:mon|tues|wednes|thurs|fri|satur|sun)days?|at \w+ o\'clock)')
# Sentences whose last or first words cannot move: "better than last month", "make yourself at home",
# "they said they would come on Sunday", "a table for four, please", "please find my résumé attached".
TIED = re.compile(rf'\b(?:than|since|until|till|by|from|to|for|of|before|after|about|the|shows|yourself) {TIME}$'
                  rf'|\b(?:said|started) .*{TIME}$|^(?:an?|the) .* please$|^please find ')


def same_sentence(answer, asks):
    """Other word orders that are just as right: "tomorrow I work" for "I work tomorrow"."""
    low = answer.lower()
    out = set()
    if asks and 'please' not in low or TIED.search(low):
        return []
    for pattern, new in ((rf'^(.+) ({TIME})$', r'\2 \1'), (rf'^({TIME}) (?!morning|afternoon|evening|night)(.+)$', r'\2 \1'),
                         (r'^(\w+) (sometimes|usually) (.+)$', r'\2 \1 \3')):
        m = re.match(pattern, low)
        if m:
            out.add(m.expand(new))
    return sorted(out - {low})


def make_exercises(rng, vocab, patterns, gaps, proper, counts):
    meaning, word, matches, translate, gapn, order, typing = counts
    out = []
    deck = rng.sample(vocab, len(vocab))
    take = lambda k, at: [deck[(at + i) % len(deck)] for i in range(k)]
    for v in take(meaning, 0):
        out.append({'type': 'listen_choose', 'audio_id': v['id'], 'say': v['en'], 'vi': 'Nghe rồi chọn nghĩa đúng',
                    'options': options(rng, v, vocab, 'vi'), 'answer': v['vi'], 'show': f"{v['en']}: {v['vi']}"})
    for v in take(word, meaning):
        out.append({'type': 'listen_choose', 'audio_id': v['id'], 'say': v['en'], 'vi': 'Nghe rồi chọn từ bạn nghe thấy',
                    'options': options(rng, v, vocab, 'en', alike=True), 'answer': v['en'], 'show': f"{v['en']}: {v['vi']}"})
    out += [pairs_of(rng, vocab) for _ in range(matches)]
    for v in take(translate, meaning + word):
        out.append({'type': 'translate_choose', 'vi': v['vi'], 'options': options(rng, v, vocab, 'en'), 'answer': v['en']})
    for x in rng.sample(gaps, min(gapn, len(gaps))):
        mixed = x[1:]
        rng.shuffle(mixed)
        out.append({'type': 'fill_blank', 'sentence': x[0], 'options': mixed, 'answer': x[1], 'show': x[0].replace('___', x[1])})
    pool = usable(patterns) or usable(patterns, 2, 12)
    for p in rng.sample(pool, min(order, len(pool))):
        words = arrange(p['en'], proper)
        answer = ' '.join(words)
        mixed = words[:]
        for _ in range(12):
            rng.shuffle(mixed)
            if mixed != words:
                break
        exercise = {'type': 'arrange', 'vi': p['vi'], 'words': mixed, 'answer': answer, 'show': p['en']}
        also = same_sentence(answer, p['en'].endswith('?'))
        if also:
            exercise['also'] = also
        out.append(exercise)
    short = sorted(usable(patterns, 2, 7), key=lambda p: rng.random())
    for p in short[:typing]:
        out.append({'type': 'type', 'audio_id': p['id'], 'say': p['en'], 'vi': 'Nghe rồi gõ lại câu', 'answer': p['en']})
    return out


def question(rng, q):
    mixed = q[1:]
    rng.shuffle(mixed)
    return {'q': q[0], 'options': mixed, 'answer': q[1]}


def lines_of(n, block):
    return [{'id': f'e{n:03}-d{i:02}', 'who': who, 'en': en, 'vi': vi}
            for i, (who, en, vi) in enumerate(block['D'], 1)]


def writing_of(rng, block, lines):
    out = [{'vi': w[0], 'answers': w[1:]} for w in block['W']]
    short = [l for l in lines if 3 <= len(l['en'].split()) <= 9] or lines
    for l in rng.sample(short, min(2, len(short))):
        out.append({'audio_id': l['id'], 'answers': [l['en']]})
    return out


def free_of(n, patterns, topic, test=False):
    """The learner's own sentences at the end of part C: two at first, about 80 words in the last stage."""
    month = (n - 1) // 30 + 1
    size, words = (('2 câu', 8) if month == 1 else ('3 câu', 14) if month <= 3 else ('3–4 câu', 25) if month <= 6
                   else ('5–6 câu', 45) if month <= 9 else ('80–100 từ', 75))
    if test:
        size, words = (('4–5 câu', 20) if month <= 3 else ('5–6 câu', 40) if month <= 6 else ('7–8 câu', 60) if month <= 9
                       else ('100–120 từ', 95))
    if topic:
        return {'vi': topic, 'size': size, 'words': words}
    said = [p['en'] for p in patterns if p['en'].endswith('.') and '...' not in p['en']]
    said = [x for x in said if len(x.split()) <= 9] or said or [patterns[0]['en']]
    return {'vi': 'Viết câu thật về bạn, dựa theo mẫu hôm nay.', 'models': said[:2], 'size': size, 'words': words}


def words_of(prefix, rows, ipa):
    out = []
    for i, (en, vi, pics) in enumerate(rows, 1):
        emoji, *scene = pics.split()
        v = {'id': f'{prefix}-v{i:02}', 'en': en, 'vi': vi, 'emoji': emoji}
        if scene:
            v['scene'] = scene[:2]
        v['ipa'] = ipa.get(en, '')
        out.append(v)
    return out


# ---------- assembling ----------
def main():
    days, weeks, stories = parse()
    sets, topics = parse_sets(), parse_topics()
    scenes, coach = parse_talks()
    validate(days, weeks, stories, sets, topics)
    missing_days = [n for n in range(1, TOTAL + 1) if kind_of(n) == 'learn' and n not in days]
    missing_stories = [n for n in range(1, TOTAL + 1) if kind_of(n) != 'learn' and n not in stories]
    missing_weeks = [n for n in range(1, 61) if n not in weeks]
    print(f'parsed {len(days)} learn days, {len(stories)} stories, {len(weeks)} weeks, '
          f'{len(sets)} picture sets ({sum(len(s["V"]) for s in sets.values())} words), {len(topics)} writing topics')
    for label, items in (('learn days', missing_days), ('stories', missing_stories), ('weeks', missing_weeks)):
        if items:
            print(f'missing {label}: {len(items)} (first {items[:8]})')
    for e in errors[:60]:
        print('ERROR', e)
    for w in warnings:
        print('note:', w)
    if errors:
        sys.exit(f'{len(errors)} errors')
    if CHECK:
        return
    if missing_days or missing_stories or missing_weeks:
        sys.exit('sources are incomplete')

    proper = set(NAMES)
    for b in days.values():
        for text in [p[0] for p in b['P']] + [d[1] for d in b['D']] + [b.get('R', '')]:
            for sentence in re.split(r'(?<=[.!?])\s+', text):
                for token in sentence.split()[1:]:
                    bare = re.sub(r"[^A-Za-z]", '', token.split("'")[0])
                    if bare[:1].isupper():
                        proper.add(bare)
    proper -= {'You', 'He', 'She', 'It', 'We', 'They', 'The', 'My', 'And', 'But', 'How', 'What'}

    old = {n: json.loads((data / f'day-{n:03}.json').read_text(encoding='utf-8-sig')) for n in range(1, 5)}
    ipa_wanted = [v['en'] for d in old.values() for v in d['vocab']]
    ipa_wanted += [v[0] for n, b in days.items() if n > 4 for v in b['V']]
    ipa_wanted += [v[0] for s in sets.values() for v in s['V']]
    ipa_wanted += [w for wk in weeks.values() for w in wk['pron']['words']]
    ipa = make_ipa(ipa_wanted)

    lessons = {}
    for n in range(1, TOTAL + 1):
        rng = random.Random(1000 + n)
        month = (n - 1) // 30 + 1
        kind = kind_of(n)
        week = (month - 1) * 5 + min(5, ((n - 1) % 30) // 6 + 1)
        wk = weeks[week]
        pron = {'title': wk['pron']['title'], 'explain': wk['pron']['explain'], 'coach': coach[week],
                'words': [{'id': f'w{week:02}-{i:02}', 'en': w, 'ipa': ipa.get(w, '')}
                          for i, w in enumerate(wk['pron']['words'], 1)]}
        head = {'day': n, 'month': month, 'type': kind, 'level': MONTHS[month - 1][1]}

        if kind == 'learn':
            b = days[n]
            lines = lines_of(n, b)
            if n <= 4:
                keep = old[n]
                lesson = {k: keep[k] for k in ('day', 'month', 'type', 'level', 'title', 'hero', 'goal', 'vocab',
                                               'patterns', 'grammar_tip', 'exercises', 'review_from') if k in keep}
                lesson['gaps'] = b['X']
            else:
                vocab = words_of(f'e{n:03}', b['V'], ipa)
                patterns = [{'id': f'e{n:03}-p{i:02}', 'en': en, 'vi': vi, 'reply_en': reply}
                            for i, (en, vi, reply) in enumerate(b['P'], 1)]
                lesson = {**head, 'title': b['T'], 'hero': b['H'], 'goal': b['G'], 'vocab': vocab, 'patterns': patterns,
                          'grammar_tip': {'title': b['N'][0], 'explain_vi': b['N'][1],
                                          'examples': [x.strip() for x in b['N'][2].split(';')]},
                          'exercises': make_exercises(rng, vocab, patterns, b['X'], proper, (2, 2, 1, 2, 4, 2, 1)),
                          'review_from': [], 'gaps': b['X']}
            for v in lesson['vocab']:
                v['ipa'] = ipa.get(v['en'], '')
            lesson['skills'] = {
                'listening': {'lines': lines, 'cast': 'MF' if n in MAN_FIRST else 'FM',
                              'questions': [question(rng, q) for q in b['Q']]},
                'reading': {'audio_id': f'r{n:03}', 'text': b['R'], 'vi': b.get('RV', ''),
                            'questions': [question(rng, q) for q in b['RQ']]},
                'writing': writing_of(rng, b, lines)}
            if n > 4:
                lesson['skills']['free'] = free_of(n, lesson['patterns'], topics.get(n))
            # Two sentences from yesterday and two from a week ago, for the warm-up with the AI partner.
            today, earlier = {p['en'] for p in lesson['patterns']}, []
            for i in (n - 1, n - 7):
                if i > 0:
                    earlier += [p['en'] for p in lessons[i]['patterns']
                                if '...' not in p['en'] and p['en'] not in today and p['en'] not in earlier][:2]
            lesson['speaking'] = {'scenario_vi': b['S'][0], 'role': b['S'][1],
                                  'scene': scenes[n][0], 'you': scenes[n][1], 'earlier': earlier}
        else:
            first = n - 5 if kind == 'review' else (month - 1) * 30 + 1
            source = [lessons[i] for i in range(first, n) if lessons[i]['type'] == 'learn']
            all_vocab = {v['en'].lower(): v for l in source for v in l['vocab']}
            all_patterns = [p for l in source for p in l['patterns']]
            all_gaps = [g for l in source for g in l['gaps']]
            test = kind == 'test'
            if test:
                pictured = [v for i in range(first, n) if lessons[i]['type'] == 'review' for v in lessons[i]['vocab']]
                recap = rng.sample(pictured, 6)
                recap += rng.sample([v for v in all_vocab.values() if not any(clash(v, x) for x in recap)], 14)
                vocab = rng.sample(recap, len(recap))
                extra = picture_exercises(rng, recap[:6], 2, 0, 0)
            else:
                recap = rng.sample(list(all_vocab.values()), min(12, len(all_vocab)))
                vocab = words_of(f'e{n:03}', sets[n]['V'], ipa)
                extra = picture_exercises(rng, vocab, 3)
            patterns = rng.sample(all_patterns, min(8 if test else 5, len(all_patterns)))
            story = stories[n]
            talks = rng.sample(source, 2 if test else 1)
            lines = [l for t in talks for l in t['skills']['listening']['lines']]
            questions = [q for t in talks for q in t['skills']['listening']['questions']]
            written = [w for l in source for w in l['skills']['writing'] if 'vi' in w]
            writing = rng.sample(written, min(6 if test else 4, len(written)))
            short = [l for l in lines if 3 <= len(l['en'].split()) <= 9] or lines
            writing += [{'audio_id': l['id'], 'answers': [l['en']]} for l in rng.sample(short, min(2, len(short)))]
            titles = [l['grammar_tip']['title'] for l in source]
            number = week - (month - 1) * 5
            title = f'Kiểm tra tháng {month}' if test else f'Ôn tuần {number}: {wk["title"]}'
            if n == 180:
                title = 'Kiểm tra giữa năm (A2)'
            if n == 360:
                title = 'Kiểm tra cuối năm (B1)'
            tip = ('Những điểm đã học tháng này' if test else 'Ôn lại tuần này')
            hero = '🎯' if test else next(v['emoji'] for v in vocab if not v['emoji'].startswith('~'))
            lesson = {**head, 'title': title, 'hero': hero,
                      'goal': ('Kiểm tra từ, ngữ pháp, nghe, đọc, viết và nói của cả tháng.' if test else
                               f'Nhớ lại từ và mẫu câu của tuần. Học thêm {len(vocab)} từ có hình: {sets[n]["title"].lower()}.'),
                      'vocab': vocab, 'patterns': patterns,
                      'grammar_tip': {'title': tip, 'explain_vi': ' • '.join(titles[-10:]),
                                      'examples': [l['grammar_tip']['examples'][0] for l in source[-5:]]},
                      'exercises': extra + make_exercises(rng, recap, patterns, all_gaps, proper,
                                                          (3, 2, 2, 3, 10, 3, 1) if test else (2, 1, 1, 2, 5, 3, 1)),
                      'review_from': [l['day'] for l in source][-5:], 'gaps': [],
                      'skills': {
                          'listening': {'lines': lines, 'questions': questions},
                          'reading': {'audio_id': f'r{n:03}', 'text': story['R'], 'vi': story.get('RV', ''),
                                      'questions': [question(rng, q) for q in story['RQ']]},
                          'writing': writing},
                      'speaking': {'scenario_vi': (f'Phỏng vấn kiểm tra tháng {month}: ' if test else 'Ôn tuần: ')
                                   + ', '.join(l['title'] for l in source[-8 if test else -5:]),
                                   'role': 'giám khảo thân thiện' if test else 'một người bạn đang trò chuyện với tôi',
                                   'scene': ('Be a friendly examiner and interview me with situations like these: ' if test else
                                             'Use these scenes from this week and play the other person in each one: ')
                                   + '; '.join(f"({i}) {scenes[l['day']][0]}" for i, l in enumerate(source[-8 if test else -5:], 1)),
                                   'you': ''}}
            if test:
                lesson['skills']['free'] = free_of(n, patterns, topics[n], True)
            else:
                lesson['set'] = sets[n]['title']
        lesson['pron'] = pron
        lessons[n] = lesson

    for n, lesson in lessons.items():
        lesson = {k: v for k, v in lesson.items() if k != 'gaps'}
        (data / f'day-{n:03}.json').write_text(
            json.dumps(lesson, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')

    roadmap = {
        'total': TOTAL,
        'stages': [{'title': t, 'level': l, 'goal': g, 'months': [i * 3 + 1, i * 3 + 2, i * 3 + 3]}
                   for i, (t, l, g) in enumerate(STAGES)],
        'months': [{'title': t, 'level': l} for t, l in MONTHS],
        'weeks': [weeks[i]['title'] for i in range(1, 61)],
        # `words` counts what is new that day; a test only repeats.
        'days': [{'day': n, 'month': l['month'], 'type': l['type'], 'title': l['title'], 'hero': l['hero'],
                  'words': 0 if l['type'] == 'test' else len(l['vocab'])} for n, l in lessons.items()],
    }
    (data / 'roadmap.json').write_text(json.dumps(roadmap, ensure_ascii=False, separators=(',', ':')) + '\n',
                                       encoding='utf-8')
    update_art(lessons)
    print('wrote', len(lessons), 'lessons')


def art_name(emoji):
    return '-'.join(f'{ord(c):04x}' for c in emoji)


def update_art(lessons):
    """Point every emoji used by a lesson at its picture in art/ when the file exists."""
    path = root / 'ui' / 'assets.js'
    text = path.read_text(encoding='utf-8')
    start = text.index('illustrations={') + len('illustrations=')
    end = text.index('}', start) + 1
    table = json.loads(text[start:end])
    wanted = set()
    for l in lessons.values():
        wanted.add(l['hero'])
        for v in l['vocab']:
            wanted.add(v['emoji'])
            wanted.update(v.get('scene', []))
    missing = []
    drawn = {x for x in wanted if x.startswith('~')}  # drawn by ui/drawings.js
    for emoji in sorted(wanted - drawn):
        if emoji in table:
            continue
        name = art_name(emoji)
        for candidate in (name, name + '-fe0f', name.replace('-fe0f', '')):
            if (root / 'art' / f'{candidate}.webp').exists():
                table[emoji] = candidate
                break
        else:
            missing.append(name)
    path.write_text(text[:start] + json.dumps(table, ensure_ascii=False, separators=(',', ':')) + text[end:],
                    encoding='utf-8')
    left = src / 'missing-art.txt'
    if missing:
        left.write_text('\n'.join(missing) + '\n', encoding='ascii')
    else:
        left.unlink(missing_ok=True)
    print(f'pictures: {len(wanted)} used, {len(drawn)} drawn by the app, '
          f'{len(missing)} not in art/ (the device emoji is shown instead)')


if __name__ == '__main__':
    main()
