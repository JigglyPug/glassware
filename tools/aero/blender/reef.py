"""Aqua underwater, in Blender (Cycles): a coral reef seen from just above the sand, looking up toward the bright surface.

    python3 tools/aero/blender/reef.py --out f.exr [--w 1920 --h 1080 --samples 96 --night 0 --wax 1,1,1 --phone 0]

Linear HDR out. The wax colour goes only into the glossy orbs' cores and, at night, the jellyfish glow (see lib.py),
so build.py can render it at black and white wax and the script recolours it from the page's art.
"""
import argparse, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import lib

ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True); ap.add_argument('--w', type=int, default=1920); ap.add_argument('--h', type=int, default=1080)
ap.add_argument('--samples', type=int, default=96); ap.add_argument('--night', type=float, default=0.0)
ap.add_argument('--wax', default='1,1,1'); ap.add_argument('--phone', type=int, default=0); ap.add_argument('--top', type=int, default=0)
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
W = tuple(float(v) for v in a.wax.split(','))
N = a.night
mix = lambda d, n: d + (n - d) * N
SURF = 10.0

sc = lib.reset(a.w, a.h, a.samples)
cam = lib.camera(sc, 0.9, 0.0, 0.16, 2.4, a.w, a.h) if a.phone else lib.camera(sc, 0.55, 0.0, 0.14, 2.4, a.w, a.h)
lib.lens(cam, 9.0, 0.7)                                          # sharp on the reef, near bubbles go soft
if a.top: cam.location = (0, 8, 5); cam.rotation_euler = (0, 0, 0); cam.data.dof.use_dof = False   # looking straight down at the sand (diagnostics)

# ── the water: a world volume that scatters the sunlight into shafts and turns the distance blue ──
world = bpy.data.worlds.new('water'); sc.world = world; world.use_nodes = True
wt = world.node_tree; wt.nodes.clear()
wo = wt.nodes.new('ShaderNodeOutputWorld')
bg = wt.nodes.new('ShaderNodeBackground')
bg.inputs['Color'].default_value = (*([0.55, 0.85, 1.0] if N < 0.5 else [0.02, 0.05, 0.12]), 1); bg.inputs['Strength'].default_value = mix(3.2, 0.45)
# absorption tints with distance without any haze (red goes first, then green); a little scatter makes the beams
absn = wt.nodes.new('ShaderNodeVolumeAbsorption'); absn.inputs['Color'].default_value = (0.18, 0.6, 0.86, 1); absn.inputs['Density'].default_value = mix(0.045, 0.06)
scat = wt.nodes.new('ShaderNodeVolumeScatter'); scat.inputs['Color'].default_value = (0.5, 0.85, 1.0, 1); scat.inputs['Density'].default_value = mix(0.0022, 0.004)
scat.inputs['Anisotropy'].default_value = 0.82
vol = wt.nodes.new('ShaderNodeAddShader'); wt.links.new(absn.outputs[0], vol.inputs[0]); wt.links.new(scat.outputs[0], vol.inputs[1])
wt.links.new(bg.outputs[0], wo.inputs['Surface'])
# The water is a box from under the sand to just below the surface, not a volume on the whole world: a shadow ray
# toward the sun would cross endless water there, and no sunlight would ever reach the reef.
wm, wnt, wout = lib.node_mat('watervolume')
for n in (absn, scat, vol): pass
wa = wnt.nodes.new('ShaderNodeVolumeAbsorption'); wa.inputs['Color'].default_value = absn.inputs['Color'].default_value; wa.inputs['Density'].default_value = absn.inputs['Density'].default_value
ws = wnt.nodes.new('ShaderNodeVolumeScatter'); ws.inputs['Color'].default_value = scat.inputs['Color'].default_value; ws.inputs['Density'].default_value = scat.inputs['Density'].default_value
ws.inputs['Anisotropy'].default_value = scat.inputs['Anisotropy'].default_value
wadd = wnt.nodes.new('ShaderNodeAddShader'); wnt.links.new(wa.outputs[0], wadd.inputs[0]); wnt.links.new(ws.outputs[0], wadd.inputs[1])
wnt.links.new(wadd.outputs[0], wout.inputs['Volume'])
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
box = lib.mesh_obj('water', bm); box.scale = (140, 140, SURF + 2.0 - 0.2); box.location = (0, 20, (SURF - 0.2 - 2.0) / 2)
box.data.materials.append(wm)

