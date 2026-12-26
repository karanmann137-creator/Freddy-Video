"""V-2026-12-24-p1: a handyman's garage workshop at winter dusk, one more ad boost, three calls and no jobs.
python3 tools/blender/scenes/adsbill.py --check   (then without --check for the full render)"""
import os, sys, math
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fkit import *
import fkit
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../.."))
ART = lambda n: os.path.join(ROOT, "public/art/adsbill", n)
SITE = os.path.join(ROOT, "public/art/adsbill/jobs-screen.png")
PI = math.pi
MX, MY = -.75, 2.05         # where he stands: at the right-hand end of the bench, facing the calendar
BX, BY = MX, MY

def kill(g):
    try: objs = [g, *g.children_recursive]
    except ReferenceError: return          # already removed with its holder by Person.clear()
    for o in objs:
        try: bpy.data.objects.remove(o, do_unlink=True)
        except ReferenceError: pass

def hand(xy, facing, w):
    """world point -> hand coordinates (sideways, forward, up) for a person at xy facing `facing`"""
    dx, dy = w[0]-xy[0], w[1]-xy[1]; s = (math.cos(facing), math.sin(facing)); f = (math.sin(facing), -math.cos(facing))
    return (dx*s[0]+dy*s[1], dx*f[0]+dy*f[1], w[2])

def plane_on_wall(png, loc, w, h, strength=.55):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(PI/2, 0, 0)); p = bpy.context.object; p.scale = (w, h, 1)
    p.data.materials.append(screen_mat(png, strength)); return p

