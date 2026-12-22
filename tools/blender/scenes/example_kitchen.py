"""Worked example: a landlord at her kitchen table. python3 tools/blender/scenes/example_kitchen.py --check"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fkit import *
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../..")

def kitchen(mood):
    room(wall="teal" if mood == "cold" else "sage", window=(-.75, 1.65, 1.0, .95)); cabinets(-2.4, 7, 2.19, sink_at=2)
    table((0, -.1)); pendant((.55, .2, 2.05), 22 if mood == "cold" else 50); light(mood)
    cyl((.42, -.2, .79), .045, .1, mat("orange")); box((-.42, -.2, .75), (.24, .32, .012), mat("white", "plain"), .003, (0, 0, .2))
    box((0, .75, .45), (.44, .42, .05), mat("wood", "wood")); box((0, .95, .8), (.44, .05, .7), mat("wood", "wood"))
    return Person(style="bun", top="orange", glasses=True)

def wide():
    p = kitchen("cold")
    def frame(i, t):
        p.clear(); e = ease(t)
        ph = phone(loc=(-.12, -.41, 1.1), rot=(-.25, 0, 3.14))
        p.pose((0, .7), sit=.47, rhand=(-.13, .36, 1.03), lhand=mix((.2, .4, .8), (.17, .22, 1.12), e), look=(-.12, .25), mood="worried", holding=ph, blink=i == 5)
        camera(mix((.5, -4.6, 1.75), (.35, -4.1, 1.65), e), (0, .3, 1.12), 42)
    return frame

def solved():
    p = kitchen("warm")
    def frame(i, t):
        p.clear(); ph = phone(os.path.join(ROOT, "public/site/sinkdrain/home.png"), (-.02, -.46, 1.02), (.12, 0, -.08), 1.15)
        p.pose((0, .7), sit=.47, rhand=(-.12, .38, .95), lhand=mix((.2, .4, .8), (.11, .43, 1.0), ease(t)), look=(.05, .1), mood="happy", holding=ph)
        camera((.28, -2.0, 1.4), (0, .3, 1.17), 45, 2.0)
    return frame

if __name__ == "__main__": run("example", {"wide": (12, wide), "solved": (10, solved)})
