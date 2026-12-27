"""The first and the last screen: the letters of the name, the pieces that seat round the coil, and the network plug.

Centimetres, Z up. The coil pieces share the coil's centre as their origin; its axis runs along X.
"""
import json
import math
from pathlib import Path

from mathutils import Matrix, Vector

from kit import PIECES, Part
from parts_board import FRONT, bend, boxes, circle, pan_head, plate, ribbon, rounded

PI = math.pi
# Turns a part modelled standing on Z so that it stands on +X.
TO_X = Matrix.Rotation(PI / 2, 3, "Y")
# Turns a (y, z) outline so a plate grows along +X.
ALONG = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0)))
LETTERS = json.loads((Path(__file__).parent / "letters.json").read_text())


def glyph(letter):
    """One letter, an em to a centimetre: enamel face, machined edge. Its face lies on y = 0 and looks along -Y."""

    def make():
        p = Part(f"glyph_{letter}")
        loops = [[tuple(q) for q in loop] for loop in LETTERS[letter]]
        plate(p, "enamel", loops, 0.11, at=(0, 0.11, 0), turn=FRONT, bevel=0.0065, segments=2)
        obj = p.weld(40)
        obj.data.materials.append(__import__("bpy").data.materials["steel"])
        for face in obj.data.polygons:
            if face.normal.y > -0.95:
                face.material_index = 1
        return obj

    make.__name__ = f"glyph_{letter}"
    return make


def socket_screw(p, at, r, tall, turn=None):
    """Cap screw with a sunk hexagon and a knurled side, standing along +X when turned."""
    turn = turn or Matrix.Identity(3)
    at = Vector(at)
    side = [((r if i % 2 else r * 0.95) * math.cos(2 * PI * i / 40), (r if i % 2 else r * 0.95) * math.sin(2 * PI * i / 40)) for i in range(40)]
    plate(p, "dark", [side, circle(r * 0.52, 6)], tall, at=at, turn=turn, bevel=r * 0.07)
    p.lathe("dark", [(0, tall * 0.35), (r * 0.6, tall * 0.35)], at=at, turn=turn, sides=6)
    p.lathe("steel", [(r * 0.98, 0.0), (r * 1.6, 0.0), (r * 1.6, r * 0.16), (r * 1.5, r * 0.2), (r * 0.9, r * 0.2)], at=at - turn @ Vector((0, 0, r * 0.18)), turn=turn, sides=36)


def coil_cradle():
    """Two machined cheeks the coil sits in, joined by rods. Stands on z = 0; the coil's centre is at 2.75."""
    p = Part("coil_cradle")
    arc = [(2.68 * math.sin(a), 2.75 - 2.68 * math.cos(a)) for a in (0.78 - 1.56 * k / 28 for k in range(29))]
    outline = [(-2.35, 0.0), (2.35, 0.0), (2.35, 0.62), (arc[0][0] + 0.06, arc[0][1] + 0.05), *arc, (arc[-1][0] - 0.06, arc[-1][1] + 0.05), (-2.35, 0.62)]
    holes = [circle(0.17, 20, (s * 1.42, 0.3)) for s in (-1, 1)]
    for x in (-0.74, 0.44):
        plate(p, "alu", [outline, *holes], 0.3, at=(x, 0, 0), turn=ALONG, bevel=0.03, segments=2)
    for s in (-1, 1):
        p.lathe("steel", [(0.12, -0.5), (0.12, 0.5)], at=(0, s * 2.05, 0.3), turn=TO_X, sides=20)
        socket_screw(p, (0.75, s * 2.05, 0.3), 0.17, 0.17, TO_X)
        p.box("alu", (2.1, 0.5, 0.12), at=(0, s * 2.62, 0), bevel=0.025)
        for x in (-0.7, 0.7):
            pan_head(p, (x, s * 2.66, 0.12), 0.17, 0.11, sides=24)
    return p.weld(40)


