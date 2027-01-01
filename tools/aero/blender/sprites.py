"""Aero Bubble's floating sprites, in Blender (Cycles): fish, bubbles, gadgets and keepsakes, lit like a glossy 2000s
product shot.

    python3 tools/aero/blender/sprites.py --name goldfish --bg 0 --out f.exr [--px 512 --samples 64 --yaw 0.35 --tilt 0]

Rendered over black (--bg 0) and over white (--bg 1): the background shows only to camera rays and to rays that went
straight through glass, so build.py's matting (what changes between the two is what shows through) gives clean
see-through edges. The studio light that shapes them never shows. Nothing here is recoloured from the page.
Every shape is modelled here from code, original and unbranded.
"""
import argparse, math, random, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib

ap = argparse.ArgumentParser()
ap.add_argument('--name', required=True); ap.add_argument('--out', required=True); ap.add_argument('--bg', type=float, default=0.0)
ap.add_argument('--px', type=int, default=512); ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--yaw', type=float, default=0.0); ap.add_argument('--tilt', type=float, default=0.0)
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

sc = lib.reset(a.px, a.px, a.samples)
sc.cycles.transmission_bounces = 16; sc.cycles.max_bounces = 20; sc.cycles.transparent_max_bounces = 24

# ── the studio: a soft bright sky for reflections, a key light, a rim light; the background is black or white ──
world = bpy.data.worlds.new('studio'); sc.world = world; world.use_nodes = True
wt = world.node_tree; wt.nodes.clear()
wo = wt.nodes.new('ShaderNodeOutputWorld')
tc = wt.nodes.new('ShaderNodeTexCoord'); sep = wt.nodes.new('ShaderNodeSeparateXYZ'); wt.links.new(tc.outputs['Generated'], sep.inputs[0])
ramp = wt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
cr.elements[0].position = 0.3; cr.elements[0].color = (0.32, 0.42, 0.5, 1)
cr.elements[1].position = 0.75; cr.elements[1].color = (0.95, 1.0, 1.05, 1)
e = cr.elements.new(0.52); e.color = (0.35, 0.6, 0.75, 1)
nz = wt.nodes.new('ShaderNodeMapRange'); nz.inputs['From Min'].default_value = -1; nz.inputs['From Max'].default_value = 1
# Generated on the world is the ray direction; its z picks the gradient
nrm = wt.nodes.new('ShaderNodeVectorMath'); nrm.operation = 'NORMALIZE'
wt.links.new(tc.outputs['Generated'], nrm.inputs[0])
sep2 = wt.nodes.new('ShaderNodeSeparateXYZ'); wt.links.new(nrm.outputs[0], sep2.inputs[0]); wt.links.new(sep2.outputs['Z'], nz.inputs['Value'])
wt.links.new(nz.outputs[0], ramp.inputs[0])
studio = wt.nodes.new('ShaderNodeBackground'); wt.links.new(ramp.outputs[0], studio.inputs['Color']); studio.inputs['Strength'].default_value = 1.0
back = wt.nodes.new('ShaderNodeBackground'); back.inputs['Color'].default_value = (a.bg, a.bg, a.bg, 1); back.inputs['Strength'].default_value = 1.0
lp = wt.nodes.new('ShaderNodeLightPath')
# a straight look: the camera ray itself, or a ray that has only ever passed through glass
eq = wt.nodes.new('ShaderNodeMath'); eq.operation = 'COMPARE'; eq.inputs[2].default_value = 0.5
wt.links.new(lp.outputs['Ray Depth'], eq.inputs[0]); wt.links.new(lp.outputs['Transmission Depth'], eq.inputs[1])
tr = wt.nodes.new('ShaderNodeMath'); tr.operation = 'MULTIPLY'; wt.links.new(lp.outputs['Is Transmission Ray'], tr.inputs[0]); wt.links.new(eq.outputs[0], tr.inputs[1])
st = wt.nodes.new('ShaderNodeMath'); st.operation = 'MAXIMUM'; st.use_clamp = True
wt.links.new(lp.outputs['Is Camera Ray'], st.inputs[0]); wt.links.new(tr.outputs[0], st.inputs[1])
mx = wt.nodes.new('ShaderNodeMixShader'); wt.links.new(st.outputs[0], mx.inputs['Fac'])
wt.links.new(studio.outputs[0], mx.inputs[1]); wt.links.new(back.outputs[0], mx.inputs[2]); wt.links.new(mx.outputs[0], wo.inputs['Surface'])
key = lib.sun('key', (0.55, 0.6, -0.6), 2.0, (1.0, 0.97, 0.92), angle=0.15)
rim = lib.sun('rim', (-0.5, -0.8, 0.2), 1.4, (0.7, 0.9, 1.0), angle=0.3)

