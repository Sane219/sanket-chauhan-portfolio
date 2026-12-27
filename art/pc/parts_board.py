"""The board and its cooling hardware. Sizes come from real parts, in centimetres.

How the cooler stacks above the board: socket 0, cpu_base CPU_Z, cpu_lid LID_Z, cooler_pipes COOLER_Z, cooler_fins FINS_Z.
"""
import math
import random

import bmesh
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

from kit import PIECES, Part

PI = math.pi
# Turns an (x, z) outline to face -Y, so a plate grows from its `at` towards -Y.
FRONT = Matrix.Rotation(PI / 2, 3, "X")
# Turns a (y, z) outline so a plate grows along +X.
ALONG = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))

SUBSTRATE = 0.112
GLUE = 0.012
LID_TALL = 0.36
CPU_Z = 0.2
LID_Z = CPU_Z + SUBSTRATE + GLUE
COOLER_Z = LID_Z + LID_TALL + 0.006
FIN_ABOVE_BASE = 3.2
FINS_Z = COOLER_Z + FIN_ABOVE_BASE
FIN_COUNT, FIN_PITCH, FIN_THICK = 46, 0.2435, 0.042
# Each U-shaped pipe: y inside the base plate, then x and y of its two uprights.
PIPES = ((-1.08, 4.45, -1.55), (-0.36, 3.05, -0.62), (0.36, 4.45, 0.62), (1.08, 3.05, 1.55))
PIPE_R = 0.3


# Outlines

def circle(r, n, at=(0, 0), turn=0.0):
    return [(at[0] + r * math.cos(turn + 2 * PI * i / n), at[1] + r * math.sin(turn + 2 * PI * i / n)) for i in range(n)]


def rounded(w, d, r, n=4, at=(0, 0)):
    out = []
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for i in range(n + 1):
            a = PI / 2 * (k + i / n)
            out.append((at[0] + sx * (w / 2 - r) + r * math.cos(a), at[1] + sy * (d / 2 - r) + r * math.sin(a)))
    return out


def bend(points, r, n=4, closed=False):
    """Replaces every corner of a path with a soft curve. Works in 2D and 3D."""
    pts = [Vector(p) for p in points]
    out = []
    for i, p in enumerate(pts):
        if not closed and i in (0, len(pts) - 1):
            out.append(tuple(p))
            continue
        before, after = pts[i - 1] - p, pts[(i + 1) % len(pts)] - p
        a = p + before.normalized() * min(r, before.length * 0.48)
        b = p + after.normalized() * min(r, after.length * 0.48)
        out += [tuple(a * (1 - t) ** 2 + p * 2 * t * (1 - t) + b * t * t) for t in (k / n for k in range(n + 1))]
    return out


def ribbon(points, thick):
    """The side view of a bent metal strip."""
    pts = [Vector(p) for p in points]
    left, right = [], []
    for i, p in enumerate(pts):
        ways = [(b - a).normalized() for a, b in zip(pts[max(i - 1, 0) : i + 1], pts[i : i + 2])] if 0 < i < len(pts) - 1 else [(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()]
        normal = sum((Vector((-w.y, w.x)) for w in ways), Vector((0, 0))).normalized()
        left.append(tuple(p + normal * thick / 2))
        right.append(tuple(p - normal * thick / 2))
    return left + right[::-1]


def area(loop):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1])) / 2


def inset(loop, d):
    """Moves an outline towards the solid, which lies to its left."""
    pts = [Vector(p) for p in loop]
    out = []
    for i, p in enumerate(pts):
        a, b = (p - pts[i - 1]).normalized(), (pts[(i + 1) % len(pts)] - p).normalized()
        na, nb = Vector((-a.y, a.x)), Vector((-b.y, b.x))
        out.append(tuple(p + (na + nb) * d / max(1 + na.dot(nb), 0.3)))
    return out


def clip(loop, normal, limit):
    """Keeps the part of a convex outline where point . normal < limit, and drops slivers a bevel would fold over."""
    out = []
    for a, b in zip(loop, loop[1:] + loop[:1]):
        da, db = (q[0] * normal[0] + q[1] * normal[1] - limit for q in (a, b))
        if da <= 0:
            out.append(a)
        if da * db < 0:
            t = da / (da - db)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return [q for i, q in enumerate(out) if (Vector(q) - Vector(out[i - 1])).length > 0.02]


# Solids

def raw(p, material, verts, faces, at=(0, 0, 0), turn=None, bevel=0.0, merge=0):
    """`merge` joins that many trailing flat triangles into big faces, so the weighted normals keep them flat."""
    bm = bmesh.new()
    made = [bm.verts.new(v) for v in verts]
    for f in faces:
        bm.faces.new([made[i] for i in f])
    if merge:
        bm.faces.ensure_lookup_table()
        flat = set(bm.faces[-merge:])
        inner = [e for e in bm.edges if len(e.link_faces) == 2 and all(f in flat for f in e.link_faces)]
        bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=[], edges=inner)
    if turn:
        bm.transform(turn.to_4x4())
    bm.transform(Matrix.Translation(at))
    return p._add(bm, material, bevel, 1)


def fill(loops, flip=False):
    """Triangles over an outline with holes, as indices into the joined loops."""
    flat = [q for loop in loops for q in loop]
    out = []
    for t in tessellate_polygon([[Vector((x, y, 0)) for x, y in loop] for loop in loops]):
        turn = area([flat[i] for i in t])
        if abs(turn) > 1e-12:
            out.append(tuple(t) if (turn > 0) != flip else tuple(t)[::-1])
    return out


def plate(p, material, loops, height, at=(0, 0, 0), turn=None, bevel=0.012, segments=1, rim=True, hold=0.0):
    """A slab with real holes and softened rims. The first loop is the outside, the rest are holes.

    `rim=False` keeps the outside edge sharp. `hold` adds a flat border that wide so a large polished top shades flat.
    """
    loops = [loop if (area(loop) > 0) == (k == 0) else loop[::-1] for k, loop in enumerate(loops)]
    if bevel:
        arc = [PI / 2 * k / segments for k in range(segments + 1)]
        rows = [(bevel * (1 - math.sin(a)), bevel * (1 - math.cos(a))) for a in arc]
        rows += [(off, height - z) for off, z in rows[::-1]]
        if hold:
            rows.append((bevel + hold, height))
    else:
        rows = [(0, 0), (0, height)]
    verts, faces = [], []
    count = sum(len(loop) for loop in loops)
    levels = [[inset(loop, off) if off and (rim or k) else loop for k, loop in enumerate(loops)] for off, _ in rows]
    for level, (_, z) in zip(levels, rows):
        verts += [(x, y, z) for loop in level for x, y in loop]
    for k in range(len(rows) - 1):
        start = k * count
        for loop in loops:
            n = len(loop)
            faces += [(start + i, start + (i + 1) % n, start + count + (i + 1) % n, start + count + i) for i in range(n)]
            start += n
    top = (len(rows) - 1) * count
    ends = fill(levels[0], flip=True) + [tuple(top + i for i in t) for t in fill(levels[-1])]
    return raw(p, material, verts, faces + ends, at, turn, merge=len(ends))


