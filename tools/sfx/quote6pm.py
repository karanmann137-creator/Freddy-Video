#!/usr/bin/env python3
"""Sounds for "Across town for a free quote." -> public/sfx/quote6pm/. Run from the repo root.
Code-made: the recorded sound library was not reachable on the run that built this video."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/quote6pm"
# winter dusk street: soft wind and a far road
S = 43.0
x = t(S)
bed = filt(noise(S, 21), 100, 520) * (0.6 + 0.25 * np.sin(2 * np.pi * x / 7.3) + 0.15 * np.sin(2 * np.pi * x / 3.1)) + 0.9 * filt(noise(S, 22), None, 140)
bed[:SR // 2] *= np.linspace(0, 1, SR // 2); bed[-2 * SR:] *= np.linspace(1, 0, 2 * SR)
save(f"{D}/street.wav", bed, 0.5)
# a van rolling in: engine slowing, snow crunching under the tyres
T = 1.8
f0 = 38 + 45 * np.exp(-t(T) * 1.8)
ph = 2 * np.pi * np.cumsum(f0) / SR
eng = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.5 * filt(noise(T, 23), None, 300)
crunch = filt(noise(T, 24), 900, 5000) * (filt(np.abs(noise(T, 25)), None, 25) ** 3 * 8) * np.clip(1.4 - t(T), 0, 1)
env = np.minimum(1, t(T) * 8) * np.minimum(1, (T - t(T)) / 0.6)
save(f"{D}/arrive.wav", (eng + 0.7 * crunch) * env, 0.7)
# tape measure pulled out, then the hook catching
zip_ = filt(noise(0.7, 26), 1500, 6500) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(30 + 60 * t(0.7)) / SR))) * np.sin(np.pi * t(0.7) / 0.7)
snap = decay(0.1, 60) * filt(noise(0.1, 27), 1000, 7000) + decay(0.1, 30) * tone(1900, 0.1)
save(f"{D}/tape.wav", pad(zip_, 1.0) + pad(delay(1.6 * snap, 0.7), 1.0), 0.7)
# pencil: one hard strike-out, then scribbling
def stroke(sec, seed): return filt(noise(sec, seed), 1800, 7000) * np.sin(np.pi * t(sec) / sec)
sc = pad(1.3 * stroke(0.38, 28), 1.4)
for i in range(5): sc += pad(delay(stroke(0.09, 29 + i), 0.68 + i * 0.12), 1.4)
save(f"{D}/scratch.wav", sc, 0.6)
# a soft tap on the phone and two warm notes
note = lambda f: decay(0.5, 8) * (tone(f, 0.5) + 0.3 * tone(f * 2, 0.5))
tap = decay(0.03, 160) * filt(noise(0.03, 35), 1200, 5000)
save(f"{D}/tap.wav", pad(tap, 0.8) + pad(delay(0.7 * note(660), 0.04), 0.8) + pad(delay(0.7 * note(990), 0.17), 0.8), 0.6)
