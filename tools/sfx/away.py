#!/usr/bin/env python3
"""Sounds for the "Away for Christmas" video -> public/sfx/away/. Run from the repo root: python3 tools/sfx/away.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/away"
# the bed: winter wind outside an empty house, with the faint buzz of neon tubes under it
L = 72
w = filt(noise(L, 21), 110, 800)
swell = 0.55 + 0.45 * np.sin(2 * np.pi * t(L) / 11.0) * np.sin(2 * np.pi * t(L) / 27.0)
hum = 0.05 * (tone(120, L) + 0.4 * tone(240, L) + 0.15 * tone(360, L))
fade = np.minimum(1, np.minimum(t(L) / 1.0, (L - t(L)) / 2.5))
save(f"{D}/bed.wav", (w * swell + hum) * fade, 0.5)
# the frozen pipe splitting: a sharp ice crack, then a metallic split ringing out
crack = decay(0.12, 40) * filt(noise(0.12, 4), 1500, 9000)
ring = decay(0.9, 6) * (tone(1830, 0.9) * 0.3 + tone(2710, 0.9) * 0.2 + tone(960, 0.9) * 0.25)
thud = decay(0.5, 10) * sweep(140, 60, 0.5, 0.4)
save(f"{D}/crack.wav", pad(crack, 1.0) + pad(delay(crack * 0.6, 0.05), 1.0) + pad(ring, 1.0) + pad(thud, 1.0), 0.85)
# water running out of the split and across the floor: a hiss with a splashing patter, easing off
Lw = 5.0
hiss = filt(noise(Lw, 8), 900, 6000)
pat = np.zeros(int(SR * Lw)); r = rng(9)
for _ in range(140):
    s0 = int(r.uniform(0, Lw - 0.05) * SR); dr = decay(0.03, 120) * filt(noise(0.03, int(r.integers(1, 999))), 800, 4000)
    pat[s0:s0 + len(dr)] += dr * r.uniform(0.3, 1.0)
env = np.minimum(1, t(Lw) / 0.15) * np.minimum(1, (Lw - t(Lw)) / 1.5)
save(f"{D}/water.wav", (hiss * 0.5 + pat) * env, 0.5)
# the rewind: tape spinning backward
rw = sweep(1400, 250, 1.5, 0.7) * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * t(1.5))) * np.hanning(len(t(1.5))) ** 0.5
save(f"{D}/rewind.wav", rw + 0.25 * filt(noise(1.5, 12), 2500, 8000) * np.hanning(len(t(1.5))), 0.5)
# the main valve: a stiff metal wheel turning in three squeaky pulls, then a closing clunk
seq = np.zeros(int(SR * 2.4))
for i in range(3):
    s = (sweep(520 + i * 40, 680 + i * 40, 0.35, 1.0) * 0.5 + filt(noise(0.35, 30 + i), 1500, 5000) * 0.3) * np.hanning(len(t(0.35)))
    s0 = int(SR * i * 0.62); seq[s0:s0 + len(s)] += s
cl = decay(0.3, 18) * (sweep(260, 120, 0.3, 0.5) + 0.4 * filt(noise(0.3, 40), 300, 2500))
s0 = int(SR * 1.95); seq[s0:s0 + len(cl)] += cl
save(f"{D}/valve.wav", seq, 0.6)
# the front door opening: latch click, a short creak, a puff of winter wind
latch = decay(0.05, 110) * filt(noise(0.05, 50), 2000, 7000)
creak = (sweep(300, 420, 0.6, 1.3) * 0.4 + filt(noise(0.6, 51), 400, 1600) * 0.3) * np.hanning(len(t(0.6))) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t(0.6)))
gust = filt(noise(1.4, 52), 200, 1500) * np.hanning(len(t(1.4)))
save(f"{D}/door.wav", pad(latch, 1.8) + pad(delay(creak, 0.08), 1.8) + pad(delay(gust * 0.6, 0.3), 1.8), 0.6)
# the question: two soft bell notes
def bell(fq, sec=1.2): return sum(a * tone(fq * m, sec) * decay(sec, d) for m, a, d in ((1, 1, 3.5), (2.76, 0.25, 7), (5.4, 0.08, 11)))
save(f"{D}/chime.wav", pad(bell(659.3), 1.6) + pad(delay(bell(987.8), 0.28), 1.6), 0.5)
print("away sounds written")
