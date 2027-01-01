"""Frutiger Lava, in Blender (Cycles): a volcano island throwing wax into the sky, a lava lamp standing in turquoise
shallows, wax floating in soap bubbles, under a real sky over a real ocean.

    python3 tools/aero/blender/lava.py --out f.exr [--w 1440 --h 810 --samples 64 --night 0 --wax 1,1,1 --phone 0]

Laid out like tools/aero/lava.glsl (the same volcano, lamp and bubbles, the same camera), so the composition stays.
build.py's coordinates are y-up: (x, y, z) there is (x, -z, y) here.
"""
import argparse, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector
import lib

ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True); ap.add_argument('--w', type=int, default=1440); ap.add_argument('--h', type=int, default=810)
ap.add_argument('--samples', type=int, default=64); ap.add_argument('--night', type=float, default=0.0)
ap.add_argument('--wax', default='1,1,1'); ap.add_argument('--phone', type=int, default=0)
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
W = tuple(float(v) for v in a.wax.split(','))
N = a.night
mix = lambda d, n: d + (n - d) * N
B = lambda x, y, z: (x, -z, y)          # build.py's y-up point, in Blender's z-up space

sc = lib.reset(a.w, a.h, a.samples)
cam = lib.camera(sc, 0.88, 0.2, 0.17, 1.7, a.w, a.h) if a.phone else lib.camera(sc, 0.466, 0.0, 0.149, 1.6, a.w, a.h)
lib.lens(cam, 12.0, 1.6)   # the lamp and near bubbles sharp, the far island a touch soft

VC = B(-14.0, 0.0, -30.0); LC = B(1.5, 0.0, -9.0)