def coil_strap():
    """A steel band pulled round the winding at the top of the ring, with its two ears and a cap screw."""
    p = Part("coil_strap")
    high, half = 0.8, 0.8
    turn = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
    plate(p, "steel", [rounded(2 * half, 2 * high, 0.34, 8), rounded(2 * half - 0.11, 2 * high - 0.11, 0.29, 8)], 0.34, at=(0, 0.17, 1.75), turn=turn, bevel=0.018)
    for x in (-0.13, 0.13):
        p.box("steel", (0.075, 0.34, 0.42), at=(x, 0, 1.75 + high - 0.03), bevel=0.02)
    p.lathe("steel", [(0.07, -0.42), (0.07, 0.3)], at=(0, 0, 1.75 + high + 0.2), turn=TO_X, sides=14)
    socket_screw(p, (0.19, 0, 1.75 + high + 0.2), 0.125, 0.14, TO_X)
    p.lathe("steel", [(0.0, -0.34), (0.15, -0.34), (0.16, -0.32), (0.16, -0.19), (0.15, -0.17), (0, -0.17)], at=(0, 0, 1.75 + high + 0.2), turn=TO_X, sides=6)
    return p.weld(40)


def lug(p, at, way, r=0.2):
    """A tinned ring terminal lying flat, crimped on a sleeve that runs along `way`."""
    x, y, z = at
    turn = Matrix.Rotation(math.atan2(way[1], way[0]), 3, "Z")
    ring = [(r * math.cos(a), r * math.sin(a)) for a in (0.5 + (2 * PI - 1.0) * k / 24 for k in range(25))]
    plate(p, "tin", [bend([*ring, (r + 0.35, -0.09), (r + 0.35, 0.09)], 0.03, 3, closed=True), circle(r * 0.5, 18)], 0.045, at=at, turn=turn, bevel=0.01)
    lie = turn @ Matrix.Rotation(PI / 2, 3, "Y")
    p.lathe("tin", [(0.06, r + 0.24), (0.115, r + 0.25), (0.115, r + 0.55), (0.09, r + 0.57)], at=(x, y, z + 0.09), turn=lie, sides=18)


def coil_terminals():
    """The block in the gap of the winding: two brass posts, lugs, sleeved ends of the coil and beads of solder."""
    p = Part("coil_terminals")
    p.box("epoxy", (1.5, 0.62, 0.42), at=(0, 0, 2.36), bevel=0.05, segments=3)
    p.box("epoxy", (0.12, 0.62, 0.5), at=(0, 0, 2.74), bevel=0.03)
    for s in (-1, 1):
        x = s * 0.42
        p.lathe("gold", [(0.2, 2.77), (0.2, 2.83), (0.09, 2.83), (0.09, 3.34), (0.075, 3.37), (0, 3.37)], at=(x, 0, 0), sides=24)
        lug(p, (x, 0, 2.84), (0.25 * s, -1))
        p.lathe("gold", [(0.09, 2.9), (0.19, 2.9), (0.2, 2.92), (0.2, 3.04), (0.19, 3.06), (0.09, 3.06)], at=(x, 0, 0), sides=6)
        # The end of the winding comes up through heat shrink into a bead of solder.
        run = bend([(s * 0.3, s * 0.5, 2.1), (s * 0.5, s * 0.52, 2.62), (s * 0.7, s * 0.3, 3.0), (s * 0.44, s * 0.12, 3.12)], 0.2, 6)
        p.tube("copper", run, 0.075, sides=12)
        cover = run[4:13]
        p.tube("plastic", cover, 0.115, sides=14)
        p.lathe("tin", [(0, -0.03), (0.1, -0.02), (0.14, 0.03), (0.11, 0.09), (0.05, 0.12), (0, 0.125)], at=(s * 0.44, s * 0.12, 3.08), sides=16)
    boxes(p, "mark", [((0.16, 0.035, 0.003), (-0.42, -0.24, 2.779)), ((0.16, 0.035, 0.003), (0.42, -0.24, 2.779)), ((0.035, 0.16, 0.003), (0.42, -0.24, 2.779))])
    return p.weld(40)