sunc = (1.0, 0.97, 0.9) if N < 0.5 else (0.45, 0.6, 1.0)
lib.sun('sun', (0.12, -0.55, -1.0), mix(4.4, 0.6), sunc, angle=0.006)   # sharp, so the web of light on the sand stays a web   # ahead and high: the rays fan down toward you
# soft light from the bright surface overhead
ld = bpy.data.lights.new('sky', 'AREA'); ld.energy = mix(1900, 300); ld.size = 60; ld.color = (0.6, 0.9, 1.0) if N < 0.5 else (0.2, 0.35, 0.7)
sk = lib.link(bpy.data.objects.new('sky', ld)); sk.location = (0, 20, SURF - 0.3)

# the surface seen from below: rippled water that refracts the sky (it lets the sun through; the shafts come from
# the gobo under it)
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=300, y_segments=300, size=60)
surf = lib.mesh_obj('surface', bm); surf.location = (0, 20, SURF)
lib.displace(surf, 0.35, 1.6, 'CLOUDS', 2)
for f in surf.data.polygons: f.use_smooth = True
m, nt, p = lib.principled('water', color=(0.85, 0.97, 1.0), rough=0.12, transmission=1.0, ior=1.333)   # a little rough: the reef's reflection in it blurs to colour, not clutter
surf.data.materials.append(m)
surf.visible_shadow = False
# the gobo: the web of sunlight a rippled surface throws, as holes in a plane only the light sees
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60)
gobo = lib.mesh_obj('gobo', bm); gobo.location = (0, 20, SURF - 0.6)
gm, gnt, gout = lib.node_mat('gobo')
vo = gnt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 0.8
tc = gnt.nodes.new('ShaderNodeTexCoord'); ns = gnt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 0.8; ns.inputs['Detail'].default_value = 3
mixv = gnt.nodes.new('ShaderNodeVectorMath'); mixv.operation = 'MULTIPLY_ADD'; mixv.inputs[1].default_value = (0.5, 0.5, 0.5)
gnt.links.new(ns.outputs['Color'], mixv.inputs[0]); gnt.links.new(tc.outputs['Object'], mixv.inputs[2]); gnt.links.new(mixv.outputs[0], vo.inputs['Vector'])
ramp = gnt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (1, 1, 1, 1)
ramp.color_ramp.elements[1].position = 0.12; ramp.color_ramp.elements[1].color = (0.3, 0.3, 0.3, 1)
gnt.links.new(vo.outputs['Distance'], ramp.inputs[0])
bands = gnt.nodes.new('ShaderNodeTexNoise'); bands.inputs['Scale'].default_value = 0.09; bands.inputs['Detail'].default_value = 1
gnt.links.new(tc.outputs['Object'], bands.inputs['Vector'])
br = gnt.nodes.new('ShaderNodeValToRGB'); br.color_ramp.elements[0].position = 0.35; br.color_ramp.elements[0].color = (0.45, 0.45, 0.45, 1)
br.color_ramp.elements[1].position = 0.65; br.color_ramp.elements[1].color = (1, 1, 1, 1)
gnt.links.new(bands.outputs['Fac'], br.inputs[0])
mul = gnt.nodes.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
gnt.links.new(ramp.outputs[0], mul.inputs['A']); gnt.links.new(br.outputs[0], mul.inputs['B'])
tr = gnt.nodes.new('ShaderNodeBsdfTransparent'); gnt.links.new(mul.outputs['Result'], tr.inputs['Color']); gnt.links.new(tr.outputs[0], gout.inputs['Surface'])
gobo.data.materials.append(gm)
gobo.visible_camera = False; gobo.visible_glossy = False   # the camera and reflections never see it; the light does

# ── the sea floor: pale sand with soft ripples ──
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=240, y_segments=240, size=45)
floor = lib.mesh_obj('floor', bm); floor.location = (0, 30, 0)
lib.displace(floor, 0.9, 6.0, 'CLOUDS', 2); lib.displace(floor, 0.12, 0.7, 'CLOUDS', 1)
for f in floor.data.polygons: f.use_smooth = True
sm, snt, sp = lib.principled('sand', color=(0.62, 0.62, 0.56), rough=0.85)
wave = snt.nodes.new('ShaderNodeTexWave'); wave.inputs['Scale'].default_value = 1.4; wave.inputs['Distortion'].default_value = 6; wave.inputs['Detail'].default_value = 3
bump = snt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
snt.links.new(wave.outputs['Fac'], bump.inputs['Height']); snt.links.new(bump.outputs[0], sp.inputs['Normal'])
floor.data.materials.append(sm)

