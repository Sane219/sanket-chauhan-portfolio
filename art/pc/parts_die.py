"""The world under the processor lid: a die laid out like a city, then a row of fin transistors.

Each scene has its own unit. In the city the die is 40 by 28. In the transistor row one fin is 0.35 wide and 2.2 tall.
"""
import math
import random
from collections import defaultdict

import bmesh
from mathutils import Matrix, Vector

from kit import PIECES, Part

PI = math.pi
# Turns a flat outline (y, z) pushed along x into world axes.
ALONG_X = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))


class Etched(Part):
    """A part made of hundreds of small prisms, kept as one mesh per material and chamfered without a modifier."""

    def __init__(self, name):
        super().__init__(name)
        self.heap = defaultdict(list)

    def prism(self, material, rings, under=False):
        """Joins rings that run anticlockwise when seen from the last one."""
        self.heap[material, self.piece].append((rings, under))

    def slab(self, material, x, y, z, w, d, h, c=0.015, under=False):
        """`x`, `y` is the centre and `z` the bottom. `c` is the chamfer round the top."""
        c = min(c, w * 0.3, d * 0.3, h * 0.5)

        def ring(k, up):
            a, b = w / 2 - k, d / 2 - k
            return [(x - a, y - b, up), (x + a, y - b, up), (x + a, y + b, up), (x - a, y + b, up)]

        rings = [ring(0, z), ring(0, z + h - c), ring(c, z + h)]
        self.prism(material, rings if c else rings[:2], under)

    def post(self, material, x, y, z, r, h, sides=8, c=0.02, flare=1.0):
        c = min(c, r * 0.4, h * 0.4)
        turn = PI / sides

        def ring(radius, up):
            return [(x + radius * math.cos(turn + 2 * PI * i / sides), y + radius * math.sin(turn + 2 * PI * i / sides), up) for i in range(sides)]

        rings = [ring(r * flare, z), ring(r, z + h - c), ring(r - c, z + h)]
        self.prism(material, rings if c else rings[:2])

    def trace(self, material, path, width, z, h, c=0.02):
        """A flat conductor along a path of (x, y) points, mitred at the bends."""
        pts = [Vector(p) for p in path]
        ways = [(b - a).normalized() for a, b in zip(pts, pts[1:])]
        c = min(c, width * 0.3, h * 0.4)
        half = width / 2
        shape = [(-half, 0), (half, 0), (half, h - c), (half - c, h), (c - half, h), (-half, h - c)]
        rings = []
        for i, p in enumerate(pts):
            a, b = ways[max(i - 1, 0)], ways[min(i, len(ways) - 1)]
            left = Vector((-a.y - b.y, a.x + b.x)).normalized()
            left /= left.dot(Vector((-a.y, a.x)))
            rings.append([(p.x + left.x * u, p.y + left.y * u, z + v) for u, v in shape])
        self.prism(material, rings, True)

    def frame(self, material, w, d, z, width, h, c=0.02):
        for s in (-1, 1):
            self.slab(material, 0, s * (d - width) / 2, z, w, width, h, c)
            self.slab(material, s * (w - width) / 2, 0, z, width, d - 2 * width, h, c)

    def weld(self, smooth=31):
        for (material, self.piece), prisms in self.heap.items():
            bm = bmesh.new()
            for rings, under in prisms:
                loops = [[bm.verts.new(p) for p in ring] for ring in rings]
                n = len(loops[0])
                for a, b in zip(loops, loops[1:]):
                    for i in range(n):
                        j = (i + 1) % n
                        bm.faces.new((a[i], a[j], b[j], b[i]))
                bm.faces.new(loops[-1])
                if under:
                    bm.faces.new(loops[0][::-1])
            self._add(bm, material)
        self.heap.clear()
        return super().weld(smooth)


def spread(n, span):
    """n centres evenly over a span round zero, each in the middle of its share."""
    return [(i + 0.5) * span / n - span / 2 for i in range(n)]


def split(rng, x0, y0, x1, y1, least):
    """Cuts a rectangle into uneven cells, the way placed logic falls."""
    w, d = x1 - x0, y1 - y0
    if max(w, d) < least * 2 or (max(w, d) < least * 3 and rng.random() < 0.3):
        return [(x0, y0, x1, y1)]
    k = rng.uniform(0.32, 0.68)
    if w > d:
        m = x0 + w * k
        return split(rng, x0, y0, m, y1, least) + split(rng, m, y0, x1, y1, least)
    m = y0 + d * k
    return split(rng, x0, y0, x1, m, least) + split(rng, x0, m, x1, y1, least)


def logic(p, rng, x0, y0, x1, y1, z, least=0.3, tall=0.45):
    """Irregular logic: low stepped plates, combs and pad fields with narrow trenches between."""
    for a, b, c, d in split(rng, x0, y0, x1, y1, least):
        x, y, w, h = (a + c) / 2, (b + d) / 2, c - a - 0.05, d - b - 0.05
        up = rng.uniform(0.08, 0.2)
        p.slab(rng.choice(("dark", "alu", "alu", "ferrite")), x, y, z, w, h, up)
        kind = rng.random()
        if kind < 0.42:
            n = max(3, int(max(w, h) / 0.075))
            metal = rng.choice(("alu", "steel", "steel", "copper"))
            tip = rng.uniform(0.05, 0.13)
            for t in spread(n, max(w, h) - 0.06):
                if w > h:
                    p.slab(metal, x + t, y, z + up, 0.034, h - 0.08, tip, 0.008)
                else:
                    p.slab(metal, x, y + t, z + up, w - 0.08, 0.034, tip, 0.008)
        elif kind < 0.8:
            for k in range(rng.randint(1, 3)):
                w, h = w - rng.uniform(0.08, 0.16), h - rng.uniform(0.08, 0.16)
                if min(w, h) < 0.06:
                    break
                step = rng.uniform(0.06, tall / 3)
                p.slab(("steel", "alu", "dark")[k], x, y, z + up, w, h, step)
                up += step
        else:
            for i in spread(max(2, int(w / 0.17)), w - 0.04):
                for j in spread(max(2, int(h / 0.17)), h - 0.04):
                    p.slab("gold", x + i, y + j, z + up, 0.08, 0.08, 0.045, 0.012)