def supply_sink():
    """Extruded cooler with two power transistors screwed to it. The transistors look along +X."""
    p = Part("supply_sink")
    comb = [(0.0, -1.8), (0.0, 1.8)]
    y = 1.8
    while y > -1.75:
        comb += [(-1.7, y), (-1.7, y - 0.1), (-0.28, y - 0.1), (-0.28, y - 0.32)]
        y -= 0.32
    comb = comb[:-2]
    plate(p, "alu", [comb], 3.7, at=(0, 0, 0.12), bevel=0.018)
    for k in range(2):
        c = -0.88 + k * 1.76
        plate(p, "ceramic", [rounded(1.68, 2.25, 0.06, 2)], 0.02, at=(0.0, c, 2.3), turn=ALONG, bevel=0)
        plate(p, "tin", [rounded(1.56, 2.0, 0.08, 3), circle(0.18, 20, (0, 0.68))], 0.09, at=(0.02, c, 2.3), turn=ALONG, bevel=0.012)
        plate(p, "epoxy", [rounded(1.56, 1.96, 0.07, 3), circle(0.2, 20, (0, 0.68))], 0.38, at=(0.11, c, 2.3), turn=ALONG, bevel=0.035)
        socket_screw(p, (0.5, c, 2.98), 0.17, 0.16, TO_X)
        for i in (-1, 0, 1):
            p.tube("tin", bend([(0.22, c + i * 0.54, 1.4), (0.22, c + i * 0.54, 0.95), (0.4, c + i * 0.54, 0.75), (0.4, c + i * 0.54, 0.0)], 0.12, 4), 0.062, sides=8)
            p.lathe("tin", [(0.17, 0.0), (0.13, 0.05), (0.075, 0.13), (0.06, 0.16)], at=(0.4, c + i * 0.54, 0), sides=16)
    return p.weld(40)


def fan_guard():
    """Chromed wire guard for the 120 mm fan, centred like fan_frame."""
    p = Part("fan_guard")
    for k in range(7):
        r = 1.35 + k * 0.72
        p.tube("steel", [(r * math.cos(a), r * math.sin(a), 1.62) for a in (2 * PI * i / 64 for i in range(64))], 0.062, sides=8, closed=True)
    for k in range(4):
        a = PI / 4 + k * PI / 2
        c, s = math.cos(a), math.sin(a)
        p.tube("steel", bend([(1.1 * c, 1.1 * s, 1.52), (6.3 * c, 6.3 * s, 1.52), (7.4 * c, 7.4 * s, 1.36)], 0.4, 5), 0.075, sides=8)
        plate(p, "steel", [circle(0.42, 24, (7.42 * c, 7.42 * s)), circle(0.2, 16, (7.42 * c, 7.42 * s))], 0.09, at=(0, 0, 1.28), bevel=0.015)
        pan_head(p, (7.42 * c, 7.42 * s, 1.37), 0.33, 0.2, sides=24)
    return p.weld(50)


def fuse():
    """Glass fuse, 30 by 6 mm, along Y: nickel caps, a drawn wire and the glass."""
    p = Part("fuse")
    lie = Matrix.Rotation(PI / 2, 3, "X")
    p.lathe("glass", [(0.27, -1.1), (0.27, 1.1)], turn=lie, sides=40)
    p.lathe("glass", [(0.3, 1.1), (0.3, -1.1)], turn=lie, sides=40)
    for s in (-1, 1):
        cap = [(0.31, 0.86), (0.33, 0.88), (0.33, 1.05), (0.31, 1.08), (0.31, 1.13), (0.33, 1.16), (0.33, 1.46), (0.3, 1.5), (0, 1.5)]
        p.lathe("steel", [(r, s * z) for r, z in cap], turn=lie, sides=40)
        p.lathe("tin", [(0.16, 0.9), (0.13, 0.82), (0.05, 0.74), (0, 0.73)] if s > 0 else [(0.16, -0.9), (0.13, -0.82), (0.05, -0.74), (0, -0.73)], turn=lie, sides=16)
    p.tube("glow", [(0.045 * math.cos(k * 1.1), -0.78 + 1.56 * k / 60, 0.045 * math.sin(k * 1.1)) for k in range(61)], 0.016, sides=5)
    return p.weld(40)


def fuse_clip():
    """The open holder the fuse snaps into. Its middle is at z = 0.78."""
    p = Part("fuse_clip")
    p.box("epoxy", (1.0, 3.5, 0.26), at=(0, 0, 0), bevel=0.05, segments=3)
    side = bend([(-0.42, 1.24), (-0.29, 0.98), (-0.36, 0.76), (-0.27, 0.46), (-0.2, 0.29), (0.2, 0.29), (0.27, 0.46), (0.36, 0.76), (0.29, 0.98), (0.42, 1.24)], 0.12, 5)
    for s in (-1, 1):
        plate(p, "gold", [ribbon(side, 0.045)], 0.42, at=(0, s * 1.27 + 0.21, 0), turn=FRONT, bevel=0.008)
        pan_head(p, (0, s * 1.6, 0.26), 0.12, 0.07, sides=20)
    return p.weld(40)