rnd = random.Random(11)
def on_floor(x, y): return 0.0   # the displacement is gentle; pieces sit a little into the sand

# ── coral materials: vivid, lit from inside by subsurface light, a little wet on top ──
def coral(name, col, rough=0.45, radius=(1.0, 0.35, 0.2), scale=0.12, pattern='brain'):
    m, nt, p = lib.principled(name, color=col, rough=rough, sss=0.45, sss_radius=radius, sss_scale=scale, coat=0.25)
    if pattern:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        if pattern == 'brain':
            vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 7
            ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3; ns.inputs['Detail'].default_value = 4
            add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'MULTIPLY_ADD'; add.inputs[1].default_value = (0.35, 0.35, 0.35)
            nt.links.new(ns.outputs['Color'], add.inputs[0]); nt.links.new(tc.outputs['Object'], add.inputs[2]); nt.links.new(add.outputs[0], vo.inputs['Vector'])
            h = vo.outputs['Distance']
        else:
            vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 22; nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
            h = vo.outputs['Distance']
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.6; b.inputs['Distance'].default_value = 0.05
        nt.links.new(h, b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
        # the grooves a shade deeper than the ridges
        cr = nt.nodes.new('ShaderNodeMix'); cr.data_type = 'RGBA'
        cr.inputs['A'].default_value = (col[0] * 0.55, col[1] * 0.5, col[2] * 0.6, 1); cr.inputs['B'].default_value = (*col, 1)
        g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 7.0; g.use_clamp = True
        nt.links.new(h, g.inputs[0]); nt.links.new(g.outputs[0], cr.inputs['Factor']); nt.links.new(cr.outputs['Result'], p.inputs['Base Color'])
    return m

PAL = {'pink': (1.0, 0.28, 0.55), 'orange': (1.0, 0.45, 0.08), 'violet': (0.55, 0.3, 1.0), 'yellow': (1.0, 0.86, 0.2),
       'blue': (0.2, 0.6, 1.0), 'red': (0.95, 0.15, 0.12), 'lime': (0.55, 1.0, 0.25), 'teal': (0.1, 0.85, 0.75), 'peach': (1.0, 0.62, 0.45)}
rockm, _, _ = lib.principled('rock', color=(0.42, 0.38, 0.46), rough=0.8)

# templates for the scatter: a coral polyp (a short tube with a pale tip) and a tuft of soft coral
def _polyp(name, col):
    m, _, _ = lib.principled(name, color=col, rough=0.4, sss=0.5, sss_radius=(1, .5, .3), sss_scale=0.02, coat=0.3, emission=col, emit=mix(0.0, 0.8))
    o = lib.tube(name, [(0, 0, 0), (0, 0, 0.5), (0, 0, 1.0)], [0.35, 0.3, 0.42], m, res=3); o.scale = (0.14, 0.14, 0.22); return o
POLYP = {c: _polyp('polyp-' + c, PAL[c]) for c in ('pink', 'lime', 'yellow', 'violet', 'teal', 'orange')}
def _tuft():
    m, _, _ = lib.principled('tuft', color=(0.75, 0.35, 0.95), rough=0.5, sss=0.5, sss_radius=(1, .5, 1), sss_scale=0.03)
    pts = [(0, 0, 0), (0.1, 0.05, 0.5), (0.05, -0.05, 1.0)]
    o = lib.tube('tuft', pts, [0.18, 0.12, 0.05], m, res=4); o.scale = (0.35, 0.35, 0.7); return o
TUFT = _tuft()
POLYPS = list(POLYP.values())

def rock(x, y, r):
    o = lib.sphere(f'rock{x:.0f}{y:.0f}', (x, y, -r * 0.35), r, rockm, subdiv=5, scale=(1.2, 1.0, 0.6))
    lib.displace(o, r * 0.35, r * 0.6, 'CLOUDS', 3)
    k = int(abs(x * 7 + y * 3)) % len(POLYPS)
    lib.scatter(o, POLYPS[k], int(260 * r * r), seed=int(abs(x * 13 + y)), size=1.0, size_rand=0.6)
    lib.scatter(o, TUFT, int(40 * r * r), seed=int(abs(x * 3 + y * 11)), size=1.0, size_rand=0.5)
    return o

def brain(x, y, z, r, colname):
    o = lib.sphere(f'brain{x:.1f}', (x, y, z), r, coral('brain-' + colname, PAL[colname]), subdiv=6, scale=(1, 1, 0.72))
    lib.displace(o, r * 0.22, r * 0.9, 'CLOUDS', 3); lib.displace(o, r * 0.05, r * 0.15, 'VORONOI')
    lib.scatter(o, POLYPS[int(abs(x * 5 + y)) % len(POLYPS)], int(90 * r * r), seed=int(abs(x * 17 + y * 5)), size=0.7, size_rand=0.6)
    return o

def staghorn(x, y, z, colname, size=1.0, seed=0):
    m = coral('stag-' + colname, PAL[colname], pattern='polyp', scale=0.06)
    # live branching coral is paler at the growing tips
    nt = m.node_tree; p = nt.nodes['Principled BSDF']; base = p.inputs['Base Color'].links[0].from_node if p.inputs['Base Color'].links else None
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    tip = nt.nodes.new('ShaderNodeMix'); tip.data_type = 'RGBA'; tip.inputs['B'].default_value = (1, 0.95, 0.85, 1)
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.55; mr.inputs['From Max'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.65
    nt.links.new(sep.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs[0], tip.inputs['Factor'])
    if base: nt.links.new(base.outputs['Result'], tip.inputs['A'])
    else: tip.inputs['A'].default_value = (*PAL[colname], 1)
    nt.links.new(tip.outputs['Result'], p.inputs['Base Color'])
    r = random.Random(seed)
    def branch(p, d, length, rad, depth):
        pts, radii = [p], [rad]
        q = Vector(p)
        for i in range(4):
            d = (d + Vector((r.uniform(-.25, .25), r.uniform(-.25, .25), r.uniform(0, .2)))).normalized()
            q = q + d * length / 4; pts.append(tuple(q)); radii.append(rad * (1 - 0.18 * (i + 1)))
        o = lib.tube('stag', pts, radii, m, res=6)
        o.data.bevel_resolution = 3
        if depth > 0:
            for k in range(2):
                nd = (d + Vector((r.uniform(-.7, .7), r.uniform(-.7, .7), r.uniform(.1, .5)))).normalized()
                branch(tuple(q), nd, length * 0.7, rad * 0.62, depth - 1)
    for k in range(6):
        ang = k / 6 * math.tau + r.uniform(0, .5)
        d = Vector((math.cos(ang) * 0.5, math.sin(ang) * 0.5, 1.0)).normalized()
        branch((x, y, z), d, 1.1 * size, 0.13 * size, 2)

def sponges(x, y, z, colname, n=5, seed=0):
    r = random.Random(seed)
    m, nt, p = lib.principled('sponge-' + colname, color=PAL[colname], rough=0.7, sss=0.3, sss_radius=(1, .4, .2), sss_scale=0.08)
    # a pitted, porous surface instead of smooth plastic
    vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 30; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.8; b.inputs['Distance'].default_value = 0.03; b.invert = True
    nt.links.new(vo.outputs['Distance'], b.inputs['Height']); nt.links.new(b.outputs[0], p.inputs['Normal'])
    for i in range(n):
        h = r.uniform(0.7, 1.8); rad = r.uniform(0.14, 0.24)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=24, radius1=rad * 0.8, radius2=rad, depth=h)
        o = lib.mesh_obj('sponge', bm); o.location = (x + r.uniform(-.4, .4), y + r.uniform(-.4, .4), z + h / 2)
        o.rotation_euler = (r.uniform(-.2, .2), r.uniform(-.2, .2), 0); o.data.materials.append(m)
        sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = 0.04
        lib.subsurf(o, 1)
        for f in o.data.polygons: f.use_smooth = True

def fan(x, y, z, colname, size=2.0, rot=0.0):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=size / 2)
    o = lib.mesh_obj('fan', bm); o.location = (x, y, z + size / 2); o.rotation_euler = (math.pi / 2, 0, rot)
    lib.displace(o, 0.25, 0.8, 'CLOUDS', 2)
    m, nt, p = lib.principled('fan-' + colname, color=PAL[colname], rough=0.6, sss=0.3, sss_radius=(1, .3, .2), sss_scale=0.05)
    tc = nt.nodes.new('ShaderNodeTexCoord'); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 9
    nt.links.new(tc.outputs['Object'], vo.inputs['Vector'])
    # the lattice: solid along the edges of the cells, open inside, fading out at the fan's rim
    th = nt.nodes.new('ShaderNodeMath'); th.operation = 'LESS_THAN'; th.inputs[1].default_value = 0.06; nt.links.new(vo.outputs['Distance'], th.inputs[0])
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    sc2 = nt.nodes.new('ShaderNodeMapping'); sc2.inputs['Scale'].default_value = (1 / (size * 0.55),) * 3
    nt.links.new(tc.outputs['Object'], sc2.inputs['Vector']); nt.links.new(sc2.outputs[0], gr.inputs['Vector'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; nt.links.new(th.outputs[0], mul.inputs[0]); nt.links.new(gr.outputs['Fac'], mul.inputs[1])
    g2 = nt.nodes.new('ShaderNodeMath'); g2.operation = 'GREATER_THAN'; g2.inputs[1].default_value = 0.02; nt.links.new(mul.outputs[0], g2.inputs[0])
    nt.links.new(g2.outputs[0], p.inputs['Alpha'])
    o.data.materials.append(m)

def anemone(x, y, z, colname, r0=0.35, seed=0):
    r = random.Random(seed)
    m, nt, p = lib.principled('anem-' + colname, color=PAL[colname], rough=0.35, sss=0.6, sss_radius=(1, .5, .3), sss_scale=0.06, coat=0.4,
                              emission=PAL[colname], emit=mix(0.0, 1.2))
    lib.sphere('anembase', (x, y, z), r0, m, subdiv=3, scale=(1, 1, 0.6))
    for k in range(28):
        ang = k / 28 * math.tau; rr = r0 * r.uniform(0.3, 0.9)
        b = Vector((x + math.cos(ang) * rr, y + math.sin(ang) * rr, z + r0 * 0.4))
        d = Vector((math.cos(ang) * 0.5, math.sin(ang) * 0.5, 1.0)).normalized()
        pts = [tuple(b)]
        q = Vector(b)
        L = r.uniform(0.45, 0.75)
        for i in range(4):
            d = (d + Vector((r.uniform(-.2, .2), r.uniform(-.2, .2), -0.05 * i))).normalized(); q = q + d * L / 4; pts.append(tuple(q))
        lib.tube('tent', pts, [0.035, 0.033, 0.03, 0.026, 0.02], m, res=5)

def seagrass(x, y, n=10, seed=0, tall=2.5):
    r = random.Random(seed)
    m, nt, p = lib.principled('grass', color=(0.2, 0.75, 0.25), rough=0.5, sss=0.4, sss_radius=(0.4, 1.0, 0.3), sss_scale=0.05)
    for i in range(n):
        bx, by = x + r.uniform(-1.2, 1.2), y + r.uniform(-1.2, 1.2); h = r.uniform(0.5, 1.0) * tall
        lean = Vector((r.uniform(-.3, .3), r.uniform(-.3, .3), 0))
        pts = [(bx + lean.x * (t ** 2) * h, by + lean.y * (t ** 2) * h, t * h) for t in (0, .25, .5, .75, 1)]
        lib.ribbon('blade', pts, 0.05, m, twist=r.uniform(-1, 1))

def fish(x, y, z, kind, s=1.0, heading=0.0, seed=0):
    r = random.Random(seed)
    if kind == 'clown':
        m, nt, p = lib.principled('clown', color=(1.0, 0.38, 0.02), rough=0.3, coat=0.5, sss=0.2, sss_radius=(1, .4, .2), sss_scale=0.02)
        tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
        wv = nt.nodes.new('ShaderNodeMath'); wv.operation = 'SINE'; mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MULTIPLY'; mx.inputs[1].default_value = 9.0
        nt.links.new(sep.outputs['X'], mx.inputs[0]); nt.links.new(mx.outputs[0], wv.inputs[0])
        st = nt.nodes.new('ShaderNodeMath'); st.operation = 'GREATER_THAN'; st.inputs[1].default_value = 0.82; nt.links.new(wv.outputs[0], st.inputs[0])
        cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['A'].default_value = (1.0, 0.38, 0.02, 1); cm.inputs['B'].default_value = (0.97, 0.97, 0.95, 1)
        nt.links.new(st.outputs[0], cm.inputs['Factor']); nt.links.new(cm.outputs['Result'], p.inputs['Base Color'])
        body = (0.34, 0.12, 0.2)
    elif kind == 'tang':
        m, nt, p = lib.principled('tang', color=(0.05, 0.3, 0.95), rough=0.3, coat=0.5); body = (0.3, 0.07, 0.24)
    else:
        m, nt, p = lib.principled('yellow', color=(1.0, 0.82, 0.05), rough=0.3, coat=0.5); body = (0.26, 0.06, 0.26)
    bx, by, bz = body
    o = lib.sphere('fish', (x, y, z), 1.0, m, subdiv=4, scale=(bx * s, by * s, bz * s)); o.rotation_euler = (0, 0, heading)
    # tail fin and a dorsal fin, thin and a little see-through
    fm, _, _ = lib.principled('fin', color=m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3], rough=0.3, sss=0.3, transmission=0.3)
    back = Vector((-math.cos(heading), -math.sin(heading), 0))
    t = lib.sphere('tail', (x + back.x * bx * s * 1.15, y + back.y * bx * s * 1.15, z), 1.0, fm, subdiv=3, scale=(bx * s * 0.35, by * s * 0.15, bz * s * 0.95))
    t.rotation_euler = (0, 0, heading)
    eye, _, _ = lib.principled('eye', color=(0.01, 0.01, 0.01), rough=0.05, coat=1.0)
    fwd = -back; side = Vector((-fwd.y, fwd.x, 0))
    for sgn in (1, -1):
        lib.sphere('eye', (x + fwd.x * bx * s * 0.62 + side.x * by * s * 0.7 * sgn, y + fwd.y * bx * s * 0.62 + side.y * by * s * 0.7 * sgn, z + bz * s * 0.2), by * s * 0.42, eye, subdiv=2)

def jelly(x, y, z, r, tint):
    m, nt, p = lib.principled('jelly', color=tint, rough=0.15, transmission=0.85, ior=1.34, sss=0.3, sss_radius=(.5, .8, 1), sss_scale=0.1,
                              emission=tint, emit=mix(0.0, 5.0))
    bell = lib.sphere('bell', (x, y, z), r, m, subdiv=4, scale=(1, 1, 0.7))
    cut = bell.modifiers.new('b', 'BOOLEAN')  # a dome: keep the top half
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2 * r * 1.2); box = lib.mesh_obj('cut', bm); box.location = (x, y, z - r * 1.2); box.hide_render = True
    cut.object = box; cut.operation = 'DIFFERENCE'
    sol = bell.modifiers.new('s', 'SOLIDIFY'); sol.thickness = r * 0.08
    rr = random.Random(int(x * 10))
    for k in range(8):
        ang = k / 8 * math.tau; b = Vector((x + math.cos(ang) * r * 0.6, y + math.sin(ang) * r * 0.6, z))
        pts = [tuple(b + Vector((math.sin(i * 1.3 + k) * 0.08 * i, math.cos(i * 1.1 + k) * 0.06 * i, -i * r * 0.7))) for i in range(5)]
        lib.tube('tent', pts, [0.02, 0.018, 0.015, 0.012, 0.008], m, res=6)

