"""How each phrase is said. Shared by build.py (IPA on the cards) and voice.py (audio),
so the letters on a card and the voice always agree.

espeak reads plain English well, but it needs help with words that have two readings
(close, live, use, read), with numbers, and with Vietnamese names.
"""
import os, re, sys
from pathlib import Path

VOICE_DIR = Path(os.getenv('KOKORO_DIR', Path(os.getenv('LOCALAPPDATA', Path.home())) / 'ChivasEnglish' / 'voice'))
if not VOICE_DIR.is_dir():
    VOICE_DIR = Path.home() / '.parent-english'

# ---------- numbers ----------
ONES = ('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
        'sixteen seventeen eighteen nineteen').split()
TENS = '_ _ twenty thirty forty fifty sixty seventy eighty ninety'.split()


def two(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ('-' + ONES[n % 10] if n % 10 else '')


def year(m):
    n = int(m.group(1))
    if 2000 <= n < 2010:
        words = 'two thousand' + (' ' + ONES[n - 2000] if n > 2000 else '')
    else:
        rest = n % 100
        words = two(n // 100) + ' ' + ('hundred' if not rest else 'oh ' + ONES[rest] if rest < 10 else two(rest))
    if m.group(2):  # 1960s
        words = re.sub(r'y$', 'ies', words)
    return words


def clock(m):
    minutes = int(m.group(2))
    return two(int(m.group(1))) + ('' if not minutes else ' oh ' + ONES[minutes] if minutes < 10 else ' ' + two(minutes))


def digits(text):
    return ' '.join('oh' if c == '0' else ONES[int(c)] for c in text)


# ---------- words with two readings, written the way they should sound ----------
ALONE = {'close': 'cloze', 'use': 'yooz', 'refund': 'reefund', 'full refund': 'full reefund', 'insert': 'insurt',
         'live': 'liv', 'lives': 'livz', 'sim card': 'sim card'}
RESPELL = [
    (r'\bMr\.', 'Mister'), (r'\bMrs\.', 'Mrs'), (r'\bMs\.?(?=\s)', 'Miz'), (r'\bDr\.', 'Doctor'),
    (r'\bSIM\b', 'sim'),
    (r'\b(\d{1,2}):(\d\d)\b', clock),
    (r'\bKE482\b', 'K. E. ' + digits('482')), (r'\b14C\b', 'fourteen C'),
    (r'\b(\d{3}) (\d{3}) (\d{3})\b', lambda m: ', '.join(digits(g) for g in m.groups())),
    (r'(?<=[Rr]oom )(\d{3})\b', lambda m: digits(m.group(1))), (r'(?<=flight )(\d{3})\b', lambda m: digits(m.group(1))),
    (r'\b(1[1-9]\d\d|20\d\d)(s?)\b', year),
    (r'(?<![\d,])(\d{4})(?![\d,])', lambda m: digits(m.group(1))),
    # close: /kloʊz/ as a verb, /kloʊs/ as "near"
    (r'\bclose(?= (?:the|your|early|things|it)\b)', 'cloze'), (r'\bClose(?= (?:the|your)\b)', 'Cloze'), (r'(?<=it )close(?=\?)', 'cloze'),
    (r'\bclose-knit\b', 'close nit'),
    (r'\blive(?! music)\b', 'liv'), (r'(?<!own )(?<!their )\blives\b', 'livz'),
    (r'(?<!-)(?<!the )\buse(?! to\b)(?=[ ,.?!]|$)', 'yooz'), (r'^Use\b', 'Yooz'),
    (r'\b[Ww]ind(?= down\b)', 'wined'), (r'\bbow(?= instead\b)|^bow$', 'bough'),
    (r'\b(I|i)nsert\b', 'insurt'), (r'(?<=\ba )refund\b', 'reefund'),
    # read: past tense
    (r'(?<=My mother )read(?= the message)|(?<=she )read(?= slowly)|(?<=hair and )read(?= the news)|(?<=I )read(?= this message twice)'
     r'|(?<=We )read(?= a book about)|(?<=owner )read(?= my letter)|(?<=I )read(?= an article about)|(?<=uncle )read(?= it twice)'
     r'|(?<=He )read(?= his first question)|(?<=He )read(?= more and more)|(?<=he )read(?= the soccer)', 'red'),
]

# ---------- names and stress, given directly in espeak symbols ----------
SAY = {
    'Nghe An': 'nˈeɪ ˈɑːn', 'Hoi An': 'hˈɔɪ ˈɑːn', 'Can Tho': 'kˈʌn tˈʌ', 'Tran Van': 'tɹˈɑːn vˈɑːn', 'Le Van': 'lˈeɪ vˈɑːn',
    'Mister Bay': 'mˈɪstɚ bˈaɪ', 'Mister Hung': 'mˈɪstɚ hˈʊŋ', 'Hung Vuong': 'hˈʊŋ vˈɔŋ', 'Ho Chi Minh': 'hˈoʊ tʃˈiː mˈɪn',
    'resource': 'ɹˈiːsɔːɹs',
    'Da Nang': 'dˌɑː nˈæŋ', 'Danang': 'dˌɑːnˈæŋ',
    'Ahmed': 'ˈɑːmɛd', 'Bac': 'bˈɑːk', 'Chi': 'tʃˈiː', 'Duc': 'dˈʊk', 'Dung': 'zˈʊŋ', 'Duyen': 'zwˈiːɛn', 'Hanh': 'hˈɑːn',
    'Hien': 'hˈiːɛn', 'Hoa': 'hwˈɑː', 'Hoang': 'hwˈɑːŋ', 'Hue': 'hwˈeɪ', 'Huong': 'hwˈɔŋ', 'Khoa': 'kwˈɑː', 'Lan': 'lˈɑːn',
    'Lat': 'lˈɑːt', 'Le': 'lˈeɪ', 'Loc': 'lˈoʊk', 'Ly': 'lˈiː', 'Nam': 'nˈɑːm', 'Nga': 'nˈɑː', 'Nguyen': 'nwˈiːɛn', 'Nha': 'njˈɑː',
    'Nhi': 'njˈiː', 'Pham': 'fˈɑːm', 'Phuc': 'fˈʊk', 'Quoc': 'kwˈʊk', 'Tam': 'tˈɑːm', 'Tan': 'tˈɑːn', 'Thanh': 'tˈɑːn', 'Thi': 'tˈiː',
    'Thu': 'tˈuː', 'Thuy': 'twˈiː', 'Tien': 'tˈiːɛn', 'Tran': 'tɹˈɑːn', 'Trang': 'tɹˈɑːŋ', 'Tri': 'tɹˈiː', 'Tuan': 'twˈɑːn',
    'Tuyet': 'twˈiːɛt', 'Vy': 'vˈiː', 'Yen': 'ˈiːɛn', 'Sofia': 'soʊfˈiːə', 'Kyoto': 'kiˈoʊɾoʊ',
    # ordinary words espeak gets wrong
    'buffet': 'bəfˈeɪ', 'interrupt': 'ˌɪntɚɹˈʌpt', 'interrupted': 'ˌɪntɚɹˈʌptᵻd', 'interrupting': 'ˌɪntɚɹˈʌptɪŋ',
    'interviewee': 'ˌɪntɚvjuːˈiː', 'policyholder': 'pˈɑːləsiˌhoʊldɚ', 'fundraising': 'fˈʌndɹˌeɪzɪŋ', 'upbringing': 'ˈʌpbɹˌɪŋɪŋ',
    'worthwhile': 'wˌɜːθwˈaɪl', 'aisle': 'ˈaɪl', 'recap': 'ɹˈiːkæp',
    'Research': 'ɹˈiːsɜːtʃ', 'feel content': 'fˈiːl kəntˈɛnt', 'anyone object': 'ˈɛnɪwˌʌn əbdʒˈɛkt',
}
SAY_ALONE = {'research': 'ɹˈiːsɜːtʃ', 'graduate': 'ɡɹˈædʒuːˌeɪt', 'export': 'ɪkspˈɔːɹt'}
HOLDER, HOLDER_SOUND = 'Boston', re.compile('b[ˈˌ]ɔstən')
_name = re.compile(r'\b(' + '|'.join(sorted(map(re.escape, SAY), key=len, reverse=True)) + r")\b")
_tokenizer = None


def tokenizer():
    global _tokenizer
    if _tokenizer is None:
        sys.path.insert(0, str(VOICE_DIR))
        from kokoro_onnx.tokenizer import Tokenizer
        _tokenizer = Tokenizer()
    return _tokenizer


def respell(text):
    text = text.replace('’', "'").replace('…', '...')
    key = text.lower().strip('.!?')
    if key in ALONE:
        return ALONE[key]
    for pattern, new in RESPELL:
        text = re.sub(pattern, new, text)
    return text


def phones(text):
    """espeak symbols for a whole phrase, corrected."""
    if text.lower() in SAY_ALONE:
        return SAY_ALONE[text.lower()]
    plain = respell(text)
    if HOLDER in plain:
        raise ValueError(f'{HOLDER} is reserved: {text}')
    wanted = []
    plain = _name.sub(lambda m: wanted.append(SAY[m.group(1)]) or HOLDER, plain)
    out = tokenizer().phonemize(plain, 'en-us')
    if len(HOLDER_SOUND.findall(out)) != len(wanted):
        raise ValueError(f'name lost in: {text} -> {out}')
    for sound in wanted:
        end = 's' if sound[-1] in 'ptkf' else 'z'
        out = re.sub(HOLDER_SOUND.pattern + r'(z(?![a-zɑ-ʒ]))?', lambda m: sound + (end if m.group(1) else ''), out, count=1)
    # used to, didn't use to, excuse me
    out = re.sub(r'jˈuːzd(?= t[əʊu])', 'jˈuːst', out)
    if re.search(r"\b[Dd]id(?:n't)?\b.*\buse to\b", text.replace('’', "'")):
        out = re.sub(r'jˈuː[sz](?= t[əʊu])', 'jˈuːs', out)
    out = re.sub(r'kskjˈuːs(?= m)', 'kskjˈuːz', out)
    # a.m. and p.m. without the pauses that the dots would bring
    for dotted, joined in (('ˈeɪ.ˈɛm.', 'ˌeɪˈɛm'), ('pˈiː.ˈɛm.', 'pˌiːˈɛm')):
        out = re.sub(re.escape(dotted) + '$', joined + '.', out).replace(dotted, joined)
    return out


# Kokoro learned American English with one letter for each diphthong and no length marks.
KOKORO = [('ʔn', 'tᵊn'), ('ʔ', 't'), ('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('eɪ', 'A'), ('aɪ', 'I'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('oʊ', 'O'),
          ('ɚ', 'əɹ'), ('ɜːɹ', 'ɜɹ'), ('ɜː', 'ɜɹ'), ('ɹɹ', 'ɹ'), ('ɪə', 'iə'), ('ɐ', 'ə'), ('ː', '')]


def kokoro(sounds):
    sounds = re.sub('əl(?![ˈˌ]?[aæɑɐɔəɚɛɜeiɪoʊuʌᵻ])', 'ᵊl', sounds)  # the l of "little", not of "police"
    for old, new in KOKORO:
        sounds = sounds.replace(old, new)
    return sounds


if __name__ == '__main__':
    for phrase in sys.argv[1:]:
        print(phrase, '=>', phones(phrase), '=>', kokoro(phones(phrase)))
