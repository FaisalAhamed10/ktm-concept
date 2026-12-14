# Builds an ORIGINAL stylised naked motorcycle (not a replica of any real model) and exports it as GLB.
# Run headless:  blender -b --factory-startup --python scripts/blender/build_bike.py -- out.glb
# Axes: Blender +X = forward, +Z = up, +Y = rider's left. glTF export turns this into +X fwd, +Y up, +Z = rider's right.
# Layout matches the site's procedural bike (rear axle x=-0.70, front axle x=0.72, wheel centre z=0.33) so hotspots line up.
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'bike.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------- materials (names drive recolouring on the site: only "paint_body" gets repainted) ----------
def mat(name, color, metal=0.0, rough=0.5, coat=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    def put(key, val):
        if key in b.inputs: b.inputs[key].default_value = val
    put('Base Color', (*color, 1)); put('Metallic', metal); put('Roughness', rough)
    put('Coat Weight', coat); put('Coat Roughness', 0.08)
    if emit: put('Emission Color', (*emit, 1)); put('Emission Strength', strength)
    return m
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
M = dict(
    paint=mat('paint_body', srgb('1d4f9e'), 0.25, 0.25, 1.0),
    white=mat('decal_white', srgb('f2f2f2'), 0.0, 0.35, 0.6),
    frame=mat('frame_orange', srgb('ff5a00'), 0.3, 0.35, 0.6),
    trim=mat('trim_black', srgb('141414'), 0.1, 0.45),
    matte=mat('trim_matte', srgb('0c0c0c'), 0.0, 0.8),
    rubber=mat('rubber', srgb('0b0b0b'), 0.0, 0.92),
    alu=mat('alu_dark', srgb('2e2f31'), 0.85, 0.35),
    silver=mat('alu_silver', srgb('a8abaf'), 1.0, 0.28),
    chrome=mat('chrome', srgb('d8d8d8'), 1.0, 0.08),
    gold=mat('fork_black', srgb('1a1a1a'), 0.8, 0.25),
    decal=mat('decal_orange', srgb('ff5f00'), 0.1, 0.35, 0.8),
    rim=mat('rim_orange', srgb('ff6a10'), 0.4, 0.3, 0.5),
    disc=mat('brake_disc', srgb('9c9ea2'), 1.0, 0.32),
    seat=mat('seat', srgb('161616'), 0.0, 0.85),
    led=mat('led_white', srgb('ffffff'), 0, 0.1, 0, srgb('dff0ff'), 6.0),
    tail=mat('led_red', srgb('550000'), 0, 0.2, 0, srgb('ff1a1a'), 5.0),
    screen=mat('tft_screen', srgb('050505'), 0.2, 0.1, 0, srgb('ff6a1a'), 0.15),
    glass=mat('lens_dark', srgb('080808'), 0.0, 0.05, 1.0),
)

objs = []
def finish(o, m, smooth=True, sub=0, bevel=0.0, segs=2):
    o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if bevel:
        bv = o.modifiers.new('Bevel', 'BEVEL'); bv.width = bevel; bv.segments = segs; bv.limit_method = 'ANGLE'
    if sub:
        s = o.modifiers.new('Sub', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    objs.append(o); return o

def new_obj(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o

def hull(name, pts, m, sub=2, bevel=0.0, smooth=True):
    """Deformed box from 8 corners: order (x-,y-,z-),(x+,y-,z-),(x+,y+,z-),(x-,y+,z-) then same with z+."""
    bm = bmesh.new(); v = [bm.verts.new(p) for p in pts]
    for f in ((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)): bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(new_obj(name, bm), m, smooth, sub, bevel)

def sym_hull(name, x0, x1, ybot0, ytop0, ybot1, ytop1, z0b, z0t, z1b, z1t, m, **kw):
    """Symmetric box: rear section at x0 (half-widths ybot0/ytop0, heights z0b..z0t), front at x1."""
    return hull(name, [(x0,-ybot0,z0b),(x1,-ybot1,z1b),(x1,ybot1,z1b),(x0,ybot0,z0b),
                       (x0,-ytop0,z0t),(x1,-ytop1,z1t),(x1,ytop1,z1t),(x0,ytop0,z0t)], m, **kw)

def tube(name, a, b, r, m, verts=16, cap=True):
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=verts, radius1=r, radius2=r, depth=d.length)
    o = new_obj(name, bm)
    o.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    return finish(o, m)

def cyl(name, loc, r, depth, m, axis='Y', verts=32, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    o = new_obj(name, bm); o.location = loc
    if axis == 'Y': o.rotation_euler = (math.pi / 2, 0, 0)
    elif axis == 'X': o.rotation_euler = (0, math.pi / 2, 0)
    return finish(o, m)

def torus(name, loc, R, r, m, axis='Y', maj=64, mn=20):
    bm = bmesh.new(); vs = []
    for i in range(maj):
        a = 2 * math.pi * i / maj; ring = []
        for j in range(mn):
            b = 2 * math.pi * j / mn
            # flattened tyre profile: wider than tall
            ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * 1.15 * math.sin(b))))
        vs.append(ring)
    for i in range(maj):
        for j in range(mn):
            bm.faces.new((vs[i][j], vs[(i+1)%maj][j], vs[(i+1)%maj][(j+1)%mn], vs[i][(j+1)%mn]))
    o = new_obj(name, bm); o.location = loc
    if axis == 'Y': o.rotation_euler = (math.pi / 2, 0, 0)
    return finish(o, m)

