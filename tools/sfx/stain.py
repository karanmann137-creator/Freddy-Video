#!/usr/bin/env python3
"""Sounds for the "Don't paint over that stain yet" video -> public/sfx/stain/. Run from the repo root: python3 tools/sfx/stain.py
A bright quiet kitchen under a bathroom: a soft room bed, then a sound only on the actions that matter:
the roller pole caught, the drop in the cereal, the felt flap opening, the flush, the shower running and
squeaking off, the ceiling creaking as it sags, the warm chinook gust, and a small chime for the question."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/stain"
def env(sec, a=0.1, r=0.2):
    n = len(t(sec)); e = np.ones(n); na, nr = int(SR * a), int(SR * r)
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e

# room: low air and a faint fridge hum; ends where it starts so it loops
h = 12.0
rt = 0.5 * filt(noise(h, 101), 70, 420) + 0.12 * np.sin(2 * np.pi * 60 * t(h)) + 0.05 * np.sin(2 * np.pi * 180 * t(h))
save(f"{D}/room.wav", rt * env(h, 0.25, 0.25), 0.3)
# a hand catching a wooden pole: soft slap, wooden knock
slap = filt(noise(0.09, 102), 250, 2600) * decay(0.09, 55)
knock = (tone(190, 0.16) + 0.5 * tone(430, 0.16)) * decay(0.16, 32)
save(f"{D}/catch.wav", pad(slap, 0.4) + 0.8 * pad(delay(knock, 0.012), 0.4), 0.65)
# one fat drop landing in a bowl of milk: a rising plip and a small splash
plip = sweep(420, 1250, 0.11, 0.6) * decay(0.11, 26)
spl = filt(noise(0.16, 103), 1200, 5000) * decay(0.16, 30) * 0.3
save(f"{D}/drip.wav", pad(plip, 0.5) + pad(delay(spl, 0.035), 0.5), 0.65)
# a wool flap swinging open: soft rising whoomp
sec = 0.9
wh = filt(noise(sec, 104), 90, 900) * np.sin(np.pi * t(sec) / sec) ** 2
save(f"{D}/flap.wav", wh + 0.25 * sweep(90, 190, sec) * np.sin(np.pi * t(sec) / sec) ** 3, 0.55)
# flush: handle clunk, rush of water that gurgles down, a short refill hiss
clunk = (tone(150, 0.08) + filt(noise(0.08, 105), 500, 2000)) * decay(0.08, 50)
sec = 2.5
x = t(sec)
rush = filt(noise(sec, 106), 180, 2400) * np.minimum(1, x / 0.25) * np.exp(-np.maximum(0, x - 0.9) * 2.0)
gur = filt(noise(sec, 107), 90, 500) * (0.5 + 0.5 * np.sin(2 * np.pi * (9 + 4 * x) * x)) * np.exp(-((x - 1.5) / 0.4) ** 2) * 1.8
fill = filt(noise(sec, 108), 2500, 6500) * np.clip((x - 1.6) / 0.4, 0, 1) * 0.2
save(f"{D}/flush.wav", pad(clunk, 2.8) + pad(delay((rush + gur + fill) * env(sec, 0.02, 0.4), 0.08), 2.8), 0.65)
# shower: spray for 5.6 s, then a knob squeak and the water stops
sec = 5.75
x = t(sec)
spray = (filt(noise(sec, 109), 1500, 8000) + 0.35 * filt(noise(sec, 110), 200, 900)) * env(sec, 0.4, 0.2) * (0.9 + 0.1 * np.sin(2 * np.pi * 7 * x))
sq = sweep(900, 1700, 0.28, 1.4) * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * t(0.28))) * np.hanning(len(t(0.28)))
drips = sum(pad(delay(sweep(500, 1100, 0.07) * decay(0.07, 40), a), 6.6) for a in (5.85, 6.15, 6.5))
save(f"{D}/shower.wav", pad(spray * 0.6, 6.6) + pad(delay(sq * 1.3, 5.35), 6.6) + 0.8 * drips, 0.6)
# ceiling sagging: a slow wet creak, then a tick
sec = 1.3
x = t(sec)
cr = sweep(120, 72, sec, 0.8) * (np.sin(2 * np.pi * np.cumsum(14 + 20 * x) / SR) > 0.3) * env(sec, 0.15, 0.4)
cr = filt(cr, 60, 1400) + 0.3 * filt(noise(sec, 111), 100, 600) * env(sec, 0.3, 0.5)
tk = filt(noise(0.05, 112), 900, 4000) * decay(0.05, 80)
save(f"{D}/sag.wav", pad(cr, 1.6) + pad(delay(tk, 1.15), 1.6), 0.65)
# chinook: a warm gust swelling twice, then wet snow landing
sec = 5.6
x = t(sec)
g = filt(noise(sec, 113), 150, 750) * (0.35 + 0.65 * np.exp(-((x - 1.1) / 0.7) ** 2) + 0.55 * np.exp(-((x - 3.6) / 0.9) ** 2)) * env(sec, 0.5, 0.9)
whump = (filt(noise(0.5, 114), 40, 320) + 0.4 * tone(62, 0.5)) * decay(0.5, 9)
save(f"{D}/wind.wav", pad(g, 5.6) + 1.5 * pad(delay(whump, 2.5), 5.6), 0.6)
# a small two-note chime
ch = pad((tone(784, 0.9) + 0.3 * tone(1568, 0.9)) * decay(0.9, 6), 1.4) + pad(delay((tone(1046, 1.0) + 0.3 * tone(2093, 1.0)) * decay(1.0, 5), 0.16), 1.4)
save(f"{D}/chime.wav", ch, 0.5)
print("stain sounds written")