def garage(mood):
    wall = mat("teal", "plain"); conc = mat((.10, .10, .12), "plain"); trim = mat("white")
    box((0, .15, .005), (4.8, 4.7, .02), conc, 0)
    box((-2.46, .15, 1.4), (.12, 4.7, 2.8), wall, 0); box((2.46, .15, 1.4), (.12, 4.7, 2.8), wall, 0)
    box((-1.36, 2.56, 1.4), (2.32, .12, 2.8), wall, 0); box((2.31, 2.56, 1.4), (.42, .12, 2.8), wall, 0); box((.95, 2.56, 2.5), (2.3, .12, .6), wall, 0)
    box((0, .15, 2.84), (5, 4.7, .08), mat((.09, .11, .15), "plain"), 0)
    box((.95, 2.5, 2.2), (2.4, .1, .08), trim); box((-.2, 2.5, 1.1), (.08, .1, 2.2), trim); box((2.1, 2.5, 1.1), (.08, .1, 2.2), trim)
    box((0, 12, -.05), (60, 40, .1), mat("asphalt", "fabric"), 0); box((0, 4.2, .012), (30, 3.4, .02), mat("snow"), 0)
    box((0, 17, .06), (60, 18, .12), mat("snow"), .05); box((-9, 5, .06), (14, 8, .12), mat("snow"), .05); box((12, 5, .06), (16, 8, .12), mat("snow"), .05)
    box((0, 7.15, .05), (60, 1.7, .1), mat("snow"), 0)
    for i in range(9): ball((-3.2+i*1.4, 2.95+.15*(i % 3), .05), (.8, .45, .2+.07*(i % 3)), mat("snow"))
    v = van((1.0, 5.2, 0), color="white", facing=0)
    for o in v.children_recursive:
        if o.active_material and o.active_material.name.startswith("glow"): o.active_material.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
    box((1.55, 5.2, 1.99), (2.9, 1.6, .1), mat("snow"), .04); box((-.55, 5.2, 1.38), (.7, 1.5, .06), mat("snow"), .03, (0, -.45, 0))
    # bench along the back wall, left of the garage door
    wd = mat("pale_wood", "wood")
    box((-1.7, 2.2, .9), (1.4, .5, .07), wd, .012); box((-1.7, 2.2, .3), (1.3, .45, .05), wd, .01)
    for xx in (-2.33, -1.07):
        for yy in (1.99, 2.4): box((xx, yy, .45), (.06, .06, .9), wd, .01)
    box((-2.1, 2.25, 1.03), (.5, .28, .2), mat("red"), .03); box((-2.1, 2.25, 1.14), (.52, .3, .03), mat("steel", "metal"), .01)   # toolbox
    cyl((-1.12, 2.35, .98), .05, .09, mat("cream"))
    # corkboard with the truck payment envelope, wall calendar (both on the back wall above the bench)
    box((-2.0, 2.455, 1.65), (.62, .03, .46), mat("pale_wood", "plain"), .01)
    box((-2.0, 2.43, 1.62), (.3, .01, .19), mat("white", "plain"), .004); box((-2.0, 2.425, 1.7), (.3, .005, .035), mat("red", "plain"), 0)
    text("TRUCK PAYMENT", (-2.0, 2.418, 1.6), .036, mat("black", "plain"), (PI/2, 0, 0))
    for xx in (-2.14, -1.86): ball((xx, 2.42, 1.74), .012, mat("red", "gloss"))
    plane_on_wall(ART("cal_jan.png"), (-1.2, 2.44, 1.55), .6, .75)
    hinge = (-1.2, 2.43, 1.925)
    pg = plane_on_wall(ART("cal_dec.png"), (0, 0, -.375), .6, .75); dec = group([pg], hinge, (0, 0, 0))
    # left wall: pegboard with tools, buckets in the corner
    box((-2.4, .5, 1.5), (.03, 1.3, .9), mat("pale_wood", "plain"), .01)
    for yy, zz, sy, sz, c in ((.1, 1.7, .05, .3, "steel"), (.45, 1.55, .14, .05, "red"), (.8, 1.65, .04, .25, "orange"), (1.1, 1.5, .1, .1, "steel")):
        box((-2.37, yy, zz), (.03, sy, sz), mat(c, "metal" if c == "steel" else "clay"), .01)
    for i, c in enumerate(("orange", "navy")): cyl((-2.1, .3+i*.45, .2), .17, .4, mat(c))
    cyl((2.1, 1.4, .26), .2, .52, mat("red")); box((2.0, 1.9, .15), (.5, .35, .3), mat("wood", "wood"), .02)
    box((0, .9, .022), (2.6, 1.7, .02), mat("plum", "fabric"), 0)
    for sx in (-.45, .45):
        box((sx+1.3, .5, .4), (.06, .5, .8), wd, .01, (0, .35, 0)); box((sx+1.3, .5, .4), (.06, .5, .8), wd, .01, (0, -.35, 0))
    box((1.3, .5, .8), (1.0, .1, .08), wd, .012)
    box((1.7, .0, .22), (.6, .45, .44), mat("cream"), .03); box((1.7, .0, .6), (.5, .4, .32), mat("steel", "metal"), .03)
    cyl((-1.9, .1, .22), .2, .44, mat("navy")); box((.3, 1.7, .12), (.4, .3, .24), mat("red"), .03)
    pendant((-.6, 1.6, 2.12), 34 if mood == "cold" else 70, color="steel")
    light(mood)
    k = .5 if mood == "cold" else .85
    if mood == "warm": bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value *= .45
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA": o.data.energy *= k
    return dict(dec=dec, van=v)

def flipang(a): return -a

def setdec(g, a):
    """turn the December page by `a` radians; fully flipped over the top it is hidden (its back would show mirrored text)"""
    g["dec"].rotation_euler = (flipang(a), 0, 0)
    for o in g["dec"].children: o.hide_render = a > 2.85

def phone_bench(png, off=(0, 0, 0), spin=0):
    return phone(png, (-1.3+off[0], 2.1+off[1], .955+off[2]), (-PI/2, 0, spin))

def new_man(): return Person(skin="skin1", hair="hair_brown", style="short", top="orange", pants="navy", beard=True)
MAN_FACE = -1.3
FLIPPED = 3.0
PH_W = (-1.3, 2.1, .96)     # the phone on the bench

def at_wall(p, **k):
    return p.pose((MX, MY), facing=k.pop("facing", MAN_FACE), **k)