def box(name, loc, size, m, rot=(0, 0, 0), bevel=0.004):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); o = new_obj(name, bm)
    o.location = loc; o.scale = size; o.rotation_euler = rot
    return finish(o, m, smooth=False, bevel=bevel / max(min(size), 1e-3) if bevel else 0)

# ---------- wheels ----------
def wheel(x, front):
    c = (x, 0, 0.33)
    torus(f'tyre_{front}', c, 0.268, 0.07 if front else 0.084, M['rubber'], maj=72, mn=24)
    torus(f'rim_{front}', c, 0.212, 0.024, M['rim'], maj=64, mn=12)
    o = torus(f'rim_band_{front}', c, 0.2, 0.012, M['rim'], maj=64, mn=10); o.scale = (1, 1, 5.5)  # wide orange rim band
    cyl(f'hub_{front}', c, 0.055, 0.15, M['alu'])
    for i in range(5):  # split five-spoke cast wheel
        a = 2 * math.pi * i / 5
        for off in (-0.13, 0.13):
            aa = a + off
            p0 = Vector((x + 0.05 * math.cos(a), 0, 0.33 + 0.05 * math.sin(a)))
            p1 = Vector((x + 0.212 * math.cos(aa), 0, 0.33 + 0.212 * math.sin(aa)))
            tube(f'spoke_{front}_{i}_{off}', p0, p1, 0.017, M['rim'], verts=10)
    # brake disc(s): front 320 mm (r .16), rear 240 mm (r .12)
    r = 0.16 if front else 0.12
    for side in ((-0.075,) if front else (0.075,)):
        cyl(f'disc_{front}', (x, side, 0.33), r, 0.005, M['disc'], verts=48)
        cyl(f'carrier_{front}', (x, side * 0.97, 0.33), r * 0.45, 0.008, M['alu'], verts=24)
    # caliper
    if front:
        box('caliper_f', (x - 0.11, -0.095, 0.44), (0.1, 0.035, 0.065), M['alu'], rot=(0, -0.6, 0))
        box('caliper_f_logo', (x - 0.11, -0.114, 0.44), (0.07, 0.004, 0.03), M['frame'], rot=(0, -0.6, 0), bevel=0)
    else:
        box('caliper_r', (x + 0.04, 0.095, 0.24), (0.07, 0.03, 0.05), M['alu'], rot=(0, 0.5, 0))
wheel(-0.70, False); wheel(0.72, True)

# ---------- front end ----------
for y in (-0.095, 0.095):
    tube(f'fork_lower_{y}', (0.72, y, 0.33), (0.62, y, 0.64), 0.021, M['gold'])          # inner (USD) tubes
    tube(f'fork_upper_{y}', (0.635, y, 0.6), (0.5, y, 1.0), 0.032, M['alu'])            # outer tubes
    cyl(f'fork_cap_{y}', (0.5, y, 1.005), 0.024, 0.02, M['frame'], axis='Z')
box('clamp_low', (0.58, 0, 0.8), (0.07, 0.26, 0.035), M['alu'], rot=(0, 0.33, 0))
box('clamp_top', (0.51, 0, 0.98), (0.08, 0.26, 0.03), M['alu'], rot=(0, 0.33, 0))
tube('bar', (0.45, -0.37, 1.06), (0.45, 0.37, 1.06), 0.013, M['trim'])
for y in (-1, 1):
    tube(f'grip_{y}', (0.45, 0.30 * y, 1.06), (0.45, 0.39 * y, 1.06), 0.018, M['rubber'])
    tube(f'lever_{y}', (0.5, 0.28 * y, 1.07), (0.48, 0.42 * y, 1.04), 0.006, M['silver'], verts=8)
    tube(f'mirror_stem_{y}', (0.46, 0.27 * y, 1.08), (0.42, 0.33 * y, 1.22), 0.007, M['trim'], verts=8)
    hull(f'mirror_{y}', [(0.40, 0.30*y, 1.21), (0.44, 0.30*y, 1.21), (0.44, 0.42*y, 1.23), (0.40, 0.42*y, 1.23),
                         (0.40, 0.30*y, 1.26), (0.44, 0.30*y, 1.26), (0.44, 0.42*y, 1.25), (0.40, 0.42*y, 1.25)], M['trim'], sub=1)
