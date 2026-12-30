# Sound: music + ambience + effects, all synthesised, ducked under the voice.  python audio.py <project>
# Cues come from story.js: sfx: [['name', seconds_after_the_cut, gain?]], music: 'playful'|'tense'|'warm'|'night'|'off' (lasts until the next change).
import sys, os, json, numpy as np, soundfile as sf
from scipy import signal
P = os.path.abspath(sys.argv[1]); SR = 44100; T = json.load(open(os.path.join(P, 'times.json'))); D = json.load(open(os.path.join(P, 'shots.json'), encoding='utf8')); DUR = T['dur']; N = int(DUR * SR); R = np.random.default_rng(7)
t_ = lambda d: np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: return signal.sosfilt(signal.butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
    return signal.sosfilt(signal.butter(o, lo or hi, 'high' if lo else 'low', fs=SR, output='sos'), x)
noise = lambda d: R.standard_normal(int(d * SR))
def sweep(f, d): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def put(b, x, at, g=1.0):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(len(b), i + len(x))
    if j > i: b[i:j] += x[:j - i] * g
def pluck(f, d=.5, tone=.5):
    p = int(SR / f - .5); n = int(d * SR); x = np.zeros(n); x[:p] = filt(R.uniform(-1, 1, max(p, 64)), hi=1500 + 6000 * tone)[:p]; a = np.zeros(p + 2); a[0] = 1; a[p] = a[p + 1] = -.4975; y = signal.lfilter([1], a, x); return y / (np.abs(y).max() + 1e-6) * np.exp(-t_(d)[:n] * 2.2)
def mallet(f, d=.7): t = t_(d); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 45)) * np.minimum(1, t / .002)
def pad(fs, d): t = t_(d); x = sum(np.sin(2 * np.pi * f * k * t + i) / k ** 1.6 * .5 + np.sin(2 * np.pi * f * 1.004 * k * t) / k ** 1.6 * .5 for i, f in enumerate(fs) for k in (1, 2, 3)); return x / len(fs) * np.minimum(1, t / .35) * np.minimum(1, (d - t) / .4)
def bell(f, d=1.0): t = t_(d); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 5) + .25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 9)) * np.exp(-t * 4.5) * np.minimum(1, t / .002) * .5
def thud(f=75, d=.4): t = t_(d); return sweep(f * (1 + 1.4 * np.exp(-t * 32)), d) * np.exp(-t * 11) + filt(noise(d), hi=700) * np.exp(-t * 38) * .5
def rain(d=2.2): t = t_(d); x = filt(noise(d), 1800, 8500) * .22 + filt(noise(d), 500, 1500) * .1; dr = np.zeros(len(t)); [put(dr, np.sin(2 * np.pi * R.uniform(900, 2400) * t_(.03)) * np.exp(-t_(.03) * 130), R.uniform(0, d), R.uniform(.1, .35)) for _ in range(int(d * 38))]; return (x + dr) * np.minimum(1, t / .08) * np.minimum(1, (d - t) / .25)
def thunder(): d = 1.9; t = t_(d); return filt(noise(d), hi=170, o=3) * np.exp(-t * 1.9) * (1 + .7 * np.sin(2 * np.pi * 6 * t)) * 3.2 + filt(noise(d), 900, 7000) * np.exp(-t * 17) * .8
def steps(): b = np.zeros(int(1.5 * SR)); [put(b, filt(noise(.07), 250, 2400) * np.exp(-t_(.07) * 60) + .5 * thud(110, .07), i * .29, .7) for i in range(5)]; return b
def glide(f0, f1, d, k=9): t = t_(d); return sweep(f0 * (f1 / f0) ** (t / d), d) * np.exp(-t * k) * np.minimum(1, t / .003)
def whoosh(d=.32): t = t_(d); e = np.sin(np.pi * t / d) ** 1.6; return (filt(noise(d), 300, 1300) * (1 - t / d) + filt(noise(d), 1500, 6000) * t / d) * e
def lay(d, *xs):                        # layer sounds: lay(total_seconds, (sound, offset, gain), ...)
    b = np.zeros(int(d * SR))
    for x, o, g in xs: put(b, x, o, g)
    return b