# ============ shots ============
def hook():
    """medium shot, already in motion: he flips December away; the circled 22nd and the blank January fill the frame"""
    g = garage("cold"); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        setdec(g, ease((i-2)/8)*FLIPPED)
        ph[0] = phone_bench(None)
        reach = ease((i-0)/3)*(1-ease((i-8)/3))
        at_wall(p, lhand=mix((.2, .05, .8), hand((MX, MY), MAN_FACE, (-1.0, 2.38, 1.7)), reach), rhand=(-.2, .1, .85), look=(-.05, -.1*reach), mood="flat")
        camera((-.1, .1, 1.62), (-1.0, 2.4, 1.55), 34)
    return frame

def estab():
    """wide: who, where, what is wrong. The phone on the bench lights up: ad payment tomorrow"""
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        ph[0] = phone_bench(ART("adpay.png") if i >= 2 else None, (0, 0, .012*(i in (2, 3))))
        turn = ease((i-2)/3)
        at_wall(p, facing=MAN_FACE+.5*turn, rhand=(-.2, .1, .85), lhand=(.2, .05, .8), look=(.2*turn, .2*turn), mood="flat")
        camera((.0, -1.3, 1.5), (-.25, 2.5, 1.35), 30)
    return frame

def board():
    g = garage("cold"); p = new_man()
    def frame(i, t):
        p.clear(); e = ease(t); setdec(g, FLIPPED-ease((i-4)/5)*2.5)
        lift = ease((i-3)/5)
        at_wall(p, lhand=mix((.2, .05, .8), hand((MX, MY), MAN_FACE, (-1.15, 2.2, 1.5+.2*lift)), min(1, lift*3)), rhand=(-.2, .1, .85), look=(0, 0), mood="flat")
        camera((-.9, .5, 1.65), (-1.6, 2.44, 1.6), 34)
    return frame

def vanshot():
    g = garage("cold")
    def frame(i, t): camera(mix((.3, -.3, 1.35), (.6, .8, 1.35), ease(t)), (1.0, 5.2, 1.15), 32)
    return frame

def boost():
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        ph[0] = phone(ART("boosted.png" if i >= 5 else "boost.png"), (-.1, -.5, 1.2), (-.2, 0, 0), 1.5)
        tap = ease((i-3)/2)*(1-ease((i-5)/2))
        p.pose((MX, MY), facing=-.35, rhand=(-.12, .36, 1.1), lhand=mix((.2, .35, .85), (.1, .4, 1.05), tap), look=(-.1, .15), mood="flat", holding=ph[0])
        camera(mix((-.9, .2, 1.45), (-.97, .6, 1.4), ease(t)), (-.98, 1.7, 1.3), 42)
    return frame

def lookup():
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        ph[0] = phone(None, (-.1, -.4, 1.0), (-.3, 0, 3.14))
        at_wall(p, facing=-1.1, rhand=(-.14, .3, 1.0), lhand=(.25, .05, .72), look=(-.1, -.28), mood="worried", holding=ph[0])
        camera(mix((-2.0, -.1, 1.65), (-1.8, .3, 1.6), ease(t)), (-1.0, 2.3, 1.5), 40)
    return frame

def buzz():
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        if i < 6:
            n = 1+i//2; hop = abs(math.sin(i*2.4))*.03
            ph[0] = phone_bench(ART(f"notif{n}.png"), (0, .012*(i % 2), hop), .05*(i % 2))
            at_wall(p, facing=MAN_FACE+.3*ease((i-3)/3), rhand=(-.2, .1, .85), lhand=(.2, .1, .85), look=(.3*ease((i-2)/4), .2), mood="wow")
        else:
            k = ease((i-6)/4); ph[0] = phone(ART("notif3.png"), (-.1, -.5, 1.2), (-.2, 0, 0), 1.5)
            p.pose((MX, MY), facing=-.4, rhand=(-.12, .36, 1.1), lhand=mix(hand((MX, MY), -.4, PH_W), (.1, .4, 1.05), k), look=(-.1, .15), mood="wow", holding=ph[0] if k > .5 else None)
            if k <= .5: kill(ph[0]); ph[0] = phone_bench(ART("notif3.png"))
        camera(mix((-.1, .4, 1.55), (-.4, .9, 1.5), ease(t)), (-1.1, 2.1, 1.1), 40)
    return frame

