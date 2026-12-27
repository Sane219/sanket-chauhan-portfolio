"""Every part of the machine. Sizes come from real parts, in centimetres."""
import math

from mathutils import Matrix, Vector

from kit import Part

PI = math.pi
X90 = Matrix.Rotation(PI / 2, 3, "X")


def ring(n, r, z=0.0, turn=0.0):
    return [(r * math.cos(turn + 2 * PI * i / n), r * math.sin(turn + 2 * PI * i / n), z) for i in range(n)]


def capacitor():
    """Solid polymer capacitor, 8 mm wide, 11.5 mm tall."""
    p = Part("capacitor")
    p.lathe("plastic", [(0, 0), (0.43, 0), (0.43, 0.1), (0.41, 0.14)], sides=36)
    p.lathe("steel", [(0.385, 0.08), (0.4, 0.12), (0.4, 0.2), (0.375, 0.235), (0.375, 0.27), (0.4, 0.305), (0.4, 1.08), (0.392, 1.12), (0.37, 1.145), (0.335, 1.15), (0.325, 1.135), (0, 1.135)], sides=44)
    p.extrude("tin", [(0.31 * math.cos(a), 0.31 * math.sin(a)) for a in (PI * 0.62 + k * PI * 0.76 / 14 for k in range(15))], 0.004, at=(0, 0, 1.134), bevel=0)
    for k in range(3):
        p.box("mark", (0.16 - 0.04 * (k == 2), 0.022, 0.003), at=(0.1, 0.09 - k * 0.075, 1.134), bevel=0)
    return p.weld()


def choke():
    """Open VRM choke, 10 mm square: flat wire wound on its edge between two ferrite plates, so the coil can be seen to heat."""
    p = Part("choke")
    p.box("ferrite", (1.02, 1.02, 0.15), at=(0, 0, 0.03), bevel=0.035, segments=2)
    p.box("ferrite", (1.02, 1.02, 0.19), at=(0, 0, 0.6), bevel=0.05, segments=3)
    for x in (-1, 1):
        for y in (-1, 1):
            p.box("ferrite", (0.15, 0.15, 0.44), at=(x * 0.425, y * 0.425, 0.17), bevel=0.02, segments=1)
    turns, n = 6, 32
    for k in range(turns):
        z = 0.225 + k * 0.066
        loop = []
        for i in range(n):
            a = 2 * PI * i / n
            # A circle pushed out towards a square.
            r = 0.4 / max(abs(math.cos(a)), abs(math.sin(a))) ** 0.55
            loop.append((r * math.cos(a), r * math.sin(a), z))
        p.tube("copper", loop, 0.04, sides=6, closed=True, squash=0.66)
    for s in (-1, 1):
        p.box("copper", (0.4, 0.05, 0.22), at=(0, s * 0.5, 0.0), bevel=0.015)
        p.box("tin", (0.6, 0.2, 0.03), at=(0, s * 0.56, 0.0), bevel=0.01)
    p.lathe("mark", [(0.0, 0.0), (0.05, 0.0), (0.05, 0.004), (0, 0.004)], at=(-0.33, 0.33, 0.79), sides=16)
    for k in range(3):
        p.box("mark", (0.1, 0.24, 0.004), at=(-0.1 + k * 0.17, -0.03, 0.79), bevel=0)
    return p.weld()


def mosfet():
    """Smart power stage, 6 by 5 mm."""
    p = Part("mosfet")
    p.box("epoxy", (0.6, 0.5, 0.085), at=(0, 0, 0.012), bevel=0.012)
    for i in range(8):
        for s in (-1, 1):
            p.box("tin", (0.035, 0.07, 0.025), at=(-0.245 + i * 0.07, s * 0.265, 0), bevel=0.006)
    p.lathe("mark", [(0, 0), (0.022, 0), (0.022, 0.002), (0, 0.002)], at=(-0.23, 0.18, 0.097), sides=12)
    for k in range(2):
        p.box("mark", (0.3 - 0.08 * k, 0.045, 0.002), at=(0.02, 0.05 - k * 0.1, 0.097), bevel=0)
    return p.weld()