def hiss(d, lo, hi, k): return filt(noise(d), lo, hi) * np.exp(-t_(d) * k)
def boing(): t = t_(.5); return sweep(200 * (1 + t * 1.1) * (1 + .3 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 3)), .5) * np.exp(-t * 5)
def riser(): t = t_(1.4); return (sweep(180 * 2 ** (t * 1.7), 1.4) * .25 + filt(noise(1.4), 900, 5000) * .3) * (t / 1.4) ** 2
def scratch(): t = t_(.3); return sweep(900 * np.abs(np.sin(2 * np.pi * 5 * t)) + 200, .3) * np.exp(-t * 6)
SFX = {
    'pop': lambda: glide(420, 980, .1, 28), 'ding': lambda: bell(1568, .9), 'drip': lambda: lay(.2, (glide(700, 1900, .12, 22), 0, 1), (glide(1200, 2300, .07, 30), .06, .4)),
    'tick': lambda: lay(.04, (filt(noise(.03), lo=2500) * np.exp(-t_(.03) * 220), 0, 1), (np.sin(2 * np.pi * 2300 * t_(.03)) * np.exp(-t_(.03) * 170), 0, .4)), 'click': lambda: hiss(.02, 1200, 6000, 260),
    'fwip': lambda: lay(.25, (whoosh(.2), 0, .8), (hiss(.05, 400, 3000, 70), .13, 1.2)), 'whoosh': whoosh, 'thud': thud, 'boom': lambda: thud(46, 1.0), 'rain': rain, 'thunder': thunder, 'steps': steps, 'boing': boing, 'riser': riser,
    'shimmer': lambda: lay(1.4, *[(bell(f, .9), i * .055, .35) for i, f in enumerate([1047, 1319, 1568, 2093, 2637, 3136])]), 'door': lambda: lay(.5, (hiss(.05, 500, 2500, 70), 0, 1), (thud(95, .35), .14, 1)),
    'crack': lambda: lay(.4, *[(hiss(.05, 700, 6000, 80), q, 1) for q in (0, .04, .11, .16)], (thud(60, .3), 0, 1)), 'heart': lambda: lay(.6, (thud(58, .17), 0, 1), (thud(50, .4), .17, .8)), 'scratch': lambda: lay(.32, (scratch(), 0, .5), (whoosh(.3), 0, .7)), 'phone': lambda: lay(.7, (bell(1319, .16), 0, 1), (bell(1760, .5), .16, 1)),
}
if len(sys.argv) > 2 and sys.argv[2] == 'test':
    for k, f in SFX.items(): x = f(); assert np.isfinite(x).all() and np.abs(x).max() > .01, k
    print(len(SFX), 'effects ok:', ' '.join(SFX)); sys.exit()
GAIN = {'rain': .42, 'thunder': .75, 'steps': .4, 'shimmer': .5, 'whoosh': .5, 'fwip': .5, 'tick': .35, 'boom': .8, 'thud': .7, 'pop': .42, 'drip': .5, 'ding': .38}
fx, mu, am = np.zeros(N + SR * 3), np.zeros(N + SR * 4), np.zeros(N + SR * 3)
for s in D['shots']:
    a, b = T['shots'][s['id']]
    for c in s['sfx']:
        x = SFX[c[0]](); x = x / (np.abs(x).max() + 1e-6)
        if c[0] == 'rain': x = x[:int((b - a - c[1] + .12) * SR)]; k = min(len(x), int(.1 * SR)); x[-k:] *= np.linspace(1, 0, k)
        put(fx, x, a + c[1], GAIN.get(c[0], .5) * (c[2] if len(c) > 2 else 1))