def array(p, x, y, z, w, d, banks, ribs, tip=0.15):
    """A memory array: identical ribs in banks, a sense strip beside each bank and word straps over the top."""
    p.slab("alu", x, y, z, w, d, 0.1, 0.02)
    share = (w - 0.06) / banks
    for i in spread(banks, w - 0.06):
        for j in spread(ribs, d - 0.1):
            p.slab("steel", x + i - 0.035, y + j, z + 0.1, share - 0.13, d / ribs * 0.52, tip, 0.01)
        p.slab("dark", x + i + share / 2 - 0.045, y, z + 0.1, 0.06, d - 0.08, tip + 0.06)
        for k in (-0.22, 0.22):
            p.slab("copper", x + i - 0.035 + k * share, y, z + 0.1 + tip, 0.03, d - 0.08, 0.03, 0.008)


def _core(name, m, seed):
    p, rng = Etched(name), random.Random(seed)
    p.slab("dark", 0, 0, 0, 6, 4.5, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 5.86, 4.36, 0.07, 0.03)
    p.frame("copper", 5.72, 4.22, 0.17, 0.13, 0.15, 0.03)
    p.frame("steel", 5.36, 3.86, 0.17, 0.07, 0.24, 0.02)
    for x in spread(19, 5.5):
        for s in (-1, 1):
            p.slab("tin", x, s * 2.0, 0.17, 0.08, 0.05, 0.13, 0)
    z = 0.17
    for s in (-1, 1):
        array(p, m * -1.68, s * 0.89, z, 1.72, 1.66, 3, 16)
    # The execution stack stands in the middle of the logic.
    ex, ey, ew, ed = 0.85, 0.15, 1.5, 1.3
    for x0, y0, x1, y1 in ((-0.72, -1.8, 2.56, ey - ed / 2), (-0.72, ey + ed / 2, 2.56, 1.8), (-0.72, ey - ed / 2, ex - ew / 2, ey + ed / 2), (ex + ew / 2, ey - ed / 2, 2.56, ey + ed / 2)):
        a, b = sorted((m * x0, m * x1))
        logic(p, rng, a, y0, b, y1, z)
    up = z
    for k, (metal, inset, h) in enumerate((("dark", 0.04, 0.3), ("alu", 0.16, 0.2), ("steel", 0.24, 0.06), ("dark", 0.36, 0.2), ("alu", 0.46, 0.12), ("steel", 0.54, 0.05))):
        p.slab(metal, m * ex, ey, up, ew - inset, ed - inset, h, 0.025)
        if k in (0, 3):
            for t in spread(16 - 2 * k, ew - inset - 0.1):
                for s in (-1, 1):
                    p.slab("steel", m * ex + t, ey + s * (ed - inset) / 2, up, 0.04, 0.05, h * 0.85, 0.01)
        up += h
    for t in spread(9, 0.8):
        p.slab("copper", m * ex + t, ey, up, 0.045, 0.6, 0.06, 0.012)
    p.slab("glow", m * ex, ey - 0.375, up, 0.86, 0.022, 0.02, 0)
    # Upper metal carries words from the arrays to the stack.
    for i in range(6):
        y0, y1 = -1.35 + i * 0.11, -0.12 + i * 0.11
        path = [(m * -2.35, y0), (m * (-1.35 - i * 0.05), y0), (m * (y1 - y0 - 1.35 - i * 0.05), y1), (m * 0.3, y1)]
        p.trace("copper", path, 0.05, 0.72, 0.045, 0.012)
        for x, y in (path[0], path[2]):
            p.slab("tin", x, y, 0.4, 0.04, 0.04, 0.32, 0)
    for i in range(4):
        y = 1.0 + i * 0.13
        p.trace("steel", [(m * -2.3, y), (m * 1.9, y)], 0.055, 0.66, 0.045, 0.012)
        for x in (-2.3, -0.72, 0.6, 1.9):
            p.slab("tin", m * x, y, 0.3, 0.04, 0.04, 0.36, 0)
    return p.weld()


def core_tile():
    """One processor core, 6 by 4.5: two memory arrays, placed logic and an execution stack."""
    return _core("core_tile", 1, 7)


def core_tile_b():
    """The neighbour core, mirrored, with its logic placed differently."""
    return _core("core_tile_b", -1, 23)


def cache_bank():
    """A slab of cache, 4 by 3: twelve equal arrays round a decoder spine."""
    p = Etched("cache_bank")
    p.slab("dark", 0, 0, 0, 4, 3, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 3.88, 2.88, 0.06, 0.02)
    p.frame("copper", 3.78, 2.78, 0.16, 0.06, 0.12)
    for s in (-1, 1):
        for x in spread(3, 3.56):
            array(p, x, s * 0.73, 0.16, 1.12, 1.1, 2, 15, 0.2)
    p.slab("ferrite", 0, 0, 0.16, 3.5, 0.26, 0.24, 0.02)
    p.slab("steel", 0, 0, 0.4, 3.4, 0.14, 0.1, 0.02)
    for x in spread(42, 3.44):
        p.slab("tin", x, 0, 0.16, 0.035, 0.32, 0.2, 0.01)
    for x in spread(3, 3.56):
        for k in (-0.4, 0.4):
            p.trace("steel", [(x + k, -1.28), (x + k, 1.28)], 0.07, 0.56, 0.05, 0.015)
            for y in (-1.2, -0.2, 0.2, 1.2):
                p.slab("tin", x + k, y, 0.3, 0.05, 0.05, 0.26, 0)
    return p.weld()


