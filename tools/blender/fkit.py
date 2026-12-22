"""Freddy Blender kit: warm, handmade 3D scenes rendered with Cycles on the CPU.

Units are metres, z is up, the camera looks along +y, people face -y (the camera) at facing=0.
See scenes/example_kitchen.py for a complete scene, and "Blender scenes" in CLAUDE.md for the rules.
"""
import argparse, math, os, time
import bpy
from mathutils import Vector

COL = dict(skin1=(.80,.47,.31), skin2=(.42,.21,.12), skin3=(.90,.62,.46), hair_brown=(.09,.035,.015),
           hair_black=(.012,.01,.01), hair_grey=(.38,.37,.36), orange=(.86,.22,.03), navy=(.025,.05,.13),
           teal=(.05,.20,.19), sage=(.30,.40,.30), cream=(.80,.72,.58), plum=(.20,.05,.19), red=(.55,.06,.04),
           wood=(.36,.17,.07), pale_wood=(.58,.36,.19), white=(.82,.81,.78), black=(.012,.012,.014),
           snow=(.82,.87,.95), asphalt=(.05,.05,.055), steel=(.62,.63,.65))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------- materials ----------
def mat(color, kind="clay"):
    """kind: clay (soft, fingerprinted), wood, fabric, metal, gloss, plain. color: a COL name or (r,g,b) linear."""
    c = COL[color] if isinstance(color, str) else tuple(color)
    key = f"{kind}-{c}"
    if key in bpy.data.materials: return bpy.data.materials[key]
    m = bpy.data.materials.new(key); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1)
    b.inputs["Roughness"].default_value = dict(clay=.55, wood=.45, fabric=.95, metal=.22, gloss=.12, plain=.7)[kind]
    if kind == "metal": b.inputs["Metallic"].default_value = 1
    if kind == "clay":
        b.inputs["Coat Weight"].default_value = .06
    tc = nt.nodes.new("ShaderNodeTexCoord")
    if kind in ("clay", "fabric"):
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 9 if kind == "clay" else 160
        n.inputs["Detail"].default_value = 3
        bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = .22 if kind == "clay" else .35
        bump.inputs["Distance"].default_value = .02 if kind == "clay" else .004
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"]); nt.links.new(n.outputs[0], bump.inputs["Height"])
        nt.links.new(bump.outputs[0], b.inputs["Normal"])
    if kind == "wood":
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 14, 14)
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.2; n.inputs["Detail"].default_value = 6
        r = nt.nodes.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = (*[x*.55 for x in c], 1); r.color_ramp.elements[1].color = (*[min(1, x*1.25) for x in c], 1)
        nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs["Vector"])
        nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
    return m

def glow(color, strength=5):
    m = bpy.data.materials.new("glow"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Emission Color"].default_value = (*color, 1); b.inputs["Emission Strength"].default_value = strength
    return m

def screen_mat(path, strength=.9):
    m = bpy.data.materials.new("screen"); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.abspath(path)); t.extension = "EXTEND"
    nt.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = strength
    b.inputs["Base Color"].default_value = (0, 0, 0, 1); b.inputs["Roughness"].default_value = .15
    return m

# ---------- shapes ----------
def _done(o, m, smooth=True):
    o.data.materials.append(m)
    if smooth: bpy.ops.object.shade_smooth()
    return o

