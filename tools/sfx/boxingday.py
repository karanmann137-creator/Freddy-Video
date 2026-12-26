#!/usr/bin/env python3
"""Sounds for the Boxing Day no-hot-water video -> public/sfx/boxingday/. Run from the repo root."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *
D = "public/sfx/boxingday"
# quiet kitchen on a winter morning: low fridge hum and a little air
save(f"{D}/room.wav", 0.5 * filt(noise(70, 1), 40, 260) * 0.5 + 0.12 * tone(60, 70) + 0.05 * filt(noise(70, 2), 400, 1400), 0.25)
# a tap running: a steady hiss with a slow flutter
w = filt(noise(4.0, 3), 1800, 9000) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t(4.0)))
save(f"{D}/water.wav", w * np.minimum(1, t(4.0) * 8) * np.minimum(1, (4.0 - t(4.0)) * 8), 0.55)
# a text bubble arriving: two quick soft notes
def n(f, s=0.16): return decay(s, 20) * (tone(f, s) + 0.3 * tone(f * 2, s))
save(f"{D}/msg.wav", pad(n(880), 0.4) + pad(delay(n(1175), 0.09), 0.4), 0.55)
# voicemail: a flat, falling two-tone
def vm(f, s=0.18): return np.minimum(1, t(s) * 80) * np.minimum(1, (s - t(s)) * 80) * tone(f, s)
save(f"{D}/voicemail.wav", np.concatenate([vm(620), np.zeros(int(SR * .05)), vm(440), np.zeros(int(SR * .05)), vm(330, 0.3)]), 0.5)
# pencil: a scribble and a short firm stroke
sc = filt(noise(0.7, 4), 2500, 9000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 9 * t(0.7)))) * np.hanning(len(t(0.7)))
save(f"{D}/scribble.wav", sc, 0.4)
# estimates arrive: two soft bells
def bell(f, sec=0.8): return sum(a * tone(f * m, sec) * decay(sec, d) for m, a, d in ((1, 1, 4), (2.01, 0.3, 6)))
save(f"{D}/estimates.wav", pad(bell(784), 1.1) + pad(delay(bell(1046.5), 0.18), 1.1), 0.55)
# truck door / sting for the plumber's cut-in: one low thump
save(f"{D}/thump.wav", decay(0.35, 10) * sweep(120, 55, 0.35, 0.4), 0.7)
print("boxingday sounds written")