cd = bpy.data.cameras.new('cam'); cam = lib.link(bpy.data.objects.new('cam', cd)); sc.camera = cam
cd.type = 'ORTHO'; cd.ortho_scale = 3.3
cam.location = (0, -10, 0); cam.rotation_euler = (math.pi / 2, 0, 0)   # looking along +y at the origin

ROOT = lib.link(bpy.data.objects.new('root', None))
def own(o): o.parent = ROOT; return o

# ── materials ──
def plastic(name, col, rough=0.18, coat=0.9, sss=0.0):
    m, _, _ = lib.principled(name, color=col, rough=rough, coat=coat, sss=sss, sss_radius=(1, .7, .5), sss_scale=0.05); return m
def gel(name, col, density=0.6):
    """Tinted see-through plastic (the era's candy shells): glass with its colour."""
    return lib.glass(name, ior=1.45, color=col)
CHROME, _, _ = lib.principled('chrome', color=(0.93, 0.95, 0.98), rough=0.05, metallic=1.0)
GLASS = lib.glass('glass', ior=1.5)
WATER = lib.glass('water', ior=1.33, color=(0.85, 0.97, 1.0))
FILM = lib.glass('film', ior=1.0, film=380)
EYE, _, _ = lib.principled('eye', color=(0.01, 0.01, 0.015), rough=0.03, coat=1.0)
EYEW, _, _ = lib.principled('eyew', color=(0.95, 0.95, 0.95), rough=0.2, coat=1.0)

def screen(name, top, bottom, strength=2.2):
    m, nt, out = lib.node_mat(name)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].color = (*bottom, 1); rp.color_ramp.elements[1].color = (*top, 1)
    nt.links.new(sp.outputs['Z'], rp.inputs[0])
    wave = nt.nodes.new('ShaderNodeTexWave'); wave.inputs['Scale'].default_value = 2.0; wave.inputs['Distortion'].default_value = 2.0
    nt.links.new(tc.outputs['Generated'], wave.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix'); mixc.data_type = 'RGBA'; mixc.blend_type = 'SCREEN'; mixc.inputs['Factor'].default_value = 0.25
    nt.links.new(rp.outputs[0], mixc.inputs['A']); nt.links.new(wave.outputs['Color'], mixc.inputs['B'])
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = strength; nt.links.new(mixc.outputs['Result'], em.inputs['Color'])
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.02
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.15
    ms = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lw.outputs['Fresnel'], ms.inputs['Fac'])
    nt.links.new(em.outputs[0], ms.inputs[1]); nt.links.new(gl.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], out.inputs['Surface'])
    return m

# ── shapes ──
def sphere(loc, r, mat, scale=(1, 1, 1), subdiv=5):
    return own(lib.sphere('s', loc, r, mat, subdiv=subdiv, scale=scale))

def rbox(loc, size, mat, bevel=0.1, segs=6):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    o = own(lib.mesh_obj('box', bm)); o.location = loc; o.scale = size
    bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'NONE'; bv.affect = 'EDGES'
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    # the bevel is in object space; apply the scale so it's the same on every edge
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(mat); return o

def cyl(loc, r, depth, mat, rot=(0, 0, 0), segs=48, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=depth)
    o = own(lib.mesh_obj('cyl', bm)); o.location = loc; o.rotation_euler = rot
    if bevel:
        bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bevel; bv.segments = 4; bv.limit_method = 'ANGLE'
    for f in o.data.polygons: f.use_smooth = True
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    o.data.materials.append(mat); return o

def shape2d(name, pts, depth, mat, bevel=0.08, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0)):
    """A closed 2D outline (x, y points) made into a puffy solid: extruded and rounded, like a glossy sticker."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 6; cu.resolution_u = 24
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
    for i, (x, y) in enumerate(pts): sp.points[i].co = (x, y, 0, 1)
    o = own(lib.link(bpy.data.objects.new(name, cu))); o.location = loc; o.rotation_euler = rot
    cu.materials.append(mat); return o

def fish_body(loc, length, height, width, mat, hump=0.0):
    """A fish body: a sphere reshaped to a teardrop that narrows to the tail, a little humped on top."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=1.0)
    for v in bm.verts:
        x = v.co.x   # -1 tail, +1 head
        t = (x + 1) / 2
        prof = math.sin(math.pi * min(1.0, t ** 0.75)) ** 0.8 * (0.35 + 0.65 * t ** 0.35)
        v.co.x = x * length
        v.co.z = v.co.z * height * max(prof, 0.12) + hump * height * max(0, v.co.z) * (1 - abs(x))
        v.co.y = v.co.y * width * max(prof, 0.1)
    o = own(lib.mesh_obj('fish', bm)); o.location = loc
    for f in o.data.polygons: f.use_smooth = True
    lib.subsurf(o, 1); o.data.materials.append(mat); return o