# headlight: vertical oval lamp, LED outline, dark surround and small visor (stylised, no badges)
sym_hull('headlight_shell', 0.56, 0.7, 0.1, 0.08, 0.085, 0.07, 0.78, 1.02, 0.8, 0.99, M['trim'], sub=2)
hull('headlight_lens', [(0.7, -0.042, 0.83), (0.728, -0.036, 0.84), (0.728, 0.036, 0.84), (0.7, 0.042, 0.83),
                        (0.69, -0.04, 0.97), (0.716, -0.034, 0.96), (0.716, 0.034, 0.96), (0.69, 0.04, 0.97)], M['glass'], sub=1)
box('lamp_core', (0.727, 0, 0.9), (0.006, 0.05, 0.08), M['led'], rot=(0, -0.08, 0), bevel=0)
for y in (-1, 1):   # slim vertical DRL strips framing the lamp
    hull(f'drl_{y}', [(0.705, 0.05*y, 0.8), (0.722, 0.046*y, 0.81), (0.722, 0.054*y, 0.81), (0.705, 0.058*y, 0.8),
                      (0.69, 0.05*y, 0.99), (0.707, 0.046*y, 0.985), (0.707, 0.054*y, 0.985), (0.69, 0.058*y, 0.99)], M['led'], sub=0, smooth=False)
hull('visor', [(0.62, -0.075, 1.0), (0.7, -0.065, 0.98), (0.7, 0.065, 0.98), (0.62, 0.075, 1.0),
               (0.6, -0.07, 1.06), (0.66, -0.06, 1.07), (0.66, 0.06, 1.07), (0.6, 0.07, 1.06)], M['glass'], sub=1)
box('tft', (0.5, 0, 1.1), (0.02, 0.13, 0.085), M['trim'], rot=(0, -0.45, 0))
box('tft_screen', (0.51, 0, 1.104), (0.004, 0.115, 0.07), M['screen'], rot=(0, -0.45, 0), bevel=0)
hull('fender_f', [(0.62, -0.075, 0.6), (0.9, -0.075, 0.57), (0.9, 0.075, 0.57), (0.62, 0.075, 0.6),
                  (0.62, -0.08, 0.63), (0.88, -0.08, 0.6), (0.88, 0.08, 0.6), (0.62, 0.08, 0.63)], M['trim'], sub=1)

# ---------- frame (trellis) and subframe ----------
FR = [((0.5, 0.92), (0.06, 0.84)), ((0.5, 0.92), (0.12, 0.57)), ((0.06, 0.84), (0.12, 0.57)), ((0.06, 0.84), (-0.28, 0.8)),
      ((0.12, 0.57), (-0.28, 0.8)), ((0.12, 0.57), (-0.16, 0.52)), ((-0.16, 0.52), (-0.28, 0.8)), ((0.3, 0.88), (0.12, 0.57))]
for k, ((ax, az), (bx, bz)) in enumerate(FR):
    for y in (-0.11, 0.11):
        ya = y * (0.55 if ax > 0.45 else 1); yb = y * (0.55 if bx > 0.45 else 1)
        tube(f'frame_{k}_{y}', (ax, ya, az), (bx, yb, bz), 0.021, M['frame'])
tube('steering_head', (0.53, 0, 0.84), (0.47, 0, 1.0), 0.04, M['frame'])
for y in (-0.09, 0.09):   # white/silver subframe
    tube(f'sub_top_{y}', (-0.28, y, 0.8), (-0.8, y * 0.6, 0.95), 0.014, M['silver'])
    tube(f'sub_low_{y}', (-0.16, y, 0.52), (-0.66, y * 0.75, 0.88), 0.013, M['silver'])

