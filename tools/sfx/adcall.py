#!/usr/bin/env python3
"""Sounds for "Quick. Sound busy." -> public/sfx/adcall/. Run from the repo root: python3 tools/sfx/adcall.py
Code-made: the recorded sound library was not reachable on the run that built this video."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/adcall"
# parked van in a lot: a soft chinook wind and far-off traffic, the whole video long
S = 61.0
x = t(S)
wind = filt(noise(S, 1), 120, 650) * (0.6 + 0.25 * np.sin(2 * np.pi * x / 7.3) + 0.15 * np.sin(2 * np.pi * x / 3.1))
road = filt(noise(S, 2), None, 160) * 0.8
bed = wind + road
bed[:SR] *= np.linspace(0, 1, SR); bed[-2 * SR:] *= np.linspace(1, 0, 2 * SR)
save(f"{D}/lot.wav", bed, 0.5)
# phone vibrating on the dash: two rattly bursts
burst = np.sign(np.sin(2 * np.pi * 165 * t(0.42))) * 0.5 + 0.3 * filt(noise(0.42, 3), 700, 2600)
burst = filt(burst, None, 1800) * np.minimum(1, np.minimum(t(0.42) * 40, (0.42 - t(0.42)) * 40))
save(f"{D}/buzz.wav", pad(burst, 1.2) + pad(delay(burst, 0.62), 1.2), 0.7)
# cordless drill with nothing in it: two quick revs
def rev(sec):
    up = np.minimum(1, t(sec) / (sec * 0.35)) * np.minimum(1, (sec - t(sec)) / (sec * 0.3))
    ph = 2 * np.pi * np.cumsum(150 + 330 * up) / SR
    return up * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3.02 * ph) + 0.25 * filt(noise(sec, 4), 1500, 5000))
save(f"{D}/drill.wav", pad(rev(0.5), 1.3) + pad(delay(rev(0.65), 0.6), 1.3), 0.6)
# the drill landing in the footwell
save(f"{D}/clunk.wav", pad(decay(0.3, 16) * sweep(150, 70, 0.3, 0.5), 0.5) + 0.4 * pad(delay(decay(0.2, 22) * filt(noise(0.2, 5), 400, 2500), 0.12), 0.5), 0.8)
# daydream: a rising run of soft bells
def bell(f, sec=0.9): return sum(a * tone(f * m, sec) * decay(sec, d) for m, a, d in ((1, 1, 5), (2.01, 0.3, 7), (3.0, 0.12, 10)))
save(f"{D}/dream.wav", sum(pad(delay(bell(f), i * 0.11), 1.6) for i, f in enumerate((523.3, 659.3, 784.0, 1046.5, 1318.5))), 0.6)
# pencil tip snapping
save(f"{D}/snap.wav", pad(decay(0.06, 90) * filt(noise(0.06, 6), 1800, 9000), 0.3) + 0.5 * pad(delay(decay(0.05, 100) * tone(2400, 0.05), 0.09), 0.3), 0.8)
# record scratch: a needle dragged forward, back, forward
def drag(f0, f1, sec, seed):
    wob = sweep(f0, f1, sec) 
    return (0.5 * wob + filt(noise(sec, seed), 500, 4500) * np.abs(sweep(f0 / 9, f1 / 9, sec))) * np.hanning(len(t(sec))) ** 0.4
save(f"{D}/scratch.wav", np.concatenate([drag(300, 1500, 0.14, 7), drag(1500, 250, 0.2, 8), drag(400, 900, 0.09, 9)]), 0.85)
print("adcall sounds written")