def gpu_slice():
    """One graphics slice, 2 by 5: eight equal lanes either side of a feed rail."""
    p = Etched("gpu_slice")
    p.slab("dark", 0, 0, 0, 2, 5, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 1.9, 4.9, 0.05, 0.02)
    for y in spread(8, 4.76):
        for s in (-1, 1):
            p.slab("ferrite", s * 0.53, y, 0.15, 0.72, 0.52, 0.16, 0.02)
            p.slab("alu", s * 0.39, y, 0.31, 0.38, 0.44, 0.2, 0.025)
            p.slab("steel", s * 0.39, y, 0.51, 0.28, 0.34, 0.07, 0.02)
            for t in spread(6, 0.46):
                p.slab("steel", s * 0.74, y + t, 0.31, 0.26, 0.036, 0.12, 0.01)
            for t in (-0.09, 0.09):
                p.slab("copper", s * 0.39, y + t, 0.58, 0.22, 0.05, 0.035, 0.01)
            p.slab("tin", s * 0.92, y, 0.15, 0.04, 0.44, 0.1, 0.01)
        p.slab("tin", 0, y, 0.15, 0.09, 0.09, 0.47, 0)
        p.slab("copper", 0, y + 0.2, 0.62, 1.0, 0.045, 0.045, 0.012, True)
    for x in (-0.06, 0.06):
        p.trace("copper", [(x, -2.4), (x, 2.4)], 0.07, 0.665, 0.07, 0.02)
    return p.weld()


def io_strip():
    """Pads and analogue parts for one edge of the die, 8 by 0.8."""
    p = Etched("io_strip")
    p.slab("dark", 0, 0, 0, 8, 0.8, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 7.9, 0.72, 0.05, 0.02)
    for k, x in enumerate(spread(10, 7.8)):
        if k in (2, 7):
            # A flat inductor, wound as an eight-sided spiral.
            path = []
            for i in range(29):
                a, r = PI / 8 + i * PI / 4, 0.33 - i * 0.0082
                path.append((x + r * math.cos(a), r * math.sin(a)))
            p.trace("copper", path, 0.038, 0.2, 0.09, 0.012)
            p.post("tin", *path[-1], 0.15, 0.04, 0.2)
        elif k in (4, 5):
            # Interleaved capacitor fingers between two rails.
            for s in (-1, 1):
                p.slab("steel", x, s * 0.3, 0.15, 0.66, 0.07, 0.24, 0.015)
                for t in spread(6, 0.6):
                    p.slab("steel", x + t + s * 0.025, s * 0.03, 0.15, 0.028, 0.5, 0.2, 0.008)
        else:
            p.slab("ferrite", x, -0.03, 0.15, 0.66, 0.6, 0.12, 0.02)
            p.slab("steel", x, -0.03, 0.27, 0.56, 0.5, 0.05, 0.02)
            p.slab("gold", x, -0.03, 0.32, 0.46, 0.4, 0.05, 0.03)
            for t in spread(5, 0.6):
                p.slab("tin", x + t, 0.31, 0.15, 0.05, 0.06, 0.26, 0.01)
    for x in spread(9, 7.0):
        p.slab("dark", x, 0, 0.15, 0.05, 0.66, 0.34, 0.012)
    return p.weld()


# Eight conductors at this pitch. Both bus pieces share it, so they join end to end.
WIRES = [(i - 3.5) * 0.15 for i in range(8)]
BUS_Z, BUS_WIRE = 0.3, 0.085


def bus_long():
    """Eight parallel conductors, 8 long, raised on via posts."""
    p = Etched("bus_long")
    for k, y in enumerate(WIRES):
        p.trace("steel" if k in (0, 7) else "copper", [(-4, y), (4, y)], BUS_WIRE, BUS_Z, 0.09, 0.022)
        for x in spread(8, 8):
            p.slab("tin", x, y, 0.08, 0.05, 0.05, BUS_Z - 0.08, 0)
    p.slab("glow", 0, 0, BUS_Z - 0.03, 8, 0.018, 0.03, 0)
    for x in spread(8, 8):
        p.slab("dark", x, 0, 0, 0.3, 1.24, 0.08, 0.02)
    for x in spread(4, 8):
        p.slab("alu", x + 0.5, 0, 0, 0.7, 1.24, 0.1, 0.02)
        for t in spread(6, 0.6):
            p.slab("steel", x + 0.5 + t, 0, 0.1, 0.04, 1.16, 0.09, 0.012)
    return p.weld()


# The bend runs from CORNER_IN along x, turns 45 degrees at the elbow and leaves towards -y.
CORNER_IN, CORNER_ELBOW, CORNER_OUT = (-1.55, 0.58), (-0.2, 0.58), (1.05, -0.67)


def bus_corner():
    """The same eight conductors through a 45 degree bend."""
    p = Etched("bus_corner")
    lean = math.tan(PI / 8)
    slant = Vector((1, 1)).normalized()
    for k, o in enumerate(WIRES):
        start = (CORNER_IN[0], CORNER_IN[1] + o)
        bend = (CORNER_ELBOW[0] + o * lean, CORNER_ELBOW[1] + o)
        end = (CORNER_OUT[0] + slant.x * o, CORNER_OUT[1] + slant.y * o)
        p.trace("steel" if k in (0, 7) else "copper", [start, bend, end], BUS_WIRE, BUS_Z, 0.09, 0.022)
        for x, y in ((start[0] + 0.3, start[1]), bend, (end[0] - 0.1, end[1] + 0.1)):
            p.post("tin", x, y, 0, 0.035, BUS_Z, 6, 0)
        p.post("gold", *end, BUS_Z - 0.02, 0.066, 0.15, 8, 0.02)
    p.trace("dark", [CORNER_IN, CORNER_ELBOW, CORNER_OUT], 1.2, 0, 0.06, 0.02)
    p.trace("glow", [CORNER_IN, CORNER_ELBOW, CORNER_OUT], 0.018, BUS_Z - 0.03, 0.03, 0)
    return p.weld()


