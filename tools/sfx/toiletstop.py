#!/usr/bin/env python3
"""Sounds for the "Toilet won't stop" landlord video -> public/sfx/toiletstop/. Run from the repo root.
Tension is water: a running bed in the bathroom that cuts the moment the valve closes, a phone ring and voicemail beep, a squeaking valve."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/toiletstop"
# house room tone: very low hum, slow wobble, a touch of air
e = t(46)
room = 0.5 * np.sin(2 * np.pi * 58 * e) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.2 * e)) + 0.25 * filt(noise(46, 2), 80, 500)
save(f"{D}/room.wav", room, 0.35)
# water running into a bowl and over the rim: filtered noise with a gurgle
def run(sec, seed):
    x = t(sec)
    n = filt(noise(sec, seed), 400, 6000) * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * x + 1.3 * np.sin(2 * np.pi * 1.1 * x)))
    g = 0.25 * filt(noise(sec, seed + 1), 120, 450) * (0.5 + 0.5 * np.sin(2 * np.pi * 3.2 * x))
    return (n + g)
for nm, sec, s in (("run_a", 7.6, 11), ("run_b", 3.6, 12), ("run_c", 3.6, 13)):
    save(f"{D}/{nm}.wav", run(sec, s), 0.55)
# phone buzz (message arrives), message pops
one = np.sign(tone(170, 0.14)) * 0.5 + tone(340, 0.14) * 0.3 + 0.25 * filt(noise(0.14, 3), 300, 2500)
one = one * np.hanning(len(one)) ** 0.5
save(f"{D}/buzz.wav", np.concatenate([one, np.zeros(int(SR * 0.08)), one]), 0.7)
save(f"{D}/pop.wav", decay(0.16, 28) * sweep(500, 1100, 0.16, 0.5), 0.6)
save(f"{D}/pop2.wav", decay(0.18, 24) * sweep(900, 520, 0.18, 0.5), 0.5)
# phone ringing out: two-tone ring, twice
r = (tone(440, 0.4) + tone(480, 0.4)) * np.hanning(len(t(0.4))) ** 0.3 * 0.4
save(f"{D}/ring.wav", np.concatenate([r, np.zeros(int(SR * 0.25)), r]), 0.55)
# voicemail beep
save(f"{D}/beep.wav", tone(1000, 0.35) * np.hanning(len(t(0.35))) ** 0.2, 0.5)
# rehook thump: water hitting the hardwood
th = decay(0.5, 9) * (sweep(110, 50, 0.5, 0.4) + 0.4 * filt(noise(0.5, 5), 100, 900))
save(f"{D}/thump.wav", th, 0.8)
# valve squeak while turning
sq = np.hanning(len(t(0.9))) * sweep(900, 1500, 0.9, 1.0) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * t(0.9)))
save(f"{D}/squeak.wav", sq, 0.35)
# the water stops: a last gulp and two drips
gp = decay(0.35, 14) * sweep(300, 120, 0.35, 0.5)
dr = decay(0.1, 50) * sweep(1800, 900, 0.1, 0.5)
save(f"{D}/gulp.wav", pad(gp, 1.2) + pad(delay(dr, 0.5), 1.2) * 0.5 + pad(delay(dr, 0.95), 1.2) * 0.35, 0.6)
# soft app chime
ch = decay(0.7, 6) * (tone(880, 0.7) + 0.5 * tone(1320, 0.7))
save(f"{D}/chime.wav", ch, 0.5)
# mop on tile: a slow swish back and forth
m = filt(noise(1.6, 21), 800, 5000) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.25 * t(1.6))) ** 2
save(f"{D}/swish.wav", m, 0.45)
print("ok")