# ── glossy orbs in the wax colour: a clear glass shell with a soft glowing core of wax ──
shell = lib.glass('orbglass', ior=1.33)   # a clear shell: a bright rim and highlight over the core
core, _, _ = lib.principled('orbcore', color=W, rough=0.08, sss=0.15, sss_radius=(1, 1, 1), sss_scale=0.2, coat=1.0, emission=W, emit=mix(0.3, 2.0))
def orb(x, y, z, r):
    lib.sphere('orb', (x, y, z), r, shell, subdiv=5)
    lib.sphere('orbcore', (x, y, z), r * 0.86, core, subdiv=5)

bubm = lib.glass('air', ior=1.0 / 1.333, film=320)
def bubbles(x, y, seed=0, n=18):
    r = random.Random(seed); z = 0.4
    for i in range(n):
        z += r.uniform(0.35, 0.75) + i * 0.02; rad = r.uniform(0.04, 0.12) * (1 + i * 0.03)
        if z > SURF - 0.3: break
        lib.sphere('bub', (x + math.sin(i * 0.9 + seed) * 0.15, y + math.cos(i * 1.3 + seed) * 0.15, z), rad, bubm, subdiv=3)

# ── the reef: mounds of rock covered in coral, left and right, open sand and water in the middle ──
for (x, y, r) in [(-5.5, 11, 2.4), (-2.6, 8, 1.5), (5.2, 12, 2.8), (2.6, 7.6, 1.2), (-10.5, 18, 3.6), (10, 19, 3.4), (0.5, 17, 2.0)]:
    rock(x, y, r)