# ---------- engine ----------
sym_hull('crankcase', -0.18, 0.22, 0.12, 0.13, 0.12, 0.13, 0.33, 0.6, 0.3, 0.56, M['trim'], sub=1, bevel=0.012)
hull('cylinder', [(0.06, -0.1, 0.55), (0.24, -0.1, 0.52), (0.24, 0.1, 0.52), (0.06, 0.1, 0.55),
                  (0.15, -0.1, 0.78), (0.32, -0.1, 0.74), (0.32, 0.1, 0.74), (0.15, 0.1, 0.78)], M['alu'], sub=0, bevel=0.01, smooth=False)
for i in range(6):   # cooling fins
    z = 0.58 + i * 0.03
    box(f'fin_{i}', (0.2 + i * 0.012, 0, z), (0.17, 0.23, 0.006), M['silver'], rot=(0, -0.35, 0), bevel=0)
box('valve_cover', (0.25, 0, 0.8), (0.15, 0.19, 0.05), M['alu'], rot=(0, -0.35, 0))
cyl('clutch_cover', (0.02, -0.135, 0.44), 0.105, 0.03, M['alu'], verts=40)
cyl('clutch_badge', (0.02, -0.152, 0.44), 0.06, 0.006, M['frame'], verts=40)
cyl('stator_cover', (-0.02, 0.135, 0.43), 0.09, 0.03, M['alu'], verts=40)
sym_hull('radiator', 0.33, 0.39, 0.14, 0.14, 0.14, 0.14, 0.5, 0.78, 0.52, 0.8, M['matte'], sub=0, bevel=0.006)
sym_hull('belly_pan', -0.1, 0.3, 0.1, 0.12, 0.08, 0.11, 0.25, 0.32, 0.26, 0.31, M['trim'], sub=1)

# ---------- bodywork ----------
sym_hull('tank', -0.08, 0.46, 0.15, 0.11, 0.18, 0.13, 0.8, 1.03, 0.84, 1.12, M['paint'], sub=2)
sym_hull('tank_cover', -0.04, 0.4, 0.085, 0.06, 0.1, 0.07, 1.03, 1.065, 1.1, 1.13, M['trim'], sub=1)
for y in (-1, 1):   # large angular side shrouds sweeping forward/down over the radiator, with orange graphic panels
    hull(f'shroud_{y}', [(0.4, 0.16*y, 0.6), (0.64, 0.135*y, 0.62), (0.64, 0.175*y, 0.62), (0.4, 0.2*y, 0.6),
                         (0.14, 0.16*y, 0.97), (0.56, 0.12*y, 1.03), (0.56, 0.165*y, 1.03), (0.14, 0.205*y, 0.97)], M['paint'], sub=0, bevel=0.014, smooth=False)
    hull(f'graphic_a_{y}', [(0.42, 0.2045*y, 0.66), (0.62, 0.1795*y, 0.66), (0.62, 0.1825*y, 0.66), (0.42, 0.2075*y, 0.66),
                            (0.3, 0.2085*y, 0.8), (0.52, 0.1835*y, 0.84), (0.52, 0.1865*y, 0.84), (0.3, 0.2115*y, 0.8)], M['decal'], sub=0, smooth=False)
    hull(f'graphic_b_{y}', [(0.24, 0.2105*y, 0.87), (0.5, 0.1735*y, 0.93), (0.5, 0.1765*y, 0.93), (0.24, 0.2135*y, 0.87),
                            (0.2, 0.2105*y, 0.91), (0.48, 0.1735*y, 0.97), (0.48, 0.1765*y, 0.97), (0.2, 0.2135*y, 0.91)], M['white'], sub=0, smooth=False)
    hull(f'rad_scoop_{y}', [(0.4, 0.17*y, 0.52), (0.62, 0.15*y, 0.56), (0.62, 0.19*y, 0.56), (0.4, 0.21*y, 0.52),
                            (0.38, 0.17*y, 0.62), (0.62, 0.15*y, 0.62), (0.62, 0.19*y, 0.62), (0.38, 0.21*y, 0.62)], M['trim'], sub=0, bevel=0.008, smooth=False)