def loft(p, material, sections, at=(0, 0, 0), turn=None, caps=(True, True)):
    """Skins a list of (outline, height). All outlines need the same number of points."""
    n = len(sections[0][0])
    verts = [(x, y, z) for loop, z in sections for x, y in loop]
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(sections) - 1) for i in range(n)]
    ends = []
    if caps[0]:
        ends += fill([sections[0][0]], flip=True)
    if caps[1]:
        ends += [tuple((len(sections) - 1) * n + i for i in t) for t in fill([sections[-1][0]])]
    return raw(p, material, verts, faces + ends, at, turn, merge=len(ends))


def boxes(p, material, items, bevel=0.0):
    """Many small boxes in one go. Each item is (size, centre of the bottom face)."""
    verts, faces = [], []
    for (w, d, h), (x, y, z) in items:
        s = len(verts)
        verts += [(x + i * w / 2, y + j * d / 2, z + k * h) for k in (0, 1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        faces += [tuple(s + i for i in f) for f in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7))]
    return raw(p, material, verts, faces, bevel=bevel)


def pan_head(p, at, r, tall, material="steel", sides=32):
    """A screw head with a sunk cross."""
    x, y, z = at
    flat = r * 0.66
    p.lathe(material, [(r * 0.94, 0), (r, tall * 0.1), (r, tall * 0.42), (r * 0.965, tall * 0.62), (r * 0.88, tall * 0.82), (r * 0.78, tall * 0.94), (flat, tall)], at=at, sides=sides)
    a, b = r * 0.5, r * 0.1
    cross = [(a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b), (-b, -a), (b, -a), (b, -b)]
    plate(p, material, [circle(flat, sides), cross], tall * 0.6, at=(x, y, z + tall * 0.4), bevel=r * 0.035, rim=False)
    p.lathe("dark", [(0, 0), (flat * 0.95, 0)], at=(x, y, z + tall * 0.42), sides=16)


def spring(p, at, r, tall, wire=0.03, turns=5):
    steps = turns * 14
    path = [(at[0] + r * math.cos(2 * PI * i / 14), at[1] + r * math.sin(2 * PI * i / 14), at[2] + wire + (tall - 2 * wire) * i / steps) for i in range(steps + 1)]
    p.tube("steel", path, wire, sides=6)


def passives(p, z, places):
    """Tiny capacitors, open underneath. Each place is (x, y, runs along y)."""
    for material, wide, tall, spans in (("ceramic", 0.05, 0.046, ((-0.03, 0.03),)), ("tin", 0.055, 0.052, ((-0.054, -0.026), (0.026, 0.054)))):
        verts, faces = [], []
        for x, y, up in places:
            for a, b in spans:
                k, c = len(verts), 0.008
                for low, high, half, h in ((a, b, wide / 2, 0), (a, b, wide / 2, tall - c), (a + c, b - c, wide / 2 - c, tall)):
                    for u, v in ((low, -half), (high, -half), (high, half), (low, half)):
                        verts.append((x - v, y + u, z + h) if up else (x + u, y + v, z + h))
                faces += [(k + q + i, k + q + (i + 1) % 4, k + q + 4 + (i + 1) % 4, k + q + 4 + i) for q in (0, 4) for i in range(4)]
                faces.append((k + 8, k + 9, k + 10, k + 11))
        raw(p, material, verts, faces)


# Processor

def cpu_base():
    """The package with its lid off: 45 by 37.5 mm, bare die, a line of old glue where the lid sat."""
    p = Part("cpu_base")
    w, d = 2.25, 1.875
    edge = [(-w, -d), (w, -d), (w, -0.95), (w - 0.07, -0.95), (w - 0.07, -0.8), (w, -0.8), (w, d), (-w, d), (-w, -0.8), (-w + 0.07, -0.8), (-w + 0.07, -0.95), (-w, -0.95)]
    plate(p, "pcb", [bend(edge, 0.03, 2, closed=True)], SUBSTRATE, bevel=0.008)
    z = SUBSTRATE
    plate(p, "plastic", [rounded(3.56, 2.86, 0.2), rounded(3.32, 2.62, 0.12)], GLUE, at=(0, 0, z - 0.001), bevel=0.004)
    die_w, die_d = 1.9, 1.1
    fillet = [(0.16, 0), (0.1, 0.008), (0.05, 0.022), (0.02, 0.042), (0.0, 0.066)]
    loft(p, "epoxy", [(rounded(die_w + 2 * g, die_d + 2 * g, 0.03 + g), h) for g, h in fillet], at=(0, 0, z), caps=(False, True))
    plate(p, "dark", [rounded(die_w, die_d, 0.012, 2)], 0.084, at=(0, 0, z + 0.004), bevel=0.005)
    rows = [(-1.75 + i * 0.125, s * 1.64, True) for i in range(29) for s in (-1, 1) if i % 6 != 5]
    rows += [(s * 2.02, -0.6 + i * 0.12, False) for i in range(14) for s in (-1, 1) if i % 6 != 5]
    rows += [(-0.85 + i * 0.13, s * (0.86 + 0.13 * k), True) for i in range(14) for s in (-1, 1) for k in (0, 1) if k == 0 or 4 < i < 9]
    rows += [(s * 1.3, -0.45 + i * 0.1, False) for i in range(10) for s in (-1, 1)]
    passives(p, z, rows)
    pads = [((0.07, 0.07, 0.003), (-2.02 + i * 0.12, -1.64, z)) for i in range(2)]
    pads += [((0.05, 0.05, 0.003), (s * 2.02, y, z)) for s in (-1, 1) for y in (-1.3, -1.2, -1.1, 1.2, 1.3, 1.4)]
    boxes(p, "gold", pads)
    plate(p, "gold", [[(-2.17, 1.79), (-2.17, 1.55), (-1.93, 1.79)]], 0.003, at=(0, 0, z), bevel=0)
    return p.weld(50)


def cpu_lid():
    """Stepped heat spreader, hollow underneath. Its rim sits on the glue line of cpu_base."""
    p = Part("cpu_lid")

    def r(w, d, c):
        return rounded(w, d, c, 6)

    foot, body = (3.6, 2.9), (3.16, 2.46)
    s = [(r(2.9, 2.2, 0.1), 0.118), (r(3.2, 2.5, 0.1), 0.1), (r(3.24, 2.54, 0.1), 0.0), (r(foot[0] - 0.03, foot[1] - 0.03, 0.2), 0.0)]
    s += [(r(foot[0], foot[1], 0.21), 0.014), (r(foot[0], foot[1], 0.21), 0.165), (r(foot[0] - 0.016, foot[1] - 0.016, 0.205), 0.183), (r(foot[0] - 0.05, foot[1] - 0.05, 0.19), 0.19)]
    s += [(r(body[0] + 0.07, body[1] + 0.07, 0.2), 0.19), (r(body[0] + 0.02, body[1] + 0.02, 0.18), 0.2), (r(body[0], body[1], 0.17), 0.222)]
    s += [(r(body[0], body[1], 0.17), 0.322), (r(body[0] - 0.02, body[1] - 0.02, 0.165), 0.345), (r(body[0] - 0.066, body[1] - 0.066, 0.15), LID_TALL)]
    loft(p, "steel", s)
    z, lift = LID_TALL - 0.0005, 0.002
    rng = random.Random(4)
    cell = 0.036
    code = [((cell, cell, lift), (0.98 + i * cell, -0.86 + j * cell, z)) for i in range(12) for j in range(12) if i == 0 or j == 0 or (rng.random() < 0.48)]
    bars = [((w, 0.075, lift), (-1.3 + w / 2, 0.78 - k * 0.17, z)) for k, w in enumerate((1.25, 1.7, 0.95, 1.45))]
    bars += [((w, 0.045, lift), (-1.3 + w / 2, -0.62 - k * 0.11, z)) for k, w in enumerate((0.8, 0.55))]
    boxes(p, "alu", code + bars)
    plate(p, "alu", [[(-1.42, -1.07), (-1.24, -1.07), (-1.42, -0.89)]], lift, at=(0, 0, z), bevel=0)
    return p.weld(40)