brain(-5.5, 11, 1.2, 1.3, 'pink'); brain(5.0, 12.2, 1.4, 1.5, 'violet'); brain(-2.5, 8.1, 0.7, 0.8, 'yellow'); brain(10, 19, 1.9, 2.0, 'blue')
brain(-10.2, 18.2, 2.0, 2.1, 'peach'); brain(1.2, 17.2, 1.2, 1.0, 'orange'); brain(7.0, 10.4, 0.4, 0.6, 'red')
staghorn(-6.6, 10.6, 1.9, 'orange', 1.0, 1); staghorn(5.6, 11.4, 2.5, 'yellow', 1.1, 2); staghorn(-0.5, 6.8, 0.1, 'violet', 0.9, 3)
staghorn(-9.5, 17, 3.2, 'pink', 1.2, 4); staghorn(8.5, 18.5, 3.5, 'lime', 1.2, 5)
sponges(3.4, 8.4, 0.3, 'orange', 5, 1); sponges(-4.0, 9.5, 0.6, 'yellow', 4, 2); sponges(11.5, 16, 1.0, 'violet', 6, 3)
fan(-7.5, 13.5, 1.0, 'violet', 2.6, 0.3); fan(7.2, 14.5, 1.2, 'red', 2.2, -0.4); fan(-1.5, 18.5, 0.8, 'pink', 2.0, 0.1)
anemone(-2.6, 7.5, 0.55, 'pink', 0.35, 1); anemone(2.7, 7.2, 0.4, 'teal', 0.32, 2); anemone(6.2, 9.8, 0.6, 'lime', 0.3, 3)
rr = random.Random(5)
cols = list(PAL)
for i in range(26):   # more of the reef, scattered further back so it fills toward the distance
    x = rr.uniform(-16, 16); y = rr.uniform(9, 30)
    if abs(x) < 2.2 and y < 14: continue
    k = rr.random(); c = cols[i % len(cols)]
    if k < 0.35: rock(x, y, rr.uniform(0.9, 2.2)); brain(x, y, rr.uniform(0.3, 0.9), rr.uniform(0.6, 1.4), c)
    elif k < 0.6: staghorn(x, y, 0.0, c, rr.uniform(0.7, 1.2), 20 + i)
    elif k < 0.8: sponges(x, y, 0.0, c, rr.randint(3, 6), 30 + i)
    else: fan(x, y, 0.0, c, rr.uniform(1.6, 2.6), rr.uniform(-.6, .6))