def notes(extra_line):
    def build():
        g = garage("cold"); setdec(g, FLIPPED); p = new_man()
        box((-1.6, 2.2, .94), (.12, .12, .004), mat((1, .85, .22), "plain"), 0)
        t1 = text("Calls: 3", (-1.6, 2.23, .945), .021, mat("black", "plain"), (0, 0, 0)); t2 = text("Booked: 0", (-1.6, 2.17, .945), .019, mat((.7, .05, .03), "plain"), (0, 0, 0))
        def frame(i, t):
            p.clear()
            t1.hide_render = (i < 4) and not extra_line; t2.hide_render = not extra_line or i < 3
            tgt = (-1.42+.03*math.sin(i*1.7), 2.2+.015*(i % 3), .98)
            p.pose((MX, MY), facing=-1.3, rhand=(-.2, .1, .85), lhand=hand((MX, MY), -1.3, tgt), look=(0, .35), mood="flat" if not extra_line else "worried", lean=.1)
            camera(mix((-1.6, 2.1, 2.3), (-1.6, 2.13, 2.05), ease(t)), (-1.6, 2.2, .94), 40)
        return frame
    return build
def note1(): return notes(False)()
def note2(): return notes(True)()

def thread(n):
    def build():
        g = garage("cold"); ph = phone_bench(ART(f"th{n}.png"), (0, 0, 0), .05*(n-2)); ph.scale = (1.0, 1.0, 1.0)
        def frame(i, t): camera(mix((-1.3, 1.7, 1.45), (-1.3, 1.78, 1.38), t), (-1.3, 2.1, .96), 50)
        return frame
    return build

def kitchen():
    room(wall="cream", window=(-.75, 1.65, 1.0, .95)); cabinets(-2.4, 7, 2.19, sink_at=2); table((.6, -.1)); light("cold")
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA": o.data.energy *= .6
    p = Person(skin="skin3", hair="hair_black", style="long", top="plum", pants="navy"); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0]); ph[0] = None
        x = -.2 if i < 3 else -.2+.5*(i-2)
        if i < 2:
            ph[0] = phone(ART("th3.png"), (-.1, -.4, 1.12), (-.25, 0, 3.14)); p.pose((-.2, 1.35), facing=.5, rhand=(-.12, .36, 1.1), look=(.1, .2), mood="flat", holding=ph[0])
        else:
            ph[0] = phone(ART("th3.png"), (-.05, 1.96, .955), (-PI/2, 0, 0))
            p.pose((x, 1.35), facing=.5+.5*max(0, i-3)/2, rhand=hand((x, 1.35), .5, (-.05, 1.95, .98)) if i == 2 else (-.27, .05, .72), look=(.3*(i > 2), 0), mood="flat")
        camera((.0, -2.3, 1.45), (.25, 1.8, 1.1), 36)
    return frame

def react():
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        ph[0] = phone_bench(ART("notif3.png"))
        p.pose((MX, MY), facing=-.5, rhand=(-.2, .1, .85), lhand=(.2, .05, .8), look=(-.1, .12*ease((i-1)/3)), mood="flat" if i < 2 else "worried")
        camera(mix((-.1, .5, 1.52), (-.25, .8, 1.5), ease(t)), (-.75, 2.05, 1.45), 52)
    return frame

def pullout():
    g = garage("cold"); setdec(g, FLIPPED); p = new_man(); ph = phone_bench(ART("clock.png"), (0, -.05, 0))
    def frame(i, t):
        p.clear(); e = ease(t)
        p.pose((MX, MY), facing=-.75, rhand=(-.2, .1, .85), lhand=(.2, .05, .8), look=(-.1, .12), mood="worried")
        camera(mix((-.5, 1.0, 1.5), (.5, -.7, 1.75), e), (-1.2, 2.2, 1.2), 34)
    return frame