def socket():
    """Land-grid socket with its steel loading frame, lever closed."""
    p = Part("socket")
    # Steel ring screwed to the board.
    plate(p, "steel", [bend([(-3.65, -2.6), (-3.2, -3.1), (3.2, -3.1), (3.65, -2.6), (3.65, 2.6), (3.2, 3.1), (-3.2, 3.1), (-3.65, 2.6)], 0.2, 4, closed=True), rounded(5.62, 4.87, 0.12)], 0.09, bevel=0.015)
    # Plastic body: a wall round a floor.
    plate(p, "plastic", [rounded(5.6, 4.85, 0.12), rounded(4.86, 4.11, 0.06, 2)], 0.35, bevel=0.02)
    p.box("plastic", (4.9, 4.15, 0.13), bevel=0)
    boxes(p, "plastic", [((0.2, 0.3, 0.2), (s * 2.36, y, 0.12)) for s in (-1, 1) for y in (-1.2, 1.2)] + [((0.3, 0.2, 0.2), (x, s * 1.985, 0.12)) for s in (-1, 1) for x in (-1.3, 1.3)], bevel=0.02)
    # One bent leaf per land, open in the middle as on the real thing.
    verts, faces = [], []
    pitch = 0.124
    for i in range(38):
        for j in range(32):
            x, y = (i - 18.5) * pitch, (j - 15.5) * pitch
            if abs(x) < 0.75 and abs(y) < 0.5:
                continue
            s = len(verts)
            verts += [(x - 0.026, y - 0.045, 0.132), (x + 0.026, y - 0.045, 0.132), (x - 0.026, y + 0.02, 0.182), (x + 0.026, y + 0.02, 0.182), (x - 0.02, y + 0.05, 0.176), (x + 0.02, y + 0.05, 0.176)]
            faces += [(s, s + 1, s + 3, s + 2), (s + 2, s + 3, s + 5, s + 4)]
    raw(p, "gold", verts, faces)
    # Load plate. The window clears the lid, so the lid can rise straight through it.
    outside = [(-2.85, -2.2), (-2.55, -2.5), (-0.75, -2.5), (-0.6, -2.98), (0.6, -2.98), (0.75, -2.5), (2.55, -2.5), (2.85, -2.2), (2.85, 2.2), (2.55, 2.5), (0.8, 2.5), (0.7, 2.75), (-0.7, 2.75), (-0.8, 2.5), (-2.55, 2.5), (-2.85, 2.2)]
    window = [(-2.12, -1.75), (2.12, -1.75), (2.12, -0.7), (1.86, -0.58), (1.86, 0.58), (2.12, 0.7), (2.12, 1.75), (-2.12, 1.75), (-2.12, 0.7), (-1.86, 0.58), (-1.86, -0.58), (-2.12, -0.7)]
    slots = [rounded(0.2, 1.1, 0.1, 4, (s * 2.52, y)) for s in (-1, 1) for y in (-1.15, 1.15)] + [rounded(1.0, 0.2, 0.1, 4, (x, s * 2.14)) for s in (-1, 1) for x in (-1.45, 1.45)]
    plate(p, "steel", [bend(outside, 0.12, 4, closed=True), bend(window, 0.12, 4, closed=True), *slots], 0.1, at=(0, 0, 0.4), bevel=0.022, segments=2, hold=0.012)
    for s in (-1, 1):
        skirt = ribbon(bend([(s * 2.7, 0.455), (s * 2.9, 0.455), (s * 2.9, 0.2)], 0.1, 4), 0.07)
        plate(p, "steel", [skirt], 3.2, at=(0, 1.6, 0), turn=FRONT, bevel=0.012)
    # Lever: an axle along the back with a crank in the middle, then an arm down the side to a hooked handle.
    y, x, z = 2.86, 3.1, 0.24
    lever = [(-2.3, y, z), (-0.62, y, z), (-0.5, y - 0.2, 0.585), (0.5, y - 0.2, 0.585), (0.62, y, z), (x, y, z), (x, -2.55, 0.3), (x + 0.02, -3.2, 0.42), (x + 0.5, -3.5, 0.5), (x + 0.86, -3.36, 0.52)]
    p.tube("steel", bend(lever, 0.2, 5), 0.082, sides=12)
    p.lathe("steel", [(0.082, 0), (0.07, 0.03), (0.04, 0.05), (0, 0.055)], at=lever[-1], sides=12, turn=Vector((0.36, 0.14, 0.02)).to_track_quat("Z", "Y").to_matrix())
    for cx in (-1.65, 1.65):
        curl = ribbon([(y - 0.36, 0.115), (y - 0.14, 0.115)] + [(y + 0.14 * math.cos(a), z + 0.14 * math.sin(a)) for a in (PI - k * PI / 8 for k in range(9))] + [(y + 0.14, 0.06)], 0.05)
        plate(p, "steel", [curl], 0.62, at=(cx - 0.31, 0, 0), turn=ALONG, bevel=0.008)
    catch = ribbon(bend([(3.3, 0.05), (3.3, 0.46), (3.02, 0.46), (2.98, 0.4)], 0.07, 4), 0.05)
    plate(p, "steel", [catch], 0.5, at=(0, -1.55, 0), turn=FRONT, bevel=0.008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            pan_head(p, (sx * 3.38, sy * 2.42, 0.09), 0.17, 0.12, "dark", 20)
    pan_head(p, (0, -2.76, 0.5), 0.2, 0.13, "steel", 24)
    p.lathe("steel", [(0.15, 0), (0.15, 0.42)], at=(0, -2.76, 0.08), sides=16)
    return p.weld(50)


# Cooler

def cooler_fins():
    """The tower: 46 pressed fins, each folded down at both ends, with collars where the pipes pass."""
    p = Part("cooler_fins")
    w, d, cut = 6.0, 2.5, 0.85
    edge = [(-w + cut, -d), (-1.5, -d), (-1.2, -d + 0.35), (1.2, -d + 0.35), (1.5, -d), (w - cut, -d), (w, -d + cut), (w, d - cut), (w - cut, d), (1.5, d), (1.2, d - 0.35), (-1.2, d - 0.35), (-1.5, d), (-w + cut, d), (-w, d - cut), (-w, -d + cut)]
    sides = 12
    wide = [circle(PIPE_R + 0.055, sides, (s * x, y))[::-1] for _, x, y in PIPES for s in (-1, 1)]
    tight = [circle(PIPE_R + 0.003, sides, (s * x, y))[::-1] for _, x, y in PIPES for s in (-1, 1)]
    n = len(edge)
    loops = [edge, *wide]
    flat = [q for loop in loops for q in loop]
    m = len(flat)
    verts = [(x, y, 0) for x, y in flat] + [(x, y, FIN_THICK) for x, y in flat] + [(x, y, FIN_THICK + 0.055) for loop in tight for x, y in loop]
    faces = fill(loops, flip=True) + [tuple(m + i for i in t) for t in fill(loops)]
    faces += [(i, (i + 1) % n, m + (i + 1) % n, m + i) for i in range(n)]
    for h in range(len(wide)):
        a, b = m + n + h * sides, 2 * m + h * sides
        faces += [(b + i, b + (i + 1) % sides, a + (i + 1) % sides, a + i) for i in range(sides)]
    fold = FIN_PITCH - FIN_THICK - 0.012
    for s in (-1, 1):
        k = len(verts)
        x0, x1, half = s * w, s * (w - 0.04), d - cut
        # Outer skin, end faces and inner skin of the folded lip, hanging up towards the next fin.
        verts += [(x0, -half, FIN_THICK), (x0, half, FIN_THICK), (x0, half, FIN_THICK + fold), (x0, -half, FIN_THICK + fold), (x1, -half, FIN_THICK), (x1, half, FIN_THICK), (x1, half, FIN_THICK + fold), (x1, -half, FIN_THICK + fold)]
        lip = [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (4, 0, 3, 7), (1, 5, 6, 2)]
        faces += [tuple(k + i for i in (f if s > 0 else f[::-1])) for f in lip]
    all_verts, all_faces = [], []
    for i in range(FIN_COUNT):
        base = len(all_verts)
        last = i == FIN_COUNT - 1
        all_verts += [(x, y, z + i * FIN_PITCH) for x, y, z in (verts[:-16] if last else verts)]
        all_faces += [tuple(base + q for q in f) for f in (faces[:-10] if last else faces)]
    raw(p, "alu", all_verts, all_faces)
    return p.weld(50)


def cooler_pipes():
    """Contact plate, clamp and four U-bent heat pipes with crimped tips."""
    p = Part("cooler_pipes")
    plate(p, "copper", [rounded(4.0, 4.0, 0.12)], 0.2, bevel=0.025, segments=2)
    plate(p, "alu", [rounded(3.8, 3.9, 0.12)], 0.68, at=(0, 0, 0.2), bevel=0.03, segments=2)
    boxes(p, "alu", [((3.6, 0.09, 0.32), (0, -1.75 + i * 0.25, 0.87)) for i in range(15)], bevel=0.015)
    top = FIN_ABOVE_BASE + FIN_THICK + (FIN_COUNT - 1) * FIN_PITCH
    lie = 0.47
    for k, (yb, xu, yu) in enumerate(PIPES):
        end = top + (0.42 if k % 2 == 0 else 0.2)
        path = [(-xu, yu, end), (-xu, yu, lie + 1.35)]
        for i in range(1, 11):
            a = PI / 2 * i / 10
            # The bend turns inwards and drifts sideways to the pitch of the base plate.
            path.append((-xu + 1.05 * (1 - math.cos(a)), yu + (yb - yu) * (0.5 - 0.5 * math.cos(2 * a)), lie + 1.35 * (1 - math.sin(a))))
        path += [(-x, y, z) for x, y, z in reversed(path)]
        p.tube("copper", path, PIPE_R, sides=24)
        tip = [(PIPE_R, 0), (PIPE_R, 0.05), (0.292, 0.12), (0.262, 0.19), (0.2, 0.25), (0.12, 0.285), (0.085, 0.31), (0.075, 0.36), (0.045, 0.385), (0, 0.39)]
        for s in (-1, 1):
            p.lathe("copper", tip, at=(s * xu, yu, end), sides=24)
    # Mounting bar with sprung screws that reach the board either side of the socket.
    bar = [(-0.55, -2.1), (-0.32, -4.25), (0.32, -4.25), (0.55, -2.1), (0.55, 2.1), (0.32, 4.25), (-0.32, 4.25), (-0.55, 2.1)]
    plate(p, "steel", [bend(bar, 0.25, 5, closed=True)], 0.14, at=(0, 0, 1.2), bevel=0.025, segments=2)
    for s in (-1, 1):
        at = (0, s * 3.9)
        p.lathe("steel", [(0.13, -COOLER_Z), (0.13, 1.95)], at=(*at, 0), sides=16)
        p.lathe("steel", [(0.13, -COOLER_Z), (0.24, -COOLER_Z), (0.26, -COOLER_Z + 0.03), (0.26, 0.6), (0.24, 0.63), (0.13, 0.63)], at=(*at, 0), sides=6)
        spring(p, (*at, 1.34), 0.2, 0.56)
        pan_head(p, (*at, 1.9), 0.3, 0.2)
    return p.weld(50)


def fan_frame():
    """120 mm frame, 25 mm deep. The spin axis is Z and z = 0 is the middle. Air leaves on the strut side, -Z."""
    p = Part("fan_frame")
    bore = circle(5.76, 96)
    holes = [circle(0.23, 14, (sx * 5.25, sy * 5.25)) for sx in (-1, 1) for sy in (-1, 1)]
    for z in (-1.25, 0.9):
        plate(p, "plastic", [rounded(12, 12, 0.75, 6), bore, *holes], 0.35, at=(0, 0, z), bevel=0.03)
    p.lathe("plastic", [(5.72, -1.21), (5.72, 1.16), (5.75, 1.2), (5.93, 1.2), (5.93, -1.21), (5.72, -1.21)], sides=96)
    # Rubber corners, slightly proud of the frame on both faces.
    for sx in (-1, 1):
        for sy in (-1, 1):
            corner = [(6.03, 3.95), (6.03, 6.03), (3.95, 6.03), (3.95, 5.62), (4.55, 4.98), (4.98, 4.55), (5.62, 3.95)]
            pad = [(sx * x, sy * y) for x, y in bend(corner, 0.42, 5, closed=True)]
            for z in (-1.31, 0.86):
                plate(p, "ferrite", [pad, circle(0.27, 14, (sx * 5.25, sy * 5.25))], 0.45, at=(0, 0, z), bevel=0.045)
            p.lathe("plastic", [(0.34, -0.95), (0.34, 0.95)], at=(sx * 5.25, sy * 5.25, 0), sides=14)
    for k in range(4):
        a = PI / 4 + k * PI / 2
        strut = []
        for i in range(7):
            t = i / 6
            r, turn = 1.9 + 3.92 * t, a - 0.42 + 0.42 * t + 0.1 * math.sin(PI * t)
            strut.append((r * math.cos(turn), r * math.sin(turn)))
        plate(p, "plastic", [ribbon(strut, 0.3)], 0.26, at=(0, 0, -1.25), bevel=0.05)
    p.lathe("plastic", [(0, -1.25), (2.02, -1.25), (2.07, -1.2), (2.07, -1.03), (2.02, -0.98), (0, -0.98)], sides=56)
    for k in range(3):
        p.box("mark", (1.3 - 0.35 * k, 0.12, 0.004), at=(0, 0.35 - k * 0.32, -1.253), bevel=0)
    return p.weld(50)


def fan_rotor():
    """Nine swept blades on a 40 mm hub, centred like fan_frame. Turns anticlockwise seen from +Z."""
    p = Part("fan_rotor")
    p.lathe("plastic", [(1.86, -0.92), (1.98, -0.86), (2.0, -0.8), (2.0, 0.72), (1.985, 0.82), (1.93, 0.91), (1.84, 0.965), (1.72, 0.985), (1.5, 0.985), (1.47, 0.965), (1.44, 0.965), (1.41, 0.985), (0, 0.985)], sides=72)
    p.lathe("steel", [(1.38, 0.984), (1.36, 0.992), (1.31, 0.992), (1.29, 0.984)], sides=64)
    spans, around = 16, 11
    stations = [i / spans for i in range(spans + 1)]
    chord = [0.5 - 0.5 * math.cos(PI * i / around) for i in range(around + 1)]
    section = [(t, 1) for t in chord] + [(t, -1) for t in chord[-2:0:-1]]
    n = len(section)
    verts, faces = [], []
    for blade in range(9):
        start = len(verts)
        rows = [(s, 1.0, 1.0) for s in stations] + [(1.004, 0.99, 0.6), (1.006, 0.985, 0.1)]
        for s, trim, thin in rows:
            r = 1.92 + (5.6 - 1.92) * s
            near_tip = max(0, (s - 0.86) / 0.14)
            span = (0.93 - 0.17 * s) * trim * (1 - 0.1 * near_tip**2.5)
            tall = 1.62 - 0.12 * s
            lead = 0.62 * s**1.6
            thick = (0.17 - 0.07 * s) * thin
            slope = math.atan2(tall, span * r)
            for t, side in section:
                belly = 0.17 * 4 * t * (1 - t)
                body = side * thick * 2.6 * (0.2969 * math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t**3 - 0.1036 * t**4) / 0.52
                off = belly + body * 0.5
                arc = (t - 0.5) * span * r - off * math.sin(slope) * -1
                a = lead - arc / r + blade * 2 * PI / 9
                verts.append((r * math.cos(a), r * math.sin(a), (0.5 - t) * tall + off * math.cos(slope) - 0.02))
        for k in range(len(rows) - 1):
            for i in range(n):
                j = (i + 1) % n
                faces.append((start + k * n + i, start + k * n + j, start + (k + 1) * n + j, start + (k + 1) * n + i))
        faces.append(tuple(start + (len(rows) - 1) * n + i for i in range(n)))
    obj = raw(p, "plastic", verts, faces)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    return p.weld(50)


def vrm_heatsink():
    """Extruded and anodised, 90 mm long, cut open for its two sprung screws. Runs along X."""
    p = Part("vrm_heatsink")
    boxes(p, "ferrite", [((8.6, 1.7, 0.1), (0, 0, 0))], bevel=0.01)
    plate(p, "alu", [bend([(-1.02, 0.1), (1.02, 0.1), (1.02, 0.78), (-1.02, 0.78)], 0.04, 2, closed=True)], 8.96, at=(-4.48, 0, 0), turn=ALONG, bevel=0.025)
    # Front face leans back, five deep grooves from above and three shallow ones on the back.
    profile = [(-1.1, 0.1), (1.1, 0.1), (1.1, 0.5), (0.98, 0.5), (0.98, 0.62), (1.1, 0.62), (1.1, 1.0), (0.98, 1.0), (0.98, 1.12), (1.1, 1.12), (1.1, 2.8)]
    x = 0.91
    for _ in range(5):
        profile += [(x, 2.8), (x, 1.02), (x - 0.17, 1.02), (x - 0.17, 2.8)]
        x -= 0.32
    profile += [(-0.76, 2.8), (-1.1, 1.75)]
    soft = bend(profile, 0.028, 1, closed=True)
    for a, b in ((-4.5, -2.02), (-1.18, 1.18), (2.02, 4.5)):
        plate(p, "alu", [soft], b - a, at=(a, 0, 0), turn=ALONG, bevel=0.022)
    boxes(p, "steel", [((1.7, 0.012, 0.05), (0, -1.105, 1.45)), ((0.9, 0.012, 0.05), (-0.4, -1.105, 1.3))])
    for s in (-1, 1):
        p.lathe("steel", [(0.36, 0), (0.36, 0.03), (0.34, 0.045), (0.12, 0.045)], at=(s * 1.6, 0, 0.78), sides=28)
        p.lathe("steel", [(0.12, 0), (0.12, 0.75)], at=(s * 1.6, 0, 0.78), sides=14)
        spring(p, (s * 1.6, 0, 0.82), 0.21, 0.62, 0.032)
        pan_head(p, (s * 1.6, 0, 1.43), 0.3, 0.2)
    return p.weld(50)


# Slots and small parts

def pcie_slot():
    """Steel-clad x16 slot, 89 mm long. Runs along X with the latch at +X."""
    p = Part("pcie_slot")
    long, key = 8.9, -3.05
    left, right = (-4.2, key - 0.09), (key + 0.09, 4.2)
    wells = [rounded(b - a, 0.3, 0.02, 1, ((a + b) / 2, 0)) for a, b in (left, right)]
    plate(p, "plastic", [rounded(long - 0.1, 0.64, 0.04, 2), *wells], 0.93, at=(0, 0, 0.14), bevel=0.02)
    p.box("plastic", (long - 0.1, 0.64, 0.2), bevel=0.01)

    def r(g, c):
        return rounded(long - 2 * g, 0.78 - 2 * g, c, 4)

    loft(p, "steel", [(r(0.03, 0.05), 0.05), (r(0, 0.08), 0.05), (r(0, 0.08), 1.06), (r(0.012, 0.07), 1.095), (r(0.04, 0.05), 1.11), (r(0.17, 0.05), 1.11), (r(0.19, 0.04), 1.1), (r(0.2, 0.03), 1.04)], caps=(False, False))
    springs = [x for x in (-4.1 + i * 0.1 for i in range(83)) if abs(x - key) > 0.14]
    verts, faces = [], []
    for x in springs:
        for s in (-1, 1):
            k = len(verts)
            for y, z in ((0.145, 1.04), (0.095, 0.9), (0.07, 0.78), (0.13, 0.45)):
                verts += [(x - 0.03, s * y, z), (x + 0.03, s * y, z)]
            faces += [tuple(k + 2 * i + q for q in ((0, 2, 3, 1) if s < 0 else (0, 1, 3, 2))) for i in range(3)]
    raw(p, "gold", verts, faces)
    marks = [((0.62, 0.012, 0.09), (-3.7 + i * 1.06, s * 0.387, 0.62)) for i in range(8) for s in (-1, 1)]
    boxes(p, "dark", marks)
    boxes(p, "tin", [((0.16, 0.07, 0.13), (-3.7 + i * 1.06, s * 0.4, 0)) for i in range(8) for s in (-1, 1)], bevel=0.012)
    latch = [(4.4, 0.0), (4.98, 0.0), (5.0, 0.35), (5.2, 0.85), (5.42, 1.12), (5.36, 1.26), (5.12, 1.2), (4.95, 1.3), (4.72, 1.62), (4.56, 1.62), (4.6, 1.38), (4.44, 1.3)]
    plate(p, "plastic", [bend(latch, 0.07, 3, closed=True)], 0.5, at=(0, 0.25, 0), turn=FRONT, bevel=0.03, segments=2)
    for s in (-1, 1):
        plate(p, "plastic", [rounded(0.5, 0.09, 0.03, 2)], 0.8, at=(4.66, s * 0.31, 0), bevel=0.02)
    return p.weld(50)


def m2_drive():
    """80 mm drive seated in its connector at -X and screwed down at +X. The board floats 2.5 mm up."""
    p = Part("m2_drive")
    lift, t = 0.25, 0.08
    nose = [(-4.0, -0.98), (-3.94, -1.0), (-3.6, -1.0), (-3.6, -1.1), (4.0, -1.1)]
    hole = [(4.0 - 0.27 * math.sin(a), -0.27 * math.cos(a)) for a in (PI * i / 14 for i in range(15))]
    edge = nose + hole + [(4.0, 1.1), (-3.6, 1.1), (-3.6, 1.0), (-3.94, 1.0), (-4.0, 0.98), (-4.0, 0.62), (-3.62, 0.62), (-3.62, 0.5), (-4.0, 0.5)]
    plate(p, "pcb", [edge], t, at=(0, 0, lift), bevel=0.008)
    top = lift + t
    fingers = [y for y in (-0.93 + i * 0.05 for i in range(38)) if not 0.45 < y < 0.67]
    boxes(p, "gold", [((0.34, 0.034, 0.004), (-3.8, y, z)) for y in fingers for z in (top - 0.001, lift - 0.003)])
    ring = [(4.0 - r * math.sin(a), -r * math.cos(a)) for r, way in ((0.4, 1), (0.28, -1)) for a in (PI * i / 14 for i in range(15)[::way])]
    plate(p, "gold", [ring], 0.004, at=(0, 0, top - 0.001), bevel=0)
    for x in (1.0, 2.7):
        plate(p, "epoxy", [rounded(1.3, 1.8, 0.02, 2)], 0.1, at=(x, 0, top + 0.012), bevel=0.014)
        boxes(p, "mark", [((0.05, w, 0.002), (x + 0.12 - k * 0.14, 0.05, top + 0.111)) for k, w in enumerate((1.0, 0.7))])
        p.lathe("mark", [(0.04, 0.0), (0.04, 0.002), (0, 0.002)], at=(x - 0.5, 0.72, top + 0.111), sides=14)
    plate(p, "epoxy", [rounded(0.78, 1.1, 0.02, 2)], 0.09, at=(-0.45, 0.38, top + 0.012), bevel=0.014)
    plate(p, "pcb", [rounded(1.25, 1.25, 0.03, 2)], 0.04, at=(-1.85, 0.25, top + 0.01), bevel=0.006)
    plate(p, "steel", [rounded(1.12, 1.12, 0.06, 3)], 0.07, at=(-1.85, 0.25, top + 0.05), bevel=0.02, segments=2)
    boxes(p, "alu", [((0.05, w, 0.002), (-1.7 - k * 0.14, 0.25, top + 0.1195)) for k, w in enumerate((0.7, 0.5))])
    for x, y in ((-0.55, -0.62), (-3.05, 0.45)):
        plate(p, "epoxy", [rounded(0.42, 0.42, 0.015, 1)], 0.07, at=(x, y, top + 0.004), bevel=0.01)
    spots = [(-2.6 + i * 0.15, -0.62, True) for i in range(11)] + [(-2.6 + i * 0.15, -0.8, True) for i in range(11) if i % 4 != 3]
    spots += [(-3.1, -0.75 + i * 0.13, False) for i in range(7)] + [(0.18, -0.8 + i * 0.13, False) for i in range(13)] + [(-3.05 + i * 0.12, 0.85, True) for i in range(4)] + [(3.55, s * (0.6 + i * 0.13), False) for i in range(3) for s in (-1, 1)]
    passives(p, top, spots)
    # Connector: a slotted black bar that swallows the tips of the gold edge.
    jaw = [(-4.38, 0), (-3.86, 0), (-3.86, 0.22), (-4.1, 0.22), (-4.1, 0.36), (-3.86, 0.36), (-3.9, 0.47), (-4.38, 0.47)]
    plate(p, "plastic", [jaw], 2.3, at=(0, 1.15, 0), turn=FRONT, bevel=0.02)
    boxes(p, "tin", [((0.09, 0.03, 0.025), (-4.41, -0.93 + i * 0.075, 0)) for i in range(26)])
    p.lathe("gold", [(0.27, 0), (0.29, 0.015), (0.29, lift - 0.05), (0.27, lift - 0.03), (0.22, lift)], at=(4.0, 0, 0), sides=24)
    p.lathe("gold", [(0.2, 0), (0.2, t + 0.02)], at=(4.0, 0, lift), sides=20)
    pan_head(p, (4.0, 0, top), 0.36, 0.13)
    return p.weld(50)


def chipset_sink():
    """Low 45 mm heatsink, ribbed on the diagonal, with one plain band across it."""
    p = Part("chipset_sink")
    boxes(p, "ferrite", [((3.2, 3.2, 0.1), (0, 0, 0))])
    size = 4.5
    outline = [(-2.25, -2.25), (1.65, -2.25), (2.25, -1.65), (2.25, 2.25), (-1.65, 2.25), (-2.25, 1.65)]
    body = bend(outline, 0.12, 4, closed=True)
    plate(p, "alu", [body], 0.5, at=(0, 0, 0.1), bevel=0.03, segments=2)
    small = inset(body, 0.03)
    normal = (math.sqrt(0.5), math.sqrt(0.5))
    against = (-normal[0], -normal[1])

    def strip(a, b):
        return clip(clip(small, normal, b), against, -a)

    pitch, rib = 0.15, 0.092
    k = -2.95
    while k < 2.95:
        if not 0.55 < k + rib / 2 < 1.42:
            s = strip(k, k + rib)
            if len(s) > 3 and area(s) > 0.02:
                plate(p, "alu", [s], 0.32, at=(0, 0, 0.59), bevel=0.014)
        k += pitch
    band = strip(0.56, 1.4)
    plate(p, "alu", [band], 0.36, at=(0, 0, 0.59), bevel=0.03, segments=2)
    turn = Matrix.Rotation(-PI / 4, 3, "Z")
    for w, along, across in ((0.9, -0.3, 1.06), (0.55, -0.48, 0.9)):
        at = turn @ Vector((along, across, 0))
        p.box("steel", (w, 0.055, 0.003), at=(at.x, at.y, 0.9495), bevel=0, turn=turn)
    return p.weld(50)


def power_plug():
    """24-pin header with the plug pushed home. The cables rise and then leave towards +Y."""
    p = Part("power_plug")
    plate(p, "plastic", [rounded(5.36, 1.06, 0.05, 2), rounded(5.2, 0.9, 0.03, 1)], 0.98, at=(0, 0, 0.05), bevel=0.02)
    p.box("plastic", (5.3, 1.0, 0.2), bevel=0.02)
    pitch = 0.42
    columns = [(i - 5.5) * pitch for i in range(12)]
    for i, x in enumerate(columns):
        for s in (-1, 1):
            cell = rounded(0.405, 0.405, 0.035, 1, (x, s * 0.212))
            plate(p, "plastic", [cell], 1.3, at=(0, 0, 0.55), bevel=0.018)
    p.box("plastic", (5.12, 0.8, 0.5), at=(0, 0, 0.75), bevel=0)
    # Latch: a sprung arm on the plug hooked over a ramp on the header.
    p.box("plastic", (0.5, 0.16, 0.2), at=(0, -0.58, 0.55), bevel=0.03)
    arm = ribbon(bend([(-0.42, 1.2), (-0.6, 1.27), (-0.66, 1.1), (-0.66, 0.52)], 0.08, 3) , 0.09)
    plate(p, "plastic", [arm], 0.62, at=(-0.31, 0, 0), turn=ALONG, bevel=0.015)
    lever = ribbon(bend([(-0.6, 1.24), (-0.66, 1.4), (-0.78, 1.78)], 0.08, 3), 0.09)
    plate(p, "plastic", [lever], 0.62, at=(-0.31, 0, 0), turn=ALONG, bevel=0.015)
    rng = random.Random(7)
    lift, radius = 4.1, 1.7
    for i, x in enumerate(columns):
        for s in (-1, 1):
            y0 = s * 0.212
            dx, dy = rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03)
            r = radius - y0
            squeeze = 0.94
            x1, z = x * squeeze, lift + r
            # Slack between the plug and the first comb, and again past the second one.
            path = [(x, y0, 1.6), (x, y0, 2.15)] + [(x + (x1 - x) * t + dx * math.sin(PI * t), y0 + dy * math.sin(PI * t), 2.15 + 1.1 * t) for t in (0.25, 0.5, 0.75, 1)]
            path += [(x1, radius - r * math.cos(a), lift + r * math.sin(a)) for a in (PI / 2 * k / 8 for k in range(9))]
            path += [(x1 + dx * t * t, 2.66 + 1.6 * t, z + dy * t * t) for t in (0, 0.35, 0.7, 1)]
            p.tube("tape" if s > 0 and i in (3, 4, 8, 9) else "plastic", path, 0.168, sides=12)
            p.lathe("copper", [(0.1, 0), (0.095, 0.02), (0, 0.02)], at=path[-1], sides=10, turn=FRONT.inverted())
            p.lathe("ferrite", [(0.15, 1.7), (0.187, 1.72), (0.187, 2.12), (0.172, 2.15)], at=(x, y0, 0), sides=10)
    comb = rounded(5.2, 0.98, 0.2, 4)
    plate(p, "dark", [comb], 0.16, at=(0, 0, 3.22), bevel=0.03, segments=2)
    plate(p, "dark", [comb], 0.16, at=(0, 2.58, lift + radius), turn=FRONT, bevel=0.03, segments=2)
    return p.weld(50)