# ---- music: light plucked comedy underscore. mood -> tempo, chords (semitones from C3), pattern
MOOD = {'playful': (118, [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]]), 'tense': (96, [[0, 3, 7], [0, 3, 8], [-2, 2, 5], [-1, 2, 7]]), 'warm': (92, [[5, 9, 12], [7, 11, 14], [4, 7, 11], [9, 12, 16]]), 'night': (84, [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]])}
hz = lambda n: 130.81 * 2 ** (n / 12); segs = []
for s in D['shots']:
    if s.get('music') or not segs: segs.append([s.get('music') or 'playful', T['shots'][s['id']][0], DUR])
for i in range(len(segs) - 1): segs[i][2] = segs[i + 1][1]
for mood, a, b in segs:
    if mood == 'off': continue
    bpm, ch = MOOD[mood]; q = 60 / bpm; n = 0; seg = np.zeros(int((b - a + 1.2) * SR)); L = b - a; t = 0
    while t < L:
        c = ch[(n // 8) % 4]; e = n % 8; h = .012 * R.uniform(-1, 1)
        if mood in ('playful', 'tense'):
            if e in (0, 4): put(seg, pluck(hz(c[0] - (0 if e == 0 else 5)) / 2 * (1 if e == 0 else 1), .55, .25), t, .85)
            if e in (2, 6): [put(seg, pluck(hz(k + 12), .28, .6), t + h, .3) for k in c]
            if e in (0, 3, 5, 6) and (n // 8) % 2 == 0: put(seg, mallet(hz(c[[0, 2, 1, 2][[0, 3, 5, 6].index(e)]] + 24)), t + h, .3)
            if mood == 'playful' and e % 2: put(seg, filt(noise(.05), lo=6000) * np.exp(-t_(.05) * 90), t, .05)
        else:
            if e == 0: put(seg, pad([hz(k + 12) for k in c], q * 4.4), t, .34); put(seg, pluck(hz(c[0]) / 2, 1.2, .2), t, .6)
            put(seg, mallet(hz(c[[0, 1, 2, 1][e % 4]] + 24), .9), t + h, .2 + .08 * (e == 0))
        t += q / 2; n += 1
    k = int(1.0 * SR); e = np.ones(len(seg)); m = int(L * SR); e[m:] = np.maximum(0, 1 - np.arange(len(seg) - m) / (.35 * SR)); put(mu, seg * e, a)
# ---- ambience per set: barely there, it hides the cut between silences
bed = filt(R.standard_normal(N), 120, 900) * .5; am[:N] += bed * .012
vo, r = sf.read(os.path.join(P, 'audio', 'vo.wav'), dtype='float32'); vo = np.interp(np.arange(int(len(vo) * SR / r)) * r / SR, np.arange(len(vo)), vo); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
vo = filt(vo, lo=75); vo += filt(vo, 2500, 7000) * .22                                     # presence
env = np.sqrt(signal.sosfiltfilt(signal.butter(2, 9, 'low', fs=SR, output='sos'), vo ** 2).clip(1e-9)); g = np.minimum(1, (.13 / np.maximum(env, .02)) ** .38); vo = vo * g; vo /= np.abs(vo).max() / .8
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) if (np.abs(x) > .01).any() else 1
duck = 1 - .5 * np.clip(env / .06, 0, 1); duck = signal.sosfiltfilt(signal.butter(1, 3, 'low', fs=SR, output='sos'), duck); mu = mu[:N] / rms(mu) * rms(vo) * 10 ** (-14 / 20) * duck; fx = fx[:N] * rms(vo) / .22 * .62 * (1 - .3 * np.clip(env / .06, 0, 1))
d = int(.011 * SR); L = vo + fx + am[:N] + mu; Rr = vo + fx + am[:N] + np.pad(mu, (d, 0))[:N] * .94; mix = np.tanh(np.stack([L, Rr], 1) * 1.05); f = int(.25 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
sf.write(os.path.join(P, 'audio', 'mix.wav'), mix / max(1, np.abs(mix).max() / .97), SR); print(f'mix.wav {DUR:.1f} s, {sum(len(s["sfx"]) for s in D["shots"])} effects, music: ' + ', '.join(f'{m} {a:.1f}-{b:.1f}' for m, a, b in segs))