def box(loc, size, m, bevel=.02, rot=(0, 0, 0)):
    """loc is the CENTRE. Rounded edges by default; bevel=0 for floors and walls."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = min(bevel, min(size)*.49); b.segments = 4
        o.modifiers.new("n", "WEIGHTED_NORMAL")
    return _done(o, m, bool(bevel))

def ball(loc, size, m, rot=(0, 0, 0)):
    s = (size,)*3 if isinstance(size, (int, float)) else size
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=loc, rotation=rot); o = bpy.context.object
    o.scale = s; return _done(o, m)

def cyl(loc, r, h, m, rot=(0, 0, 0), r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object; b = o.modifiers.new("b", "BEVEL"); b.width = min(r*.15, h*.2, .015); b.segments = 3; b.limit_method = "ANGLE"
    o.modifiers.new("n", "WEIGHTED_NORMAL"); return _done(o, m)

def tube(pts, r, m, taper=None):
    """Smooth rounded tube through points: limbs, pipes, cables. taper = radius factor per point."""
    cu = bpy.data.curves.new("tube", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    s = cu.splines.new("BEZIER"); s.bezier_points.add(len(pts)-1)
    for i, p in enumerate(pts):
        q = s.bezier_points[i]; q.co = p; q.handle_left_type = q.handle_right_type = "AUTO"; q.radius = taper[i] if taper else 1
    o = bpy.data.objects.new("tube", cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o

def text(body, loc, size, m, rot=(math.pi/2, 0, 0)):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = .004
    o = bpy.data.objects.new("t", cu); o.location = loc; o.rotation_euler = rot
    bpy.context.collection.objects.link(o); cu.materials.append(m); return o

def group(objs, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Parent parts to one empty so a prop moves as a unit. Returns the empty."""
    bpy.ops.object.empty_add(location=(0, 0, 0)); e = bpy.context.object
    for o in objs:
        if o.parent is None: o.parent = e
    e.location = loc; e.rotation_euler = rot; return e

# ---------- props and places ----------
def phone(screen=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """Phone facing -y. screen = path to a portrait PNG (a tools/site_shots.py shot or a drawn message thread)."""
    w, h = .15, .31
    parts = [box((0, 0, 0), (w, .016, h), mat("black", "gloss"), .012)]
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -.0095, 0), rotation=(math.pi/2, 0, 0)); p = bpy.context.object
    p.scale = (w*.92, h*.95, 1)
    if screen:
        p.data.materials.append(screen_mat(screen))
        im = p.data.materials[0].node_tree.nodes["Image Texture"].image
        keep = min(1, (h*.95)/(w*.92) * im.size[0]/im.size[1])       # show the top of a tall screenshot
        for l in p.data.uv_layers[0].data: l.uv.y = 1 - (1-l.uv.y)*keep
    else: p.data.materials.append(glow((.45, .6, .9), .6))
    parts.append(p); g = group(parts, loc, rot); g.scale = (scale,)*3; return g

def room(w=5, d=4.5, h=2.8, wall="sage", floor="wood", window=None, night=True):
    """Back wall at y=d/2, open to the camera. window=(x, z, width, height) on the back wall."""
    planks = 14
    for i in range(planks):
        x = -w/2 + (i+.5)*w/planks
        box((x, -d*.25, -.03), (w/planks-.008, d*1.5, .06), mat([c*(.88+.24*((i*37) % 10)/10) for c in COL[floor]], "wood"), .004)
    wm = mat(wall, "plain"); y = d/2
    if window:
        x, z, ww, wh = window
        for l, s in (((-w/2+x-ww/2)/2, w/2+x-ww/2), ((w/2+x+ww/2)/2, w/2-x-ww/2)): box((l, y, h/2), (s, .12, h), wm, 0)
        box((x, y, (z-wh/2)/2), (ww, .12, z-wh/2), wm, 0); top = h-(z+wh/2); box((x, y, h-top/2), (ww, .12, top), wm, 0)
        fm = mat("white")
        for a in (-1, 1):
            box((x+a*ww/2, y-.05, z), (.07, .12, wh-.06), fm); box((x, y-.05, z+a*wh/2), (ww+.12, .13, .07), fm)
        box((x, y-.03, z), (.04, .06, wh), fm); box((x, y-.12, z-wh/2-.03), (ww+.24, .2, .05), fm)
        box((x, y+.5, z), (ww*2.2, .02, wh*2.2), glow((.02, .05, .16) if night else (.6, .78, 1), 1.0 if night else 2.2), 0)
        if night:
            for i in range(26):
                ball((x+(((i*61) % 100)/100-.5)*ww*1.1, y+.25, z+(((i*37) % 100)/100-.5)*wh*1.05), .012+.008*(i % 3), glow((.8, .88, 1), 1.2))
    else: box((0, y, h/2), (w, .12, h), wm, 0)
    for sx in (-1, 1): box((sx*w/2, 0, h/2), (.12, d, h), wm, 0)
    box((0, y-.08, .06), (w, .04, .12), mat("white"), .01); box((0, -d*.1, h+.04), (w, d*1.2, .08), mat("cream", "plain"), 0)

