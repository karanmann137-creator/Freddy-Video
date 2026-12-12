#!/usr/bin/env python3
"""Storybook (coloured-pencil) rental front hallway for V-2026-12-12-c1, in two lights: bright morning and lamp-lit
evening. Door leaf, hole, calendar and people are drawn in the video. Run from the repo root."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vendor", "claude-drawing", "lib"))
from pencilbook import PencilStorybook

OUT = "public/art/wallhole"; os.makedirs(OUT, exist_ok=True)
W, H, FLOOR = 1080, 1920, 1440
IVORY = ("ivory", "cream", "sand")

def hall(name, night, seed=31):
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.6 if night else 0.3, warmth=0.55 if night else 0.2)
    p.paper()
    door = (60, 620, 420, FLOOR); win = (470, 560, 720, 800)
    openings = p.rect(*door) + p.rect(*win)
    cols = ("peach", "tan") if night else ("cream", "butter")
    for ang, c, pr, op in ((-60, cols[0], 0.74, 0.4), (60, cols[1], 0.64, 0.35), (-40, "periwinkle" if night else "powder", 0.45, 0.2)):
        p.hatch(p.rect(0, 0, W, FLOOR), ang, c, (30, 70), (2.0, 2.8), 1.6, pr, op, avoid=openings)
    p.form(p.rect(0, 0, W, 150), IVORY + ("tan",), 0, length=(40, 80), edge="umber")   # ceiling
    m = p.rect(*win)
    sky = ("indigo", "ultramarine") if night else ("powder", "periwinkle")
    p.hatch(m, 0, sky, (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=m)
    p.hatch(p.poly([(470, 735), (560, 705), (640, 735), (720, 712), (720, 800), (470, 800)]), 10, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.6, 0.92, 0.75, clip=m)
    p.dots(m * 0.9, ("white", "cream"), n=70, size=(3.0, 6.0), pressure=0.9, opacity=0.95)
    x0, y0, x1, y1 = win
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 10, 0.9, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 6, 0.85, 0.85, 0.5, smooth=False)
    p.form(p.rect(x0 - 26, y1 + 2, x1 + 26, y1 + 30), IVORY, 0, edge="umber")
    for r in ((30, 590, 60, FLOOR), (420, 590, 450, FLOOR), (30, 590, 450, 620)):
        p.form(p.rect(*r), IVORY + ("tan",), 90, edge="umber")
    d = p.rect(*door)   # outside, seen when the door opens
    p.hatch(d, 0, sky, (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=d)
    p.hatch(p.rect(60, 1220, 420, FLOOR), 0, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.6, 0.92, 0.75, clip=d)
    p.form(p.poly([(250, 1230), (330, 960), (410, 1230)]), ("sage", "forest", "pine"), 80)
    p.dots(d * 0.9, ("white", "cream"), n=110, size=(3.0, 6.0), pressure=0.9, opacity=0.95)
    p.form(p.rect(450, FLOOR - 36, W, FLOOR), IVORY, 0, edge="umber")
    p.form(p.rect(0, FLOOR, W, H), ("tan", "sienna", "brown", "umber"), 0, length=(40, 90))
    for k in range(1, 7):
        y = FLOOR + k * k * 12 + k * 34
        if y < H: p.line([(0, y), (W, y + 4)], "umber", 2.4, 0.7, 0.8, 0.4)
    p.form(p.poly([(90, 1462), (420, 1462), (460, 1590), (40, 1590)]), ("brick", "terracotta", "sienna"), 0, edge="umber")   # mat
    if night:
        p.glow(930, 470, 420, strength=0.8, density=0.8, halo=0.3, clip=1 - openings)
    else:
        p.glow(595, 680, 380, strength=0.45, density=0.5, halo=0.2, clip=1 - openings)
        p.glow(700, FLOOR + 130, 400, strength=0.35, density=0.4, halo=0.1, squash=0.4)
    # wall sconce
    p.form(p.poly([(892, 430), (968, 430), (990, 500), (870, 500)]), ("lemon", "butter", "amber"), 90, edge="umber")
    p.save(f"{OUT}/{name}.jpg", quality=90); print(name, "done")

hall("day", False); hall("eve", True)