def via_tower():
    """Four metal layers, each turned across the last and coarser than it, joined by pillars. 2 by 2, 2.1 tall."""
    p = Etched("via_tower")
    p.slab("dark", 0, 0, 0, 1.9, 1.9, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 1.86, 1.86, 0.08, 0.02)
    z = 0.18
    below = spread(9, 1.8)
    for level, (count, wide, h, gap, metal) in enumerate(((9, 0.1, 0.12, 0.16, "copper"), (7, 0.14, 0.17, 0.2, "steel"), (5, 0.22, 0.24, 0.26, "copper"), (3, 0.4, 0.34, 0.34, "steel"))):
        lines = spread(count, 1.8)
        for i, a in enumerate(lines):
            for j, b in enumerate(below):
                if (i + j) % 2 == 0 or level == 3:
                    x, y = (a, b) if level % 2 == 0 else (b, a)
                    p.post("tin", x, y, z, wide * 0.32, gap, 8, 0, 1.25)
        for a in lines:
            ends = [(a, -0.92), (a, 0.92)] if level % 2 == 0 else [(-0.92, a), (0.92, a)]
            p.trace(metal, ends, wide, z + gap, h, 0.03)
        z += gap + h
        below = lines
    for x in below:
        for y in (-0.6, 0, 0.6):
            p.post("gold", x, y, z, 0.12, 0.06, 12)
    return p.weld()


def solder_bump():
    """A reflowed solder ball, 0.7 wide, wetted to its pad."""
    p = Etched("solder_bump")
    p.lathe("dark", [(0.35, 0), (0.35, 0.03), (0.33, 0.045), (0.27, 0.045)], sides=28)
    p.lathe("gold", [(0.3, 0.04), (0.3, 0.075), (0.285, 0.09), (0.2, 0.09)], sides=28)
    ball = [(0.24, 0.088), (0.262, 0.12)] + [(0.31 * math.cos(a), 0.27 + 0.21 * math.sin(a)) for a in (-0.55 + k * (PI / 2 + 0.55) / 9 for k in range(10))]
    ball[-1] = (0, 0.48)
    p.lathe("tin", ball, sides=28)
    return p.weld(50)


def seal_ring():
    """Eight units of the wall that seals the die edge: stepped metal over a row of vias, 0.3 wide."""
    p = Etched("seal_ring")
    p.slab("dark", 0, 0, 0, 8, 0.3, 0.1, 0.02)
    p.slab("alu", 0, 0, 0.1, 8, 0.24, 0.1, 0.02)
    for x in spread(64, 8):
        p.slab("tin", x, 0, 0.2, 0.05, 0.2, 0.09, 0)
    p.slab("steel", 0, 0, 0.29, 8, 0.22, 0.07, 0.02)
    p.slab("copper", 0, 0, 0.36, 8, 0.13, 0.05, 0.015)
    p.slab("steel", 0, 0, 0.41, 8, 0.17, 0.06, 0.02)
    return p.weld()


def _plinth(p):
    """The footing all four landmarks share, 5 by 5."""
    p.slab("dark", 0, 0, 0, 5, 5, 0.1, 0.03)
    p.slab("alu", 0, 0, 0.1, 4.88, 4.88, 0.06, 0.03)
    p.frame("copper", 4.8, 4.8, 0.16, 0.05, 0.04, 0.015)


# (column, row, columns, rows, level, metal)
BRICKS = [
    (0, 0, 4, 2, 0, "alu"), (5, 0, 2, 4, 0, "steel"), (0, 3, 2, 4, 0, "steel"), (2, 3, 3, 2, 0, "alu"), (3, 5, 4, 2, 0, "alu"), (7, 3, 1, 3, 0, "copper"),
    (1, 3, 2, 3, 1, "alu"), (3, 3, 2, 4, 1, "steel"), (5, 2, 2, 4, 1, "alu"), (1, 0, 2, 2, 1, "copper"),
    (2, 3, 4, 2, 2, "alu"), (3, 5, 2, 2, 2, "copper"),
    (3, 3, 2, 3, 3, "steel"),
]


