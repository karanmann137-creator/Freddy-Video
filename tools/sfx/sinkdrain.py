#!/usr/bin/env python3
"""Sounds for the "Slow sink" landlord video -> public/sfx/sinkdrain/. Run from the repo root.
Night kitchen room tone, phone ring and voicemail beep, a rubber plunger, a drain swirl, a washer hum with sink gurgles, a pen tick, an app chime."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/sinkdrain"
e = t(56)
room = 0.5 * np.sin(2 * np.pi * 55 * e) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.17 * e)) + 0.2 * np.sin(2 * np.pi * 110 * e) * 0.3 + 0.2 * filt(noise(56, 2), 80, 450)
save(f"{D}/room.wav", room, 0.35)
one = np.sign(tone(170, 0.14)) * 0.5 + tone(340, 0.14) * 0.3 + 0.25 * filt(noise(0.14, 3), 300, 2500)
one = one * np.hanning(len(one)) ** 0.5
save(f"{D}/buzz.wav", np.concatenate([one, np.zeros(int(SR * 0.08)), one]), 0.7)
save(f"{D}/pop.wav", decay(0.16, 28) * sweep(500, 1100, 0.16, 0.5), 0.6)
r = (tone(440, 0.4) + tone(480, 0.4)) * np.hanning(len(t(0.4))) ** 0.3 * 0.4
save(f"{D}/ring.wav", np.concatenate([r, np.zeros(int(SR * 0.25)), r]), 0.55)
save(f"{D}/beep.wav", tone(1000, 0.35) * np.hanning(len(t(0.35))) ** 0.2, 0.5)
# rubber plunger: a push (thump) then a wet suck on the pull, three times
def plunge():
    push = decay(0.22, 16) * (sweep(160, 70, 0.22, 0.5) + 0.3 * filt(noise(0.22, 5), 100, 700))
    pull = decay(0.28, 11) * sweep(220, 520, 0.28, 0.6) * 0.5 + decay(0.28, 9) * filt(noise(0.28, 6), 300, 1800) * 0.25
    return np.concatenate([push, np.zeros(int(SR * 0.1)), pull, np.zeros(int(SR * 0.12))])
p = plunge()
save(f"{D}/plunge.wav", np.concatenate([p, p * 0.9, p * 0.8]), 0.7)
# water swirling down a drain: noise whose pitch sweeps down with a slurp at the end
x = t(2.4)
sw = filt(noise(2.4, 8), 200, 1800) * (0.6 + 0.4 * np.sin(2 * np.pi * (5 + 6 * x / 2.4) * x)) * np.exp(-x / 1.6)
sl = pad(decay(0.5, 9) * sweep(500, 140, 0.5, 0.6), 2.4)
save(f"{D}/swirl.wav", sw + 0.7 * delay(sl[: int(SR * 1.9)], 0.5)[: len(sw)], 0.55)
# washer: a steady hum with a pump rattle, 26 s so one file covers the whole run
w = t(26)
hum = 0.4 * np.sin(2 * np.pi * 92 * w) * (0.8 + 0.2 * np.sin(2 * np.pi * 1.3 * w)) + 0.2 * np.sin(2 * np.pi * 184 * w) + 0.35 * filt(noise(26, 9), 120, 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * w))
save(f"{D}/washer.wav", hum, 0.5)
# sink gurgle: bubbly low burble
g = t(1.8)
gur = filt(noise(1.8, 10), 100, 600) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * g + 2 * np.sin(2 * np.pi * 1.7 * g))) ** 2 * np.hanning(len(g)) ** 0.6
gur += 0.4 * decay(1.8, 3) * np.sin(2 * np.pi * (180 + 120 * np.sin(2 * np.pi * 2.3 * g)) * g) * 0.5
save(f"{D}/gurgle.wav", gur, 0.6)
# pen set down on paper
save(f"{D}/tick.wav", decay(0.12, 40) * (sweep(1400, 900, 0.12, 0.5) + 0.4 * filt(noise(0.12, 4), 800, 4000)), 0.5)
ch = decay(0.7, 6) * (tone(880, 0.7) + 0.5 * tone(1320, 0.7))
save(f"{D}/chime.wav", ch, 0.5)
print("ok")
