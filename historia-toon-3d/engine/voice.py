# Voice-over + timing.  python voice.py <project> [--offset]   (run with the kit's venv python)
# (the espeak-ng short-path workaround below is adapted from animation-skills, MIT, (c) 2026 Artem Novitckii)
# reads shots.json (node render.mjs <project> shots), speaks it, finds every word, writes audio/vo.wav + times.json.
# Consecutive shots with the same speaker are spoken as ONE take (natural intonation) and cut apart on the first word of each shot.
# Own recording / other TTS: put one file per take in audio/takes/00.wav, 01.wav ... (list in audio/takes.txt) - existing files are used as they are.
import sys, os, json, re, difflib, tempfile, shutil, glob
import numpy as np, soundfile as sf
HOME = os.path.expanduser('~'); KIT = os.environ.get('KIT', os.path.join(HOME, '.claude', 'kit')); P = os.path.abspath(sys.argv[1]); SR = 24000; FPS = 25
D = json.load(open(os.path.join(P, 'shots.json'), encoding='utf8')); S = D['shots']; V = D['meta'].get('voices', {}); SPEED = D['meta'].get('speed') or 1.1; LANG = D['meta'].get('lang') or 'es'
A = os.path.join(P, 'audio'); TK = os.path.join(A, 'takes'); os.makedirs(TK, exist_ok=True)
takes = []
for i, s in enumerate(S):
    if not s['vo'].strip(): takes.append({'who': None, 'shots': [i], 'text': ''}); continue
    prev = takes[-1] if takes else None
    ended = prev and re.search(r'[.!?…]["»]?\s*$', prev['text'])
    if prev and prev['who'] == s['who'] and not S[prev['shots'][-1]]['hold'] and not ended: prev['shots'].append(i); prev['text'] += ' ' + s['vo']
    else: takes.append({'who': s['who'], 'shots': [i], 'text': s['vo']})
open(os.path.join(A, 'takes.txt'), 'w', encoding='utf8').write('\n'.join(f"{n:02d}.wav  [{t['who']}]  {t['text']}" for n, t in enumerate(takes) if t['who']))
K = None
def kokoro():
    global K
    if K is None:
        from kokoro_onnx import Kokoro, EspeakConfig; import espeakng_loader
        data = espeakng_loader.get_data_path()
        if len(data) > 100:
            short = os.path.join(tempfile.gettempdir(), 'kokoro-espeak-ng-data')
            if not os.path.exists(os.path.join(short, 'phontab')): shutil.copytree(data, short, dirs_exist_ok=True)
            data = short
        K = Kokoro(os.path.join(KIT, 'models/kokoro-v1.0.onnx'), os.path.join(KIT, 'models/voices-v1.0.bin'), espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=data))
    return K
def pitch(x, st):                       # resample = higher/lower + faster/slower; the speed is compensated when speaking
    if not st: return x
    r = 2 ** (st / 12); n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)
def trim(x, th=.012):
    i = np.where(np.abs(x) > th)[0]; return x if not len(i) else x[max(0, i[0] - int(.02 * SR)):i[-1] + int(.06 * SR)]
def speak(who, text, rate=1):
    v = V.get(who, V.get('narrator', 'em_alex')); m = re.match(r'(\w+?)([+-]\d+)?$', v); name, st = m[1], int(m[2] or 0)
    lang = {'es': 'es', 'fr': 'fr-fr', 'en': 'en-us', 'it': 'it', 'pt': 'pt-br'}[LANG]; sp = (SPEED if who == 'narrator' else SPEED * 1.02) * rate / 2 ** (st / 12)
    x, sr = kokoro().create(re.sub(r'\.\.\.\s*$', '…', text), voice=name, speed=float(np.clip(sp, .5, 2)), lang=lang); assert sr == SR
    x = trim(pitch(x.astype(np.float32), st)); return x / (np.abs(x).max() + 1e-6) * .85
REC = None
def words(x):
    global REC
    if REC is None:
        import sherpa_onnx; d = sorted(q for q in glob.glob(os.path.join(KIT, 'models', 'sherpa-onnx-nemo-parakeet*')) if os.path.isdir(q))[-1]   # v3 speaks Spanish, v2 only English
        REC = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f'{d}/encoder.int8.onnx', decoder=f'{d}/decoder.int8.onnx', joiner=f'{d}/joiner.int8.onnx', tokens=f'{d}/tokens.txt', model_type='nemo_transducer', num_threads=3)
    y = np.interp(np.arange(int(len(x) * 16000 / SR)) * SR / 16000, np.arange(len(x)), x).astype(np.float32); st = REC.create_stream(); st.accept_waveform(16000, np.concatenate([np.zeros(4800, np.float32), y, np.zeros(4800, np.float32)])); REC.decode_stream(st); W = []
    for tok, ts in zip(st.result.tokens, st.result.timestamps):
        if tok.startswith((' ', '▁')) or not W: W.append([tok.strip(' ▁'), max(0, float(ts) - .3)])
        else: W[-1][0] += tok
    return W