def busbar():
    """Flat copper bar, 80 mm long, on ceramic stand-offs with a cap screw at each. Runs from x = 0 to 8."""
    p = Part("busbar")
    holes = [circle(0.12, 16, (x, 0)) for x in (0.4, 3.9, 7.4)]
    plate(p, "copper", [bend([(0, -0.3), (8, -0.3), (8, 0.3), (0, 0.3)], 0.12, 5, closed=True), *holes], 0.14, at=(0, 0, 0.34), bevel=0.022, segments=2)
    for x in (0.4, 3.9, 7.4):
        p.lathe("ceramic", [(0.2, 0), (0.2, 0.08), (0.16, 0.11), (0.16, 0.16), (0.2, 0.19), (0.2, 0.34)], at=(x, 0, 0), sides=24)
        socket_screw(p, (x, 0, 0.505), 0.13, 0.13)
    return p.weld(40)


def braid():
    """A braided loom from the coil's posts, up and away out of the picture."""
    p = Part("braid")
    r = 0.2
    path = [Vector(q) for q in bend([(0, 0, 0), (0, -0.75, 0.12), (0.35, -2.1, 0.9), (0.5, -2.6, 2.6), (-0.6, -2.2, 5.2), (-2.4, -1.4, 7.4)], 0.95, 13)]
    p.tube("plastic", path, r, sides=14)
    along = [0.0]
    for a, b in zip(path, path[1:]):
        along.append(along[-1] + (b - a).length)
    length = along[-1]

    def place(t):
        d = t * length
        i = max(min(next((k for k, v in enumerate(along) if v >= d), len(along) - 1), len(along) - 1), 1)
        u = (d - along[i - 1]) / max(along[i] - along[i - 1], 1e-6)
        way = (path[i] - path[i - 1]).normalized()
        side = way.cross(Vector((0.9, 0.1, 0.42))).normalized()
        return path[i - 1].lerp(path[i], u), side, way.cross(side)

    steps, strands, turns = 110, 7, length / 1.3
    frames = [place(k / steps) for k in range(steps + 1)]
    for s in (-1, 1):
        for n in range(strands):
            line = []
            for k, (at, u, v) in enumerate(frames):
                a = 2 * PI * (s * turns * k / steps + n / strands)
                swell = r + 0.012 + 0.012 * math.sin(strands * 2 * a * s)
                line.append(at + (u * math.cos(a) + v * math.sin(a)) * swell)
            p.tube("tin", line, 0.034, sides=4, squash=0.6)
    p.tube("plastic", [path[k] for k in range(0, 9)], r + 0.055, sides=18)
    return p.weld(60)


def work_lamp():
    """Spun shade with a vented neck, a sprung arm and a wing nut. The mouth is at z = 0 and looks down."""
    p = Part("work_lamp")
    p.lathe("dark", [(2.02, 0.0), (2.08, 0.03), (2.08, 0.09), (2.0, 0.13), (1.86, 0.5), (1.55, 1.05), (1.1, 1.5), (0.72, 1.72), (0.7, 1.78), (0.7, 2.5), (0.62, 2.62), (0.3, 2.68), (0.3, 2.9), (0, 2.9)], sides=72)
    p.lathe("enamel", [(0.6, 1.66), (1.04, 1.44), (1.49, 1.0), (1.8, 0.46), (1.97, 0.08), (2.02, 0.0)], sides=72)
    for k in range(14):
        a = 2 * PI * k / 14
        p.box("plastic", (0.02, 0.09, 0.42), at=(0.695 * math.cos(a), 0.695 * math.sin(a), 1.92), bevel=0, turn=Matrix.Rotation(a, 3, "Z"))
    p.lathe("steel", [(0.72, 1.74), (0.76, 1.76), (0.76, 1.84), (0.72, 1.86)], sides=48)
    p.lathe("gold", [(0, 1.7), (0.42, 1.68), (0.42, 1.2), (0.36, 1.16), (0, 1.16)], sides=32)
    top = (0, 0, 3.05)
    p.lathe("steel", [(0, -0.3), (0.3, -0.3), (0.32, -0.27), (0.32, 0.27), (0.3, 0.3), (0, 0.3)], at=top, turn=TO_X, sides=32)
    for y in (-0.16, 0.16):
        p.tube("steel", [(0, y, 3.05), (-6.5, y, 7.2)], 0.07, sides=12)
    coil = []
    a, b = Vector((-0.8, 0, 3.75)), Vector((-3.6, 0, 5.54))
    way = (b - a).normalized()
    u = way.orthogonal().normalized()
    v = way.cross(u)
    for k in range(30 * 10 + 1):
        t = 2 * PI * k / 10
        coil.append(a.lerp(b, k / 300) + (u * math.cos(t) + v * math.sin(t)) * 0.13)
    p.tube("steel", coil, 0.026, sides=5)
    return p.weld(40)