def fin(pts, mat, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), depth=0.012):
    return shape2d('fin', pts, depth, mat, bevel=0.012, loc=loc, rot=rot)

def fin_mat(name, col):
    m, _, _ = lib.principled(name, color=col, rough=0.25, sss=0.4, sss_radius=(1, .6, .4), sss_scale=0.05, transmission=0.35, coat=0.5); return m

def striped(name, base, stripe, freq, width=0.82, axis='X', rough=0.2):
    m, nt, p = lib.principled(name, color=base, rough=rough, coat=0.8, sss=0.25, sss_radius=(1, .5, .3), sss_scale=0.03)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = freq; nt.links.new(sp.outputs[axis], mu.inputs[0])
    sn = nt.nodes.new('ShaderNodeMath'); sn.operation = 'SINE'; nt.links.new(mu.outputs[0], sn.inputs[0])
    gt = nt.nodes.new('ShaderNodeMapRange'); gt.inputs['From Min'].default_value = width - 0.04; gt.inputs['From Max'].default_value = width + 0.04
    nt.links.new(sn.outputs[0], gt.inputs['Value'])
    cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['A'].default_value = (*base, 1); cm.inputs['B'].default_value = (*stripe, 1)
    nt.links.new(gt.outputs[0], cm.inputs['Factor']); nt.links.new(cm.outputs['Result'], p.inputs['Base Color'])
    return m

def eyes(x, z, half_w, r):
    for s in (1, -1):
        sphere((x, s * half_w, z), r, EYEW, subdiv=3)
        sphere((x + r * 0.35, s * (half_w + r * 0.45), z), r * 0.62, EYE, subdiv=3)

def fish(kind):
    if kind == 'clown':
        body = striped('clown', (1.0, 0.33, 0.02), (0.98, 0.98, 0.96), 5.2, 0.86)
        fish_body((0, 0, 0), 1.05, 0.55, 0.3, body); fc = (1.0, 0.36, 0.03)
        eyes(0.7, 0.12, 0.13, 0.085)
    elif kind == 'tang':
        body, _, _ = lib.principled('tang', color=(0.03, 0.22, 0.95), rough=0.2, coat=0.9, sss=0.2, sss_radius=(.4, .6, 1), sss_scale=0.03)
        fish_body((0, 0, 0), 1.05, 0.7, 0.2, body, hump=0.2); fc = (1.0, 0.82, 0.05)
        eyes(0.72, 0.18, 0.1, 0.085)
    elif kind == 'yellow':
        body, _, _ = lib.principled('yellow', color=(1.0, 0.8, 0.02), rough=0.2, coat=0.9, sss=0.3, sss_radius=(1, .8, .3), sss_scale=0.03)
        fish_body((0, 0, 0), 0.95, 0.85, 0.2, body, hump=0.25); fc = (1.0, 0.82, 0.05)
        eyes(0.62, 0.2, 0.1, 0.09)
    elif kind == 'goldfish':
        body, _, _ = lib.principled('gold', color=(1.0, 0.3, 0.02), rough=0.15, coat=1.0, sss=0.4, sss_radius=(1, .5, .2), sss_scale=0.05)
        fish_body((0.15, 0, 0), 0.85, 0.62, 0.42, body, hump=0.15); fc = (1.0, 0.45, 0.1)
        eyes(0.78, 0.15, 0.2, 0.1)
    elif kind == 'trigger':
        body = striped('trigger', (0.05, 0.06, 0.08), (0.98, 0.98, 0.95), 14.0, 0.7, axis='Z')
        fish_body((0, 0, 0), 1.1, 0.62, 0.24, body, hump=0.1); fc = (1.0, 0.8, 0.1)
        eyes(0.76, 0.18, 0.12, 0.08)
        sphere((1.02, 0, -0.02), 0.12, plastic('lips', (1.0, 0.75, 0.05)), subdiv=3)
    else:  # angel
        body = striped('angel', (0.05, 0.3, 0.95), (1.0, 0.86, 0.12), 7.5, 0.55)
        fish_body((0, 0, 0), 0.7, 0.7, 0.16, body, hump=0.1); fc = (0.2, 0.45, 1.0)
        eyes(0.45, 0.15, 0.09, 0.08)
    fm = fin_mat('fin-' + kind, fc)
    if kind == 'goldfish':   # a long flowing double tail and soft fins
        fin([(-0.55, 0), (-1.5, 0.75), (-1.75, 0.35), (-1.3, 0.05), (-1.75, -0.4), (-1.45, -0.8)], fm)
        fin([(-0.1, 0.5), (0.35, 0.95), (0.55, 0.55)], fm)
    elif kind == 'angel':    # tall sail fins above and below
        fin([(0.25, 0.45), (-0.5, 1.1), (-0.45, 0.35)], fm); fin([(0.25, -0.45), (-0.5, -1.1), (-0.45, -0.35)], fm)
        fin([(-0.6, 0), (-1.05, 0.38), (-1.05, -0.38)], fm)
    else:
        fin([(-0.9, 0), (-1.45, 0.5), (-1.3, 0), (-1.45, -0.5)], fm)
        fin([(-0.35, 0.42 if kind != 'yellow' else 0.62), (0.35, 0.55 if kind != 'yellow' else 0.82), (0.2, 0.3)], fm)
    # a pectoral fin on the near side
    fin([(0.35, -0.05), (0.05, -0.3), (0.0, 0.05)], fm, loc=(0.0, -0.24, 0.0), rot=(math.pi / 2 - 0.5, 0, 0))