def battery():
    """20 mm coin cell held by a sprung clip."""
    p = Part("battery")
    p.lathe("plastic", [(0, 0), (1.14, 0), (1.18, 0.03), (1.18, 0.1), (0, 0.1)], sides=64)
    wall = [(1.2 * math.cos(a), 1.2 * math.sin(a)) for a in (PI * 0.18 + PI * 0.64 * i / 24 for i in range(25))]
    wall += [(1.03 * math.cos(a), 1.03 * math.sin(a)) for a in (PI * 0.82 - PI * 0.64 * i / 24 for i in range(25))]
    for s in (1, -1):
        plate(p, "plastic", [[(s * x, s * y) for x, y in wall]], 0.36, at=(0, 0, 0.02), bevel=0.025)
    p.lathe("steel", [(0.88, 0.1), (0.9, 0.17), (0.985, 0.18), (1.0, 0.2), (1.0, 0.395), (0.99, 0.415), (0.965, 0.42), (0.86, 0.42), (0.85, 0.414), (0, 0.414)], sides=72)
    boxes(p, "alu", [((0.36, 0.07, 0.002), (0.2, 0, 0.4135)), ((0.07, 0.36, 0.0021), (0.2, 0, 0.4135)), ((0.5, 0.05, 0.002), (0.2, -0.42, 0.4135)), ((0.32, 0.05, 0.002), (0.2, -0.54, 0.4135))])
    clip_side = ribbon(bend([(-1.52, 0.03), (-1.3, 0.03), (-1.24, 0.5), (-0.86, 0.5), (-0.62, 0.432), (-0.5, 0.47)], 0.09, 4), 0.035)
    for y in (0.13, -0.13):
        plate(p, "steel", [clip_side], 0.2, at=(0, y + 0.1, 0), turn=FRONT, bevel=0.007)
    plate(p, "steel", [ribbon(bend([(-1.52, 0.03), (-1.3, 0.03), (-1.24, 0.5), (-1.02, 0.5)], 0.09, 4), 0.034)], 0.46, at=(0, 0.23, 0), turn=FRONT, bevel=0.007)
    p.box("plastic", (0.3, 0.7, 0.3), at=(1.17, 0, 0.02), bevel=0.03)
    p.box("plastic", (0.16, 0.5, 0.06), at=(1.02, 0, 0.42), bevel=0.02)
    p.box("plastic", (0.12, 0.5, 0.2), at=(1.09, 0, 0.27), bevel=0.02)
    p.box("tin", (0.3, 0.3, 0.03), at=(1.42, 0, 0), bevel=0.01)
    return p.weld(50)