# close to the camera, low in the picture: a few pieces so the reef starts under you, not in the distance
brain(-3.4, 5.2, 0.0, 0.7, 'lime'); anemone(3.2, 5.0, 0.15, 'pink', 0.3, 7); sponges(-1.6, 4.8, -0.1, 'red', 3, 8); staghorn(1.8, 4.6, 0.0, 'violet', 0.6, 9)
for (x, y, s) in [(-8, 15, 3), (-3.5, 13, 4), (4, 15, 5), (8, 12, 6), (0, 11, 7), (-12, 12, 8), (12, 13, 9), (-5, 6, 10), (5, 6.5, 11)]:
    seagrass(x, y, 9, s, 2.2)
for (x, y, z, k, s, hd, sd) in [(-1.5, 7.0, 2.2, 'clown', 1.0, 0.3, 1), (-0.8, 7.6, 2.5, 'clown', 0.9, 0.1, 2), (2.2, 9.0, 3.2, 'tang', 1.1, 2.8, 3),
                                (3.4, 10.2, 3.6, 'tang', 1.0, 3.0, 4), (-3.6, 10.5, 3.0, 'yellow', 1.0, -0.2, 5), (-4.6, 11.5, 3.4, 'yellow', 0.9, 0.2, 6),
                                (1.0, 13.5, 4.5, 'yellow', 0.8, 2.6, 7), (6.0, 13.0, 4.0, 'clown', 0.9, 2.9, 8), (-6.5, 14.0, 4.6, 'tang', 0.9, 0.4, 9)]:
    fish(x, y, z, k, s, hd, sd)