def soap(name, rim=0.9):
    """A soap film: see-through, with a glossy reflection tinted in running rainbow bands, strongest at the rim."""
    m, nt, out = lib.node_mat(name)
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.0
    tc = nt.nodes.new('ShaderNodeTexCoord'); ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.4; ns.inputs['Detail'].default_value = 2
    nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.35
    hue = nt.nodes.new('ShaderNodeMath'); hue.operation = 'ADD'; nt.links.new(lw.outputs['Facing'], hue.inputs[0]); nt.links.new(ns.outputs['Fac'], hue.inputs[1])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'; nt.links.new(hue.outputs[0], fr.inputs[0])
    hsv = nt.nodes.new('ShaderNodeCombineColor'); hsv.mode = 'HSV'; hsv.inputs[1].default_value = 0.4; hsv.inputs[2].default_value = 1.0
    nt.links.new(fr.outputs[0], hsv.inputs[0]); nt.links.new(hsv.outputs[0], gl.inputs['Color'])
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY_ADD'; k.inputs[1].default_value = rim; k.inputs[2].default_value = 0.04
    nt.links.new(lw.outputs['Fresnel'], k.inputs[0])
    ms = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(k.outputs[0], ms.inputs['Fac'])
    nt.links.new(tr.outputs[0], ms.inputs[1]); nt.links.new(gl.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], out.inputs['Surface'])
    return m
FILM = soap('film', rim=0.6)

def bubble():
    sphere((0, 0, 0), 1.25, FILM, subdiv=6)

def globe():
    m, nt, p = lib.principled('earth', color=(0.05, 0.3, 0.8), rough=0.25, coat=1.0)
    tc = nt.nodes.new('ShaderNodeTexCoord'); ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.6; ns.inputs['Detail'].default_value = 7
    nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    land = nt.nodes.new('ShaderNodeMapRange'); land.inputs['From Min'].default_value = 0.52; land.inputs['From Max'].default_value = 0.54; nt.links.new(ns.outputs['Fac'], land.inputs['Value'])
    gr = nt.nodes.new('ShaderNodeValToRGB'); gr.color_ramp.elements[0].color = (0.1, 0.55, 0.12, 1); gr.color_ramp.elements[1].color = (0.78, 0.7, 0.42, 1)
    nt.links.new(ns.outputs['Fac'], gr.inputs[0]); gr.color_ramp.elements[0].position = 0.55; gr.color_ramp.elements[1].position = 0.7
    sea = nt.nodes.new('ShaderNodeMix'); sea.data_type = 'RGBA'; sea.inputs['A'].default_value = (0.02, 0.28, 0.85, 1)
    nt.links.new(land.outputs[0], sea.inputs['Factor']); nt.links.new(gr.outputs[0], sea.inputs['B'])
    sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; nt.links.new(sp.outputs['Z'], ab.inputs[0])
    ice = nt.nodes.new('ShaderNodeMapRange'); ice.inputs['From Min'].default_value = 0.86; ice.inputs['From Max'].default_value = 0.9; nt.links.new(ab.outputs[0], ice.inputs['Value'])
    cap = nt.nodes.new('ShaderNodeMix'); cap.data_type = 'RGBA'; cap.inputs['B'].default_value = (0.95, 0.97, 1.0, 1)
    nt.links.new(ice.outputs[0], cap.inputs['Factor']); nt.links.new(sea.outputs['Result'], cap.inputs['A']); nt.links.new(cap.outputs['Result'], p.inputs['Base Color'])
    sphere((0, 0, 0), 1.0, m, subdiv=6)
    # a thin halo of atmosphere and a glass shell
    sphere((0, 0, 0), 1.14, lib.glass('atmo', ior=1.05, color=(0.85, 0.95, 1.0)), subdiv=6)

