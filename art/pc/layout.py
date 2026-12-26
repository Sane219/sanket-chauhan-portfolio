"""Where everything on the board and in the power supply stands, and how the copper runs between it.

Plain Python, centimetres, Z up. Run it to write src/night/layout.json; build.py reads the same data to bake shade.
The board is 24.4 wide (x) and 30.5 tall (y) with its centre at the origin. The power supply sits off its right edge.
"""
import json
import math
import random
from pathlib import Path

W, H = 24.4, 30.5
CELL = 0.05
rand = random.Random(7)

places = []  # part, x, y, z, turn in degrees, zone
traces = []  # {"w": width, "k": kind, "p": [[x, y], ...]}
vias = []  # x, y, radius

taken = set()


def cells(x0, y0, x1, y1):
    for j in range(math.floor(y0 / CELL), math.floor(y1 / CELL) + 1):
        for i in range(math.floor(x0 / CELL), math.floor(x1 / CELL) + 1):
            yield i, j


def free(x, y, w, h, gap=0.06):
    on_board = abs(x) + w / 2 < W / 2 - 0.3 and abs(y) + h / 2 < H / 2 - 0.3
    on_supply = abs(x - PSU[0] + 0.5) < 10.2 and abs(y - PSU[1]) < 7.7
    if not on_board and not on_supply:
        return False
    return not any(c in taken for c in cells(x - w / 2 - gap, y - h / 2 - gap, x + w / 2 + gap, y + h / 2 + gap))


def block(x, y, w, h):
    taken.update(cells(x - w / 2, y - h / 2, x + w / 2, y + h / 2))


def put(part, x, y, turn=0, foot=None, z=0.0, zone="board"):
    places.append((part, round(x, 3), round(y, 3), round(z, 3), turn, zone))
    if foot:
        w, h = foot if turn % 180 == 0 else foot[::-1]
        block(x, y, w, h)
        if min(w, h) > 0.6:
            outline(x, y, w + 0.16, h + 0.16)


def outline(x, y, w, h):
    """Silkscreen corners round a part."""
    a, b, c = w / 2, h / 2, min(w, h) * 0.3
    for s in (-1, 1):
        for t in (-1, 1):
            p = [(x + s * (a - c), y + t * b), (x + s * a, y + t * b), (x + s * a, y + t * (b - c))]
            traces.append({"w": 0.022, "k": 2, "p": [[round(u, 3), round(v, 3)] for u, v in p]})


def bend(a, b, first):
    """From a to b along one axis, a 45 degree run, then the same axis again."""
    (ax, ay), (bx, by) = a, b
    dx, dy = bx - ax, by - ay
    if first == "x":
        d = min(abs(dy), abs(dx))
        lead = (abs(dx) - d) / 2
        sx = math.copysign(1, dx)
        p = [(ax + sx * lead, ay), (ax + sx * (lead + d), ay + math.copysign(d, dy))]
        if abs(dy) > d:
            p.append((p[-1][0], by))
    else:
        d = min(abs(dy), abs(dx))
        lead = (abs(dy) - d) / 2
        sy = math.copysign(1, dy)
        p = [(ax, ay + sy * lead), (ax + math.copysign(d, dx), ay + sy * (lead + d))]
        if abs(dx) > d:
            p.append((bx, p[-1][1]))
    return [a, *p, b]


def offset(path, by):
    """Moves a path sideways, keeping corners mitred so a bundle stays evenly spaced."""
    path = [p for i, p in enumerate(path) if i == 0 or math.dist(p, path[i - 1]) > 1e-4]
    out = []
    for i, (x, y) in enumerate(path):
        n = []
        for j in (i - 1, i):
            if 0 <= j < len(path) - 1:
                (x0, y0), (x1, y1) = path[j], path[j + 1]
                l = math.hypot(x1 - x0, y1 - y0)
                n.append((-(y1 - y0) / l, (x1 - x0) / l))
        mx, my = sum(v[0] for v in n), sum(v[1] for v in n)
        l = math.hypot(mx, my)
        mx, my = mx / l, my / l
        k = by / max(mx * n[0][0] + my * n[0][1], 0.35)
        out.append((x + mx * k, y + my * k))
    return out


