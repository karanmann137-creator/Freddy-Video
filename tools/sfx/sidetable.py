#!/usr/bin/env python3
"""Sounds for the "That's not a side table" video -> public/sfx/sidetable/. Run from the repo root: python3 tools/sfx/sidetable.py
A quiet front hallway: a soft room tone under everything, then a sound only on the six moments that matter:
the mug set down, the rewind, the box dragged in, the keys landing, the cloth shaken out, the cloth lifted off the cardboard."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/sidetable"
# room tone: a low, warm hallway air with the faintest furnace hum
h = 10.0
rt = 0.5 * filt(noise(h, 11), 60, 400) + 0.25 * np.sin(2 * np.pi * 55 * t(h)) + 0.1 * np.sin(2 * np.pi * 110 * t(h))
rt *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.1 * t(h))
save(f"{D}/room.wav", rt, 0.35)
# a ceramic mug set down on a cloth-covered top: a muffled knock and a short ring
knock = decay(0.08, 60) * filt(noise(0.08, 21), 150, 1200)
ring = decay(0.35, 18) * (tone(1480, 0.35) + 0.5 * tone(2210, 0.35)) * 0.25
save(f"{D}/mug.wav", pad(knock, 0.5) + pad(ring, 0.5), 0.55)
# rewind: a fast tape-style spin that rises, wobbling
sec = 0.9
sp = sweep(300, 1400, sec, 0.7) * (0.6 + 0.4 * np.sin(2 * np.pi * 18 * t(sec))) * np.hanning(len(t(sec)))
save(f"{D}/rewind.wav", sp + 0.4 * filt(noise(sec, 31), 2000, 7000) * np.hanning(len(t(sec))), 0.5)
# cardboard dragged over a wood floor: gritty scrape in pulls, with a heave between them
def pull(sec, seed):
    env = np.hanning(len(t(sec)))
    return filt(noise(sec, seed), 180, 2200) * env * (0.7 + 0.3 * np.abs(np.sin(2 * np.pi * 23 * t(sec))))
gap = np.zeros(int(SR * 0.25))
save(f"{D}/drag.wav", np.concatenate([pull(0.9, 41), gap, pull(1.0, 42), gap, pull(0.8, 43)]), 0.5)
# a key ring landing on cardboard: a dull thud and a few small jingles
def jing(f, at): return delay(decay(0.25, 20) * (tone(f, 0.25) + 0.6 * tone(f * 1.5, 0.25)), at)
thud = decay(0.1, 40) * filt(noise(0.1, 51), 80, 700)
save(f"{D}/keys.wav", pad(thud, 0.6) + 0.35 * sum(pad(jing(f, a), 0.6) for f, a in ((3200, 0.0), (4100, 0.05), (3650, 0.11), (4500, 0.18))), 0.55)
# a cloth shaken out: two soft flaps of air
def flap(sec, seed): return filt(noise(sec, seed), 200, 3000) * decay(sec, 9) * np.hanning(len(t(sec))) ** 0.5
save(f"{D}/cloth.wav", pad(flap(0.35, 61), 0.9) + pad(delay(flap(0.4, 62), 0.38), 0.9), 0.5)
# cloth lifted off the box: a light rustle and a cardboard creak
rus = filt(noise(0.5, 71), 800, 5000) * np.hanning(len(t(0.5))) * 0.6
crk = decay(0.3, 12) * sweep(140, 95, 0.3, 0.6) * 0.5
save(f"{D}/lift.wav", pad(rus, 0.7) + pad(delay(crk, 0.18), 0.7), 0.5)
print("sidetable sounds written")