def leaf():
    m, nt, p = lib.principled('leaf', color=(0.2, 0.7, 0.08), rough=0.25, coat=0.6, sss=0.5, sss_radius=(.4, 1, .3), sss_scale=0.05)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; nt.links.new(sp.outputs['Y'], ab.inputs[0])
    vein = nt.nodes.new('ShaderNodeMapRange'); vein.inputs['From Min'].default_value = 0.025; vein.inputs['From Max'].default_value = 0.0; nt.links.new(ab.outputs[0], vein.inputs['Value'])
    cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['A'].default_value = (0.2, 0.7, 0.08, 1); cm.inputs['B'].default_value = (0.75, 0.95, 0.4, 1)
    nt.links.new(vein.outputs[0], cm.inputs['Factor']); nt.links.new(cm.outputs['Result'], p.inputs['Base Color'])
    pts = [(math.cos(t) * 1.2, math.sin(t) * 0.55 * (1 - 0.35 * math.cos(t))) for t in [i / 48 * math.tau for i in range(48)]]
    o = shape2d('leaf', pts, 0.015, m, bevel=0.02, rot=(0.0, 0, 0)); o.rotation_euler = (math.pi / 2 - 0.5, 0.2, 0)
    sm = o.modifiers.new('bend', 'SIMPLE_DEFORM'); sm.deform_method = 'BEND'; sm.angle = 0.6; sm.deform_axis = 'Y'
    cyl((-1.3, 0, -0.1), 0.03, 0.5, plastic('stem', (0.35, 0.55, 0.1)), rot=(0, math.pi / 2 + 0.3, 0))
    sphere((0.2, -0.12, 0.05), 0.16, WATER, scale=(1, 1, 0.7))

def drop():
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=48, radius=1.0)
    for v in bm.verts:   # a teardrop: pointed at the top
        t = (v.co.z + 1) / 2
        k = 1 - t ** 2.2 * 0.92
        v.co.x *= k; v.co.y *= k; v.co.z = v.co.z * 1.25 + 0.2
    o = own(lib.mesh_obj('drop', bm)); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; o.data.materials.append(WATER)

def player():
    rbox((0, 0, 0), (1.15, 0.22, 1.9), plastic('player', (0.06, 0.55, 0.9), rough=0.12), bevel=0.11)
    rbox((0, -0.1, 0.42), (0.9, 0.06, 0.72), screen('pscreen', (0.55, 0.95, 1.0), (0.05, 0.35, 0.9)), bevel=0.04)
    cyl((0, -0.12, -0.5), 0.34, 0.05, plastic('wheel', (0.95, 0.97, 1.0), rough=0.3), rot=(math.pi / 2, 0, 0))
    cyl((0, -0.15, -0.5), 0.12, 0.05, CHROME, rot=(math.pi / 2, 0, 0))
    rbox((0, 0.08, 0), (1.12, 0.06, 1.87), CHROME, bevel=0.1)   # the polished back

def phone():
    rbox((0, 0, 0), (0.9, 0.24, 2.0), gel('phonegel', (0.45, 0.7, 1.0)), bevel=0.2)
    rbox((0, 0, 0), (0.78, 0.16, 1.86), plastic('phonein', (0.9, 0.93, 0.98)), bevel=0.17)
    rbox((0, -0.13, 0.42), (0.66, 0.04, 0.74), screen('phscreen', (0.6, 1.0, 0.85), (0.05, 0.55, 0.75)), bevel=0.03)
    bm = plastic('key', (0.98, 0.98, 1.0), rough=0.25)
    for r in range(4):
        for c in range(3):
            rbox(((c - 1) * 0.22, -0.13, -0.18 - r * 0.2), (0.17, 0.04, 0.13), bm, bevel=0.04)