jelly(-4.2, 12, 6.0, 0.7, (0.6, 0.9, 1.0)); jelly(4.6, 15, 7.2, 0.6, (0.85, 0.65, 1.0))
for (x, y, z, r) in [(-2.2, 9, 4.6, 0.75), (1.6, 7.5, 3.2, 0.5), (3.6, 11, 6.2, 0.9), (-5, 13, 7.6, 0.6), (0.4, 14, 8.4, 0.45), (-1, 6, 2.2, 0.32), (6.2, 12, 3.6, 0.55)]:
    orb(x, y, z, r)
for (x, y, s) in [(-3.6, 9.6, 1), (4.0, 10.5, 2), (-8, 15, 3), (0.8, 12, 4), (8.5, 17, 5)]:
    bubbles(x, y, s)

# ── bubbles everywhere, the look's signature: big soft ones close to the lens, a drift of small ones in the water ──
rb = random.Random(21)
for i in range(14):   # near the lens: out of focus, they turn into glossy bokeh
    lib.sphere('nearbub', (rb.uniform(-1.4, 1.4), rb.uniform(0.9, 2.4), rb.uniform(1.6, 3.8)), rb.uniform(0.04, 0.14), bubm, subdiv=3)
for i in range(120):  # a drift of small ones through the whole scene
    lib.sphere('driftbub', (rb.uniform(-12, 12), rb.uniform(4, 26), rb.uniform(0.8, SURF - 0.8)), rb.uniform(0.02, 0.07), bubm, subdiv=2)