def crystal():
    """Low quartz can, 11 by 4.6 mm."""
    p = Part("crystal")
    p.box("plastic", (1.24, 0.5, 0.05), bevel=0.012)

    def r(w, d):
        return rounded(w, d, d / 2 - 0.001, 10)

    loft(p, "steel", [(r(1.13, 0.48), 0.05), (r(1.15, 0.5), 0.062), (r(1.15, 0.5), 0.085), (r(1.13, 0.48), 0.098), (r(1.075, 0.425), 0.1), (r(1.05, 0.4), 0.115), (r(1.045, 0.395), 0.14), (r(1.045, 0.395), 0.33), (r(1.03, 0.38), 0.362), (r(0.99, 0.34), 0.383), (r(0.93, 0.28), 0.39)], caps=(False, True))
    boxes(p, "alu", [((w, 0.04, 0.002), (0, 0.05 - 0.09 * k, 0.3895)) for k, w in enumerate((0.5, 0.34))])
    for s in (-1, 1):
        p.box("tin", (0.12, 0.09, 0.03), at=(s * 0.64, 0, 0), bevel=0.01)
    return p.weld(50)


def header_pins():
    """Two rows of ten gold pins at 2.54 mm."""
    p = Part("header_pins")
    pitch = 0.254
    half = pitch * 5
    front = []
    for i in range(10):
        x = -half + i * pitch
        front += [(x + 0.055, -pitch), (x + pitch - 0.055, -pitch), (x + pitch, -pitch + 0.05)]
    front = [(-half, -pitch + 0.05)] + front
    outline = front + [(-x, -y) for x, y in front]
    plate(p, "plastic", [outline], 0.25, at=(0, 0, 0.01), bevel=0.012)
    pins = [(-half + pitch * (i + 0.5), s * pitch / 2) for i in range(10) for s in (-1, 1)]
    for x, y in pins:
        w = 0.064
        loft(p, "gold", [(rounded(k, k, k * 0.08, 1, (x, y)), z) for k, z in ((w, 0.2), (w, 0.8), (w * 0.86, 0.835), (w * 0.45, 0.86))], caps=(False, True))
        p.lathe("dark", [(0.055, 0.262), (0, 0.262)], at=(x, y, 0), sides=10)
    return p.weld(50)