def cabinets(x0, n, y, front="cream", top="pale_wood", unit=.62, sink_at=None):
    """Counter run starting at x0. y = the wall face. sink_at = unit index with a sink and tap."""
    for i in range(n):
        x = x0+(i+.5)*unit
        box((x, y-.3, .47), (unit-.004, .58, .82), mat(front)); box((x, y-.61, .47), (unit-.05, .03, .72), mat(front), .012)
        box((x+unit*.32, y-.64, .66), (.018, .025, .16), mat("steel", "metal"), .008)
        if i == sink_at:
            box((x, y-.32, .945), (.5, .4, .02), mat("steel", "metal"), .009); box((x, y-.32, .957), (.44, .34, .006), mat((.2, .21, .22), "metal"), .002)
            tube([(x, y-.08, .94), (x, y-.08, 1.2), (x, y-.17, 1.29), (x, y-.27, 1.2)], .018, mat("steel", "metal"))
    box((x0+n*unit/2, y-.31, .915), (n*unit+.05, .66, .05), mat(top, "wood"), .012)

def table(loc=(0, 0), size=(1.3, .7), h=.74, color="pale_wood"):
    x, y = loc; w, d = size; m = mat(color, "wood"); box((x, y, h-.025), (w, d, .05), m, .015)
    for a in (-1, 1):
        for b in (-1, 1): cyl((x+a*(w/2-.08), y+b*(d/2-.08), (h-.05)/2), .028, h-.05, m)

def pendant(loc=(0, 0, 1.95), power=45, ceiling=2.8, color="orange"):
    x, y, z = loc; cyl((x, y, z), .21, .17, mat(color), r2=.05); tube([(x, y, z+.08), (x, y, ceiling)], .006, mat("black"))
    ball((x, y, z-.07), .055, glow((1, .72, .38), 12))
    L = _light("POINT", (x, y, z-.17), power, (1, .7, .4)); L.data.shadow_soft_size = .12; return L

def van(loc=(0, 0, 0), color="white", facing=0):
    """Work van, about 4.2 m long, nose along -x at facing=0. No logo, no lettering."""
    b = mat(color, "clay"); g = mat((.03, .05, .07), "gloss"); k = mat("black", "fabric"); s = mat("steel", "metal")
    p = [box((.45, 0, 1.12), (3.0, 1.75, 1.6), b, .16), box((-1.45, 0, .82), (1.2, 1.72, .95), b, .18),
         box((-1.0, 0, 1.38), (.75, 1.6, .85), b, .2, (0, -.45, 0)), box((-1.28, 0, 1.45), (.05, 1.36, .6), g, .02, (0, .62, 0)),
         box((-.78, -.86, 1.42), (.6, .04, .46), g, .06), box((-.78, .86, 1.42), (.6, .04, .46), g, .06),
         box((-2.07, 0, .45), (.12, 1.7, .2), k, .05), box((1.98, 0, .42), (.12, 1.7, .18), k, .05),
         box((.55, -.885, 1.05), (1.15, .02, 1.25), b, .01), box((.08, -.91, 1.1), (.14, .03, .04), s, .01)]
    for x in (-1.3, 1.25):
        for y in (-.8, .8): p += [cyl((x, y, .34), .34, .22, k, (math.pi/2, 0, 0)), cyl((x, y*1.13, .34), .17, .06, s, (math.pi/2, 0, 0))]
    for y in (-.62, .62): p.append(ball((-2.03, y, .82), (.05, .13, .1), glow((1, .85, .6), 5)))
    for y in (-.75, .75): p.append(box((1.96, y, .95), (.03, .1, .26), glow((.9, .03, .02), 2), .01))
    return group(p, loc, (0, 0, facing))

def driveway(snow=True):
    """Winter street or driveway for the van: ground, banks, dusk sky. Pair with light('dusk')."""
    box((0, 0, -.05), (40, 40, .1), mat("asphalt", "fabric"), 0)
    if snow:
        box((0, 21.5, .04), (60, 38, .12), mat("snow"), .05); box((-1.5, -6.5, .01), (30, 6, .08), mat("snow"), .04)
        for i in range(13): ball((-9+i*1.5, 2.6+.3*(i % 3), .02), (1.1, .55, .26+.1*(i % 4)), mat("snow"))