def block_lego():
    """Workflow system: modules that key into each other, with the last one being lowered onto its pins."""
    p = Etched("block_lego")
    _plinth(p)
    unit, h, floor = 0.57, 0.62, 0.16
    lift = 0.34

    def at(c):
        return (c - 4) * unit

    covered = {(c + i, r + j, level) for c, r, w, d, level, _ in BRICKS for i in range(w) for j in range(d)}
    for n, (c, r, w, d, level, metal) in enumerate(BRICKS):
        p.piece = PIECES["brick"] + n
        top = level == 3
        x, y, z = at(c + w / 2), at(r + d / 2), floor + level * h + lift * top
        sx, sy = w * unit - 0.04, d * unit - 0.04
        p.slab("dark", x, y, z, sx - 0.07, sy - 0.07, 0.09, 0, True)
        p.slab(metal, x, y, z + 0.07, sx, sy, 0.3, 0.03, True)
        p.slab("dark", x, y, z + 0.35, sx - 0.07, sy - 0.07, 0.08, 0)
        p.slab(metal, x, y, z + 0.42, sx, sy, h - 0.42, 0.04, True)
        # Keys down each side bridge the seam.
        for i in range(w):
            for s in (-1, 1):
                p.slab("tin", at(c + i + 0.5), y + s * (sy / 2 - 0.02), z + 0.2, 0.16, 0.06, 0.32, 0.015, True)
        for j in range(d):
            for s in (-1, 1):
                p.slab("tin", x + s * (sx / 2 - 0.02), at(r + j + 0.5), z + 0.2, 0.06, 0.16, 0.32, 0.015, True)
        for i in range(w):
            for j in range(d):
                if (c + i, r + j, level + 1) not in covered or level == 2:
                    p.post("gold" if level == 2 else metal, at(c + i + 0.5), at(r + j + 0.5), z + h, 0.15, 0.1, 12, 0.03)
                if top:
                    p.post("tin", at(c + i + 0.5), at(r + j + 0.5), z - lift + 0.05, 0.06, lift, 8, 0)
    p.piece = 0
    for i in range(8):
        for j in range(8):
            if (i, j, 0) not in covered:
                p.post("tin", at(i + 0.5), at(j + 0.5), floor, 0.13, 0.07, 10, 0.02)
    # The lamps sit on the last brick.
    p.piece = PIECES["brick"] + len(BRICKS) - 1
    z = floor + 3 * h + lift
    for s in (-1, 1):
        p.slab("glow", at(4), at(4.5) + s * (1.5 * unit - 0.045), z + 0.37, 2 * unit - 0.1, 0.03, 0.03, 0)
    return p.weld()


def block_market():
    """Investment research: ribbed bars that climb across the block, with the trend drawn over them."""
    p = Etched("block_market")
    _plinth(p)
    floor = 0.16
    heights = [0.62, 1.0, 0.8, 1.35, 1.75, 1.45, 2.2, 2.85]
    xs = spread(8, 4.5)

    for n, (x, h) in enumerate(zip(xs, heights)):
        p.piece = PIECES["bar"] + n
        # Each bar is a comb of plates, so it is a clean column from the front and ribbed from above.
        p.slab("dark", x, 0.75, floor, 0.46, 2.95, 0.14, 0.03)
        p.slab("alu", x, 0.75, floor + 0.14, 0.34, 2.6, h - 0.3, 0)
        for k, y in enumerate(spread(12, 2.8)):
            p.slab("steel" if k % 4 == 0 else "alu", x, 0.75 + y, floor + 0.14, 0.42, 0.14, h - 0.14, 0.025)
        for k in (-0.1, 0.1):
            p.slab("copper", x + k, 0.75, floor + h, 0.05, 2.7, 0.04, 0.012)
        p.slab("copper", x, -0.61, floor + 0.3, 0.1, 0.03, h - 0.45, 0.01)
    for k, x in enumerate(xs):
        # The low front row stands for volume.
        p.piece = PIECES["volume"] + k
        low = 0.1 + 0.24 * abs(math.sin(k * 1.9 + 0.6))
        p.slab("dark", x, -1.55, floor, 0.46, 1.3, 0.07, 0.02)
        for y in spread(11, 1.2):
            p.slab("steel", x, y - 1.55, floor + 0.07, 0.4, 0.055, low, 0.015)
        p.slab("copper", x, -1.55, floor + 0.07 + low, 0.05, 1.16, 0.03, 0.01)
    line = [(x, -0.55, floor + h + 0.24) for x, h in zip(xs, heights)]
    p.piece = 0
    trend = p.tube("glow", line, 0.022, sides=6)
    # Every ring of the trend line rides on the bar under it.
    rides = [PIECES["bar"] + min(range(8), key=lambda k: abs(xs[k] - v.co.x)) for v in trend.data.vertices]
    trend.data.attributes["piece"].data.foreach_set("value", rides)
    for n, (x, y, z) in enumerate(line):
        p.piece = PIECES["bar"] + n
        p.post("tin", x, y, z - 0.25, 0.03, 0.22, 6, 0)
        p.post("gold", x, y, z - 0.05, 0.075, 0.1, 12, 0.03)
    return p.weld()


# (x, y, height, radius)
NODES = [
    (0.1, 0.1, 2.5, 0.62), (-1.6, 1.4, 1.75, 0.42), (1.7, 1.5, 2.05, 0.44), (-1.75, -0.7, 1.25, 0.38), (1.75, -0.45, 1.5, 0.4), (0.3, -1.75, 1.0, 0.44),
    (-1.3, -1.95, 0.6, 0.3), (1.8, -1.9, 0.62, 0.3), (0.15, 1.95, 1.3, 0.34), (-2.05, 0.4, 0.62, 0.24), (-0.75, -0.95, 0.75, 0.26), (0.95, 0.95, 0.85, 0.24),
]
EDGES = [(0, 1), (0, 2), (0, 3), (0, 4), (0, 5), (1, 8), (2, 8), (3, 6), (5, 6), (5, 7), (4, 7), (1, 9), (3, 9), (10, 5), (10, 3), (11, 4), (11, 8), (2, 4)]


def edge_path(a, b):
    """From the lower node to the higher one: it leaves straight and arrives on the diagonal, as routed metal does."""
    (x0, y0, z0, _), (x1, y1, _, _) = sorted((NODES[a], NODES[b]), key=lambda n: n[2])
    dx, dy = x1 - x0, y1 - y0
    k = min(abs(dx), abs(dy))
    return [(x0, y0), (x1 - math.copysign(k, dx), y1 - math.copysign(k, dy)), (x1, y1)], 0.14 + z0


