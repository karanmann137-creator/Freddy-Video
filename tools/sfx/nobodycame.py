#!/usr/bin/env python3
"""Sounds for the "Nobody came" video -> public/sfx/nobodycame/. Run from the repo root: python3 tools/sfx/nobodycame.py
A winter evening: soft wind and furnace air under everything, then the stuck deadbolt, the phone buzz, the thumb
flick, a car crunching up outside, the door swinging open on the cold (the big one), keys, and a card landing."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/nobodycame"
h = 10.0
rt = 0.5 * filt(noise(h, 3), 80, 500) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.2 * t(h))) + 0.18 * np.sin(2 * np.pi * 60 * t(h))
save(f"{D}/room.wav", rt, 0.32)

def click(at, seed, f=1900):
    c = decay(0.07, 70) * (filt(noise(0.07, seed), 900, 5000) + 0.5 * tone(f, 0.07))
    return pad(delay(c, at), 1.4)
save(f"{D}/rattle.wav", sum(click(a, 10 + i, 1700 + (i % 3) * 200) for i, a in enumerate((0.0, 0.11, 0.2, 0.34, 0.9, 1.0, 1.13))), 0.55)
b = tone(165, 0.3) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 32 * t(0.3)))) * np.hanning(len(t(0.3))) ** 0.3
save(f"{D}/buzz.wav", pad(b, 0.8) + pad(delay(b, 0.42), 0.8), 0.45)
fl = lambda s: filt(noise(0.16, s), 1200, 6000) * np.hanning(len(t(0.16)))
save(f"{D}/flick.wav", sum(pad(delay(fl(20 + i), a), 1.6) for i, a in enumerate((0.0, 0.55, 1.1))), 0.45)
# a car pulling up on packed snow: engine rising then settling, with crunch
s = 2.0
env = np.hanning(len(t(s))) ** 0.6
eng = sweep(70, 48, s, 0.8) + 0.5 * sweep(140, 96, s, 0.8)
crunch = filt(noise(s, 31), 700, 3500) * (np.abs(np.sin(2 * np.pi * 7 * t(s))) ** 3)
save(f"{D}/car.wav", (eng * 0.7 + crunch * 0.5) * env, 0.5)
# the door swings wide: latch, thump, and a rush of cold air
latch = decay(0.06, 80) * filt(noise(0.06, 41), 800, 4000)
thump = decay(0.5, 9) * sweep(110, 45, 0.5, 0.6)
w = 1.5
wind = filt(noise(w, 42), 250, 1800) * np.minimum(1, t(w) * 6) * decay(w, 2.2)
save(f"{D}/door.wav", pad(latch, 1.8) + pad(delay(thump, 0.07), 1.8) + 0.7 * pad(delay(wind, 0.1), 1.8), 0.7)
def jing(f, at): return delay(decay(0.25, 20) * (tone(f, 0.25) + 0.6 * tone(f * 1.5, 0.25)), at)
save(f"{D}/keys.wav", sum(pad(jing(f, a), 0.8) for f, a in ((3100, 0.0), (4000, 0.07), (3500, 0.16), (4400, 0.27), (3300, 0.36))), 0.45)
slap = decay(0.12, 35) * filt(noise(0.12, 51), 200, 3500)
save(f"{D}/paper.wav", pad(slap, 0.5), 0.55)
print("nobodycame sounds written")