def controller():
    shell = gel('padgel', (0.62, 0.38, 1.0))
    body = rbox((0, 0, 0.1), (2.3, 0.5, 0.9), shell, bevel=0.24)
    for s in (1, -1):
        g = sphere((s * 0.82, 0, -0.35), 0.5, shell, scale=(0.85, 0.5, 1.05))
    inner = plastic('padin', (0.2, 0.18, 0.3), rough=0.4)
    rbox((0, 0.05, 0.08), (2.0, 0.25, 0.6), inner, bevel=0.15)
    dp = plastic('dpad', (0.18, 0.18, 0.2), rough=0.3)
    rbox((-0.68, -0.27, 0.12), (0.42, 0.09, 0.13), dp, bevel=0.03); rbox((-0.68, -0.27, 0.12), (0.13, 0.09, 0.42), dp, bevel=0.03)
    for i, c in enumerate([(0.95, 0.2, 0.2), (0.2, 0.8, 0.3), (0.2, 0.5, 1.0), (1.0, 0.85, 0.1)]):
        ang = i * math.pi / 2
        cyl((0.68 + math.cos(ang) * 0.17, -0.27, 0.12 + math.sin(ang) * 0.17), 0.075, 0.1, plastic(f'btn{i}', c, rough=0.1), rot=(math.pi / 2, 0, 0))

def disc(r_out, r_in, thick, mat, loc=(0, 0, 0), rot=(math.pi / 2 - 0.2, 0, 0)):
    """A flat ring (a disc with a hole), rounded at its edges."""
    bm = bmesh.new()
    a_ = bmesh.ops.create_circle(bm, cap_ends=False, segments=128, radius=r_out)['verts']
    b_ = bmesh.ops.create_circle(bm, cap_ends=False, segments=128, radius=r_in)['verts']
    bmesh.ops.bridge_loops(bm, edges=[e for e in bm.edges])
    o = own(lib.mesh_obj('disc', bm)); o.location = loc; o.rotation_euler = rot
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = thick * 0.4; bv.segments = 3
    for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(mat); return o

def shiny_disc_mat(name):
    """A disc's mirror surface with the rainbow a CD throws: hue running around the centre and with the view."""
    m, nt, out = lib.node_mat(name)
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.12
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0])
    at = nt.nodes.new('ShaderNodeMath'); at.operation = 'ARCTAN2'; nt.links.new(sp.outputs['Y'], at.inputs[0]); nt.links.new(sp.outputs['X'], at.inputs[1])
    sc_ = nt.nodes.new('ShaderNodeMath'); sc_.operation = 'MULTIPLY'; sc_.inputs[1].default_value = 0.32; nt.links.new(at.outputs[0], sc_.inputs[0])
    lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'ADD'; nt.links.new(sc_.outputs[0], ad.inputs[0]); nt.links.new(lw.outputs['Facing'], ad.inputs[1])
    fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'; nt.links.new(ad.outputs[0], fr.inputs[0])
    hsv = nt.nodes.new('ShaderNodeCombineColor'); hsv.mode = 'HSV'; hsv.inputs[1].default_value = 0.45; hsv.inputs[2].default_value = 0.95
    nt.links.new(fr.outputs[0], hsv.inputs[0]); nt.links.new(hsv.outputs[0], gl.inputs['Color']); nt.links.new(gl.outputs[0], out.inputs['Surface'])
    return m

def cd():
    disc(1.3, 0.19, 0.03, shiny_disc_mat('cd'))
    disc(0.45, 0.19, 0.036, lib.glass('hub', ior=1.45), loc=(0, -0.002, 0))

def minidisc():
    rbox((0, 0, 0), (1.9, 0.18, 2.0), gel('mdcase', (0.35, 0.6, 1.0)), bevel=0.12)
    disc(0.78, 0.14, 0.02, shiny_disc_mat('md'), loc=(0, 0, -0.08), rot=(math.pi / 2, 0, 0))
    rbox((0.3, -0.1, 0.62), (1.0, 0.03, 0.62), CHROME, bevel=0.03)

def butterfly():
    wing = soap('wing', rim=0.75)
    for s in (1, -1):
        sphere((s * 0.62, 0, 0.38), 0.62, wing, scale=(1, 0.04, 0.82))
        sphere((s * 0.48, 0, -0.42), 0.42, wing, scale=(1, 0.04, 0.9))
    body = plastic('bbody', (0.1, 0.3, 0.85), rough=0.2)
    sphere((0, 0, 0), 0.09, body, scale=(1, 1, 6.5))
    for s in (1, -1):
        lib.tube('ant', [(0, 0, 0.55), (s * 0.15, 0, 0.85), (s * 0.28, 0, 1.02)], [0.015, 0.012, 0.01], body).parent = ROOT
        sphere((s * 0.28, 0, 1.02), 0.045, body, subdiv=3)

def drop_globe():
    drop()
    o = globe_small((0, 0, -0.35), 0.5)

