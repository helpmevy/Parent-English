import json, sys, os, re
from pathlib import Path
from urllib.request import urlretrieve

root = Path(__file__).resolve().parent
out = root / 'audio'
out.mkdir(exist_ok=True)
folder = Path(os.getenv('KOKORO_DIR',Path(os.getenv('LOCALAPPDATA',Path.home()))/'ChivasEnglish'/'voice'))
if not folder.is_dir():
    folder = Path.home()/'.parent-english'
    folder.mkdir(exist_ok=True)
sys.path.insert(0,str(folder))
jobs = {}
for path in sorted((root/'data').glob('day-*.json')):
    d=json.loads(path.read_text(encoding='utf-8-sig'))
    for item in d['vocab']+d['patterns']:
        key=item['id']
        assert re.fullmatch('[a-zA-Z0-9_-]+',key)
        jobs[key]=item['en']
        if item.get('reply_en'):
            jobs[key+'-reply']=item['reply_en']
missing={k:v for k,v in jobs.items() if not (out/(k+'.mp3')).exists()}
print(len(missing),'/',len(jobs),flush=True)
if not missing: sys.exit()
import lameenc, numpy as np, onnxruntime as ort
from kokoro_onnx import Kokoro
model, voices = 'kokoro-v1.0.int8.onnx','voices-v1.0.bin'
for name in (model,voices):
    if not (folder/name).exists():
        tmp=folder/(name+'.part')
        urlretrieve('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'+name,tmp)
        tmp.replace(folder/name)
opts=ort.SessionOptions()
opts.intra_op_num_threads=1
session=ort.InferenceSession(str(folder/model),sess_options=opts,providers=['CPUExecutionProvider'])
voice=Kokoro.from_session(session,str(folder/voices))
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict
from threading import Lock

# eSpeak uses shared state. Only the ONNX and MP3 stages run concurrently.
tokenizer_lock = Lock()
groups=defaultdict(list)
for key,phrase in missing.items():
    groups[phrase].append(key)

def generate(phrase):
    with tokenizer_lock:
        phones=voice.tokenizer.phonemize(phrase,'en-us')
    samples,sr=voice.create(phones,voice='af_heart',speed=1,is_phonemes=True)
    if len(samples)<=2000 or not np.isfinite(samples).all():
        raise ValueError(groups[phrase])
    enc=lameenc.Encoder()
    enc.set_bit_rate(64)
    enc.set_in_sample_rate(sr)
    enc.set_channels(1)
    enc.set_quality(3)
    data=enc.encode((np.clip(samples,-1,1)*31000).astype('<i2').tobytes())+enc.flush()
    for key in groups[phrase]:
        tmp=out/(key+'.part')
        tmp.write_bytes(data)
        tmp.replace(out/(key+'.mp3'))
    return len(groups[phrase])

with ThreadPoolExecutor(max_workers=min(6,os.cpu_count() or 1)) as pool:
    done=0
    for i,count in enumerate(pool.map(generate,groups)):
        done+=count
        if i%100==0 or done==len(missing):
            print(done,'/',len(missing),flush=True)