def house(loc=(0, 6, 0), wall="teal"):
    x, y, _ = loc; box((x, y, 1.4), (6, 3, 2.8), mat(wall), .03)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=1, radius2=0, depth=1, location=(x, y, 3.65), rotation=(0, 0, math.pi/4)); g = bpy.context.object
    me = bpy.data.meshes.new("gable"); me.from_pydata([(-3, -1.5, 0), (3, -1.5, 0), (0, -1.5, 1.72), (-3, 1.5, 0), (3, 1.5, 0), (0, 1.5, 1.72)], [], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)])
    g.data = me; g.rotation_euler = (0, 0, 0); g.location = (x, y, 2.78); me.materials.append(mat(wall))
    for s in (-1, 1): box((x+s*1.65, y, 3.68), (4.0, 3.5, .18), mat("snow"), .06, (0, s*.52, 0))
    box((x-.2, y-1.53, 1.05), (.9, .08, 2.0), mat("orange"), .03); box((x-.2, y-1.8, .12), (1.5, .8, .24), mat("white"), .03)
    for wx in (-1.9, 1.6): box((x+wx, y-1.52, 1.6), (1.1, .05, 1.0), glow((1, .62, .25), 2.2), .02); box((x+wx, y-1.56, 1.6), (.05, .05, 1.0), mat("white"))