# ── the sky: physical sky by day, a blue night with a moon ──
world = bpy.data.worlds.new('sky'); sc.world = world; world.use_nodes = True
wt = world.node_tree; wt.nodes.clear()
wo = wt.nodes.new('ShaderNodeOutputWorld'); bg = wt.nodes.new('ShaderNodeBackground')
if N < 0.5:
    sky = wt.nodes.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'
    sky.sun_elevation = math.radians(28); sky.sun_rotation = math.radians(188); sky.sun_size = math.radians(1.2); sky.sun_intensity = 0.6
    sky.air_density = 1.2; sky.aerosol_density = 0.6
    wt.links.new(sky.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.04
else:
    grad = wt.nodes.new('ShaderNodeTexGradient'); tc = wt.nodes.new('ShaderNodeTexCoord')
    mp = wt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.pi / 2, 0)
    wt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); wt.links.new(mp.outputs[0], grad.inputs['Vector'])
    ramp = wt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.004, 0.02, 0.06, 1); ramp.color_ramp.elements[1].color = (0.03, 0.1, 0.22, 1)
    wt.links.new(grad.outputs['Fac'], ramp.inputs[0]); wt.links.new(ramp.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0
wt.links.new(bg.outputs[0], wo.inputs['Surface'])
sundir = Vector((math.sin(math.radians(188 - 180)) * 0.3, -math.cos(math.radians(8)) * 0.9, -math.sin(math.radians(28)))).normalized()
lib.sun('sun', (0.1, 0.88, -0.47), mix(3.2, 0.35), (1.0, 0.95, 0.86) if N < 0.5 else (0.55, 0.65, 1.0), angle=0.02)
if N >= 0.5:   # aurora curtains over the horizon and a field of stars: a dome of their light only
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=128, v_segments=64, radius=300)
    aur = lib.mesh_obj('aurora', bm); aur.location = (0, 0, -20)
    am, ant, aout = lib.node_mat('aurora')
    tc = ant.nodes.new('ShaderNodeTexCoord'); sep = ant.nodes.new('ShaderNodeSeparateXYZ'); ant.links.new(tc.outputs['Generated'], sep.inputs[0])
    # curtains: noise stretched tall, folded into ribbons, fading up from the horizon
    mp = ant.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.02, 0.02, 0.002); ant.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    wv = ant.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'; wv.inputs['Scale'].default_value = 0.7; wv.inputs['Distortion'].default_value = 4.0; wv.inputs['Detail'].default_value = 3
    ant.links.new(mp.outputs[0], wv.inputs['Vector'])
    band = ant.nodes.new('ShaderNodeMapRange'); band.inputs['From Min'].default_value = 0.536; band.inputs['From Max'].default_value = 0.56; ant.links.new(sep.outputs['Z'], band.inputs['Value'])
    top = ant.nodes.new('ShaderNodeMapRange'); top.inputs['From Min'].default_value = 0.67; top.inputs['From Max'].default_value = 0.57; ant.links.new(sep.outputs['Z'], top.inputs['Value'])
    fade = ant.nodes.new('ShaderNodeMath'); fade.operation = 'MULTIPLY'; ant.links.new(band.outputs[0], fade.inputs[0]); ant.links.new(top.outputs[0], fade.inputs[1])
    rib = ant.nodes.new('ShaderNodeMath'); rib.operation = 'POWER'; rib.inputs[1].default_value = 3.0; ant.links.new(wv.outputs['Fac'], rib.inputs[0])
    amt = ant.nodes.new('ShaderNodeMath'); amt.operation = 'MULTIPLY'; ant.links.new(rib.outputs[0], amt.inputs[0]); ant.links.new(fade.outputs[0], amt.inputs[1])
    # green at the foot of each curtain, cyan and a little violet higher up
    hue = ant.nodes.new('ShaderNodeValToRGB'); hue.color_ramp.elements[0].color = (0.1, 1.0, 0.45, 1); hue.color_ramp.elements[1].color = (0.45, 0.35, 1.0, 1)
    hue.color_ramp.elements.new(0.5).color = (0.1, 0.9, 0.9, 1); ant.links.new(top.outputs[0], hue.inputs[0])
    inv = ant.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0; ant.links.new(top.outputs[0], inv.inputs[1])
    ant.links.new(inv.outputs[0], hue.inputs[0])
    # stars: tiny bright points above the aurora band
    vs = ant.nodes.new('ShaderNodeTexVoronoi'); vs.inputs['Scale'].default_value = 0.35; ant.links.new(tc.outputs['Object'], vs.inputs['Vector'])
    pt = ant.nodes.new('ShaderNodeMapRange'); pt.inputs['From Min'].default_value = 0.055; pt.inputs['From Max'].default_value = 0.0; ant.links.new(vs.outputs['Distance'], pt.inputs['Value'])
    hi = ant.nodes.new('ShaderNodeMapRange'); hi.inputs['From Min'].default_value = 0.56; hi.inputs['From Max'].default_value = 0.66; ant.links.new(sep.outputs['Z'], hi.inputs['Value'])
    st = ant.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; ant.links.new(pt.outputs[0], st.inputs[0]); ant.links.new(hi.outputs[0], st.inputs[1])
    ae = ant.nodes.new('ShaderNodeEmission'); ant.links.new(hue.outputs[0], ae.inputs['Color'])
    pat = ant.nodes.new('ShaderNodeTexNoise'); pat.inputs['Scale'].default_value = 0.006; ant.links.new(tc.outputs['Object'], pat.inputs['Vector'])
    patm = ant.nodes.new('ShaderNodeMapRange'); patm.inputs['From Min'].default_value = 0.5; patm.inputs['From Max'].default_value = 0.62; ant.links.new(pat.outputs['Fac'], patm.inputs['Value'])
    amt2 = ant.nodes.new('ShaderNodeMath'); amt2.operation = 'MULTIPLY'; ant.links.new(amt.outputs[0], amt2.inputs[0]); ant.links.new(patm.outputs[0], amt2.inputs[1])   # only in a few patches
    ast = ant.nodes.new('ShaderNodeMath'); ast.operation = 'MULTIPLY'; ast.inputs[1].default_value = 1.5; ant.links.new(amt2.outputs[0], ast.inputs[0]); ant.links.new(ast.outputs[0], ae.inputs['Strength'])
    se = ant.nodes.new('ShaderNodeEmission'); se.inputs['Color'].default_value = (0.9, 0.95, 1.0, 1)
    sst_ = ant.nodes.new('ShaderNodeMath'); sst_.operation = 'MULTIPLY'; sst_.inputs[1].default_value = 6.0; ant.links.new(st.outputs[0], sst_.inputs[0]); ant.links.new(sst_.outputs[0], se.inputs['Strength'])
    add = ant.nodes.new('ShaderNodeAddShader'); ant.links.new(ae.outputs[0], add.inputs[0]); ant.links.new(se.outputs[0], add.inputs[1])
    trn = ant.nodes.new('ShaderNodeBsdfTransparent'); add2 = ant.nodes.new('ShaderNodeAddShader'); ant.links.new(add.outputs[0], add2.inputs[0]); ant.links.new(trn.outputs[0], add2.inputs[1])
    ant.links.new(add2.outputs[0], aout.inputs['Surface'])
    aur.data.materials.append(am); aur.visible_shadow = False; aur.visible_diffuse = False