def globe_small(loc, r):
    m, nt, p = lib.principled('earth2', color=(0.05, 0.3, 0.8), rough=0.25, coat=1.0)
    tc = nt.nodes.new('ShaderNodeTexCoord'); ns = nt.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 3.0; ns.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], ns.inputs['Vector'])
    land = nt.nodes.new('ShaderNodeMapRange'); land.inputs['From Min'].default_value = 0.52; land.inputs['From Max'].default_value = 0.54; nt.links.new(ns.outputs['Fac'], land.inputs['Value'])
    cm = nt.nodes.new('ShaderNodeMix'); cm.data_type = 'RGBA'; cm.inputs['A'].default_value = (0.02, 0.3, 0.9, 1); cm.inputs['B'].default_value = (0.15, 0.6, 0.15, 1)
    nt.links.new(land.outputs[0], cm.inputs['Factor']); nt.links.new(cm.outputs['Result'], p.inputs['Base Color'])
    return sphere(loc, r, m, subdiv=5)

def heart_pts(n=96, s=1.0):
    pts = []
    for i in range(n):
        t = i / n * math.tau
        x = 16 * math.sin(t) ** 3; y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 17 * s, y / 17 * s))
    return pts

def heart_mesh(scale=1.0, cut_above=None, cut_below=None):
    """A puffy heart: two balls and a point blended as metaballs, turned into a mesh; optionally cut to a level
    (the water line, the sand) with the cut filled flat."""
    mb = bpy.data.metaballs.new('heart'); mb.resolution = 0.04; mb.render_resolution = 0.03; mb.threshold = 0.6
    o = bpy.data.objects.new('heartmb', mb); lib.link(o)
    for x, z, r in ((-0.4, 0.3, 0.95), (0.4, 0.3, 0.95)):
        e = mb.elements.new(); e.co = (x * scale, 0, z * scale); e.radius = r * scale; e.stiffness = 2.0
    e = mb.elements.new(type='ELLIPSOID'); e.co = (0, 0, -0.3 * scale); e.radius = 1.0 * scale; e.size_x = 0.62; e.size_y = 0.5; e.size_z = 0.85; e.stiffness = 2.0
    e2 = mb.elements.new(type='ELLIPSOID'); e2.co = (0, 0, -0.85 * scale); e2.radius = 0.62 * scale; e2.size_x = 0.32; e2.size_y = 0.4; e2.size_z = 0.75; e2.stiffness = 2.0
    for k in range(3):   # flatten it front to back, like a heart-shaped tank
        pass
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.scale(bm, vec=(1, 0.55, 1), verts=bm.verts)
    if cut_above is not None:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut_above), plane_no=(0, 0, 1), clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    if cut_below is not None:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, cut_below), plane_no=(0, 0, 1), clear_outer=True)
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])
    o = own(lib.mesh_obj('heart', bm))
    for f in o.data.polygons: f.use_smooth = True
    return o

def heart_tank():
    heart_mesh(1.0).data.materials.append(GLASS)
    heart_mesh(0.9, cut_above=0.35).data.materials.append(WATER)
    heart_mesh(0.86, cut_above=-0.55).data.materials.append(plastic('sand', (0.98, 0.88, 0.6), rough=0.7, coat=0.0))
    fish_body((0.1, 0, -0.15), 0.28, 0.16, 0.1, plastic('minifish', (1.0, 0.35, 0.02)))
    fin([(-0.2, 0), (-0.36, 0.12), (-0.36, -0.12)], fin_mat('minifin', (1.0, 0.5, 0.1)), loc=(0.1, 0, -0.15))

def city_sphere():
    sphere((0, 0, 0), 1.3, GLASS, subdiv=6)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.26)
    # the water: the lower part of the sphere
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -0.05), plane_no=(0, 0, 1), clear_outer=True)
    bmesh.ops.holes_fill(bm, edges=bm.edges[:])
    w = own(lib.mesh_obj('water', bm)); [setattr(f, 'use_smooth', True) for f in w.data.polygons]; w.data.materials.append(WATER)
    cyl((0, 0, -0.02), 0.85, 0.06, plastic('ground', (0.35, 0.75, 0.25), rough=0.5))
    bm2 = plastic('tower', (0.88, 0.94, 1.0), rough=0.1)
    gl = lib.glass('towerglass', ior=1.45, color=(0.55, 0.8, 1.0))
    r = random.Random(3)
    for i in range(9):
        ang = i * 0.7 + r.uniform(0, .3); rr = r.uniform(0.05, 0.6); h = r.uniform(0.35, 1.05)
        rbox((math.cos(ang) * rr, math.sin(ang) * rr, h / 2), (0.14, 0.14, h), bm2 if i % 2 else gl, bevel=0.03)
    fish_body((0.3, -0.3, -0.62), 0.18, 0.1, 0.06, plastic('cfish', (1.0, 0.4, 0.02)))