def run(path, width=0.028, kind=0):
    traces.append({"w": width, "k": kind, "p": [[round(x, 3), round(y, 3)] for x, y in path]})
    for (x0, y0), (x1, y1) in zip(path, path[1:]):
        steps = max(int(math.hypot(x1 - x0, y1 - y0) / CELL), 1)
        for s in range(steps + 1):
            x, y = x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps
            block(x, y, width, width)


def bundle(a, b, n, first="x", pitch=0.068, width=0.028, kind=0, through=()):
    stops = [a, *through, b]
    centre = [a]
    for p, q in zip(stops, stops[1:]):
        centre += bend(p, q, first)[1:]
    for i in range(n):
        path = offset(centre, (i - (n - 1) / 2) * pitch)
        # Ends step back in a fan and drop through a via, as they do where a bus changes layer.
        run(path, width, kind)
        for x, y in (path[0], path[-1]):
            vias.append((round(x, 3), round(y, 3), 0.034))


def meander(x, y, length, n, height=0.34, pitch=0.16):
    """Length-matching wiggles, the most recognisable shape on a board."""
    for i in range(n):
        path, up = [(x, y - i * (height + 0.12))], True
        steps = int(length / pitch)
        for s in range(steps):
            px, base = x + 0.1 + s * pitch, y - i * (height + 0.12)
            lo, hi = (base, base + height) if up else (base + height, base)
            path += [(px, lo), (px, hi)]
            up = not up
        path.append((path[-1][0] + 0.2, path[-1][1]))
        run(path, 0.024, 0)


CPU = (-2.7, 7.6)
PSU = (27.0, 2.0)
DIMMS = [2.95 + i * 0.95 for i in range(4)]
PHASES = [10.75 - i * 1.22 for i in range(7)]