def block_graph():
    """Knowledge graph: round nodes on pillars, joined by raised conductors."""
    p = Etched("block_graph")
    _plinth(p)
    floor = 0.16
    for k, (x, y, z, r) in enumerate(NODES):
        p.piece = PIECES["node"] + k
        hub = k == 0
        p.lathe("tin", [(r * 0.62, 0), (r * 0.6, 0.06), (r * 0.3, 0.1), (r * 0.26, z - 0.18), (r * 0.5, z - 0.1)], at=(x, y, floor), sides=16)
        p.lathe("steel" if k % 3 else "copper", [(0, 0), (r * 0.86, 0), (r, 0.04), (r, 0.15), (r * 0.94, 0.19), (r * 0.76, 0.19), (r * 0.76, 0.13), (r * 0.6, 0.13)], at=(x, y, floor + z - 0.1), sides=24)
        p.lathe("gold" if hub else "alu", [(r * 0.62, 0.02), (r * 0.62, 0.2), (r * 0.55, 0.26), (r * 0.3, 0.26), (r * 0.26, 0.22), (0, 0.22)], at=(x, y, floor + z - 0.1), sides=20)
        n = max(6, int(r * 26))
        for i in range(n):
            a = 2 * PI * i / n
            p.post("gold", x + r * 0.68 * math.cos(a), y + r * 0.68 * math.sin(a), floor + z + 0.02, 0.022, 0.07, 6, 0)
    p.piece = PIECES["node"]
    p.lathe("glow", [(0.64, 0.04), (0.64, 0.065)], at=(0.1, 0.1, floor + 2.4), sides=28)
    for n, (a, b) in enumerate(EDGES):
        p.piece = PIECES["edge"] + n
        path, z = edge_path(a, b)
        (x0, y0), bend, (x1, y1) = path
        dx, dy = x1 - x0, y1 - y0
        for shift in (-0.055, 0.055):
            side = Vector((-dy, dx)).normalized() * shift
            p.trace("copper", [(x + side.x, y + side.y) for x, y in path], 0.07, z, 0.07, 0.02)
        p.post("tin", *bend, floor, 0.045, z - floor, 8, 0, 1.5)
        p.post("dark", *bend, z - 0.05, 0.14, 0.05, 8, 0.01)
    p.piece = 0
    # Low cells under the web keep the ground alive without hiding it.
    for x0, y0, x1, y1 in split(random.Random(5), -2.3, -2.3, 2.3, 2.3, 0.7):
        x, y, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 0.07, y1 - y0 - 0.07
        p.slab("dark", x, y, floor, w, d, 0.05, 0.02)
        for t in spread(max(3, int(w / 0.15)), w - 0.08):
            p.slab("steel", x + t, y, floor + 0.05, 0.05, d - 0.1, 0.05, 0)
    return p.weld()


LEAVES = 11


def leaf_lean(k):
    """How far leaf `k` leans, measured from the right, and how far its foot is from the middle of the spine."""
    t = k / (LEAVES - 1) * 2 - 1
    return PI / 2 - math.copysign(abs(t) ** 0.75, t) * 1.42, t * 0.17


def block_pages():
    """Document reader: thin sheets fanned open from a spine, with their lines etched on."""
    p = Etched("block_pages")
    _plinth(p)
    floor = 0.16
    p.slab("dark", 0, 0, floor, 4.6, 4.3, 0.1, 0.03)
    p.slab("ferrite", 0, 0, floor + 0.1, 0.62, 4.2, 0.26, 0.04)
    p.slab("steel", 0, 0, floor + 0.36, 0.4, 4.1, 0.08, 0.03)
    steps = 9

    def strip(material, spine, y, wide, low, high, first, last):
        """A ribbon that follows the sheet. `low` and `high` are heights off its middle."""
        outline = [(x + nx * low, z + nz * low) for x, z, nx, nz in spine[first:last]] + [(x + nx * high, z + nz * high) for x, z, nx, nz in spine[first:last][::-1]]
        area = sum(a[1] * b[0] - a[0] * b[1] for a, b in zip(outline, outline[1:] + outline[:1]))
        if area < 0:
            outline.reverse()
        p.prism(material, [[(x, y - wide / 2, z) for x, z in outline], [(x, y + wide / 2, z) for x, z in outline]], True)

    for k in range(LEAVES):
        p.piece = PIECES["leaf"] + k
        t = k / (LEAVES - 1) * 2 - 1
        lean, x = leaf_lean(k)
        # Each sheet leaves the spine steeply and droops outward.
        z = floor + 0.42
        spine = []
        length = 2.3 - 0.12 * abs(t)
        for i in range(steps + 1):
            f = i / steps
            a = PI / 2 + (lean - PI / 2) * min(1, 0.25 + f * 1.15)
            spine.append((x, z, -math.sin(a), math.cos(a)))
            x += math.cos(a) * length / steps
            z += math.sin(a) * length / steps
        strip("steel" if k % 2 else "alu", spine, 0, 3.9, -0.02, 0.02, 0, steps + 1)
        strip("copper", spine, 0, 3.94, -0.032, 0.032, steps - 1, steps + 1)
        for face in (-1, 1):
            for row, y in enumerate(spread(10, 3.6)):
                stop = steps - (0, 2, 0, 1, 3)[(row * 2 + k % 2) % 5]
                strip("mark", spine, y, 0.1, *sorted((face * 0.018, face * 0.036)), 3, stop)
    p.piece = 0
    for s in (-1, 1):
        for x in (-0.14, 0.14):
            p.post("gold", x, s * 2.02, floor + 0.36, 0.06, 0.2, 10)
        p.slab("glow", s * 0.32, 0, floor + 0.12, 0.012, 4.0, 0.02, 0)
        for y in spread(24, 4.1):
            p.slab("steel", s * 1.28, y, floor + 0.1, 1.6, 0.075, 0.07, 0.015)
    return p.weld()


