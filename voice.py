"""Make the audio: one MP3 for every word, sentence, dialogue line and reading text.

    python -B voice.py            make what is missing or has changed, day by day
    python -B voice.py --list     only say what is left to do

Runs on this computer with Kokoro. curriculum/voice.json remembers what each file says,
so a changed sentence is read again, and files that no lesson uses are removed at the end.
"""
import hashlib, json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import sound

root = Path(__file__).resolve().parent
out = root / 'audio'
notes = root / 'curriculum' / 'voice.json'
VERSION = 1

# (woman, man). The second half of the course changes voices so the ear gets used to different people.
PAIRS = [('af_heart', 'am_michael'), ('af_bella', 'am_fenrir'), ('af_sarah', 'am_puck')]
READERS = ['af_heart', 'am_michael', 'af_bella', 'am_fenrir']


def pace(day):
    """Speech gets closer to natural speed as the course goes on; so do the pauses between sentences."""
    return (.88, .6) if day <= 90 else (.94, .45) if day <= 180 else (1, .35)


def reader(day, text):
    if re.search(r'\bmy husband\b', text, re.I):
        return 'af_heart' if day % 2 or day <= 90 else 'af_bella'
    if re.search(r'\bmy wife\b', text, re.I):
        return 'am_michael' if day % 2 or day <= 90 else 'am_fenrir'
    return READERS[day % 2 if day <= 90 else day % 4]


def collect():
    """{id: (text, voice, speed, pause, kbps)} in the order of the lessons."""
    jobs = {}
    for path in sorted((root / 'data').glob('day-*.json')):
        d = json.loads(path.read_text(encoding='utf-8-sig'))
        n = d['day']
        speed, pause = pace(n)
        pair = PAIRS[0] if n <= 90 else PAIRS[n % 3]
        for v in d['vocab'] + d['pron']['words']:
            jobs.setdefault(v['id'], (v['en'], 'af_heart', .92, pause, 48))
        for p in d['patterns']:
            jobs.setdefault(p['id'], (p['en'], 'af_heart', speed, pause, 40))
            if p.get('reply_en'):
                jobs.setdefault(p['id'] + '-reply', (p['reply_en'], 'am_michael', speed, pause, 40))
        cast = d['skills']['listening'].get('cast')
        for line in d['skills']['listening']['lines']:
            if cast:
                woman = cast['AB'.index(line['who'])] == 'F'
                jobs.setdefault(line['id'], (line['en'], pair[0 if woman else 1], speed, pause, 40))
        text = d['skills']['reading']
        jobs[text['audio_id']] = (text['text'], reader(n, text['text']), speed, pause, 32)
    for key in jobs:
        assert re.fullmatch('[a-zA-Z0-9_-]+', key), key
    return jobs


def pieces(text):
    """Phonemes in short groups of sentences, with how long to wait after each: 1 = sentence, 2 = paragraph."""
    result = []
    for paragraph in re.split(r'\n+', text.strip()):
        group = ''
        for sentence in re.split(r'(?<=[.!?])(?<!\bMr\.)(?<!\bMrs\.)(?<!\bMs\.)(?<!\bDr\.)["”]?\s+(?=["“A-Z])', paragraph):
            group = f'{group} {sentence}'.strip()
            if len(group) >= 45:
                result.append([group, 1])
                group = ''
        if group:
            result.append([group, 1])
        if result:
            result[-1][1] = 2
    return [(sound.kokoro(sound.phones(t)), wait) for t, wait in result]


def signature(job):
    return hashlib.sha1(json.dumps([VERSION, pieces(job[0]), *job[1:]]).encode()).hexdigest()[:10]


def main():
    jobs = collect()
    known = json.loads(notes.read_text(encoding='utf-8')) if notes.exists() else {}
    out.mkdir(exist_ok=True)
    marks = {key: signature(job) for key, job in jobs.items()}
    left = [k for k in jobs if known.get(k) != marks[k] or not (out / f'{k}.mp3').exists()]
    print(f'{len(jobs)} files, {len(left)} to make', flush=True)
    if '--list' in sys.argv:
        return
    if left:
        make(jobs, marks, left, known)
    keep = {f'{k}.mp3' for k in jobs}
    old = [f for f in out.glob('*.mp3') if f.name not in keep]
    for f in old:
        f.unlink()
    save({k: marks[k] for k in jobs})
    print(f'done; {len(old)} unused files removed', flush=True)


def save(known):
    tmp = notes.with_suffix('.part')
    tmp.write_text(json.dumps(known, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    tmp.replace(notes)


def make(jobs, marks, left, known):
    sound.tokenizer()  # puts the voice folder on the path
    import lameenc, numpy as np, onnxruntime as ort
    from kokoro_onnx import Kokoro
    if os.name == 'nt':  # stay out of the way of whatever else the computer is doing
        import ctypes
        ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 1
    session = ort.InferenceSession(os.getenv('KOKORO_MODEL', str(sound.VOICE_DIR / 'kokoro-v1.0.int8.onnx')), sess_options=opts,
                                   providers=['CPUExecutionProvider'])
    voice = Kokoro.from_session(session, str(sound.VOICE_DIR / 'voices-v1.0.bin'))
    # Read once, here: the voices file breaks when several threads open it together.
    styles = {name: voice.get_voice_style(name) for name in {jobs[key][1] for key in left}}
    same = {}
    for key in left:
        same.setdefault(marks[key], []).append(key)

    def generate(keys):
        text, name, speed, pause, kbps = jobs[keys[0]]
        parts = []
        rate = 24000
        for phones, wait in pieces(text):
            samples, rate = voice.create(phones, voice=styles[name], speed=speed, is_phonemes=True)
            if len(samples) <= 2000 or not np.isfinite(samples).all():
                raise ValueError(f'no sound for {keys}: {text[:60]}')
            parts += [samples, np.zeros(int(rate * pause * wait), dtype=np.float32)]
        sounds = np.concatenate([np.zeros(int(rate * .05), dtype=np.float32), *parts[:-1], np.zeros(int(rate * .12), dtype=np.float32)])
        loud = np.sqrt(np.mean(np.square(sounds[np.abs(sounds) > .01])))
        sounds = sounds * min(.11 / loud, .97 / np.abs(sounds).max())  # every voice equally loud
        encoder = lameenc.Encoder()
        encoder.silence()
        encoder.set_bit_rate(kbps)
        encoder.set_in_sample_rate(rate)
        encoder.set_channels(1)
        encoder.set_quality(2)
        data = bytes(encoder.encode((sounds * 32000).astype('<i2').tobytes()) + encoder.flush())
        for key in keys:
            tmp = out / f'{key}.part'
            tmp.write_bytes(data)
            tmp.replace(out / f'{key}.mp3')
        return keys, len(sounds) / rate

    start, seconds, done = time.time(), 0, 0
    try:
        with ThreadPoolExecutor(max_workers=max(1, min(6, (os.cpu_count() or 4) // 2))) as pool:
            for keys, length in pool.map(generate, same.values()):
                known.update({k: marks[k] for k in keys})
                seconds += length
                done += len(keys)
                if done % 100 < len(keys):
                    save(known)
                    print(f'{done}/{len(left)} up to {keys[-1]}: {seconds / 60:.0f} min of sound in {(time.time() - start) / 60:.1f} min', flush=True)
    finally:  # stopped or failed: what is done stays done
        save(known)


if __name__ == '__main__':
    main()