def board():
    put("socket", *CPU, foot=(6.6, 7.6))
    # Heights from parts_board.py, where the pieces of the cooler were fitted together.
    put("cpu_base", *CPU, z=0.2)
    put("cpu_lid", *CPU, z=0.324)
    put("cooler_pipes", *CPU, z=0.69)
    put("cooler_fins", *CPU, z=3.89)
    for part in ("fan_frame", "fan_rotor"):
        put(part, CPU[0], CPU[1] - 3.83, z=9.39)
    for x in DIMMS:
        put("slot", x, 7.0, 90, (14.8, 0.72))
        put("memory", x, 7.0, 90, z=0.34)
    # Seven phases, one for each skill: choke, power stage, two capacitors.
    for y in PHASES:
        put("choke", -7.35, y, 90, (1.25, 1.1))
        put("mosfet", -8.75, y, 90, (0.62, 0.7))
        put("capacitor", -6.35, y + 0.0, rand.choice((0, 90, 180)), (0.88, 0.88))
        run([(-8.4, y), (-7.95, y)], 0.42, 1)
        run([(-6.8, y), (-5.9, y)], 0.5, 1)
    for i in range(5):
        put("capacitor", -5.2 + i * 1.05, 12.6, 200, (0.88, 0.88))
        put("choke", -5.2 + i * 1.18, 13.8, 0, (1.1, 1.25)) if i < 4 else None
    put("vrm_heatsink", -9.15, 7.1, 90)
    put("power_plug", 11.1, 6.6, -90, (5.4, 1.1))
    put("pcie_slot", -2.6, -1.0, 0, (9.2, 0.9))
    put("pcie_slot", -2.6, -7.1, 0, (9.2, 0.9))
    put("m2_drive", -2.2, -3.1, 0, (8.6, 2.5))
    put("chipset_sink", 7.3, -7.3, 0, (4.7, 4.7))
    put("battery", 4.2, -2.6, 0, (2.3, 2.3))
    put("ethernet_port", -10.85, 2.2, -90, (1.7, 2.3))
    put("usb_stack", -11.0, 5.0, -90, (1.5, 1.9))
    put("usb_stack", -11.0, 7.4, -90, (1.5, 1.9))
    put("usb_stack", -11.0, 9.8, -90, (1.5, 1.9))
    put("header_pins", -6, -14.3, 0, (2.8, 0.7))
    put("header_pins", -1, -14.3, 0, (2.8, 0.7))
    put("header_pins", 6.5, -14.3, 0, (2.8, 0.7))
    for x, y in ((-10.9, 14.1), (-10.9, -1.4), (-10.9, -14.1), (1.6, 14.3), (1.7, -1.4), (1.6, -14.1), (11.4, 13.4), (11.4, -1.2), (11.4, -14.1)):
        put("screw", x, y, rand.randrange(360), (0.95, 0.95))
        vias.extend((round(x + 0.52 * math.cos(a), 3), round(y + 0.52 * math.sin(a), 3), 0.03) for a in (k * math.pi / 6 for k in range(12)))
    for x, y in ((-8.7, 1.3), (-8.4, -4.0), (4.6, -10.6), (10.0, -3.2), (-7.4, -10.4), (9.0, 13.2), (-8.6, 13.2)):
        put("chip", x, y, rand.choice((0, 90, 180, 270)), (1.25, 1.25))
        outline(x, y, 1.4, 1.4)
        ringed(x, y, 0.95, 9)
    for x, y in ((-7.6, -5.4), (9.8, -4.5), (5.8, -11.7)):
        put("crystal", x, y, 0, (1.15, 0.5))

    bundle((0.75, 10.9), (2.45, 11.6), 16)
    bundle((0.75, 9.0), (2.45, 8.9), 16)
    bundle((0.75, 6.4), (2.45, 5.6), 16)
    bundle((0.75, 4.5), (2.45, 3.0), 16)
    bundle((-4.6, 3.7), (-5.2, -0.45), 14, "y")
    bundle((-2.6, 3.7), (-1.7, -0.45), 14, "y")
    bundle((-0.2, 3.7), (4.9, -6.4), 12, "y", through=((2.3, 0.2),))
    bundle((9.7, -6.2), (11.8, -7.6), 14)
    bundle((9.7, -8.6), (11.8, -10.2), 14)
    bundle((6.4, -9.75), (6.2, -13.8), 12, "y")
    bundle((4.9, -8.6), (-9.0, -11.4), 10, "x")
    bundle((-9.9, 1.2), (-9.4, -11.0), 8, "y")
    bundle((-7.9, -4.0), (-6.7, -2.9), 8)
    for i in range(3):
        run(offset([(10.5, 9.4), (10.5, 13.6), (9.7, 14.4), (2.4, 14.4)], (i - 1) * 0.34), 0.26, 1)
    for i in range(3):
        run(offset([(10.5, 3.8), (10.5, -0.4), (9.3, -1.6), (7.4, -1.6), (7.0, -2.0), (7.0, -4.9)], (i - 1) * 0.3), 0.22, 1)
    meander(-7.6, -8.4, 3.2, 3)
    meander(8.0, -12.0, 2.6, 3)
    meander(-9.4, -12.6, 3.0, 2)
    filler(0, 0, 11.8, 14.8, 330)
    small_parts()


def ringed(x, y, r, n):
    """Decoupling parts gathered round a chip."""
    for side in range(4):
        for i in range(n):
            t = (i - (n - 1) / 2) * 0.17
            px, py = [(x + t, y + r), (x + t, y - r), (x + r, y + t), (x - r, y + t)][side]
            if rand.random() < 0.55 and free(px, py, 0.09, 0.09, 0.01):
                put("ceramic" if rand.random() < 0.6 else "resistor", px, py, 90 if side < 2 else 0, (0.18, 0.1))


def small_parts():
    n = 0
    while n < 300:
        x, y = rand.uniform(-11.6, 11.6), rand.uniform(-14.6, 14.6)
        turn = rand.choice((0, 90))
        count = rand.choice((1, 2, 3, 4))
        kind = rand.choice(("ceramic", "ceramic", "resistor"))
        for i in range(count):
            px, py = (x, y + i * 0.19) if turn == 0 else (x + i * 0.19, y)
            if free(px, py, 0.2, 0.2, 0.02):
                put(kind, px, py, turn, (0.2, 0.12))
                n += 1


