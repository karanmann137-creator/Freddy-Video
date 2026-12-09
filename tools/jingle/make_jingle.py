"""Freddy Fix It sonic logo: the narrator voice sung onto a 4-note motif, made in code.
python3 make_jingle.py <voice.wav> <outdir>
"""
import sys, numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import butter, lfilter

SR = 24000
FP = 5.0  # WORLD frame period, ms
VOICE, OUT = sys.argv[1], sys.argv[2]
SYL = [(0.10, 0.275), (0.275, 0.45), (0.45, 0.76), (0.76, 1.10)]  # Fre / ddy / Fix / It


def hz(n):  # note name -> Hz
    names = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    return 440 * 2 ** ((names[n[0]] + (1 if '#' in n else 0) + 12 * (int(n[-1]) + 1) - 69) / 12)


def sing(notes, durs, vib=0.18):
    x, sr = sf.read(VOICE); x = x.astype(np.float64)
    f0, t = pw.harvest(x, sr, frame_period=FP)
    sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr)
    fi, si, ai = [], [], []
    def rms(a, b): seg = x[int(a * sr):int(b * sr)]; return np.sqrt(np.mean(seg ** 2)) + 1e-9
    ref = rms(*SYL[0])
    for (a, b), note, d in zip(SYL, notes, durs):
        g = min(4.0, ref / rms(a, b)) ** 2  # sp is power: even out syllable loudness
        idx = np.arange(int(a * 1000 / FP), min(int(b * 1000 / FP), len(f0)))
        voiced = idx[f0[idx] > 0]; un_before = idx[idx < voiced[0]]; un_after = idx[idx > voiced[-1]]
        n_out = max(len(voiced), int(d * 1000 / FP) - len(un_before) - len(un_after))
        vmap = np.interp(np.linspace(0, 1, n_out), np.linspace(0, 1, len(voiced)), voiced)
        seq = np.concatenate([un_before, vmap, un_after])
        target = hz(note)
        for k, s in enumerate(seq):
            j = int(round(s))
            tail = max(0.35, 1 - max(0, k / len(seq) - 0.6) * 1.6) if note == notes[-1] else 1
            si.append(sp[j] * g * tail ** 2); ai.append(ap[j])
            if f0[j] > 0:
                pos = (k - len(un_before)) * FP / 1000
                cents = vib * 100 * np.sin(2 * np.pi * 5.5 * pos) * min(1, max(0, pos - 0.18) / 0.15)
                fi.append(target * 2 ** (cents / 1200))
            else:
                fi.append(0.0)
    fi = np.array(fi)
    # 30 ms glides between voiced notes
    sm = fi.copy()
    for k in range(1, len(fi)):
        if fi[k] > 0 and sm[k - 1] > 0:
            sm[k] = sm[k - 1] + (fi[k] - sm[k - 1]) * 0.35
    y = pw.synthesize(np.ascontiguousarray(sm), np.ascontiguousarray(np.array(si)),
                      np.ascontiguousarray(np.array(ai)), SR, FP)
    return y / (np.max(np.abs(y)) + 1e-9)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)


def marimba(f, dur=0.9):
    n = int(dur * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) * env(n, .002, .35) + .35 * np.sin(2 * np.pi * 3.93 * f * t) * env(n, .001, .06)
         + .12 * np.sin(2 * np.pi * 9.2 * f * t) * env(n, .001, .02))
    return s


def glock(f, dur=1.8):
    n = int(dur * SR); t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * r * f * t) * env(n, .001, d) for r, a, d in
               [(1, 1, .9), (2.76, .4, .35), (5.4, .2, .15), (8.9, .08, .06)])


def bass(f, dur=1.5):
    n = int(dur * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + .25 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .02) * np.exp(-t / .7)


def pad(freqs, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    e = np.minimum(1, t / .4) * np.minimum(1, (dur - t) / .6)
    return sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * .3 * t)) for f in freqs) / len(freqs) * e


def ratchet(ticks=5, gap=.045):
    out = np.zeros(int((ticks * gap + .05) * SR)); rng = np.random.default_rng(7)
    b, a = butter(2, [2500 / (SR / 2), 7000 / (SR / 2)], 'band')
    for k in range(ticks):
        n = int(.012 * SR); click = lfilter(b, a, rng.normal(0, 1, n)) * np.exp(-np.arange(n) / (SR * .003))
        click += .3 * np.sin(2 * np.pi * 1800 * np.arange(n) / SR) * np.exp(-np.arange(n) / (SR * .004))
        s = int(k * gap * SR); out[s:s + n] += click * (0.7 + 0.3 * (k == ticks - 1))
    return out / np.max(np.abs(out))


def place(buf, sig, at, gain):
    s = int(at * SR); e = min(len(buf), s + len(sig)); buf[s:e] += gain * sig[:e - s]


def master(y):
    b, a = butter(1, 60 / (SR / 2), 'high'); y = lfilter(b, a, y)
    y = np.tanh(1.3 * y / np.max(np.abs(y))) ; y = y / np.max(np.abs(y)) * 0.89
    fade = int(.15 * SR); y[-fade:] *= np.linspace(1, 0, fade)
    return y


def build(name, notes, durs, bpm_lead, mode, inst, lift):
    total = 3.6; buf = np.zeros(int(total * SR)); start = 0.45
    place(buf, ratchet(), 0.05, 0.22)
    times = np.concatenate([[0], np.cumsum(durs[:-1])]) + start
    if mode == 'sung':
        place(buf, sing(notes, durs), start - 0.10, 0.85)
    else:  # spoken narrator over the motif
        x, _ = sf.read(VOICE); place(buf, x / np.max(np.abs(x)), start - 0.12, 0.8)
    for tm, nt in zip(times, notes):
        f = hz(nt) * lift
        place(buf, inst(f), tm, 0.30 if mode == 'sung' else 0.42)
    root = hz(notes[-1]) / 4
    place(buf, bass(root), times[-1], 0.30)
    place(buf, pad([hz(notes[-1]) * lift / 2, hz(notes[-1]) * lift * 1.26 / 2, hz(notes[-1]) * lift * 1.5 / 2],
                   total - times[-1]), times[-1], 0.10)
    for k, r in enumerate([1, 1.26, 1.5, 2]):  # sparkle arpeggio on the last note
        place(buf, glock(hz(notes[-1]) * lift * 2 * r), times[-1] + 0.06 * k, 0.12)
    y = master(buf)
    sf.write(f'{OUT}/{name}.wav', y, SR)
    return y


e8 = 0.27
A = build('jingle-A-sung-bright', ['G3', 'E3', 'G3', 'C4'], [e8, e8, e8, 1.0], 112, 'sung', marimba, 2)
B = build('jingle-B-spoken-chime', ['G3', 'E3', 'G3', 'C4'], [.28, .25, .31, 1.0], 112, 'spoken', marimba, 2)
C = build('jingle-C-sung-warm', ['E3', 'G3', 'A3', 'G3'], [.32, .32, .32, 1.1], 96, 'sung', glock, 2)
gap = np.zeros(int(.8 * SR))
sf.write(f'{OUT}/all-three.wav', np.concatenate([A, gap, B, gap, C]), SR)
print('done')
