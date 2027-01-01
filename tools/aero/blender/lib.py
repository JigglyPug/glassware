"""Shared pieces for Aero Bubble's Blender scenes (tools/aero/blender/): a clean scene, the camera matched to
tools/aero/build.py's framing, materials and small procedural shapes. Everything is made here from code, with no
outside models, textures or add-ons, so the renders are ours to ship.

The wax colour W (the page's art) only ever enters a material once, as a diffuse, subsurface or emission colour seen
through clear glass, never through coloured glass twice, so a render stays close to affine in W: build.py renders at
W = black and W = white and the script recolours with E + art x D, as it does for the shader scenes.
"""
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix, noise

def reset(w, h, samples, seed=7):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = False   # both wax passes take the same samples, so their difference holds no noise
    cy.use_denoising = True
    try: cy.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    cy.max_bounces = 10; cy.diffuse_bounces = 3; cy.glossy_bounces = 4; cy.transmission_bounces = 10; cy.volume_bounces = 1
    cy.transparent_max_bounces = 12; cy.caustics_reflective = True; cy.caustics_refractive = True
    cy.blur_glossy = 0.6; cy.seed = seed
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'
    sc.render.image_settings.exr_codec = 'ZIP'
    random.seed(seed)
    return sc

def camera(sc, K, yaw, pitch, y, w, h, x=0.0, z=0.0):
    """build.py's camera: at (x, y, z) in its y-up world, looking down -z, turned by yaw, tilted by pitch; K is the
    tangent of half the vertical view. Blender is z-up, so its (x, y, z) is build.py's (x, -z, y)."""
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cd.sensor_fit = 'VERTICAL'; cd.angle_y = 2 * math.atan(K); cd.clip_end = 400
    cam.location = (x, -z, y)
    # looking along +y (build.py's -z), tilted up by pitch, turned by yaw
    cam.rotation_euler = (math.pi / 2 + pitch, 0.0, yaw)   # a positive yaw turns left, toward the volcano
    return cam

def lens(cam, focus, fstop):
    """Depth of field: near bubbles go soft as bokeh, the way the era's underwater stock photos look."""
    # a big sensor: the same view through a longer lens, so the focus is shallow enough to blur what's close
    ang = cam.data.angle_y; cam.data.sensor_height = 60.0; cam.data.angle_y = ang   # keep the view, change the lens
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = focus; cam.data.dof.aperture_fstop = fstop
    cam.data.dof.aperture_blades = 0

def bloom(sc, size=7, mix=0.0, threshold=1.0, strength=1.0):
    """The era's glow around bright things, baked into the render by the compositor. It's a blur added to the picture,
    so it stays linear in the light and the black and white wax renders still recolour."""
    sc.use_nodes = True
    for k, v in (('compositor_device', 'CPU'), ('compositor_precision', 'FULL')):   # no GPU here; the GPU path fails silently
        try: setattr(sc.render, k, v)
        except Exception: pass
    nt = sc.compositing_node_group if hasattr(sc, 'compositing_node_group') and sc.compositing_node_group else None
    if nt is None:
        nt = bpy.data.node_groups.new('comp', 'CompositorNodeTree')
        try: sc.compositing_node_group = nt
        except Exception: pass
    nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers')
    g = nt.nodes.new('CompositorNodeGlare')
    for k, v in (('glare_type', 'BLOOM'), ('quality', 'HIGH'), ('size', size), ('mix', mix), ('threshold', threshold)):
        try: setattr(g, k, v)
        except Exception: pass
    for name, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', threshold), ('Size', size / 9.0), ('Strength', strength)):
        if name in g.inputs:
            try: g.inputs[name].default_value = v
            except Exception: pass
    out = None
    for t in ('NodeGroupOutput', 'CompositorNodeComposite'):
        try: out = nt.nodes.new(t); break
        except Exception: continue
    if out.bl_idname == 'NodeGroupOutput':
        nt.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    nt.links.new(rl.outputs['Image'], g.inputs['Image'])
    nt.links.new(g.outputs['Image'] if 'Image' in g.outputs else g.outputs[0], out.inputs[0])
    return g

def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return m, nt, out

def principled(name, color=(0.8, 0.8, 0.8), rough=0.4, sss=0.0, sss_radius=(0.3, 0.15, 0.08), sss_scale=0.05,
               coat=0.0, transmission=0.0, ior=1.45, emission=None, emit=0.0, metallic=0.0, spec=0.5, alpha=1.0):
    m, nt, out = node_mat(name)
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (*color, 1) if len(color) == 3 else color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Subsurface Weight'].default_value = sss
    p.inputs['Subsurface Radius'].default_value = sss_radius
    p.inputs['Subsurface Scale'].default_value = sss_scale
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Transmission Weight'].default_value = transmission
    p.inputs['IOR'].default_value = ior
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Alpha'].default_value = alpha
    if emission is not None:
        p.inputs['Emission Color'].default_value = (*emission, 1); p.inputs['Emission Strength'].default_value = emit
    nt.links.new(p.outputs[0], out.inputs['Surface'])
    return m, nt, p

