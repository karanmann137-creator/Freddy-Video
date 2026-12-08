#!/usr/bin/env python3
"""Paints the two storybook (warm coloured-pencil) rooms for the "Nobody came" video into public/art/nobodycame/:
the basement suite entry on a snowy evening and the landlord's kitchen at supper. Doors, people and props that
move are drawn in the video. Run from the repo root: python3 tools/art/paint_nobodycame.py [suite|kitchen]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vendor", "claude-drawing", "lib"))
from pencilbook import PencilStorybook

OUT = "public/art/nobodycame"; os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
FLOOR = 1440
IVORY = ("ivory", "cream", "sand")


def wall(p, openings, top, over):
    p.hatch(p.rect(0, 0, W, FLOOR), -60, top[0], (30, 70), (2.0, 2.8), 2.0, 0.74, 0.4, avoid=openings)
    p.hatch(p.rect(0, 0, W, FLOOR), 60, top[1], (30, 70), (2.0, 2.8), 1.0, 0.64, 0.35, avoid=openings)
    p.hatch(p.rect(0, 0, W, FLOOR), -40, over, (30, 60), (1.8, 2.4), 0.55, 0.5, 0.25, avoid=openings)


def floor(p, cols, line):
    p.form(p.rect(0, FLOOR, W, H), cols, 0, length=(40, 90))
    for k in range(1, 7):
        y = FLOOR + k * k * 12 + k * 34
        if y < H: p.line([(0, y), (W, y + 4)], line, 2.4, 0.7, 0.8, 0.4)


def frame_around(p, x0, y0, x1, y1, w=30):
    for r in ((x0 - w, y0 - w, x0, y1), (x1, y0 - w, x1 + w, y1), (x0 - w, y0 - w, x1 + w, y0)):
        p.form(p.rect(*r), IVORY + ("tan",), 90, edge="umber")


def suite(seed=17):
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.55, warmth=0.35)
    p.paper()
    door = (90, 520, 500, FLOOR); win = (640, 520, 1010, 780)
    openings = p.rect(*door) + p.rect(*win)
    wall(p, openings, ("peach", "tan"), "periwinkle")
    p.form(p.rect(0, 0, W, 210), ("sand", "tan", "sienna"), 0, length=(40, 80))       # low basement ceiling / duct
    p.form(p.rect(0, 210, W, 262), ("pebble", "stone", "warmgrey"), 0, edge="umber")
    # window well: blue night, curved corrugated steel, banked snow
    m = p.rect(*win)
    p.hatch(m, 0, ("indigo", "ultramarine"), (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=m)
    for y in range(600, 760, 34):
        p.line([(640, y), (825, y + 26), (1010, y)], "slate", 7, 0.7, 0.8, 0.4, clip=m)
    p.hatch(p.poly([(640, 700), (740, 672), (860, 712), (1010, 668), (1010, 780), (640, 780)]), 10, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.6, 0.92, 0.75, clip=m)
    p.dots(m * 0.9, ("white", "cream"), n=60, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
    x0, y0, x1, y1 = win
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 9, 0.9, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 6, 0.85, 0.85, 0.5, smooth=False)
    p.form(p.rect(x0 - 26, y1 + 2, x1 + 26, y1 + 32), IVORY, 0, edge="umber")
    frame_around(p, *door)
    # outside, seen when the door opens: stairwell, snow, night
    d = p.rect(*door)
    p.hatch(d, 0, ("indigo", "ultramarine", "slate"), (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=d)
    for i in range(6):
        y = 1440 - i * 92
        p.form(p.rect(90 + i * 26, y - 92, 500, y - 66), ("white", "powder", "periwinkle"), 0)
        p.form(p.rect(90 + i * 26, y - 66, 500, y), ("pebble", "stone", "slate"), 90)
    p.dots(d * 0.9, ("white", "cream"), n=110, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
    # amber wall lamp and its light
    p.glow(900, 950, 330, strength=0.75, density=0.8, halo=0.3, clip=1 - openings)
    p.form(p.poly([(852, 900), (948, 900), (976, 984), (824, 984)]), ("lemon", "butter", "amber"), 90, edge="umber")
    p.form(p.rect(886, 984, 914, 1016), ("ochre", "sienna", "brown"), 90)
    # coat hooks
    p.form(p.rect(590, 880, 790, 912), ("tan", "sienna", "brown"), 0, edge="umber")
    p.form(p.poly([(612, 920), (668, 918), (690, 1120), (596, 1124)]), ("brick", "terracotta", "sienna"), 90, edge="umber")   # a hung coat
    for hx in (720, 765):
        p.form(p.ellipse(hx, 930, 9, 18), ("pebble", "stone", "warmgrey"), 90)
    p.form(p.rect(0, FLOOR - 34, 60, FLOOR), IVORY, 0, edge="umber")
    p.form(p.rect(530, FLOOR - 34, W, FLOOR), IVORY, 0, edge="umber")
    floor(p, ("tan", "sienna", "brown", "umber"), "umber")
    p.form(p.poly([(110, 1462), (490, 1462), (530, 1600), (70, 1600)]), ("sage", "olive", "forest"), 0, edge="umber")   # mat
    p.glow(840, FLOOR + 90, 380, strength=0.45, density=0.5, halo=0.15, squash=0.4)
    p.save(f"{OUT}/suite.jpg", quality=90); print("suite done")


def kitchen(seed=23):
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.55, warmth=0.55)
    p.paper()
    door = (790, 520, 1040, FLOOR); win = (80, 540, 420, 900)
    openings = p.rect(*door) + p.rect(*win)
    wall(p, openings, ("butter", "peach"), "sage")
    m = p.rect(*win)
    p.hatch(m, 0, ("indigo", "ultramarine"), (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=m)
    p.hatch(p.rect(80, 820, 420, 900), 0, ("white", "powder"), (18, 40), (2.0, 2.6), 2.4, 0.9, 0.75, clip=m)
    p.window(130, 760, 180, 820, glow=0.6)
    p.dots(m * 0.9, ("white", "cream"), n=80, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
    x0, y0, x1, y1 = win
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 8, 0.9, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 5, 0.85, 0.85, 0.5, smooth=False)
    p.form(p.rect(x0 - 26, y1 + 2, x1 + 26, y1 + 32), IVORY, 0, edge="umber")
    for x in (50, 420):   # curtains
        p.form(p.poly([(x - 20, 520), (x + 45, 520), (x + 20, 760), (x + 52, 940), (x - 28, 940)]), ("peach", "terracotta", "brick"), 90, edge="umber")
    # shelf with jars, and a framed picture
    for i, c in enumerate((("sage", "olive"), ("peach", "terracotta"), ("powder", "slate"))):
        p.form(p.rect(490 + i * 74, 650, 546 + i * 74, 740), ("cream",) + c, 90, edge="umber")
    p.form(p.rect(465, 740, 735, 766), ("tan", "sienna", "brown"), 0, edge="umber")
    # lower cupboards behind the table
    p.form(p.rect(0, 1130, 760, 1170), IVORY + ("tan",), 0, edge="umber")
    p.form(p.rect(0, 1170, 760, FLOOR), ("sage", "olive", "forest"), 90)
    for x in (30, 280, 530):
        p.line([(x, 1205), (x + 200, 1205), (x + 200, 1405), (x, 1405), (x, 1205)], "pine", 3, 0.7, 0.8, 0.4, smooth=False)
    frame_around(p, *door)
    d = p.rect(*door)
    p.hatch(d, 0, ("indigo", "ultramarine", "slate"), (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=d)
    p.hatch(p.rect(790, 1200, 1040, FLOOR), 0, ("white", "powder"), (18, 40), (2.0, 2.6), 2.4, 0.9, 0.75, clip=d)
    p.dots(d * 0.9, ("white", "cream"), n=90, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
    # hanging lamp
    p.line([(570, 0), (570, 360)], "umber", 5, 0.85)
    p.glow(570, 520, 420, strength=0.7, density=0.7, halo=0.3, clip=1 - openings)
    p.form(p.poly([(515, 360), (625, 360), (690, 450), (450, 450)]), ("amber", "ochre", "sienna"), 90, edge="umber")
    floor(p, ("sand", "tan", "ochre", "sienna"), "brown")
    p.glow(450, FLOOR + 130, 460, strength=0.4, density=0.45, halo=0.15, squash=0.4)
    p.save(f"{OUT}/kitchen.jpg", quality=90); print("kitchen done")


which = sys.argv[1] if len(sys.argv) > 1 else "all"
if which in ("all", "suite"): suite()
if which in ("all", "kitchen"): kitchen()