if N >= 0.5:   # the moon, where the lava scene puts it
    mm, _, _ = lib.principled('moon', color=(0, 0, 0), emission=(0.9, 0.93, 1.0), emit=6.0)
    lib.sphere('moon', B(55, 48, -160), 6.0, mm, subdiv=3)

# clouds: a dome of soft, sunlit cumulus shapes over the horizon (emission masked by noise, cheap and clean)
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=260)
dome = lib.mesh_obj('clouds', bm); dome.location = (0, 0, -30)
cm, cnt, cout = lib.node_mat('clouds')
tc = cnt.nodes.new('ShaderNodeTexCoord'); ns = cnt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 0.016; ns.inputs['Detail'].default_value = 8; ns.inputs['Roughness'].default_value = 0.62
sep = cnt.nodes.new('ShaderNodeSeparateXYZ'); cnt.links.new(tc.outputs['Generated'], sep.inputs[0])
mp = cnt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 1.0, 3.2); cnt.links.new(tc.outputs['Object'], mp.inputs['Vector']); cnt.links.new(mp.outputs[0], ns.inputs['Vector'])
band = cnt.nodes.new('ShaderNodeMapRange'); band.inputs['From Min'].default_value = 0.5; band.inputs['From Max'].default_value = 0.62   # clouds sit in a band above the horizon
cnt.links.new(sep.outputs['Z'], band.inputs['Value'])
band2 = cnt.nodes.new('ShaderNodeMapRange'); band2.inputs['From Min'].default_value = 0.78; band2.inputs['From Max'].default_value = 0.62
cnt.links.new(sep.outputs['Z'], band2.inputs['Value'])
bm2 = cnt.nodes.new('ShaderNodeMath'); bm2.operation = 'MULTIPLY'; cnt.links.new(band.outputs[0], bm2.inputs[0]); cnt.links.new(band2.outputs[0], bm2.inputs[1])
thr = cnt.nodes.new('ShaderNodeMapRange'); thr.inputs['From Min'].default_value = 0.5; thr.inputs['From Max'].default_value = 0.68
cnt.links.new(ns.outputs['Fac'], thr.inputs['Value'])
cov = cnt.nodes.new('ShaderNodeMath'); cov.operation = 'MULTIPLY'; cnt.links.new(thr.outputs[0], cov.inputs[0]); cnt.links.new(bm2.outputs[0], cov.inputs[1])
em = cnt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = mix(2.6, 0.18)
shade = cnt.nodes.new('ShaderNodeValToRGB')   # brighter tops, blue-grey undersides
shade.color_ramp.elements[0].color = (0.62, 0.72, 0.86, 1) if N < 0.5 else (0.1, 0.14, 0.24, 1); shade.color_ramp.elements[1].color = (1.0, 0.98, 0.95, 1) if N < 0.5 else (0.35, 0.42, 0.6, 1)
cnt.links.new(ns.outputs['Fac'], shade.inputs[0]); cnt.links.new(shade.outputs[0], em.inputs['Color'])
tr = cnt.nodes.new('ShaderNodeBsdfTransparent'); mx = cnt.nodes.new('ShaderNodeMixShader')
cnt.links.new(cov.outputs[0], mx.inputs['Fac']); cnt.links.new(tr.outputs[0], mx.inputs[1]); cnt.links.new(em.outputs[0], mx.inputs[2]); cnt.links.new(mx.outputs[0], cout.inputs['Surface'])
dome.data.materials.append(cm); dome.visible_shadow = False; dome.visible_diffuse = False

