"""Sounds for the cupboard-door video, made in code."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from sfxlib import *
OUT = "public/sfx/cupboard"
# room tone: a quiet kitchen, a fridge hum and a little wind (longer than the video)
n = filt(noise(70, 3), hi=240) + 0.5 * filt(tone(100, 70) + 0.5 * tone(200, 70), hi=400) * 0.15 + 0.2 * filt(noise(70, 4), 300, 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.09 * t(70)))
save(f"{OUT}/room.wav", n, 0.5)
# cupboard door gives way: a wooden crack, then a swinging clatter
x = np.zeros(int(SR * 1.0)); r = rng(7)
crack = filt(noise(0.06, 2), 700, 4000) * decay(0.06, 60)
x[:len(crack)] += crack
for k, (s, a) in enumerate(((0.12, 1.0), (0.3, 0.6), (0.44, 0.4), (0.55, 0.25))):
    b = filt(noise(0.05, 10 + k), 300, 2200) * decay(0.05, 70) * a + 0.5 * a * sweep(220, 110, 0.05) * decay(0.05, 60)
    i = int(s * SR); x[i:i + len(b)] += b
save(f"{OUT}/clatter.wav", x, 0.85)
# a phone ringing out: two double rings
ring = (tone(440, 0.4) + tone(480, 0.4)) * np.minimum(1, t(0.4) * 60) * np.minimum(1, (0.4 - t(0.4)) * 60)
double = pad(ring, 1.0) + pad(delay(ring, 0.5), 1.0)
save(f"{OUT}/ring.wav", filt(double, hi=2200), 0.5)
# a message buzz
b = np.sign(tone(165, 0.28)) * np.minimum(1, t(0.28) * 40)
save(f"{OUT}/buzz.wav", filt(pad(b, 0.75) + pad(delay(b, 0.4), 0.75), hi=900), 0.6)
# tape being pulled off a roll
tp = filt(noise(0.5, 5), 1500, 6000) * (0.6 + 0.4 * np.sign(sweep(40, 60, 0.5))) * np.minimum(1, t(0.5) * 20) * np.minimum(1, (0.5 - t(0.5)) * 10)
save(f"{OUT}/tape.wav", tp, 0.6)
# a gentle ding when she picks one
d = (tone(880, 0.9) + 0.4 * tone(1320, 0.9)) * decay(0.9, 5)
save(f"{OUT}/ding.wav", d, 0.55)
# the Thursday swish: calendar flips
w = filt(noise(0.3, 6), 800, 4000) * np.sin(np.pi * t(0.3) / 0.3)
save(f"{OUT}/flip.wav", w, 0.5)