sym_hull('seat_rider', -0.52, -0.04, 0.12, 0.11, 0.14, 0.12, 0.86, 0.92, 0.84, 0.9, M['seat'], sub=2)
sym_hull('seat_pillion', -0.84, -0.5, 0.07, 0.06, 0.1, 0.09, 0.99, 1.04, 0.91, 0.97, M['seat'], sub=2)
sym_hull('tail', -0.95, -0.42, 0.045, 0.035, 0.12, 0.11, 0.96, 1.02, 0.8, 0.9, M['paint'], sub=1, bevel=0.008)
for y in (-1, 1): hull(f'tail_graphic_{y}', [(-0.9, 0.05*y, 0.95), (-0.5, 0.116*y, 0.83), (-0.5, 0.119*y, 0.83), (-0.9, 0.053*y, 0.95), (-0.9, 0.05*y, 0.975), (-0.5, 0.116*y, 0.86), (-0.5, 0.119*y, 0.86), (-0.9, 0.053*y, 0.975)], M['decal'], sub=0, smooth=False)
box('tail_led', (-0.955, 0, 0.99), (0.01, 0.06, 0.018), M['tail'], bevel=0)
tube('plate_arm', (-0.8, 0, 0.86), (-0.96, 0, 0.62), 0.012, M['trim'])
box('plate', (-0.97, 0, 0.58), (0.008, 0.17, 0.1), M['silver'], rot=(0, 0.25, 0))
for y in (-1, 1):
    box(f'indicator_{y}', (-0.9, 0.09 * y, 0.68), (0.04, 0.012, 0.012), M['led'], bevel=0)
hull('hugger', [(-0.85, -0.06, 0.5), (-0.55, -0.06, 0.66), (-0.55, 0.06, 0.66), (-0.85, 0.06, 0.5),
                (-0.84, -0.06, 0.53), (-0.55, -0.06, 0.69), (-0.55, 0.06, 0.69), (-0.84, 0.06, 0.53)], M['trim'], sub=1)

# ---------- rear: swingarm, shock, chain, exhaust, pegs ----------
for y in (-0.12, 0.12):
    hull(f'swingarm_{y}', [(-0.72, y-0.012, 0.3), (-0.12, y-0.014, 0.4), (-0.12, y+0.014, 0.4), (-0.72, y+0.012, 0.3),
                           (-0.72, y-0.012, 0.36), (-0.12, y-0.014, 0.5), (-0.12, y+0.014, 0.5), (-0.72, y+0.012, 0.36)], M['silver'], sub=0, bevel=0.01, smooth=False)
tube('swing_pivot', (-0.12, -0.14, 0.45), (-0.12, 0.14, 0.45), 0.022, M['alu'])
tube('shock_body', (-0.3, 0.05, 0.47), (-0.2, 0.05, 0.78), 0.022, M['alu'])
for i in range(9):   # orange spring coils
    t = i / 8; p = Vector((-0.3, 0.05, 0.47)).lerp(Vector((-0.2, 0.05, 0.78)), 0.15 + 0.6 * t)
    o = torus(f'spring_{i}', p, 0.032, 0.007, M['frame'], axis='Z', maj=24, mn=8); o.rotation_euler = (0, -0.31, 0)
cyl('sprocket_f', (-0.12, 0.15, 0.42), 0.045, 0.015, M['silver'], verts=20)
cyl('sprocket_r', (-0.7, 0.15, 0.33), 0.115, 0.01, M['frame'], verts=40)
tube('chain_top', (-0.12, 0.15, 0.465), (-0.7, 0.15, 0.445), 0.008, M['alu'], verts=8)
tube('chain_bot', (-0.12, 0.15, 0.375), (-0.7, 0.15, 0.215), 0.008, M['alu'], verts=8)
tube('header', (0.27, -0.06, 0.6), (0.3, -0.1, 0.34), 0.028, M['silver'])
tube('header2', (0.3, -0.1, 0.34), (0.0, -0.16, 0.26), 0.028, M['silver'])
tube('header3', (0.0, -0.16, 0.26), (-0.18, -0.19, 0.24), 0.03, M['silver'])
sym_hull('muffler', -0.46, -0.16, 0.05, 0.045, 0.06, 0.055, 0.2, 0.32, 0.17, 0.29, M['trim'], sub=1, bevel=0.01)
for o in objs[-1:]: o.location.y = -0.2
cyl('muffler_tip', (-0.465, -0.2, 0.26), 0.028, 0.03, M['chrome'], axis='X')
for y in (-1, 1):
    tube(f'peg_{y}', (-0.08, 0.13 * y, 0.38), (-0.08, 0.25 * y, 0.38), 0.014, M['silver'])
    tube(f'peg_p_{y}', (-0.4, 0.12 * y, 0.5), (-0.4, 0.22 * y, 0.5), 0.011, M['silver'])
    box(f'heel_{y}', (-0.12, 0.13 * y, 0.45), (0.12, 0.012, 0.08), M['silver'], rot=(0, 0.4, 0))
tube('side_stand', (-0.1, 0.14, 0.36), (-0.18, 0.24, 0.03), 0.012, M['trim'])

# ---------- export ----------
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True)
print('EXPORTED', out, len(objs), 'parts')
