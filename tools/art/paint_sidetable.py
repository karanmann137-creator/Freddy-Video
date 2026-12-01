#!/usr/bin/env python3
"""Paints the two storybook (warm coloured-pencil) pictures for the "That's not a side table" video into
public/art/sidetable/: the same front hallway in July sun and in December snow.
Everything that moves (the box, the people, mail, mitts, cloth, plant, door leaf) is drawn in the video.
Run from the repo root: python3 tools/art/paint_sidetable.py [summer|winter]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vendor", "claude-drawing", "lib"))
from pencilbook import PencilStorybook

OUT = "public/art/sidetable"; os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
FLOOR = 1400          # where wall meets floor
DOOR = (60, 430, 360, FLOOR)       # front door opening
WIN = (720, 330, 1030, 760)        # window


def hallway(season, seed=11):
    s = season == "summer"
    p = PencilStorybook(W, H, seed=seed, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.5, warmth=0.6 if s else 0.35)
    p.paper()
    door_m = p.rect(*DOOR); win_m = p.rect(*WIN)
    openings = door_m + win_m
    # wall
    wall = ("cream", "butter", "sand") if s else ("cream", "peach", "tan")
    p.hatch(p.rect(0, 0, W, FLOOR), -60, wall[0], (30, 70), (2.0, 2.8), 1.8, 0.7, 0.4, avoid=openings)
    p.hatch(p.rect(0, 0, W, FLOOR), 60, wall[1], (30, 70), (2.0, 2.8), 0.9, 0.62, 0.35, avoid=openings)
    # wainscot: lower wall a soft sage panel with a chair rail, so the wall has depth
    p.hatch(p.rect(0, 1010, W, FLOOR), 90, ("sage", "lichen") if s else ("sage", "slate"), (26, 60), (2.0, 2.8), 1.6, 0.72, 0.4, avoid=openings)
    p.form(p.rect(0, 996, W, 1018), ("ivory", "cream", "sand"), 0, edge="umber", avoid=door_m)
    for x in (430, 650, 870):
        p.line([(x, 1050), (x + 170, 1050), (x + 170, 1330), (x, 1330), (x, 1050)], "olive" if s else "slate", 2.2, 0.6, 0.7, 0.4, smooth=False)
    p.form(p.rect(0, 0, W, 36), ("ivory", "cream", "sand"), 0, edge="umber")
    if not s:   # cooler evening wall, warm lamp light in the middle
        p.hatch(p.rect(0, 0, W, FLOOR), -40, "periwinkle", (30, 60), (1.8, 2.4), 0.5, 0.5, 0.25, avoid=openings)
        p.glow(560, 700, 520, strength=0.45, density=0.5, halo=0.2, clip=1 - openings)
    # outside through the door and window
    for (x0, y0, x1, y1), ground in ((DOOR, 0.66), (WIN, 0.78)):
        m = p.rect(x0, y0, x1, y1)
        gy = y0 + (y1 - y0) * ground
        sky = p.rect(x0, y0, x1, gy)
        grd = p.rect(x0, gy, x1, y1)
        if s:
            p.hatch(sky, 0, ("sky_pale", "sky"), (20, 46), (2.0, 2.6), 2.0, 0.78, 0.45, clip=m)
            p.hatch(grd, -20, ("meadow", "grass", "leaf"), (14, 30), (1.8, 2.4), 2.0, 0.8, 0.45, clip=m)
            p.hatch(p.rect(x0, gy - 60, x1, gy + 10), 0, ("sage", "olive"), (14, 30), (1.8, 2.4), 1.2, 0.7, 0.4, clip=m)
        else:
            p.hatch(sky, 0, ("indigo", "ultramarine", "slate"), (20, 46), (2.0, 2.6), 2.4, 0.86, 0.5, clip=m)
            p.hatch(grd, 0, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.2, 0.8, 0.7, clip=m)
            p.hatch(p.rect(x0, gy - 70, x1, gy + 4), 0, ("pine", "forest"), (12, 26), (1.8, 2.4), 1.1, 0.75, 0.45, clip=m)
    # across the street through the door: a neighbour's house; through the window: a tree
    hx0, hy0 = 120, 700
    hm = p.rect(hx0, hy0, hx0 + 210, 915)
    p.form(hm, ("sand", "tan", "sienna") if s else ("peach", "terracotta", "brick"), 90, avoid=None)
    p.hatch(p.poly([(hx0 - 20, hy0), (hx0 + 105, hy0 - 90), (hx0 + 230, hy0)]), 30, ("terracotta", "brick") if s else ("white", "powder"), (14, 28), (1.8, 2.4), 2.2, 0.85, 0.6)
    if s: p.form(p.rect(hx0 + 30, hy0 + 40, hx0 + 90, hy0 + 100), ("sky_pale", "powder", "slate"), 0)
    else: p.window(hx0 + 30, hy0 + 40, hx0 + 90, hy0 + 100, glow=0.6)
    p.form(p.rect(hx0 + 130, hy0 + 90, hx0 + 175, 915), ("umber", "brown", "sepia"), 90)
    if s:
        p.tree(810, 690, 260, 85, colours=("lemon", "yellowgreen", "leaf", "forest"), clumps=6)
    else:
        p.form(p.tube([(800, 690), (805, 560), (790, 470)], 14, 5), ("tan", "brown", "umber"), 90)
        p.line([(800, 560), (850, 500)], "umber", 4, 0.8); p.line([(795, 520), (750, 470)], "umber", 4, 0.8)
    if s:
        p.glow(950, 420, 90, strength=0.9, density=1.0, halo=0.5, clip=win_m)       # sun in the window
        p.glow(300, 520, 140, strength=0.6, density=0.8, halo=0.4, clip=door_m)
    else:
        p.dots(win_m * 0.9, ("white", "cream"), n=70, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
        p.dots(door_m * 0.9, ("white", "cream"), n=110, size=(2.5, 5.0), pressure=0.9, opacity=0.9)
        p.hatch(p.rect(WIN[0] - 18, WIN[3] - 2, WIN[2] + 18, WIN[3] + 18), 0, "white", (20, 40), (2.0, 2.6), 2.2, 0.9, 0.8)
    # window frame and muntins
    x0, y0, x1, y1 = WIN
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 7, 0.85, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 5, 0.8, 0.85, 0.5, smooth=False)
    p.line([(x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2)], "umber", 5, 0.8, 0.85, 0.5, smooth=False)
    p.form(p.rect(x0 - 26, y1 + 2, x1 + 26, y1 + 30), ("ivory", "cream", "sand"), 0, edge="umber")
    # door frame (the door leaf itself is drawn in the video)
    x0, y0, x1, y1 = DOOR
    for r in ((x0 - 30, y0 - 30, x0, y1), (x1, y0 - 30, x1 + 30, y1), (x0 - 30, y0 - 30, x1 + 30, y0)):
        p.form(p.rect(*r), ("ivory", "cream", "sand", "tan"), 90, edge="umber")
    p.hatch(p.rect(x0, y1 - 40, x1, y1), 0, ("stone", "warmgrey"), (16, 30), (1.8, 2.4), 1.6, 0.8, 0.5)   # step
    # little framed picture and a wall lamp, so the wall is a real wall
    p.form(p.rect(470, 470, 650, 640), ("ochre", "sienna", "brown", "umber"), 90)
    p.hatch(p.rect(490, 490, 630, 620), 0, ("sky_pale", "powder"), (12, 24), (1.6, 2.2), 1.8, 0.75, 0.5)
    p.hatch(p.poly([(490, 620), (545, 545), (590, 590), (630, 540), (630, 620)]), 30, ("sage", "olive"), (10, 20), (1.6, 2.2), 2.0, 0.8, 0.5)
    p.form(p.ellipse(560, 300, 50, 26), ("lemon", "butter", "amber"), 0, edge="umber")
    if not s:
        p.glow(560, 300, 150, strength=0.8, density=0.9, halo=0.45)
    # coat hooks rail, right of where the box will stand
    p.form(p.rect(820, 880, 1040, 912), ("tan", "sienna", "brown"), 0, edge="umber")
    for hx in (860, 930, 1000):
        p.form(p.ellipse(hx, 930, 9, 18), ("pebble", "stone", "warmgrey"), 90)
    # baseboard
    p.form(p.rect(0, FLOOR - 34, W, FLOOR), ("ivory", "cream", "sand"), 0, edge="umber", avoid=door_m)
    # floor boards
    fl = p.rect(0, FLOOR, W, H)
    p.form(fl, ("tan", "ochre", "sienna", "brown"), 0, length=(40, 90))
    for k in range(1, 7):
        y = FLOOR + k * k * 15 + k * 30
        if y < H: p.line([(0, y), (W, y + 4)], "brown", 2.4, 0.7, 0.8, 0.4)
    # mat at the door
    p.form(p.poly([(70, 1430), (360, 1430), (390, 1560), (40, 1560)]), ("peach", "terracotta", "brick", "sienna"), 0, edge="umber")
    # runner light from the door / lamp
    if s:
        p.lift(p.poly([(60, FLOOR), (360, FLOOR), (760, H), (200, H)]) * 0.5, "butter", 0.35)
    else:
        p.glow(560, FLOOR + 60, 380, strength=0.35, density=0.4, halo=0.15, squash=0.4)
    p.save(f"{OUT}/hall_{season}.jpg", quality=90)
    print(season, "done")


which = sys.argv[1] if len(sys.argv) > 1 else "all"
if which in ("all", "summer"): hallway("summer")
if which in ("all", "winter"): hallway("winter")
