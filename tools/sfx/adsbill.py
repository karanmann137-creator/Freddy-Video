#!/usr/bin/env python3
"""Sounds for "Calls aren't jobs" (ad bill, empty January) -> public/sfx/adsbill/. Run from the repo root.
Code-made: the recorded sound library was not reachable on the run that built this video."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import numpy as np
from sfxlib import *

D = "public/sfx/adsbill"
# cold garage at dusk: low room hum with a faint draught
S = 52.0; x = t(S)
bed = 0.5 * filt(noise(S, 21), None, 160) + 0.35 * np.sin(2 * np.pi * 100 * x) * 0.2 + 0.4 * filt(noise(S, 22), 300, 700) * (0.5 + 0.3 * np.sin(2 * np.pi * x / 6.3))
bed[:SR] *= np.linspace(0, 1, SR); bed[-3 * SR:] *= np.linspace(1, 0, 3 * SR)
save(f"{D}/garage.wav", bed, 0.5)
# page flipped over: paper rustle then a soft flap
fl = filt(noise(0.45, 23), 1500, 7000) * np.sin(np.pi * t(0.45) / 0.45) ** 2 * 0.7
fl += pad(decay(0.12, 30) * filt(noise(0.12, 24), 400, 2500), 0.45) * 0.6
save(f"{D}/page.wav", fl, 0.6)
# one phone buzz on a wooden bench
b = np.sign(np.sin(2 * np.pi * 150 * t(0.3))) * 0.5 + 0.3 * filt(noise(0.3, 25), 600, 2400)
b = filt(b, None, 1600) * np.minimum(1, np.minimum(t(0.3) * 50, (0.3 - t(0.3)) * 50))
save(f"{D}/buzz.wav", b, 0.7)
# tap on a screen
save(f"{D}/tap.wav", decay(0.06, 70) * (tone(900, 0.06) + 0.4 * filt(noise(0.06, 26), 1500, 5000)), 0.6)
# pen tick on the sticky note
save(f"{D}/pen.wav", decay(0.05, 100) * filt(noise(0.05, 27), 2500, 7000) + 0.3 * decay(0.05, 80) * tone(1800, 0.05), 0.5)
# message lands (soft double blip)
bl = lambda f: decay(0.18, 16) * tone(f, 0.18)
save(f"{D}/blip.wav", pad(bl(700), 0.4) + pad(delay(bl(520), 0.12), 0.4), 0.5)
# silence-then-drop for 'nobody does': one low soft thud
save(f"{D}/drop.wav", decay(0.5, 9) * sweep(140, 50, 0.5, 0.6) + 0.3 * decay(0.5, 14) * filt(noise(0.5, 28), 80, 400), 0.8)
# warm chime when the app opens
note = lambda f: decay(1.2, 4) * (tone(f, 1.2) + 0.3 * tone(f * 2, 1.2) + 0.1 * tone(f * 3, 1.2))
save(f"{D}/chime.wav", pad(note(523), 1.6) + pad(delay(note(784), 0.16), 1.6), 0.5)
# note pressed on the page
save(f"{D}/stick.wav", decay(0.12, 40) * filt(noise(0.12, 29), 300, 1800) + 0.3 * decay(0.12, 25) * tone(220, 0.12), 0.6)