def layout():
    """Floorplan of the die as (part, (x, y, z), turn in degrees). Half is written out; the rest is that half turned round."""
    half = [
        ("block_lego", -12, 5, 0), ("block_graph", 4, 5, 0),
        # Beside the landmarks.
        ("gpu_slice", -18.45, 5.02, 0), ("gpu_slice", -16.1, 5.02, 0),
        ("core_tile", -6.46, 5.02, 0), ("cache_bank", -1.93, 5.02, 90), ("via_tower", 0.54, 3.6, 0), ("via_tower", 0.54, 6.2, 90),
        ("core_tile_b", 9.75, 5.02, 0), ("core_tile", 16.2, 5.02, 0),
        # Behind them.
        ("gpu_slice", -18.45, 10.12, 0), ("gpu_slice", -16.35, 10.12, 0), ("gpu_slice", -14.25, 10.12, 0),
        ("core_tile_b", -10.1, 10.1, 0), ("cache_bank", -5.5, 10.1, 90), ("cache_bank", -2.4, 10.1, 90), ("core_tile", 2.2, 10.1, 0),
        ("via_tower", 6.3, 8.85, 0), ("via_tower", 6.3, 11.3, 90), ("cache_bank", 8.9, 10.1, 90), ("cache_bank", 12, 10.1, 90), ("core_tile_b", 16.55, 10.1, 0),
        # The low road down the middle: two buses, then one of them turns in to the pads.
        *[("bus_long", x, 1.75, 0) for x in (-12, -4, 4, 12)],
        ("bus_corner", 16 - CORNER_IN[0], 1.75 - CORNER_IN[1], 0),
        *[("solder_bump", -15 + i * 1.5, 0.45, 0) for i in range(21)],
        *[("solder_bump", x, y, 0) for x in (-18.9, -18, -17.1) for y in (1.3, 2.1)],
        # The edge.
        *[("io_strip", x, 13.13, 0) for x in (-12.3, -4.1, 4.1, 12.3)],
        *[("solder_bump", s * x, 13.13, 0) for s in (-1, 1) for x in (17, 17.9, 18.8)],
        *[("seal_ring", x, 13.85, 0) for x in (-16, -8, 0, 8, 16)],
        ("seal_ring", 19.85, 9.7, 90), ("seal_ring", 19.85, 0, 90), ("seal_ring", 19.85, -9.7, 90),
    ]
    other = {"block_lego": "block_market", "block_graph": "block_pages"}
    return [(name, (x, y, 0), turn) for name, x, y, turn in half] + [(other.get(name, name), (-x, -y, 0), turn + 180) for name, x, y, turn in half]


# Transistor row. The oxide surface is z = 0 and fins stand on it at this pitch.
FIN_W, FIN_H, FIN_PITCH = 0.35, 2.2, 1.5


def fin_outline(grow=0.0, foot=0.0, base=0.0):
    """Section of a fin as (y, z): tapered, with a round top. `grow` thickens it evenly."""
    low, high = FIN_W / 2 + grow, FIN_W / 2 * 0.72 + grow
    crown = FIN_H + grow - high
    right = [(low + foot, base), (low + foot * 0.3, base + foot * 0.5), (low, base + foot * 1.6)] if foot else [(low, base)]
    arc = [(high * math.cos(a), crown + high * math.sin(a)) for a in (PI * i / 12 for i in range(13))]
    return right + arc + [(-y, z) for y, z in right[::-1]]


def fin_bed():
    """Silicon slab under oxide, 12 by 12, with eight fins along x."""
    p = Etched("fin_bed")
    p.box("alu", (12, 12, 0.7), at=(0, 0, -1.3), bevel=0.04)
    p.box("ferrite", (11.96, 11.96, 0.52), at=(0, 0, -0.56), bevel=0.03)
    p.box("epoxy", (12, 12, 0.06), at=(0, 0, -0.06), bevel=0.02)
    for i in range(8):
        y = (i - 3.5) * FIN_PITCH
        p.extrude("alu", fin_outline(foot=0.1), 11.9, at=(-5.95, y, 0), turn=ALONG_X, bevel=0.02, segments=1)
        # Fins run down through the oxide into the slab, which shows at the cut ends.
        for s in (-1, 1):
            p.slab("alu", s * 5.99, y, -0.62, 0.04, FIN_W + 0.16, 0.6, 0)
        for s in (-1, 1):
            p.slab("dark", 0, y + s * 0.36, 0, 11.8, 0.09, 0.05, 0.02)
    return p.weld(40)


def _saddle(grow, top, half, bend):
    """Section of a gate layer as (y, z): a solid wall with a slot for each of the four fins."""
    pts = []
    for i in range(4):
        y = (i - 1.5) * FIN_PITCH
        pts += [(y - a, b) for a, b in fin_outline(grow)]
    k = 5
    right = [(half - bend + bend * math.cos(a), top - bend + bend * math.sin(a)) for a in (PI / 2 * i / k for i in range(k + 1))]
    return [(-half, 0)] + pts + [(half, 0)] + right + [(-y, z) for y, z in right[::-1]]


def gate():
    """Metal gate over four fins, 6 long in y: spacers, liner, fill and a rounded cap."""
    p = Etched("gate")
    for material, grow, top, half, x, thick in (
        ("steel", 0.05, 2.95, 2.96, -0.36, 0.72),
        ("gold", 0.045, 3.0, 2.98, -0.42, 0.06), ("gold", 0.045, 3.0, 2.98, 0.36, 0.06),
        ("dark", 0.02, 3.08, 3.0, -0.56, 0.14), ("dark", 0.02, 3.08, 3.0, 0.42, 0.14),
        ("alu", 0.03, 2.72, 2.97, -0.64, 0.08), ("alu", 0.03, 2.72, 2.97, 0.56, 0.08),
    ):
        p.extrude(material, _saddle(grow, top, half, 0.12), thick, at=(x, 0, 0), turn=ALONG_X, bevel=0.018)
    # The dielectric shows as a thin collar where each fin comes out.
    for i in range(4):
        y = (i - 1.5) * FIN_PITCH
        outer, inner = fin_outline(0.075), fin_outline(0.004)
        p.extrude("copper", outer + inner[::-1], 1.42, at=(-0.71, y, 0), turn=ALONG_X, bevel=0)
    cap = [(0.42 * math.cos(a), 0.3 * math.sin(a) ** 0.75 if 0 < a < PI else 0) for a in (PI * i / 14 for i in range(15))]
    turn = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    p.extrude("steel", cap, 5.84, at=(0, 2.92, 2.94), turn=turn, bevel=0.03)
    for s in (-1, 1):
        p.slab("glow", s * 0.49, 0, 3.07, 0.03, 5.7, 0.025, 0)
    return p.weld(40)


