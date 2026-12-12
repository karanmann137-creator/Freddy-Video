"""Sounds for the hallway-hole video, made in code."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from sfxlib import *
OUT = "public/sfx/wallhole"
# room tone: a quiet house with winter wind outside (longer than the video)
n = filt(noise(52, 3), hi=260) + 0.25 * filt(noise(52, 4), 300, 800) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t(52)))
save(f"{OUT}/room.wav", n, 0.5)
# drywall crumbling
x = np.zeros(int(SR * 1.2)); r = rng(5)
for i in range(38):
    s = int(r.uniform(0, 0.95) * SR); b = filt(noise(0.05, i), 900, 4500) * decay(0.05, 70) * r.uniform(0.2, 1)
    x[s:s + len(b)] += b
save(f"{OUT}/crumble.wav", x, 0.7)
# phone buzz, twice
b = np.sign(tone(165, 0.28)) * np.minimum(1, t(0.28) * 40)
save(f"{OUT}/buzz.wav", filt(pad(b, 0.75) + pad(delay(b, 0.4), 0.75), hi=900), 0.6)
# front door: latch click, then a creak
click = filt(noise(0.05, 8), 1500, 5000) * decay(0.05, 90)
creak = filt(np.sign(sweep(180, 320, 0.6)) * (0.5 + 0.5 * np.sign(sweep(24, 38, 0.6))), 400, 2200) * np.sin(np.pi * t(0.6) / 0.6)
save(f"{OUT}/door.wav", pad(click, 0.85) + 0.35 * pad(delay(creak, 0.12), 0.85), 0.7)
# door shutting
save(f"{OUT}/shut.wav", sweep(140, 55, 0.4) * decay(0.4, 12) + 0.6 * filt(noise(0.4, 9), hi=900) * decay(0.4, 25), 0.85)
# the price lands: low falling note and a thud
p = sweep(392, 185, 0.9, 0.6) * decay(0.9, 3) + 0.35 * sweep(196, 92, 0.9, 0.6) * decay(0.9, 2.5) + pad(sweep(110, 45, 0.3) * decay(0.3, 14), 0.9)
save(f"{OUT}/price.wav", p, 0.85)
# camera shutter
c = filt(noise(0.03, 11), 2000, 8000) * decay(0.03, 120)
save(f"{OUT}/shutter.wav", pad(c, 0.2) + pad(delay(c, 0.09), 0.2), 0.6)