def chip():
    """Gull-wing controller, 9 mm square body, 48 legs."""
    p = Part("chip")
    p.box("epoxy", (0.9, 0.9, 0.12), at=(0, 0, 0.025), bevel=0.02)
    p.lathe("plastic", [(0, 0.0), (0.045, 0.0), (0.05, 0.004)], at=(-0.33, 0.33, 0.143), sides=20)
    for side in range(4):
        turn = Matrix.Rotation(side * PI / 2, 3, "Z")
        for i in range(12):
            x = -0.36 + i * 0.0655
            leg = [turn @ Vector(v) for v in ((x, 0.44, 0.085), (x, 0.49, 0.085), (x, 0.515, 0.02), (x, 0.58, 0.012))]
            p.tube("tin", leg, 0.0155, sides=4, squash=0.55)
    for k in range(3):
        p.box("mark", (0.46 - 0.1 * (k == 2), 0.05, 0.002), at=(0.03, 0.12 - k * 0.12, 0.145), bevel=0)
    return p.weld()


def resistor():
    p = Part("resistor")
    p.box("plastic", (0.1, 0.08, 0.035), at=(0, 0, 0.006), bevel=0.006, segments=1)
    for s in (-1, 1):
        p.box("tin", (0.035, 0.084, 0.044), at=(s * 0.066, 0, 0), bevel=0.01, segments=1)
    return p.weld()


def ceramic():
    p = Part("ceramic")
    p.box("ceramic", (0.11, 0.085, 0.075), at=(0, 0, 0.004), bevel=0.01, segments=1)
    for s in (-1, 1):
        p.box("tin", (0.038, 0.091, 0.083), at=(s * 0.07, 0, 0), bevel=0.014, segments=1)
    return p.weld()