def star_pts(n=5, ro=1.3, ri=0.5, k=300):
    """A star with softly rounded points and inner corners, so its rounded edge never folds."""
    pts = []
    for i in range(k):
        t = i / k * math.tau
        w = (0.5 + 0.5 * math.cos(n * t)) ** 4.0
        r = ri + (ro - ri) * w
        pts.append((r * math.sin(t), r * math.cos(t)))
    return pts

def star():
    shape2d('star', star_pts(), 0.16, plastic('starblue', (0.1, 0.45, 1.0), rough=0.08), bevel=0.16, loc=(0, 0.16, 0))

def note():
    m = plastic('noteblue', (0.1, 0.45, 1.0), rough=0.08)
    sphere((-0.38, 0, -0.72), 0.36, m, scale=(1.25, 0.6, 0.85)).rotation_euler = (0, 0.45, 0)
    cyl((0.0, 0, 0.12), 0.065, 1.7, m)
    lib.tube('flag', [(0.0, 0, 0.95), (0.35, 0, 0.78), (0.42, 0, 0.42)], [0.08, 0.07, 0.05], m).parent = ROOT

def jelly_lamp():
    bellg = lib.glass('lampbell', ior=1.35, color=(0.85, 0.97, 1.0))
    core, _, _ = lib.principled('lampcore', color=(0.5, 0.95, 1.0), emission=(0.5, 0.95, 1.0), emit=5.0)
    strand, _, _ = lib.principled('strand', color=(0.6, 0.85, 1.0), emission=(0.65, 0.75, 1.0), emit=4.0)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=0.85)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -0.02), plane_no=(0, 0, 1), clear_inner=True)
    b = own(lib.mesh_obj('bell', bm)); b.location = (0, 0, 0.35); b.scale = (1, 1, 0.75)
    b.modifiers.new('s', 'SOLIDIFY').thickness = 0.04; [setattr(f, 'use_smooth', True) for f in b.data.polygons]; b.data.materials.append(bellg)
    sphere((0, 0, 0.5), 0.42, core, scale=(1, 1, 0.7))
    for k in range(7):
        ang = k / 7 * math.tau + 0.3
        pts = [(math.cos(ang) * 0.45 + math.sin(i * 1.2 + k) * 0.05 * i, math.sin(ang) * 0.45, 0.35 - i * 0.38) for i in range(5)]
        lib.tube('strand', pts, [0.03, 0.026, 0.022, 0.018, 0.012], strand).parent = ROOT

def jelly():
    jm, _, _ = lib.principled('jelly', color=(1.0, 0.55, 0.8), rough=0.15, transmission=0.8, ior=1.34, sss=0.3, sss_radius=(1, .6, .8), sss_scale=0.1)
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=0.9)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -0.05), plane_no=(0, 0, 1), clear_inner=True)
    b = own(lib.mesh_obj('bell', bm)); b.location = (0, 0, 0.45); b.scale = (1, 1, 0.7)
    b.modifiers.new('s', 'SOLIDIFY').thickness = 0.05; [setattr(f, 'use_smooth', True) for f in b.data.polygons]; b.data.materials.append(jm)
    for k in range(9):
        ang = k / 9 * math.tau
        pts = [(math.cos(ang) * 0.55 + math.sin(i * 1.3 + k) * 0.07 * i, math.sin(ang) * 0.55, 0.45 - i * 0.4) for i in range(5)]
        lib.tube('tent', pts, [0.025, 0.022, 0.018, 0.014, 0.009], jm).parent = ROOT

BUILD = {'bubble': bubble, 'globe': globe, 'leaf': leaf, 'drop': drop, 'player': player, 'phone': phone, 'controller': controller,
         'jelly': jelly, 'fish-yellow': lambda: fish('yellow'), 'fish-clown': lambda: fish('clown'), 'fish-tang': lambda: fish('tang'),
         'goldfish': lambda: fish('goldfish'), 'fish-trigger': lambda: fish('trigger'), 'fish-angel': lambda: fish('angel'),
         'cd': cd, 'minidisc': minidisc, 'butterfly': butterfly, 'drop-globe': drop_globe, 'heart-tank': heart_tank,
         'city-sphere': city_sphere, 'star': star, 'note': note, 'jelly-lamp': jelly_lamp}
BUILD[a.name]()
# turned to show its side, and tipped toward the camera, as the shader sprites were
ROOT.rotation_euler = (a.tilt, 0, -a.yaw)

sc.render.filepath = a.out
bpy.ops.render.render(write_still=True)
print('wrote', a.out)