def epi():
    """Source or drain crystal: a faceted diamond grown round a fin, 1.3 wide."""
    p = Etched("epi")
    p.extrude("alu", fin_outline(0.03, foot=0.08)[:3] + [(0.2, 1.1), (-0.2, 1.1)] + fin_outline(0.03, foot=0.08)[-3:], 1.3, at=(-0.65, 0, 0), turn=ALONG_X, bevel=0.015)
    # Facets meet at 55 degrees from the wafer plane, which gives the tall diamond.
    middle, wide, tall = 1.75, 0.65, 0.93

    def ring(x, k):
        cut = 0.16 * k
        w, h = wide * k, tall * k
        return [(x, y, middle + z) for y, z in ((w, -cut * 0.5), (w, cut * 0.5), (cut, h), (-cut, h), (-w, cut * 0.5), (-w, -cut * 0.5), (-cut, -h), (cut, -h))]

    def crystal(material, stations):
        bm = bmesh.new()
        loops = [[bm.verts.new(v) for v in ring(x, k)] for x, k in stations]
        for a, b in zip(loops, loops[1:]):
            for i in range(8):
                j = (i + 1) % 8
                bm.faces.new((a[i], a[j], b[j], b[i]))
        bm.faces.new(loops[0][::-1])
        bm.faces.new(loops[-1])
        p._add(bm, material, 0.022, 2, 12)

    crystal("steel", [(-0.7, 0.62), (-0.46, 0.93), (-0.1, 0.95), (0.0, 0.9), (0.1, 0.95), (0.46, 0.93), (0.7, 0.62)])
    crystal("alu", [(-0.42, 0.9), (-0.32, 1.0), (-0.16, 1.0), (-0.07, 0.9)])
    crystal("alu", [(0.07, 0.9), (0.16, 1.0), (0.32, 1.0), (0.42, 0.9)])
    # Silicide seat for the contact.
    p.lathe("copper", [(0.3, 0.84), (0.27, 0.93), (0.22, 0.96), (0, 0.96)], at=(0, 0, middle), sides=24)
    return p.weld(12)


def contact():
    """Tungsten plug in its liner, 2.4 tall, wider at the top."""
    p = Etched("contact")
    p.lathe("steel", [(0, 0), (0.24, 0), (0.27, 0.03), (0.375, 2.2), (0.375, 2.37), (0.36, 2.385), (0.32, 2.385), (0.31, 2.36), (0.29, 2.36), (0.28, 2.4), (0.05, 2.385), (0, 2.36)], sides=36)
    # The liner climbs part of the way, then shows again as a lip under the polished top.
    p.lathe("gold", [(0.27, 0.0), (0.3, 0.02), (0.338, 0.78), (0.33, 0.8), (0.31, 0.8)], sides=36)
    p.lathe("gold", [(0.36, 2.2), (0.395, 2.21), (0.4, 2.3), (0.37, 2.31)], sides=36)
    p.lathe("dark", [(0.3, 0.8), (0.322, 0.805), (0.324, 0.85), (0.3, 0.855)], sides=36)
    return p.weld()


def wire_layer():
    """Three upper metal layers over a 12 by 12 patch, each running across the one below on via posts."""
    p = Etched("wire_layer")
    layers = ((8, 0.5, 0.42, 0.9, "copper"), (5, 0.8, 0.55, 1.0, "steel"), (3, 1.3, 0.75, 1.2, "copper"))
    z, below = 0, spread(8, 12)
    for level, (count, wide, h, gap, metal) in enumerate(layers):
        lines = spread(count, 12)
        for i, a in enumerate(lines):
            for j, b in enumerate(below):
                # The lowest posts land on contacts over every other line, where the source and drain sit.
                if (i % 2 == 1 and j % 3 != 1) if level == 0 else (i * 2 + j) % 3 == 0:
                    x, y = (a, b) if level % 2 == 0 else (b, a)
                    r = min(wide, 0.7) * 0.36
                    p.lathe("tin", [(r * 0.8, 0), (r, gap)], at=(x, y, z), sides=18)
                    p.lathe("gold", [(r * 1.25, gap - 0.06), (r * 1.25, gap)], at=(x, y, z), sides=18)
        for a in lines:
            size, at = ((wide, 12, h), (a, 0, z + gap)) if level % 2 == 0 else ((12, wide, h), (0, a, z + gap))
            p.box(metal, size, at=at, bevel=0.06, segments=2)
            liner = (size[0] + 0.05 * (level % 2 == 0) - 0.02, size[1] + 0.05 * (level % 2) - 0.02, h * 0.55)
            p.box("dark", liner, at=(at[0], at[1], at[2] - 0.03), bevel=0.02, segments=1)
        z += gap + h
        below = lines
    return p.weld()


PARTS = [
    core_tile, core_tile_b, cache_bank, gpu_slice, io_strip, bus_long, bus_corner, via_tower, solder_bump, seal_ring,
    block_lego, block_market, block_graph, block_pages,
    fin_bed, gate, epi, contact, wire_layer,
]