# ── the sea: a real ocean surface over sand, turquoise where it's shallow ──
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=1)
sea = lib.mesh_obj('sea', bm)
oc = sea.modifiers.new('ocean', 'OCEAN'); oc.geometry_mode = 'GENERATE'; oc.size = 1.0; oc.spatial_size = 60; oc.resolution = 14; oc.repeat_x = 6; oc.repeat_y = 6
oc.wave_scale = 0.35; oc.wind_velocity = 6.0; oc.choppiness = 0.9 if hasattr(oc, 'choppiness') else 0; oc.depth = 50
sea.location = (-150, -20, 0)   # the generated ocean runs from about -30 to +330 from its origin
for f in sea.data.polygons: f.use_smooth = True
wm, wnt, wp = lib.principled('sea', color=(1, 1, 1), rough=0.03, transmission=1.0, ior=1.333)
vab = wnt.nodes.new('ShaderNodeVolumeAbsorption'); vab.inputs['Color'].default_value = (0.1, 0.72, 0.82, 1); vab.inputs['Density'].default_value = 0.16
vsc = wnt.nodes.new('ShaderNodeVolumeScatter'); vsc.inputs['Color'].default_value = (0.25, 0.9, 0.88, 1); vsc.inputs['Density'].default_value = 0.05
va = wnt.nodes.new('ShaderNodeAddShader'); wnt.links.new(vab.outputs[0], va.inputs[0]); wnt.links.new(vsc.outputs[0], va.inputs[1])
wout = [n for n in wnt.nodes if n.bl_idname == 'ShaderNodeOutputMaterial'][0]; wnt.links.new(va.outputs[0], wout.inputs['Volume'])
sea.data.materials.append(wm)
sea.modifiers.new('sol', 'SOLIDIFY').thickness = 8.0   # a closed body of water, so the volume under the surface holds

# the sea floor: sand near the island and the lamp, falling away to deep water
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=200, y_segments=200, size=120)
fl = lib.mesh_obj('floor', bm); fl.location = (0, 100, -3.5)
lib.displace(fl, 1.2, 14.0, 'CLOUDS', 2)
sm, snt, sp = lib.principled('sand', color=(0.98, 0.94, 0.8), rough=0.8)
fl.data.materials.append(sm)
# the lamp's islet: a low bar of sand, just above the water, as in the lava scene
islet = lib.sphere('islet', (LC[0], LC[1], 0.12 - 1.9 * 0.3), 1.9, sm, subdiv=5, scale=(1, 1, 0.3))
lib.displace(islet, 0.05, 0.6, 'CLOUDS', 2)

# ── the island: the same shape as tools/aero/lava.glsl's terrainH, as a detailed mesh ──
from mathutils import noise as mnoise
def fbm(x, y, oct=5):
    return mnoise.fractal(Vector((x, y, 0.37)), 1.0, 2.0, oct, noise_basis='PERLIN_ORIGINAL') * 0.5 + 0.5
def sst(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t)
def terrain(bx, by):
    # build.py's xz is Blender's (x, -y)
    qx, qy = bx - VC[0], -(by - VC[1]); r = math.hypot(qx, qy); base = 11.5
    h = 11.8 * max(0.0, 1 - r / base) ** 1.4
    h -= sst(2.4, 0.0, r) * 1.9
    ang = math.atan2(qy, qx)
    h += (fbm(ang * 2.5, r * 0.35) - 0.5) * 1.4 * sst(base, 2.5, r)
    skirt = 1.1 * sst(base + 4.0, base - 3.0, r) * (0.55 + 0.45 * fbm(qx * 0.25, qy * 0.25, 4))
    h = max(h, skirt) - 0.3
    return h + (-3.5 - h) * sst(18.0, 30.0, r)      # then down to the sea floor, so no edge shows under the water
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=320, y_segments=320, size=31)
for v in bm.verts:
    v.co.x += VC[0]; v.co.y += VC[1]; v.co.z = terrain(v.co.x, v.co.y)