def screw():
    """M3 pan head pulled down on a tinned pad with its ring of stitching vias."""
    p = Part("screw")
    p.lathe("tin", [(0.0, 0.006), (0.47, 0.006), (0.485, 0.0)], sides=48)
    for k in range(10):
        a = 2 * PI * k / 10
        p.lathe("tin", [(0.03, 0.006), (0.027, 0.013), (0.016, 0.013), (0.013, 0.007)], at=(0.4 * math.cos(a), 0.4 * math.sin(a), 0), sides=12)
        p.lathe("dark", [(0.014, 0.0075), (0, 0.0075)], at=(0.4 * math.cos(a), 0.4 * math.sin(a), 0), sides=10)
    p.lathe("steel", [(0.33, 0.006), (0.345, 0.014), (0.345, 0.045), (0.335, 0.055), (0.2, 0.055)], sides=48)
    pan_head(p, (0, 0, 0.055), 0.29, 0.17, "steel", 48)
    return p.weld(50)


# Ports. Both mouths face -Y.

def shield_spring(p, at, long, wide, up):
    """A sprung tongue pressed out of a shield, bulging along `up`. Its length runs along Y."""
    path = [(-long / 2 + long * i / 10, 0.075 * math.sin(PI * min(1, i / 9)) + 0.004) for i in range(11)]
    x, y, z = at
    side = Vector((0, 1, 0)).cross(Vector(up))
    turn = Matrix((( 0, up[0], side[0]), (1, up[1], side[1]), (0, up[2], side[2])))
    start = Vector(at) - side * wide / 2
    plate(p, "steel", [ribbon(path, 0.022)], wide, at=start, turn=turn, bevel=0.004)
    hollow = [(-long / 2 - 0.03, -0.002), (long / 2 + 0.05, -0.002), (long / 2 + 0.05, 0.003), (-long / 2 - 0.03, 0.003)]
    plate(p, "dark", [hollow], wide + 0.08, at=Vector(at) - side * (wide / 2 + 0.04), turn=turn, bevel=0)


