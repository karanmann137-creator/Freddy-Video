"""Worked example: a handyman by his van at dusk. python3 tools/blender/scenes/example_driveway.py --check"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fkit import *

def dusk():
    driveway(); house((1.6, 7, 0)); van((.9, 1.2, 0), facing=.12); light("dusk")
    p = Person(skin="skin2", hair="hair_black", style="short", top="teal", pants="navy", beard=True, cap="orange")
    def frame(i, t):
        p.clear(); e = ease(t); ph = phone(loc=(-.1, -.4, 1.18), rot=(-.25, 0, 3.14))
        p.pose((-.55, -.9), facing=.25, rhand=(-.12, .36, 1.1), look=(-.1, .3*e), mood="worried", holding=ph)
        camera(mix((-.3, -6.6, 1.7), (-.4, -5.6, 1.6), e), (-.1, 0, 1.25), 42)
    return frame

if __name__ == "__main__": run("example-driveway", {"dusk": (10, dusk)})