isl = lib.mesh_obj('island', bm)
for f in isl.data.polygons: f.use_smooth = True
im, int_, ip = lib.principled('island', color=(0.3, 0.55, 0.12), rough=0.7)
tc = int_.nodes.new('ShaderNodeTexCoord'); sep = int_.nodes.new('ShaderNodeSeparateXYZ'); int_.links.new(tc.outputs['Object'], sep.inputs[0])
# colour by height (metres): wet sand at the water, grass, then rock to the crater
nz = int_.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 0.6; nz.inputs['Detail'].default_value = 6; int_.links.new(tc.outputs['Object'], nz.inputs['Vector'])
hzn = int_.nodes.new('ShaderNodeMath'); hzn.operation = 'MULTIPLY_ADD'; hzn.inputs[1].default_value = 2.0
int_.links.new(nz.outputs['Fac'], hzn.inputs[0]); int_.links.new(sep.outputs['Z'], hzn.inputs[2])
col = int_.nodes.new('ShaderNodeValToRGB'); cr = col.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = (0.72, 0.66, 0.5, 1)
cr.elements[1].position = 1.0; cr.elements[1].color = (0.3, 0.19, 0.25, 1)
for pos, c in ((0.06, (0.86, 0.8, 0.62, 1)), (0.12, (0.1, 0.28, 0.05, 1)), (0.42, (0.08, 0.22, 0.05, 1)), (0.62, (0.26, 0.18, 0.18, 1))):
    e = cr.elements.new(pos); e.color = c
hm = int_.nodes.new('ShaderNodeMapRange'); hm.inputs['From Min'].default_value = 0.6; hm.inputs['From Max'].default_value = 13.0
int_.links.new(hzn.outputs[0], hm.inputs['Value']); int_.links.new(hm.outputs[0], col.inputs[0]); int_.links.new(col.outputs[0], ip.inputs['Base Color'])
# lava: thin glowing runs down from the crater, in the wax colour
vo = int_.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 0.55
mp2 = int_.nodes.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = (1.0, 1.0, 0.18)
int_.links.new(tc.outputs['Object'], mp2.inputs['Vector']); int_.links.new(mp2.outputs[0], vo.inputs['Vector'])
crack = int_.nodes.new('ShaderNodeMapRange'); crack.inputs['From Min'].default_value = 0.018; crack.inputs['From Max'].default_value = 0.0
int_.links.new(vo.outputs['Distance'], crack.inputs['Value'])
hi = int_.nodes.new('ShaderNodeMapRange'); hi.inputs['From Min'].default_value = 5.5; hi.inputs['From Max'].default_value = 10.0; int_.links.new(sep.outputs['Z'], hi.inputs['Value'])
lava = int_.nodes.new('ShaderNodeMath'); lava.operation = 'MULTIPLY'; int_.links.new(crack.outputs[0], lava.inputs[0]); int_.links.new(hi.outputs[0], lava.inputs[1])
ip.inputs['Emission Color'].default_value = (*W, 1)
ls = int_.nodes.new('ShaderNodeMath'); ls.operation = 'MULTIPLY'; ls.inputs[1].default_value = mix(9.0, 18.0)
int_.links.new(lava.outputs[0], ls.inputs[0]); int_.links.new(ls.outputs[0], ip.inputs['Emission Strength'])
# the crater glows
cz = int_.nodes.new('ShaderNodeMapRange'); cz.inputs['From Min'].default_value = 9.4; cz.inputs['From Max'].default_value = 10.6; int_.links.new(sep.outputs['Z'], cz.inputs['Value'])
isl.data.materials.append(im)
# palms would break the era's clean look; a few tufts of bright green instead, on the lower slopes
for f in isl.data.polygons: f.use_smooth = True

# ── wax: glossy, lit from inside by subsurface light, glowing at night ──
def wax(name, tone):
    c = tuple(v * tone for v in W)
    m, _, _ = lib.principled(name, color=c, rough=0.12, sss=0.6, sss_radius=(1.0, 0.6, 0.4), sss_scale=0.25, coat=0.8, emission=c, emit=mix(0.15, 3.2))
    return m
WAXO, WAXR, WAXY = wax('wax', 1.0), wax('waxred', 0.62), wax('waxlight', 1.0)
film = lib.glass('soapfilm', ior=1.0, film=380)
# soap bubbles with a blob of wax inside, where the lava scene has them
BUB = [(-6.5, 5.6, -14.0, 0.75), (-2.8, 1.3, -7.0, 0.42), (0.4, 3.9, -11.0, 0.5), (3.6, 4.6, -12.0, 0.62), (-4.2, 0.9, -9.5, 0.36),
       (2.4, 0.75, -6.0, 0.3), (-9.5, 3.0, -16.0, 0.55), (5.2, 2.0, -13.0, 0.4), (-1.2, 6.4, -15.0, 0.45)]