def pick():
    g = garage("warm"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        k = ease((i-3)/6)
        if i < 3:
            ph[0] = phone_bench(ART("clock.png")); p.pose((MX, MY), facing=-.5, rhand=hand((MX, MY), -.5, PH_W), lhand=(.2, .05, .8), look=(-.1, .2), mood="flat")
        else:
            ph[0] = phone(SITE, (-.1, -.5, 1.2), (-.2, 0, 0), 1.5)
            p.pose((MX, MY), facing=-.35, rhand=(-.12, .36, 1.1), lhand=mix((.2, .35, .85), (.1, .4, 1.05), k), look=(-.1, .15), mood="happy", holding=ph[0])
        camera(mix((-.9, .2, 1.45), (-.97, .6, 1.4), ease(t)), (-.98, 1.7, 1.3), 42)
    return frame

def smile():
    g = garage("warm"); setdec(g, FLIPPED); p = new_man(); ph = [None]
    def frame(i, t):
        p.clear()
        if ph[0]: kill(ph[0])
        ph[0] = phone(SITE, (-.1, -.5, 1.2), (-.2, 0, 0), 1.5)
        p.pose((MX, MY), facing=-.3, rhand=(-.12, .36, 1.1), lhand=(.1, .4, 1.05), look=(.0, .05), mood="happy", holding=ph[0])
        camera(mix((-.2, .1, 1.5), (-.4, .45, 1.5), ease(t)), (-.75, 2.05, 1.4), 44)
    return frame

def stick():
    g = garage("warm"); setdec(g, FLIPPED); p = new_man()
    nt = box((0, 0, 0), (.12, .004, .12), mat((1, .85, .22), "plain"), 0)
    l1 = text("Calls: 3", (0, 0, 0), .02, mat("black", "plain"), (PI/2, 0, 0)); l2 = text("Booked: 0", (0, 0, 0), .018, mat((.7, .05, .03), "plain"), (PI/2, 0, 0))
    def frame(i, t):
        p.clear(); k = ease(i/6)
        w = mix((-1.0, 2.0, 1.3), (-1.2, 2.42, 1.5), k)
        nt.location = w; l1.location = (w[0], w[1]-.0035, w[2]+.025); l2.location = (w[0], w[1]-.0035, w[2]-.02)
        at_wall(p, lhand=hand((MX, MY), MAN_FACE, w), rhand=(-.2, .1, .85), look=(0, 0), mood="happy" if i > 5 else "flat")
        camera(mix((-.1, .6, 1.7), (-.6, 1.1, 1.6), ease(t)), (-1.2, 2.3, 1.5), 38)
    return frame

def outshot():
    g = garage("warm"); setdec(g, FLIPPED); p = new_man()
    bg = bpy.context.scene.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.05, .09, .26, 1); bg.inputs[1].default_value = 1.2
    fkit._light("AREA", (1.0, 3.6, 1.6), 900, (1, .66, .35), 2.4, (1.6, 7.5, .3))      # the lit garage spills onto the snow
    def frame(i, t):
        p.clear(); p.pose((MX, MY), facing=-.5, rhand=(-.2, .1, .85), lhand=(.2, .05, .8), look=(0, 0), mood="happy")
        camera((-4.6, 8.2, 1.7), (1.3, 3.2, 1.3), 30)
    return frame

def fixed(build, pct=100):
    """fixed camera (t=.5), full-size drawings; the push-ins are done smoothly in Remotion"""
    def b():
        fr = build()
        def f(i, t):
            if "--check" not in sys.argv: bpy.context.scene.render.resolution_percentage = pct
            fr(i, .5)
        return f
    return b

SHOTS = {k: (n, fixed(b, 150 if k == "out" else 100)) for k, (n, b) in {
    "hook": (12, hook), "estab": (6, estab), "board": (10, board), "van": (1, vanshot), "boost": (8, boost), "lookup": (6, lookup), "buzz": (12, buzz),
    "note1": (8, note1), "th1": (1, thread(1)), "th2": (1, thread(2)), "th3": (1, thread(3)), "kitchen": (6, kitchen), "react": (5, react),
    "note2": (7, note2), "pullout": (1, pullout), "pick": (10, pick), "smile": (4, smile), "stick": (8, stick), "out": (1, outshot)}.items()}

if __name__ == "__main__": run("adsbill", SHOTS)