def usb_stack():
    """Two stacked type A ports in one steel shell, 14.5 mm wide."""
    p = Part("usb_stack")
    w, h, deep = 1.45, 1.62, 1.75
    mouths = (0.45, 1.2)
    holes = [rounded(1.29, 0.57, 0.05, 3, (0, z)) for z in mouths]
    plate(p, "steel", [rounded(w, h, 0.07, 4, (0, h / 2)), *holes], deep, at=(0, deep / 2, 0), turn=FRONT, bevel=0.018, segments=2)
    plate(p, "steel", [rounded(w + 0.12, h + 0.07, 0.09, 4, (0, h / 2 + 0.035)), *holes], 0.045, at=(0, -deep / 2 + 0.045, 0), turn=FRONT, bevel=0.014, segments=2)
    p.box("plastic", (1.35, 0.4, 1.5), at=(0, deep / 2 - 0.22, 0.06), bevel=0.02)
    for z in mouths:
        tongue = rounded(1.1, 0.19, 0.03, 2, (0, z - 0.075))
        plate(p, "plastic", [tongue], 1.35, at=(0, deep / 2 - 0.25, 0), turn=FRONT, bevel=0.03, segments=2)
        top = z + 0.02
        front = -deep / 2 + 0.16
        boxes(p, "gold", [((0.12, 0.72, 0.012), (x, front + 0.44, top - 0.001)) for x in (-0.35, -0.12, 0.12, 0.35)], bevel=0.004)
        boxes(p, "gold", [((0.075, 0.16, 0.01), (x, front + 0.98, top - 0.001)) for x in (-0.4, -0.2, 0, 0.2, 0.4)])
        roof = z + 0.285
        for x in (-0.32, 0.32):
            leaf = ribbon(bend([(-deep / 2 + 0.03, roof - 0.005), (-deep / 2 + 0.38, roof - 0.095), (-deep / 2 + 0.75, roof - 0.004)], 0.14, 5), 0.022)
            plate(p, "steel", [leaf], 0.26, at=(x - 0.13, 0, 0), turn=ALONG, bevel=0.004)
        for s in (-1, 1):
            leaf = ribbon(bend([(s * 0.642, -deep / 2 + 0.04), (s * 0.585, -deep / 2 + 0.3), (s * 0.642, -deep / 2 + 0.6)], 0.12, 4), 0.02)
            plate(p, "steel", [leaf], 0.16, at=(0, 0, z + 0.06), bevel=0.004)
    for x in (-0.36, 0.36):
        shield_spring(p, (x, -0.32, h), 0.8, 0.24, (0, 0, 1))
    for s in (-1, 1):
        for z in mouths:
            shield_spring(p, (s * w / 2, -0.32, z), 0.8, 0.22, (s, 0, 0))
    return p.weld(50)