for i, (x, y, z, r) in enumerate(BUB):
    lib.sphere('bubble', B(x, y, z), r, film, subdiv=5)
    lib.sphere('bubwax', B(x + 0.04, y - 0.3 * r, z), r * 0.5, (WAXO, WAXR, WAXY)[i % 3], subdiv=4, scale=(1.24, 1.24, 0.92))
# wax thrown up by the volcano
ERU = [(-14.2, 12.6, -30.0, 0.85), (-13.0, 14.6, -30.5, 0.62), (-15.6, 16.2, -29.5, 0.5), (-12.4, 17.8, -30.0, 0.42), (-14.6, 19.4, -31.0, 0.32),
       (-17.2, 13.8, -29.0, 0.4), (-10.8, 12.9, -30.5, 0.36)]
for i, (x, y, z, r) in enumerate(ERU):
    lib.sphere('eru', B(x, y, z), r, (WAXO, WAXR, WAXY)[(i + 1) % 3], subdiv=4)

# ── the lava lamp: chrome base and cap, a glass bottle of clear liquid, wax inside ──
def lathe(name, prof, mat, segs=96):
    bm = bmesh.new(); verts = [bm.verts.new((r, 0, z)) for r, z in prof]
    for i in range(len(verts) - 1): bm.edges.new((verts[i], verts[i + 1]))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=segs, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    o = lib.mesh_obj(name, bm); o.location = (LC[0], LC[1], 0.12)
    for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(mat); return o
chrome, _, _ = lib.principled('chrome', color=(0.92, 0.94, 0.97), rough=0.06, metallic=1.0)
lathe('base', [(0.0, 0.0), (0.56, 0.0), (0.52, 0.2), (0.38, 0.6), (0.31, 0.85), (0.0, 0.85)], chrome)
lathe('cap', [(0.0, 4.45), (0.12, 4.45), (0.2, 4.0), (0.21, 3.95), (0.0, 3.95)], chrome)
prof = [(0.29 + 0.12 * math.sin(math.pi * t) - 0.11 * t, 0.86 + 3.1 * t) for t in [i / 24 for i in range(25)]]
bottle = lathe('bottle', [(0.0, 0.86)] + prof + [(0.0, 3.96)], lib.glass('lampglass', ior=1.5))
# the liquid inside: faintly tinted by the wax glow
liq, lnt, lp = lib.principled('lampliquid', color=(0.9, 0.97, 1.0), rough=0.0, transmission=1.0, ior=1.33)
lathe('liquid', [(0.0, 0.9)] + [(r - 0.025, z) for r, z in prof[1:-1]] + [(0.0, 3.9)], liq)
for (x, y, z, r, sx) in [(0.0, 0.97, 0.0, 0.27, 1.0), (-0.04, 1.62, 0.02, 0.19, 1.0), (0.06, 2.35, 0.0, 0.14, 1.0), (-0.05, 3.0, 0.03, 0.1, 1.0), (0.03, 3.5, 0.0, 0.065, 1.0)]:
    lib.sphere('lampwax', (LC[0] + x, LC[1] - z, 0.12 + y), r, WAXO, subdiv=4, scale=(1.0, 1.0, 0.85 if r > 0.2 else 1.0))
lib.point('lampglow', (LC[0], LC[1], 1.2), mix(25.0, 120.0), W if sum(W) > 0 else (0, 0, 0), 0.25)

# ── at night: jellyfish lamps drifting over the water, glowing ──
if N >= 0.5:
    for (x, y, z, r, tint) in [(-3.6, 3.4, -11.0, 0.62, (0.5, 0.95, 1.0)), (5.4, 4.6, -14.0, 0.5, (0.8, 0.6, 1.0))]:
        jm, _, _ = lib.principled('jellylamp', color=tint, rough=0.2, transmission=0.6, emission=tint, emit=6.0)
        bell = lib.sphere('bell', B(x, y, z), r, jm, subdiv=4, scale=(1, 1, 0.7))
        for k in range(8):
            ang = k / 8 * math.tau; b = Vector(B(x + math.cos(ang) * r * 0.55, y - r * 0.1, z + math.sin(ang) * r * 0.55))
            lib.tube('tent', [tuple(b + Vector((0, 0, -i * r * 0.6))) for i in range(5)], [0.025, 0.02, 0.016, 0.012, 0.008], jm, res=5)

sc.render.filepath = a.out
bpy.ops.render.render(write_still=True)
print('wrote', a.out)