# ---------- people ----------
class Person:
    """A clay person. Rebuilt for every pose, so a pose is just numbers.
    loc=(x,y) feet; facing in radians (0 = to camera, + turns their nose to screen right); sit=seat height or None.
    lhand/rhand = hand positions relative to the body, metres: (sideways, forward, up). rhand is on screen LEFT at facing 0.
    Rest: (∓.27,.05,.72). Holding a phone up: (∓.1,.36,1.2). On a table while sitting: (∓.2,.4,.8).
    look=(turn, tilt) of the head, tilt + looks down. mood: happy, flat, worried, wow. blink=True closes the eyes."""
    def __init__(s, skin="skin1", hair="hair_brown", style="bun", top="orange", pants="navy", glasses=False, beard=False, cap=None):
        s.__dict__.update(locals()); s.objs = []
    def pose(s, loc=(0, 0), facing=0, sit=None, lhand=(.27, .05, .72), rhand=(-.27, .05, .72), look=(0, 0), mood="flat", lean=0, blink=False, holding=None):
        before = set(bpy.data.objects)
        sk, tp, pn, hr = mat(s.skin), mat(s.top, "clay"), mat(s.pants, "fabric"), mat(s.hair)
        hip = .84 if sit is None else sit+.1
        F = lambda x, f, z: Vector((x, -f, z))
        for a in (-1, 1):
            if sit is None: pts = [F(a*.1, 0, hip), F(a*.105, .02, .45), F(a*.11, 0, .1)]
            else: pts = [F(a*.1, 0, hip), F(a*.11, .22, hip+.03), F(a*.115, .42, hip-.02), F(a*.115, .45, hip-.2), F(a*.115, .43, .1)]
            tube(pts, .085, pn, [1.12]+[1]*(len(pts)-2)+[.85]); ball(F(a*.115, .06+(0 if sit is None else .44), .055), (.075, .135, .06), mat("white"))
        lf = math.sin(lean)*.5
        tube([F(0, 0, hip-.02), F(0, lf*.4, hip+.24), F(0, lf, hip+.47)], .19, tp, [1.0, 1.02, .78])
        ball(F(0, 0, hip), (.195, .17, .13), pn)
        sh = hip+.45
        for a, h in ((1, lhand), (-1, rhand)):
            S = F(a*.185, lf, sh); H = F(h[0], h[1]+(lf if h[2] > .8 else 0), h[2] if sit is None else h[2])
            d = H-S; L = .27; mid = (S+H)/2; bend = math.sqrt(max(0, L*L-(d.length/2)**2)); out = Vector((a*.75, .35, -.55)).normalized()
            out = (out-d.normalized()*out.dot(d.normalized())).normalized() if d.length > .01 else out
            E = mid+out*bend; W = H-(H-E).normalized()*.05
            tube([S, S.lerp(E, .6), E, E.lerp(W, .6), W], .066, tp, [1.15, 1.05, .98, .9, .85]); ball(S, .078, tp)
            ball(H, (.058, .058, .066), sk); ball(H+Vector((-a*.045, -.02, .03)), (.02, .022, .036), sk, (0, a*.5, 0))
        hz = sh+.31; tube([F(0, lf, sh), F(0, lf+.01, hz-.1)], .065, sk)
        headstart = set(bpy.data.objects); R = .205
        ball((0, 0, 0), (R*.97, R*.94, R*1.06), sk)
        for a in (-1, 1):
            ball((a*R*.96, .01, -.01), (.03, .04, .052), sk); ey = -R*.83
            if blink: tube([(a*.075-.034, ey-.03, .018), (a*.075, ey-.038, .008), (a*.075+.034, ey-.03, .018)], .007, mat("black"))
            else:
                ball((a*.075, ey, .02), (.044, .032, .05), mat("white", "gloss")); ball((a*.072, ey-.026, .016), (.024, .012, .029), mat("black", "gloss"))
                ball((a*.072+.009, ey-.037, .027), .0065, glow((1, 1, 1), 2))
            dz = dict(happy=(.006, .0), flat=(0, 0), worried=(.022, -.012), wow=(.03, .02))[mood]
            tube([(a*.04, -R*.93, .087+dz[0]), (a*.078, -R*.9, .097+dz[1]+.004), (a*.115, -R*.78, .083+dz[1])], .0105, hr)
            if s.glasses:
                bpy.ops.mesh.primitive_torus_add(major_radius=.062, minor_radius=.0055, location=(a*.077, -R*1.03, .018), rotation=(math.pi/2, 0, a*.2)); _done(bpy.context.object, mat("black", "gloss"))
        if s.glasses: tube([(-.02, -R*1.06, .03), (.02, -R*1.06, .03)], .005, mat("black", "gloss"))
        ball((0, -R*.99, -.03), (.026, .03, .024), sk)
        if s.beard: ball((0, -.028, -.085), (R*.93, R*.9, R*.68), hr); ball((0, -R*.86, -.098), (.062, .045, .03), sk)
        my = -R*.93 if not s.beard else -R*1.075; mz = -.1
        if mood == "wow": ball((0, my+.012, mz-.01), (.026, .02, .034), mat((.12, .01, .01)))
        else:
            c = dict(happy=-.02, flat=-.001, worried=.015)[mood]; tube([(-.045, my+.012, mz-c), (0, my-.003, mz+c*.4), (.045, my+.012, mz-c)], .0075, mat((.25, .05, .035)))
        if not s.cap or s.style == "bun":
            ball((0, .04, .055), (R*1.05, R*.98, R*.98), hr)
        if s.style == "bun": ball((0, .07, .265), (.09, .09, .08), hr)
        if s.style == "long": ball((0, .09, -.07), (R*1.02, R*.72, R*1.2), hr)
        if s.style == "short" and not s.cap:
            for i in range(5): ball((-.12+i*.06, -.085, .19+.018*(2-abs(i-2))), (.055, .07, .04), hr, (.4, 0, 0))
        if s.cap: ball((0, .035, .095), (R*1.06, R*1.02, R*.84), mat(s.cap, "fabric")); ball((0, -R*.98, .135), (.13, .13, .016), mat(s.cap, "fabric"), (.12, 0, 0))
        head = [o for o in bpy.data.objects if o not in headstart]
        he = group(head, F(0, lf+.02, hz+.02), (-look[1], 0, look[0]))
        for o in head: o.parent = he
        body = [o for o in bpy.data.objects if o not in before]
        if holding is not None and holding.parent is None: body.append(holding)
        e = group(body, (loc[0], loc[1], 0), (0, 0, facing)); s.objs = [o for o in bpy.data.objects if o not in before]
        if holding is not None: s.objs += [holding, *holding.children_recursive]
        return e
    def clear(s):
        names = {o.name for o in s.objs}; s.objs = []
        for n in names: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
        bpy.ops.outliner.orphans_purge(do_recursive=True)

# ---------- light and camera ----------
def _light(kind, loc, power, color, size=1.5, aim=None):
    bpy.ops.object.light_add(type=kind, location=loc); o = bpy.context.object; o.data.energy = power; o.data.color = color
    if kind == "AREA": o.data.size = size
    if aim is not None: o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o

