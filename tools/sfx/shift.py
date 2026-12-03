#!/usr/bin/env python3
"""Sounds for the "9:40 p.m. Unpaid shift" video -> public/sfx/shift/. Run from the repo root: python3 tools/sfx/shift.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/shift"
# the bed: a parked van on a winter night. Muffled wind outside, and the slow tick of a cooling engine
L = 50.0
wind = filt(noise(L, 41), 70, 420) * (0.65 + 0.35 * np.sin(2 * np.pi * t(L) / 11.0) * np.sin(2 * np.pi * t(L) / 4.7))
wind /= np.abs(wind).max()
ticks = np.zeros(int(SR * L))
r = rng(42); at = 0.7; gap = 0.8
while at < L - 0.2:
    k = decay(0.05, 110) * (tone(2100 + r.uniform(-300, 300), 0.05) * 0.5 + filt(noise(0.05, int(at * 100)), 1500, 6000))
    s = int(SR * at); ticks[s:s + len(k)] += k * r.uniform(0.12, 0.25)
    gap = min(2.8, gap * 1.07); at += gap * r.uniform(0.8, 1.2)
fade = np.minimum(1, np.minimum(t(L) / 0.6, (L - t(L)) / 1.5))
save(f"{D}/bed.wav", (wind + ticks) * fade, 0.55)
# a thumb on the call button: a glove tap, then one soft dial tone
tap = decay(0.07, 70) * filt(noise(0.07, 43), 200, 1800)
beep = (tone(440, 0.2) + tone(480, 0.2)) * np.hanning(len(t(0.2))) ** 0.3
save(f"{D}/dial.wav", pad(tap, 0.45) + pad(delay(beep * 0.45, 0.12), 0.45), 0.55)
# straight to voicemail: one flat beep
save(f"{D}/voicemail.wav", tone(1000, 0.28) * np.minimum(1, np.minimum(t(0.28) / 0.01, (0.28 - t(0.28)) / 0.03)), 0.35)
# the stubby pencil snapping
crack = decay(0.09, 75) * filt(noise(0.09, 44), 900, 7000)
body = decay(0.09, 45) * sweep(700, 300, 0.09, 0.5)
bit = decay(0.05, 90) * filt(noise(0.05, 45), 2000, 6000)
save(f"{D}/snap.wav", pad(crack + body * 0.6, 0.45) + pad(delay(bit * 0.3, 0.22), 0.45), 0.8)
# the porch light: a switch clack and a dead low thud
clack = decay(0.05, 100) * filt(noise(0.05, 46), 800, 4500)
thud = decay(0.5, 11) * sweep(110, 55, 0.5, 0.5)
save(f"{D}/porch.wav", pad(clack, 0.6) + pad(delay(thud * 0.8, 0.04), 0.6), 0.75)
# the turn: a warm chord swelling open as the orange spreads
S = 2.2
chord = sum(tone(f, S) * a for f, a in ((196.0, 1.0), (246.9, 0.7), (293.7, 0.7), (392.0, 0.45), (587.3, 0.2)))
env = np.minimum(1, (t(S) / 0.9) ** 2) * np.exp(-np.maximum(0, t(S) - 0.9) * 2.4)
save(f"{D}/turn.wav", chord * env + 0.35 * filt(noise(S, 47), 1500, 5000) * env ** 3, 0.5)
# the question: two soft notes
def bell(f, sec=1.0): return sum(a * tone(f * m, sec) * decay(sec, d) for m, a, d in ((1, 1, 4), (2.76, 0.18, 9)))
save(f"{D}/chime.wav", pad(bell(440.0), 1.5) + pad(delay(bell(659.3), 0.2), 1.5), 0.5)
print("shift sounds written")