def filler(cx, cy, reach_x, reach_y, most):
    """Quiet single traces in groups of two to five, wherever there is room."""
    made = 0
    for _ in range(9000):
        if made > most:
            return
        x, y = cx + rand.uniform(-reach_x, reach_x), cy + rand.uniform(-reach_y, reach_y)
        l, d = rand.uniform(0.5, 2.6), rand.uniform(0.15, 1.1)
        sx, sy = rand.choice((-1, 1)), rand.choice((-1, 1))
        flip = rand.random() < 0.5
        base = [(0, 0), (l * 0.5 * sx, 0), (l * 0.5 * sx + d * sx, d * sy), (l * sx + d * sx, d * sy)]
        path = [(x + (b if flip else a), y + (a if flip else b)) for a, b in base]
        group = rand.choice((1, 2, 3, 5))
        paths = [offset(path, (i - (group - 1) / 2) * 0.075) for i in range(group)]
        samples = [(p[0] + (q[0] - p[0]) * t / 8, p[1] + (q[1] - p[1]) * t / 8) for one in paths for p, q in zip(one, one[1:]) for t in range(9)]
        if not all(free(px, py, 0.05, 0.05, 0.03) for px, py in samples):
            continue
        for one in paths:
            run(one, 0.026)
            for px, py in (one[0], one[-1]):
                vias.append((round(px, 3), round(py, 3), rand.choice((0.032, 0.032, 0.045))))
            made += 1


# The power supply: its own small board, seen first. The flight runs through the upright toroid towards the main board,
# then between the two transformers, so everything else keeps clear of that line.

FEET = {"toroid": (2.4, 5.2), "transformer": (4.4, 4.4), "bulk": (2.6, 2.6), "capacitor": (0.9, 0.9), "choke": (1.2, 1.1), "mosfet": (0.7, 0.62), "chip": (1.25, 1.25)}


def supply():
    def at(part, x, y, turn=0, z=0.0):
        put(part, PSU[0] + x, PSU[1] + y, turn, FEET.get(part), z, "supply")

    at("toroid", 0, 0, 0, z=2.75)
    at("transformer", -5.2, 3.3, 0)
    at("transformer", -5.2, -3.3, 0)
    for x, y in ((0.4, 5.0), (3.7, 5.6), (-1.8, 6.1), (-9.0, 4.4), (-9.4, -2.9)):
        at("bulk", x, y, rand.randrange(360))
    for i in range(5):
        at("capacitor", 1.9 + i * 0.98, 3.1, 90)
        at("choke", 1.8 + i * 1.3, -3.6, 0)
    for i in range(6):
        at("mosfet", 1.6 + i * 0.95, -5.0, 0)
        at("capacitor", -8.2 + i * 1.0, 6.4, 90)
    for i in range(3):
        at("chip", 2.0 + i * 1.9, -6.6, 90 * i)
    for _ in range(90):
        x, y = rand.uniform(-10, 9), rand.uniform(-7.4, 7.4)
        if 1.1 < abs(y) < 1.9 or (x > 1 and 1.9 <= abs(y) < 2.4):
            at(rand.choice(("ceramic", "resistor")), x, y, rand.choice((0, 90)))
    block(PSU[0], PSU[1], 21, 2.7)
    filler(PSU[0] - 0.5, PSU[1], 10, 7.5, 230)


board()
supply()

if __name__ == "__main__":
    out = Path(__file__).parents[2] / "src/night/layout.json"
    data = {
        "places": places, "traces": traces, "vias": vias,
        "cpu": CPU, "phases": PHASES, "dimms": DIMMS, "supply": PSU,
        "ports": {"ethernet": 2.2, "usb": [5.0, 7.4, 9.8]},
    }
    out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(len(places), "places", len(traces), "traces", len(vias), "vias", out.stat().st_size, "bytes")
