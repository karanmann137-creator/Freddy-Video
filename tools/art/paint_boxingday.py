#!/usr/bin/env python3
"""Storybook (coloured-pencil) pictures for V-2026-12-26-c1 "Boxing Day, no hot water" into public/art/boxingday/:
kitchen-cold / kitchen-warm (one townhouse kitchen, pale snowy morning, then warm) and room (a plain interior used for the
landlord's table, the bathroom and the truck cab). Everything that moves is drawn in the video. Run from the repo root:
python3 tools/art/paint_boxingday.py [kitchen-cold|kitchen-warm|room]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vendor", "claude-drawing", "lib"))
from pencilbook import PencilStorybook

OUT = "public/art/boxingday"; os.makedirs(OUT, exist_ok=True)
W, H, FLOOR = 1080, 1920, 1450
IV = ("ivory", "cream", "sand")
WIN = (350, 520, 650, 900)

def window(p, warm, openings_m):
    m = p.rect(*WIN)
    sky = ("powder", "periwinkle") if not warm else ("butter", "cream")
    p.hatch(m, 0, sky, (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=m)
    p.hatch(p.poly([(350, 780), (450, 750), (550, 785), (650, 755), (650, 900), (350, 900)]), 10, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.6, 0.92, 0.75, clip=m)
    p.dots(m * 0.9, ("white", "cream"), n=60, size=(3.0, 6.0), pressure=0.9, opacity=0.95)
    x0, y0, x1, y1 = WIN
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 10, 0.9, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 6, 0.85, 0.85, 0.5, smooth=False)

def kitchen(name, warm, seed=41):
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.35 if warm else 0.5, warmth=0.55 if warm else 0.05)
    p.paper()
    win = p.rect(*WIN)
    wall = ("butter", "peach", "cream") if warm else ("powder", "cream", "periwinkle")
    for ang, c, pr, op in ((-60, wall[0], 0.74, 0.4), (60, wall[1], 0.62, 0.34), (-40, wall[2], 0.45, 0.22)):
        p.hatch(p.rect(0, 0, W, FLOOR), ang, c, (30, 70), (2.0, 2.8), 1.6, pr, op, avoid=win)
    p.form(p.rect(0, 0, W, 90), IV + ("tan",), 0, length=(40, 80), edge="umber")
    window(p, warm, win)
    # fridge
    p.form(p.rect(40, 470, 300, FLOOR), ("white", "powder", "cream") if not warm else ("cream", "ivory", "butter"), 90, edge="umber")
    p.line([(40, 920), (300, 920)], "umber", 5, 0.8, 0.8, 0.4, smooth=False)
    p.form(p.rect(262, 560, 280, 860), ("slate", "umber", "umber"), 90)
    p.form(p.rect(262, 960, 280, 1200), ("slate", "umber", "umber"), 90)
    # upper cabinets (right) and lower cabinets + counter
    p.form(p.rect(700, 560, 1050, 840), ("tan", "sienna", "brown") if warm else ("slate", "periwinkle", "tan"), 90, edge="umber")
    p.line([(875, 560), (875, 840)], "umber", 5, 0.8, 0.8, 0.4, smooth=False)
    p.form(p.rect(300, 1020, 1080, FLOOR - 30), ("tan", "sienna", "brown") if warm else ("slate", "periwinkle", "tan"), 90, edge="umber")
    for x in (300, 560, 820):
        p.line([(x, 1040), (x + 250, 1040), (x + 250, FLOOR - 50), (x, FLOOR - 50), (x, 1040)], "umber", 3, 0.7, 0.8, 0.4, smooth=False)
    p.form(p.rect(300, 990, 1080, 1030), ("ivory", "cream", "tan"), 0, edge="umber")   # counter top
    p.form(p.rect(0, 1420, 300, FLOOR), ("slate", "umber", "umber"), 0)   # fridge shadow base
    p.form(p.rect(0, FLOOR, W, H), ("tan", "sienna", "brown", "umber") if warm else ("slate", "tan", "umber"), 0, length=(40, 90))
    for k in range(1, 7):
        y = FLOOR + k * k * 12 + k * 34
        if y < H: p.line([(0, y), (W, y + 4)], "umber", 2.4, 0.7, 0.8, 0.4)
    if warm:
        p.glow(500, 760, 420, strength=0.6, density=0.6, halo=0.25, clip=1 - win)
        p.glow(700, FLOOR + 150, 400, strength=0.35, density=0.4, halo=0.1, squash=0.4)
    p.save(f"{OUT}/{name}.jpg", quality=90); print(name, "done")

def room(seed=52):
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.4, warmth=0.3)
    p.paper()
    win = p.rect(700, 480, 1000, 860)
    for ang, c, pr, op in ((-60, "peach", 0.7, 0.38), (60, "cream", 0.62, 0.34), (-40, "butter", 0.45, 0.2)):
        p.hatch(p.rect(0, 0, W, 1400), ang, c, (30, 70), (2.0, 2.8), 1.6, pr, op, avoid=win)
    p.form(p.rect(0, 0, W, 90), IV + ("tan",), 0, length=(40, 80), edge="umber")
    p.hatch(win, 0, ("powder", "periwinkle"), (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=win)
    p.dots(win * 0.9, ("white", "cream"), n=50, size=(3.0, 6.0), pressure=0.9, opacity=0.95)
    p.line([(700, 480), (1000, 480), (1000, 860), (700, 860), (700, 480)], "umber", 10, 0.9, 0.9, 0.5, smooth=False)
    p.line([(850, 480), (850, 860)], "umber", 6, 0.85, 0.85, 0.5, smooth=False)
    p.form(p.rect(0, 1000, W, 1030), IV, 0, edge="umber")
    p.form(p.rect(0, 1400, W, H), ("tan", "sienna", "brown"), 0, length=(40, 90))
    for k in range(1, 7):
        y = 1400 + k * k * 12 + k * 34
        if y < H: p.line([(0, y), (W, y + 4)], "umber", 2.4, 0.7, 0.8, 0.4)
    p.glow(850, 660, 380, strength=0.4, density=0.5, halo=0.2, clip=1 - win)
    p.save(f"{OUT}/room.jpg", quality=90); print("room done")

which = sys.argv[1:] or ["kitchen-cold", "kitchen-warm", "room"]
if "kitchen-cold" in which: kitchen("kitchen-cold", False)
if "kitchen-warm" in which: kitchen("kitchen-warm", True)
if "room" in which: room()