def net_plug():
    """RJ45 plug on its cable. Placed like ethernet_port it is fully home; its nose looks along +Y."""
    p = Part("net_plug")
    low, high = 0.36, 1.2
    mid = (low + high) / 2
    shell = [rounded(1.15, high - low, 0.05, 3, (0, mid)), rounded(1.03, 0.5, 0.04, 3, (0, mid - 0.04))]
    plate(p, "glass", shell, 1.75, at=(0, -0.42, 0), turn=FRONT, bevel=0.02, segments=2)
    plate(p, "glass", [rounded(1.15, high - low, 0.05, 3, (0, mid))], 0.12, at=(0, -0.3, 0), turn=FRONT, bevel=0.02, segments=2)
    colours = ("tape", "mark", "copper", "tin", "mark", "tape", "gold", "copper")
    for i, material in enumerate(colours):
        x = (i - 3.5) * 0.102
        # The four pairs of a network cable. The second one straddles the third.
        p.piece = PIECES["pair"] + (0, 0, 1, 2, 2, 1, 3, 3)[i]
        boxes(p, "gold", [((0.05, 0.62, 0.26), (x, -0.62, high - 0.24))], bevel=0.008)
        p.tube(material, bend([(x, -0.45, mid), (x, -1.5, mid), (x * 0.42, -2.3, mid - 0.02 + 0.06 * (i % 2))], 0.4, 5), 0.044, sides=8)
        p.piece = 0
        boxes(p, "glass", [((0.018, 0.7, 0.16), (x + 0.051, -0.62, high - 0.14))])
    latch = ribbon(bend([(-0.5, low), (-0.62, low - 0.06), (-2.3, low - 0.34)], 0.12, 4), 0.05)
    plate(p, "glass", [latch], 0.3, at=(-0.15, 0, 0), turn=ALONG, bevel=0.012)
    p.box("epoxy", (0.7, 0.34, 0.5), at=(0, -2.02, mid - 0.25), bevel=0.08)
    boot = [(0.52, 0.0), (0.52, 0.5)]
    for k in range(7):
        z = 0.5 + k * 0.26
        r = 0.5 - k * 0.03
        boot += [(r, z), (r, z + 0.15), (r - 0.09, z + 0.17), (r - 0.09, z + 0.25)]
    p.lathe("epoxy", [(0, 0.0), *boot, (0.27, 2.36), (0.24, 2.36)], at=(0, -2.12, mid), turn=Matrix.Rotation(PI / 2, 3, "X"), sides=32)
    path = bend([(0, -4.3, mid), (0, -7.5, mid - 0.1), (-1.8, -12, -0.7), (-9, -16, -0.75), (-22, -15, -0.75)], 3, 14)
    # Close rings, so a packet can swell the jacket as it passes.
    steps = [Vector(a).lerp(Vector(b), k / n) for a, b in zip(path, path[1:]) for n in (max(1, round((Vector(b) - Vector(a)).length / 0.22)),) for k in range(n)]
    p.piece = PIECES["cable"]
    p.tube("ferrite", steps, 0.25, sides=18)
    return p.weld(45)


PARTS = [
    *(glyph(c) for c in LETTERS), coil_cradle, coil_strap, coil_terminals, supply_sink, fan_guard, fuse, fuse_clip, busbar, braid, work_lamp, net_plug,
]
