#!/usr/bin/env python3
"""Storybook (coloured-pencil) pictures for V-2026-12-19-c1: the tenant's rental kitchen in grey midweek light, and
the landlord's lamp-lit kitchen. The cupboard door, people, table, phones and stove are drawn in the video. Run from the repo root."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "vendor", "claude-drawing", "lib"))
from pencilbook import PencilStorybook

OUT = "public/art/cupboard"; os.makedirs(OUT, exist_ok=True)
W, H, FLOOR = 1080, 1920, 1440
IVORY = ("ivory", "cream", "sand")

def common(p, wall_cols, openings):
    for ang, c, pr, op in ((-60, wall_cols[0], 0.74, 0.4), (60, wall_cols[1], 0.64, 0.35), (-40, wall_cols[2], 0.45, 0.2)):
        p.hatch(p.rect(0, 0, W, FLOOR), ang, c, (30, 70), (2.0, 2.8), 1.6, pr, op, avoid=openings)
    p.form(p.rect(0, 0, W, 130), IVORY + ("tan",), 0, length=(40, 80), edge="umber")

def window(p, win, sky, snow=True):
    m = p.rect(*win); x0, y0, x1, y1 = win
    p.hatch(m, 0, sky, (20, 46), (2.0, 2.6), 2.6, 0.9, 0.55, clip=m)
    if snow:
        p.hatch(p.poly([(x0, y1 - 70), (x0 + 90, y1 - 100), (x0 + 170, y1 - 70), (x1, y1 - 95), (x1, y1), (x0, y1)]), 10, ("white", "powder", "cream"), (18, 40), (2.0, 2.6), 2.6, 0.92, 0.75, clip=m)
    p.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], "umber", 10, 0.9, 0.9, 0.5, smooth=False)
    p.line([((x0 + x1) / 2, y0), ((x0 + x1) / 2, y1)], "umber", 6, 0.85, 0.85, 0.5, smooth=False)
    p.form(p.rect(x0 - 26, y1 + 2, x1 + 26, y1 + 30), IVORY, 0, edge="umber")

def floor(p, cols):
    p.form(p.rect(0, FLOOR, W, H), cols, 0, length=(40, 90))
    for k in range(1, 7):
        y = FLOOR + k * k * 12 + k * 34
        if y < H: p.line([(0, y), (W, y + 4)], "umber", 2.4, 0.7, 0.8, 0.4)

def tenant():
    p = PencilStorybook(W, H, seed=41, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.4, warmth=0.0)
    p.paper()
    win = (700, 560, 990, 900)
    common(p, ("white", "powder", "cream"), p.rect(*win))
    window(p, win, ("powder", "periwinkle", "white"))
    # upper cupboards: left one closed, middle one open (empty shelf inside; its door is drawn in the video)
    p.form(p.rect(40, 560, 320, 980), ("sage", "forest", "tan"), 90, edge="umber")
    p.form(p.rect(320, 560, 640, 980), ("brown", "umber", "tan"), 90, edge="umber")
    p.line([(330, 760), (630, 760)], "umber", 8, 0.9, 0.9, 0.5, smooth=False)
    # counter, sink, base cupboards
    p.form(p.rect(0, 1130, W, 1170), ("sand", "tan", "cream"), 0, edge="umber")
    p.form(p.rect(0, 1170, W, FLOOR), ("sage", "forest", "tan"), 90, edge="umber")
    for x in (180, 540, 900):
        p.line([(x, 1200), (x, FLOOR - 20)], "umber", 5, 0.8, 0.8, 0.4, smooth=False)
    p.form(p.poly([(350, 1128), (610, 1128), (590, 1160), (370, 1160)]), ("powder", "periwinkle", "white"), 0, edge="umber")   # sink basin
    p.form(p.rect(455, 1040, 485, 1128), ("powder", "white", "cream"), 90, edge="umber")   # tap
    floor(p, ("tan", "sienna", "brown", "umber"))
    p.glow(850, 640, 300, strength=0.3, density=0.4, halo=0.2, clip=1 - p.rect(*win))
    p.save(f"{OUT}/tenant.jpg", quality=90); print("tenant done")

def landlord():
    p = PencilStorybook(W, H, seed=52, keep_stages=False)
    p.finish(soft=0.3, grain=1.0, vignette=0.65, warmth=0.55)
    p.paper()
    win = (60, 540, 340, 900)
    common(p, ("peach", "tan", "periwinkle"), p.rect(*win))
    window(p, win, ("indigo", "powder", "periwinkle"))
    # back counter and cabinets either side of the stove (stove is drawn in the video)
    p.form(p.rect(0, 1120, W, 1160), ("white", "powder", "cream"), 0, edge="umber")
    p.form(p.rect(0, 1160, W, FLOOR), ("brick", "terracotta", "tan"), 90, edge="umber")
    p.form(p.rect(560, 540, 1040, 900), ("brown", "umber", "tan"), 90, edge="umber")   # upper shelves
    floor(p, ("tan", "sienna", "brown", "umber"))
    # pendant lamp over the table
    p.line([(540, 130), (540, 330)], "umber", 5, 0.9, 0.9, 0.4, smooth=False)
    p.form(p.poly([(440, 420), (500, 330), (580, 330), (640, 420)]), ("lemon", "butter", "amber"), 90, edge="umber")
    p.glow(540, 430, 520, strength=0.9, density=0.85, halo=0.35, clip=1 - p.rect(*win))
    p.glow(540, 1350, 460, strength=0.5, density=0.6, halo=0.2, squash=0.5)
    p.save(f"{OUT}/landlord.jpg", quality=90); print("landlord done")

tenant(); landlord()