norm = lambda w: re.sub(r'[^a-z0-9áéíóúüñçàèêâîôû]', '', w.lower())
def starts(x, text, first):            # time of word number `first[k]` inside the take
    if len(first) == 1: return [0.0]     # nothing to cut inside this take: skip the recogniser
    sw = text.split(); H = words(x); n = len(sw); at = [None] * n; sm = difflib.SequenceMatcher(a=[norm(w) for w in sw], b=[norm(h[0]) for h in H], autojunk=False)
    for b in sm.get_matching_blocks():
        for k in range(b.size): at[b.a + k] = H[b.b + k][1]
    L = len(x) / SR; cum = np.cumsum([0] + [len(w) + 1 for w in sw]) / (len(text) + 1) * L; at[0] = 0.0
    for i in range(n):
        if at[i] is None:
            lo = max(j for j in range(i) if at[j] is not None); hi = next((j for j in range(i + 1, n) if at[j] is not None), None); at[i] = at[lo] + (cum[i] - cum[lo]) if hi is None else at[lo] + (at[hi] - at[lo]) * (cum[i] - cum[lo]) / (cum[hi] - cum[lo])
    return [at[f] for f in first]
out, t, times, meta = [], 0.0, {}, []
q = lambda v: round(round(v * FPS) / FPS, 3)       # cuts sit on frames
def push(x): out.append(x.astype(np.float32))
def pad_to(T):
    n = int(round(T * SR)) - sum(len(o) for o in out)
    if n > 0: push(np.zeros(n))
prev_who = None
for n, tk in enumerate(takes):
    if tk['who'] is None: s = S[tk['shots'][0]]; e = q(t + (s['len'] or 1) + s['hold']); times[s['id']] = [t, e]; pad_to(e); t = e; continue
    f = os.path.join(TK, f'{n:02d}.wav'); tag = f + '.txt'; rate = S[tk['shots'][0]].get('rate') or 1; key = f"{V.get(tk['who'])}|{SPEED * rate:g}|{tk['text']}"
    if os.path.exists(f) and (not os.path.exists(tag) or open(tag, encoding='utf8').read() == key): x, r = sf.read(f, dtype='float32'); x = x if x.ndim == 1 else x.mean(1); x = trim(np.interp(np.arange(int(len(x) * SR / r)) * r / SR, np.arange(len(x)), x).astype(np.float32)) if r != SR else x
    else: x = speak(tk['who'], tk['text'], rate); sf.write(f, x, SR); open(tag, 'w', encoding='utf8').write(key)
    first, c = [], 0
    for i in tk['shots']: first.append(c); c += len(S[i]['vo'].split())
    b = starts(x, tk['text'], first); t0 = t; pad_to(t0); push(x); gap = .10 if tk['who'] == 'narrator' else .13; end = q(t0 + len(x) / SR + gap + S[tk['shots'][-1]]['hold'])
    for k, i in enumerate(tk['shots']): times[S[i]['id']] = [t0 if k == 0 else q(t0 + b[k] - .03), None]
    for k, i in enumerate(tk['shots']): times[S[i]['id']][1] = times[S[tk['shots'][k + 1]]['id']][0] if k + 1 < len(tk['shots']) else end
    meta.append([tk['who'], round(t0, 2), round(end, 2), tk['text']]); pad_to(end); t = end
vo = np.concatenate(out); sf.write(os.path.join(A, 'vo.wav'), vo, SR)
h = SR // FPS; e = np.sqrt(np.array([np.mean(vo[max(0, i * h - h // 2):i * h + h] ** 2) if i * h < len(vo) else 0 for i in range(int(t * FPS) + 2)])); e = np.clip(e / (np.percentile(e, 95) + 1e-6), 0, 1)
json.dump({'dur': round(t, 3), 'shots': times, 'env': [round(float(v), 2) for v in e]}, open(os.path.join(P, 'times.json'), 'w'))
L = sorted(b - a for a, b in times.values()); wc = sum(len(s['vo'].split()) for s in S)
print(f'{t:.1f} s, {len(S)} shots, median {L[len(L)//2]:.2f} s (target 1.1-1.4), {wc/t:.2f} words/s (target: French/English 3.5-3.8, Spanish 3.0-3.5)')
for w, a, b, x in meta: print(f'{a:6.2f}-{b:6.2f}  {w:9s} {x}')
for s in S:
    a, b = times[s['id']]
    if b - a > 3.2: print(f"LONG  {s['id']} {b-a:.1f}s: split it")
    if b - a < .4: print(f"SHORT {s['id']} {b-a:.2f}s: merge it")