def toroid():
    """Mains toroid: an epoxy core under one even layer of enamelled copper, standing on its rim."""
    p = Part("toroid")
    big, wide, tall = 1.75, 0.62, 0.62
    core = [(big + wide * 0.86 * math.cos(a), tall * 0.86 * math.sin(a)) for a in (2 * PI * i / 24 for i in range(25))]
    p.lathe("tape", core, sides=72)
    turns = 58
    gap = 0.16
    for layer, (count, grow, wire) in enumerate(((turns, 0.075, 0.078), (turns // 2, 0.225, 0.074))):
        steps = count * 24
        points = []
        for i in range(steps + 1):
            t = i / steps
            along = gap + t * (2 * PI - 2 * gap) if layer == 0 else PI * 0.55 + t * PI * 0.9
            a = t * count * 2 * PI
            # Wire sits on a rounded square section, as it does when pulled tight round a core.
            c, s = math.cos(a), math.sin(a)
            k = (abs(c) ** 3.2 + abs(s) ** 3.2) ** (-1 / 3.2)
            r = big + (wide * 0.9 + grow) * c * k
            points.append((r * math.cos(along), r * math.sin(along), (tall * 0.9 + grow) * s * k))
        p.tube("copper", points, wire, sides=10)
    return p.weld(60)


def transformer():
    """High-frequency EE transformer: ferrite halves, bobbin, copper foil and yellow tape."""
    p = Part("transformer")
    w, d, h = 3.5, 1.15, 2.9
    for s in (-1, 1):
        z = 0.45 if s < 0 else 0.45 + h / 2 + 0.012
        p.box("ferrite", (w, d, 0.5), at=(0, 0, z if s < 0 else z + h / 2 - 0.5), bevel=0.05)
        for x in (-1, 1):
            p.box("ferrite", (0.5, d, h / 2), at=(x * (w / 2 - 0.25), 0, z), bevel=0.05)
    for z in (0.98, 2.72):
        p.box("plastic", (2.42, 2.3, 0.1), at=(0, 0, z), bevel=0.03)
    outline = [(1.08 * math.copysign(abs(math.cos(a)) ** 0.6, math.cos(a)), 1.02 * math.copysign(abs(math.sin(a)) ** 0.6, math.sin(a))) for a in (2 * PI * i / 56 for i in range(56))]
    p.extrude("tape", [(x * 0.93, y * 0.93) for x, y in outline], 1.62, at=(0, 0, 1.09), bevel=0.0)
    turns = 13
    points = []
    for i in range(turns * 56 + 1):
        x, y = outline[i % 56]
        points.append((x, y, 1.18 + i / 56 * 0.118))
    p.tube("copper", points, 0.057, sides=8)
    p.box("plastic", (2.7, 2.6, 0.4), at=(0, 0, 0.05), bevel=0.05)
    for i in range(6):
        for s in (-1, 1):
            p.tube("tin", [(-1.05 + i * 0.42, s * 1.22, 0.2), (-1.05 + i * 0.42, s * 1.22, -0.12)], 0.045, sides=8)
    return p.weld()


def bulk():
    """Primary bulk capacitor, 30 mm wide, with the scored vent on top."""
    p = Part("bulk")
    p.lathe("plastic", [(1.4, 0), (1.5, 0.06), (1.5, 0.3), (1.46, 0.36), (1.46, 0.42), (1.5, 0.48), (1.5, 4.36), (1.47, 4.44), (1.32, 4.47), (1.3, 4.44)], sides=72)
    p.lathe("alu", [(1.31, 4.42), (0, 4.42)], sides=72)
    for k in range(3):
        a = k * 2 * PI / 3
        p.box("dark", (1.05, 0.03, 0.012), at=(0.52 * math.cos(a), 0.52 * math.sin(a), 4.416), bevel=0, turn=Matrix.Rotation(a, 3, "Z"))
    for k in range(9):
        p.box("mark", (0.02, 0.3, 0.16), at=(1.498, 0, 0.8 + k * 0.4), bevel=0)
    return p.weld()


def memory():
    """DDR5 stick, 133.35 by 31.25 mm, ten chips a side, gold edge with an off-centre notch."""
    p = Part("memory")
    half, h, notch = 6.667, 3.125, 0.55
    p.extrude("pcb", [(-half, 0), (notch - 0.09, 0), (notch - 0.09, 0.4), (notch + 0.09, 0.4), (notch + 0.09, 0), (half, 0), (half, h), (-half, h)], 0.127, at=(0, 0.0635, 0), turn=X90, bevel=0.012, segments=1)
    for side in (-1, 1):
        for i in range(10):
            x = (-1 if i < 5 else 1) * (1.45 + (i % 5) * 1.08)
            p.box("epoxy", (0.8, 0.1, 1.08), at=(x, side * 0.115, 1.12), bevel=0.018)
            for k in range(2):
                p.box("mark", (0.42 - k * 0.12, 0.003, 0.055), at=(x, side * 0.166, 1.78 - k * 0.13), bevel=0)
            for k in range(3):
                p.box("tin", (0.09, 0.06, 0.05), at=(x - 0.2 + k * 0.2, side * 0.09, 0.82), bevel=0.01, segments=1)
        p.box("epoxy", (0.62, 0.09, 0.62), at=(0, side * 0.11, 1.35), bevel=0.018)
        for i in range(144):
            x = -half + 0.21 + i * 0.0885
            if abs(x - notch) > 0.13:
                p.box("gold", (0.056, 0.012, 0.29), at=(x, side * 0.066, 0.02), bevel=0)
    p.box("glow", (12.6, 0.1, 0.09), at=(0, 0, h - 0.02), bevel=0.02)
    return p.weld()


def slot():
    """The socket a memory stick stands in, with its latches."""
    p = Part("slot")
    for s in (-1, 1):
        p.box("plastic", (14.2, 0.22, 0.62), at=(0, s * 0.215, 0), bevel=0.025)
        p.box("plastic", (0.62, 0.56, 1.05), at=(s * 7.1, 0, 0), bevel=0.05)
        p.box("tin", (0.34, 0.34, 0.5), at=(s * 7.18, 0, 1.0), bevel=0.05)
    p.box("plastic", (14.2, 0.3, 0.16), at=(0, 0, 0), bevel=0)
    for i in range(72):
        for s in (-1, 1):
            p.box("gold", (0.06, 0.05, 0.3), at=(-6.45 + i * 0.1815, s * 0.095, 0.28), bevel=0)
    return p.weld()


PARTS = [capacitor, choke, mosfet, chip, resistor, ceramic, toroid, transformer, bulk, memory, slot]