def ethernet_port():
    """RJ45 jack, 16 mm wide. The cavity is open from mouth to back, so a camera can pass along Y."""
    p = Part("ethernet_port")
    w, h, deep = 1.6, 1.46, 2.1
    # Mouth: 1.2 wide, 0.95 tall above the latch steps.
    floor, roof, half = 0.32, 1.27, 0.6
    cavity = [(-0.17, 0.09), (0.17, 0.09), (0.17, 0.19), (0.32, 0.19), (0.32, floor), (half, floor), (half, roof), (-half, roof), (-half, floor), (-0.32, floor), (-0.32, 0.19), (-0.17, 0.19)]
    cavity = bend(cavity, 0.045, 2, closed=True)
    plate(p, "plastic", [rounded(w - 0.08, h - 0.06, 0.05, 3, (0, h / 2)), cavity], deep, at=(0, deep / 2, 0), turn=FRONT, bevel=0.024, segments=3)
    skin = [rounded(w, h, 0.07, 4, (0, h / 2)), rounded(w - 0.07, h - 0.05, 0.05, 4, (0, h / 2))]
    plate(p, "steel", skin, deep - 0.1, at=(0, deep / 2 - 0.05, 0), turn=FRONT, bevel=0.01)
    lip = [rounded(w + 0.1, h + 0.05, 0.09, 4, (0, h / 2 + 0.025)), rounded(w - 0.07, h - 0.05, 0.05, 4, (0, h / 2))]
    plate(p, "steel", lip, 0.045, at=(0, -deep / 2 + 0.075, 0), turn=FRONT, bevel=0.01, segments=2)
    # Eight spring wires: anchored behind the mouth, sloping down and back, then tracks along the roof.
    for i in range(8):
        x = (i - 3.5) * 0.102
        wire = [(x, -0.94, roof - 0.012), (x, -0.84, roof - 0.03), (x, -0.14, roof - 0.28), (x, 0.02, roof - 0.25), (x, 0.2, roof - 0.02), (x, deep / 2 - 0.05, roof - 0.012)]
        p.tube("gold", bend(wire, 0.07, 4), 0.024, sides=8)
    boxes(p, "plastic", [((0.03, 0.42, 0.13), ((i - 4) * 0.102, 0.14, roof - 0.12)) for i in range(9)], bevel=0.006)
    boxes(p, "plastic", [((0.9, 0.1, 0.05), (0, -0.92, roof - 0.034))], bevel=0.015)
    # Ribs and a sprung ground strip give the side walls something to catch the light.
    for s in (-1, 1):
        boxes(p, "plastic", [((0.03, deep - 0.24, 0.05), (s * (half - 0.008), 0.02, z)) for z in (0.5, 0.92)], bevel=0.01)
        leaf = ribbon(bend([(s * (half - 0.004), -0.7), (s * (half - 0.07), -0.25), (s * (half - 0.004), 0.25)], 0.2, 5), 0.02)
        plate(p, "steel", [leaf], 0.2, at=(0, 0, 0.635), bevel=0.004)
        window = rounded(0.26, 0.15, 0.03, 3, (s * 0.54, 0.185))
        p.piece = PIECES["led"] + (s > 0)
        plate(p, "glow", [window], 0.05, at=(0, -deep / 2 + 0.03, 0), turn=FRONT, bevel=0.012)
        p.piece = 0
        shield_spring(p, (s * w / 2, -0.35, 0.8), 1.0, 0.3, (s, 0, 0))
        shield_spring(p, (s * 0.4, -0.35, h), 1.0, 0.3, (0, 0, 1))
    return p.weld(50)


PARTS = [
    cpu_base, cpu_lid, socket, cooler_fins, cooler_pipes, fan_frame, fan_rotor, vrm_heatsink, pcie_slot, m2_drive,
    chipset_sink, power_plug, battery, crystal, header_pins, screw, usb_stack, ethernet_port,
]