def glass(name, ior=1.5, rough=0.0, color=(1, 1, 1), film=0.0):
    m, nt, p = principled(name, color=color, rough=rough, transmission=1.0, ior=ior, spec=0.5)
    if film:
        p.inputs['Thin Film Thickness'].default_value = film; p.inputs['Thin Film IOR'].default_value = 1.33
    return m

def link(obj, sc=None):
    (sc or bpy.context.scene).collection.objects.link(obj); return obj

def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return link(bpy.data.objects.new(name, me))

def sphere(name, loc, r, mat, subdiv=4, scale=(1, 1, 1), smooth=True):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r)
    o = mesh_obj(name, bm); o.location = loc; o.scale = scale
    if smooth:
        for f in o.data.polygons: f.use_smooth = True
    o.data.materials.append(mat); return o

def displace(o, strength, size, kind='CLOUDS', depth=2, mid=0.5, basis='BLENDER_ORIGINAL'):
    t = bpy.data.textures.new(o.name + '-tex', type=kind)
    if kind in ('CLOUDS',): t.noise_scale = size; t.noise_depth = depth; t.noise_basis = basis
    if kind == 'VORONOI': t.noise_scale = size; t.distance_metric = 'DISTANCE'
    if kind == 'MUSGRAVE' or kind == 'STUCCI': t.noise_scale = size
    d = o.modifiers.new('disp', 'DISPLACE'); d.texture = t; d.strength = strength; d.mid_level = mid; d.texture_coords = 'GLOBAL'
    return d

def subsurf(o, levels=2):
    s = o.modifiers.new('sub', 'SUBSURF'); s.levels = levels; s.render_levels = levels; return s

def tube(name, pts, radii, mat, res=10, caps=True):
    """A curve through pts (Blender coordinates) with a radius per point, as a round tube."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 4
    cu.resolution_u = res; cu.use_fill_caps = caps
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.order_u = min(4, len(pts)); sp.use_endpoint_u = True
    for i, (p, r) in enumerate(zip(pts, radii)):
        sp.points[i].co = (*p, 1.0); sp.points[i].radius = r
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat); return o

def ribbon(name, pts, width, mat, twist=0.0):
    """A flat blade (weed, seagrass): a curve extruded sideways, no bevel."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.extrude = width; cu.resolution_u = 8
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.order_u = 4; sp.use_endpoint_u = True
    n = len(pts)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1.0); sp.points[i].tilt = twist * i / max(n - 1, 1); sp.points[i].radius = 1.0 - 0.75 * i / max(n - 1, 1)
    o = link(bpy.data.objects.new(name, cu)); cu.materials.append(mat); return o

def sun(name, direction, strength, color=(1, 1, 1), angle=0.02):
    ld = bpy.data.lights.new(name, 'SUN'); ld.energy = strength; ld.color = color; ld.angle = angle
    o = link(bpy.data.objects.new(name, ld))
    d = Vector(direction).normalized()
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()   # the light shines along -Z: point it down d
    return o

def point(name, loc, power, color, radius=0.2):
    ld = bpy.data.lights.new(name, 'POINT'); ld.energy = power; ld.color = color; ld.shadow_soft_size = radius
    o = link(bpy.data.objects.new(name, ld)); o.location = loc; return o

def scatter(target, inst, count, seed=0, size=1.0, size_rand=0.5, along_normal=True):
    """Covers target's surface with copies of inst (a hidden object): polyps, tufts, pebbles. A hair particle system
    drawn as objects, so thousands cost little."""
    ps = target.modifiers.new('scatter', 'PARTICLE_SYSTEM').particle_system
    st = ps.settings
    st.type = 'HAIR'; st.count = count; st.hair_length = 1.0; st.render_type = 'OBJECT'; st.instance_object = inst
    st.particle_size = size; st.size_random = size_rand; st.use_rotations = True
    st.rotation_mode = 'NOR' if along_normal else 'GLOB_Z'; st.phase_factor_random = 2.0; st.use_advanced_hair = True
    st.use_emit_random = True; st.emit_from = 'FACE'; ps.seed = seed
    inst.hide_render = False
    # the template itself stays out of the picture: parked far below the floor
    inst.location = (0, 0, -500)
    return ps