def light(mood="warm", aim=(0, 0, 1.1)):
    """warm = the fix, evening lamp. cold = the problem, blue night. day = winter morning. dusk = outdoors with the van."""
    P = dict(warm=((190, (1, .77, .52)), (45, (.5, .65, 1)), (.30, .27, .30), .55), cold=((95, (.72, .84, 1)), (60, (.3, .48, 1)), (.10, .17, .34), .6),
             day=((210, (1, .96, .9)), (50, (.7, .82, 1)), (.62, .72, .88), .8), dusk=((420, (1, .62, .36)), (170, (.4, .5, 1)), (.10, .13, .34), .55))[mood]
    k = 2.0 if mood == "dusk" else 1
    _light("AREA", (2.1*k, -2.6*k, 2.6*k), P[0][0]*(1.6 if k > 1 else 1), P[0][1], 1.6*k, aim)
    _light("AREA", (-2.2*k, -1.4*k, 2.1*k), P[1][0], P[1][1], 2.2*k, aim); _light("AREA", (-.8*k, 1.7*k, 2.5*k), P[1][0]*.8, P[0][1], .8*k, aim)
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*P[2], 1); bg.inputs[1].default_value = P[3]

def camera(pos, aim, lens=45, blur=None):
    """blur = f-stop such as 1.2 for a soft background (focus on aim), None = all sharp."""
    s = bpy.context.scene
    if s.camera is None: bpy.ops.object.camera_add(); s.camera = bpy.context.object
    c = s.camera; c.location = pos; c.rotation_euler = (Vector(aim)-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    c.data.sensor_fit = "VERTICAL"; c.data.sensor_height = 36; c.data.lens = lens
    c.data.dof.use_dof = blur is not None
    if blur: c.data.dof.aperture_fstop = blur; c.data.dof.focus_distance = (Vector(aim)-Vector(pos)).length

def ease(t): t = max(0, min(1, t)); return t*t*(3-2*t)
def mix(a, b, t): return tuple(x+(y-x)*t for x, y in zip(a, b)) if isinstance(a, (tuple, list)) else a+(b-a)*t

# ---------- rendering ----------
MAX_FRAMES = 150   # whole video; about 18 s a frame on the 2-core cloud workspace, so about 45 minutes

def run(slug, shots):
    """shots = {name: (number_of_frames, build)}. build() makes the set once and returns frame(i, t) with t 0..1, which poses
    people and camera for that drawing. Command line: --check (first/middle/last of each shot, small and fast), --shot NAME.
    Finished frames are skipped, so a stopped render carries on where it was; --redo renders them again."""
    ap = argparse.ArgumentParser(); ap.add_argument("--check", action="store_true"); ap.add_argument("--shot", action="append"); ap.add_argument("--redo", action="store_true")
    a = ap.parse_args(); total = sum(n for n, _ in shots.values())
    print(f"{len(shots)} shots, {total} frames, about {total*18/60:.0f} min to render", flush=True)
    if total > MAX_FRAMES: raise SystemExit(f"Over the {MAX_FRAMES}-frame budget. Shorten the moves; hold the last frame in Remotion instead.")
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    for name, (n, build) in shots.items():
        if a.shot and name not in a.shot: continue
        out = os.path.join(root, "out/blender-check" if a.check else "public/blender", slug, name); os.makedirs(out, exist_ok=True)
        todo = sorted({0, n//2, n-1}) if a.check else range(n)
        todo = [i for i in todo if a.redo or a.check or not os.path.exists(f"{out}/{i:03d}.jpg")]
        if not todo: continue
        reset(); frame = build(); s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"
        c.samples = 8; c.use_adaptive_sampling = True; c.adaptive_threshold = .1; c.use_fast_gi = True; c.fast_gi_method = "REPLACE"; c.ao_bounces_render = 1; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
        c.max_bounces = 3; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
        s.render.resolution_x, s.render.resolution_y = 1080, 1920; s.render.resolution_percentage = 30 if a.check else 67
        s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .5
        s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 93
        for i in todo:
            t0 = time.time(); frame(i, i/max(1, n-1)); tmp = f"{out}/_tmp.jpg"; s.render.filepath = tmp; bpy.ops.render.render(write_still=True)
            os.replace(tmp, f"{out}/{i:03d}.jpg"); print(f"{name} {i+1}/{n} {time.time()-t0:.0f}s", flush=True)