# schools: small bright fish in loose groups, all heading one way
for (cx, cy, cz, kind, n, hd) in [(-2.0, 12.0, 5.0, 'tang', 9, 0.2), (5.0, 16.0, 6.5, 'yellow', 11, 2.9), (-7.0, 17.0, 4.2, 'clown', 5, 0.5)]:
    for i in range(n):
        fish(cx + rb.uniform(-1.6, 1.6), cy + rb.uniform(-1.2, 1.2), cz + rb.uniform(-0.8, 0.8), kind, rb.uniform(0.45, 0.65), hd + rb.uniform(-.15, .15), 100 + i)
# small things on the sand: shells, starfish, pebbles
shellm, _, _ = lib.principled('shell', color=(1.0, 0.86, 0.78), rough=0.25, coat=0.6, sss=0.3, sss_radius=(1, .6, .4), sss_scale=0.02)
starm, _, _ = lib.principled('star', color=(1.0, 0.42, 0.15), rough=0.55, sss=0.3, sss_radius=(1, .4, .2), sss_scale=0.02)
pebm, _, _ = lib.principled('pebble', color=(0.75, 0.72, 0.7), rough=0.45, coat=0.3)
for i in range(60):
    x, y = rb.uniform(-9, 9), rb.uniform(3.5, 16)
    k = rb.random()
    if k < 0.5: lib.sphere('pebble', (x, y, 0.02), rb.uniform(0.04, 0.12), pebm, subdiv=2, scale=(1.3, 1.0, 0.6))
    elif k < 0.8: lib.sphere('shell', (x, y, 0.03), rb.uniform(0.06, 0.12), shellm, subdiv=3, scale=(1.0, 0.8, 0.45))
    else:
        for arm in range(5):
            ang = arm / 5 * math.tau
            lib.tube('arm', [(x, y, 0.05), (x + math.cos(ang) * 0.12, y + math.sin(ang) * 0.12, 0.05), (x + math.cos(ang) * 0.24, y + math.sin(ang) * 0.24, 0.03)], [0.05, 0.035, 0.012], starm, res=4)

sc.render.filepath = a.out
bpy.ops.render.render(write_still=True)
print('wrote', a.out)
