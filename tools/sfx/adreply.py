#!/usr/bin/env python3
"""Sounds for "His ad finally got a reply." -> public/sfx/adreply/. Run from the repo root.
Code-made: the recorded sound library was not reachable on the run that built this video."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/adreply"
# winter evening parking lot: soft wind and a far road
S = 43.0
x = t(S)
bed = filt(noise(S, 11), 100, 520) * (0.6 + 0.25 * np.sin(2 * np.pi * x / 8.1) + 0.15 * np.sin(2 * np.pi * x / 3.7)) + 0.9 * filt(noise(S, 12), None, 140)
bed[:SR // 2] *= np.linspace(0, 1, SR // 2); bed[-2 * SR:] *= np.linspace(1, 0, 2 * SR)
save(f"{D}/lot.wav", bed, 0.5)
# phone buzzing on a hard dash
b = np.sign(np.sin(2 * np.pi * 158 * t(0.4))) * 0.5 + 0.3 * filt(noise(0.4, 13), 700, 2600)
b = filt(b, None, 1700) * np.minimum(1, np.minimum(t(0.4) * 40, (0.4 - t(0.4)) * 40))
save(f"{D}/buzz.wav", pad(b, 1.1) + pad(delay(b, 0.58), 1.1), 0.7)
# message sent: a quick upward swish
save(f"{D}/send.wav", sweep(380, 1250, 0.2, 1.4) * np.sin(np.pi * t(0.2) / 0.2) + 0.25 * filt(noise(0.2, 14), 2000, 7000) * np.sin(np.pi * t(0.2) / 0.2), 0.6)
# keyboard clatter at the sales desk
keys = np.zeros(int(SR * 1.5))
r = rng(15); at = 0.03
while at < 1.35:
    k = decay(0.05, 110) * filt(noise(0.05, int(at * 1000)), 900, 5500)
    i = int(at * SR); keys[i:i + len(k)] += k * (0.6 + 0.4 * r.random())
    at += 0.07 + 0.09 * r.random()
save(f"{D}/typing.wav", keys, 0.6)
# phone landing on a padded seat
save(f"{D}/thud.wav", pad(decay(0.25, 22) * sweep(170, 70, 0.25, 0.6), 0.4) + 0.35 * pad(decay(0.12, 35) * filt(noise(0.12, 16), 200, 1500), 0.4), 0.75)
# a job arriving: two warm notes
note = lambda f: decay(0.6, 7) * (tone(f, 0.6) + 0.3 * tone(f * 2, 0.6))
save(f"{D}/chime.wav", pad(note(660), 0.8) + pad(delay(note(990), 0.13), 0.8), 0.6)
# key click, starter, then a settling idle
click = decay(0.05, 90) * filt(noise(0.05, 17), 1500, 6000)
st = (np.sin(2 * np.pi * 62 * t(0.5)) + filt(noise(0.5, 18), 150, 900)) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 11 * t(0.5))))
T = 2.2
f0 = 34 + 40 * np.exp(-t(T) * 3)
ph = 2 * np.pi * np.cumsum(f0) / SR
idle = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph) + 0.5 * filt(noise(T, 19), None, 300)) * np.minimum(1, (T - t(T)) / 0.8)
save(f"{D}/engine.wav", pad(click, 2.9) + pad(delay(0.7 * st, 0.12), 2.9) + pad(delay(idle, 0.6), 2.9), 0.7)
