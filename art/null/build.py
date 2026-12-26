"""Breaks a CC0 body into the stone blocks of Null and writes art/null/out/null-raw.glb.

    npx --yes gltfpack@1.3 -i public/models/hero.glb -o <plain hero.glb> -noq -kn -kv
    Blender -b --factory-startup --python art/null/build.py -- <plain hero.glb>
    npx --yes gltfpack@1.3 -i art/null/out/null-raw.glb -o public/models/null.glb -cc -kn -ke -kv -km -vtf -vp 14 -vn 8
    Blender -b --factory-startup --python art/null/sheet.py -- <picture folder> [pose ...]

Space: metres at full size, y up, +Z is its front, +X its left, the hips at 0. All shapes are distance fields sampled
in numpy. Every block is meshed on its own and is rigid, so the scene can move it with one matrix.
"""
import json
import math
import multiprocessing
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
import openvdb

OUT = Path(__file__).parent / "out"
OUT.mkdir(exist_ok=True)
SOURCE = sys.argv[sys.argv.index("--") + 1]
SIZE = 42.0
CELL = 0.27
COARSE = 0.5
GAP = 0.13
TRIANGLES = 260_000
rng = np.random.default_rng(11)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


# ---------------------------------------------------------------- noise


def make_noise(seed, n=48):
    r = np.random.default_rng(seed)
    f = np.fft.fftn(r.standard_normal((n, n, n)))
    k = np.fft.fftfreq(n) * n
    kk = np.sqrt(k[:, None, None] ** 2 + k[None, :, None] ** 2 + k[None, None, :] ** 2)
    g = np.fft.ifftn(f * np.exp(-(((kk - 6) / 2.2) ** 2))).real
    return (g / g.std()).astype(np.float32)


NOISE = [make_noise(s) for s in (1, 2, 3)]


def noise(p, metres, which=0):
    """About -2..2, with lumps roughly `metres` across."""
    g = NOISE[which]
    n = g.shape[0]
    q = p / metres * 4 + which * 7.3
    i = np.floor(q).astype(int)
    f = (q - i).astype(np.float32)
    out = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2])
        w = np.prod(np.where(o, f, 1 - f), axis=-1)
        a = (i + o) % n
        out = out + w * g[a[..., 0], a[..., 1], a[..., 2]]
    return out


# ---------------------------------------------------------------- proportions


def exaggerate(p):
    """Maps the athlete, in his own metres about his hips, to the colossus. Used for skin and joints alike."""
    x, y, z = np.array(p, float).T
    left = x > 0
    ax = np.abs(x)
    wide = np.interp(y, [-0.4, 0, 0.1, 0.25, 0.42, 0.6], [1.35, 1.3, 1.25, 1.55, 1.85, 1.75])
    deep = np.interp(y, [-0.4, 0, 0.12, 0.3, 0.45, 0.6], [1.5, 1.45, 1.4, 1.75, 1.75, 1.5])
    arm = smooth(0.15, 0.25, ax) * smooth(0.25, 0.36, y)
    long = np.interp(ax, [0.2, 0.463, 0.706, 0.95], [0, 0.27, 0.57, 0.98])
    nx = np.where(ax < 0.2, ax * wide, 0.2 * wide + np.where(y > 0.25, long, ax - 0.2))
    grow = np.interp(ax, [0.16, 0.22, 0.34, 0.46, 0.56, 0.63, 0.7, 0.74], [1.2, 1.7, 1.75, 1.8, 2.95, 2.9, 2.6, 2.75])
    grow = grow * np.where(left, np.interp(ax, [0.2, 0.3, 0.5], [1.14, 1.1, 1]), np.interp(ax, [0.4, 0.55], [1, 1.12]))
    ny = np.where(y > 0.5, 0.5 + (y - 0.5) * 0.55, y)
    ny = ny + (0.487 + (y - 0.487) * grow - ny) * arm
    nz = z * deep
    nz = nz + (-0.046 + (z + 0.046) * grow - nz) * arm
    # A bull's neck: the head hangs in front of the shoulders.
    nz = nz + 0.13 * smooth(0.36, 0.6, y) * (1 - smooth(0.05, 0.2, ax))
    return np.stack([np.where(left, nx, -nx), ny, nz], -1) * SIZE


def read_body():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SOURCE)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    turn = lambda v: np.array([v[0], v[2], -v[1]])
    heads = {b.name: turn(rig.matrix_world @ b.head_local) for b in rig.data.bones}
    parents = {b.name: b.parent.name if b.parent else None for b in rig.data.bones}
    hips = heads["pelvis"].copy()
    names = list(heads)
    at = dict(zip(names, exaggerate(np.array([heads[n] - hips for n in names]))))
    body = bpy.data.objects["SuperHero_Male"]
    mesh = body.data
    # Blender hangs the bones about their middle, and the skin still starts at the root bone.
    worn = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    v = np.array([turn(body.matrix_world @ w.co) for w in worn.vertices]) + heads["root"] - hips
    print("BODY", v.min(0), v.max(0))
    mesh.vertices.foreach_set("co", exaggerate(v).ravel())
    # Closes the eye sockets and mouth, so the inside is well defined.
    bpy.context.view_layer.objects.active = body
    for m in list(body.modifiers):
        body.modifiers.remove(m)
    body.parent = None
    body.matrix_world.identity()
    mod = body.modifiers.new("solid", "REMESH")
    mod.mode, mod.voxel_size = "VOXEL", 0.5
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh.calc_loop_triangles()
    pts = np.array([w.co for w in mesh.vertices])
    tri = np.array([t.vertices for t in mesh.loop_triangles])
    return at, parents, pts, tri


JOINT, PARENT, SKIN, FACES = read_body()
LO = SKIN.min(0) - 6
LO[1] = -17.0
HI = SKIN.max(0) + 6
HI[1] += 6
SHAPE = np.ceil((HI - LO) / COARSE).astype(int) + 1


def body_field():
    t = openvdb.createLinearTransform(voxelSize=COARSE)
    g = openvdb.FloatGrid.createLevelSetFromPolygons((SKIN - LO).astype(np.float32), triangles=FACES.astype(np.uint32), transform=t, halfWidth=18)
    a = np.zeros(SHAPE, np.float32)
    g.copyToArray(a)
    return a


def sample(g, p, step=COARSE, lo=None):
    q = (p - (LO if lo is None else lo)) / step
    q = np.clip(q, 0, np.array(g.shape) - 1.001)
    i = q.astype(int)
    f = (q - i).astype(np.float32)
    x, y, z = i[..., 0], i[..., 1], i[..., 2]
    fx, fy, fz = f[..., 0], f[..., 1], f[..., 2]
    row = lambda a, b: g[x, y + a, z + b] * (1 - fx) + g[x + 1, y + a, z + b] * fx
    near = row(0, 0) * (1 - fy) + row(1, 0) * fy
    return near * (1 - fz) + (row(0, 1) * (1 - fy) + row(1, 1) * fy) * fz


BODY = body_field()
NECK = JOINT["neck_01"][1] + 1.6
WRIST = JOINT["hand_l"][0]


def body(p):
    """The torso, arms to the wrists and thighs. Head and hands are built from their own blocks."""
    d = sample(BODY, p)
    return np.maximum(np.maximum(d, np.abs(p[..., 0]) - WRIST), p[..., 1] - NECK)


# ---------------------------------------------------------------- blocks


def frame(up, along):
    """Columns: along, up, across."""
    up = unit(up)
    x = unit(np.asarray(along, float) - np.dot(along, up) * up)
    return np.stack([x, up, np.cross(x, up)], -1)


class Block:
    def __init__(self, joint, centre, reach, field, kind="rock", legend=None):
        self.joint, self.centre, self.reach, self.field = joint, np.asarray(centre, float), reach, field
        self.kind, self.legend = kind, legend
        self.solid = None


def hewn(rand, centre, out, reach, count, keep):
    """Random flat faces, so that stone looks split and not modelled."""
    planes = []
    for _ in range(count):
        n = unit(unit(rand.standard_normal(3)) * 0.62 + np.asarray(out))
        planes.append((n, rand.uniform(*keep) * reach))
    c = np.asarray(centre)

    def cut(p, d):
        for n, h in planes:
            d = np.maximum(d, (p - c) @ n - h)
        return d

    return cut


def weather(p, amount=1.0):
    """Lumps, ledges along the beds of the stone, and pits."""
    beds = noise(p * np.array([0.25, 1, 0.25]), 5.0, 1)
    return amount * (0.13 * noise(p, 5.5) + 0.3 * smooth(-0.03, 0.03, beds) + 0.06 * noise(p, 1.7, 2) + 0.12 * smooth(0.5, 0.56, noise(p * np.array([0.5, 1.6, 0.5]), 2.3, 2)) + 0.35 * smooth(1.1, 2.0, noise(p, 3.1, 1)))


def keycap(joint, centre, up, along, half, height, legend=None, broken=0.0, seed=0, flare=0.16, dish=0.07, letter=0.62):
    """A stone keycap. `half` is half the size of its top, along and across."""
    f = frame(up, along)
    c = np.asarray(centre, float)
    hx, hz = (half, half) if np.isscalar(half) else half
    small = min(hx, hz)
    r = np.random.default_rng(seed)
    corners = [unit([sx * r.uniform(0.6, 1.2), r.uniform(0.0, 0.7), sz * r.uniform(0.6, 1.2)]) for sx in (-1, 1) for sz in (-1, 1)]
    r.shuffle(corners)
    count = 0 if broken == 0 else 1 if broken < 0.6 else 3

    def field(p):
        q = (p - c) @ f
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        t = np.clip(-y / height, 0, 1)
        grow = flare * small * 2 * t
        rad = small * 0.2
        qx, qz = np.abs(x) - hx - grow + rad, np.abs(z) - hz - grow + rad
        side = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0)) + np.minimum(np.maximum(qx, qz), 0) - rad
        rough = weather(p, 0.55 * min(1, small / 3))
        bowl = dish * small * 2 * smooth(-0.04 * small, -0.75 * small, side)
        top = y + bowl
        k = 0.1 * small
        h = np.maximum(k - np.abs(side - top), 0) / k
        d = np.maximum(side + rough, top + rough * 0.4) + h * h * k * 0.25
        d = np.maximum(d, -y - height)
        for i, n in enumerate(corners[:count]):
            far = abs(n[0]) * hx + abs(n[2]) * hz
            d = np.maximum(d, q @ n - far * (1.02 - (0.5 if i == 0 else 0.2) * broken) + rough * 1.6)
        return d

    reach = math.hypot(math.hypot(hx, hz) * (1 + 2 * flare), height) + 0.5
    b = Block(joint, c - f[:, 1] * height * 0.5, reach, field, "cap", legend)
    b.frame, b.top, b.letter = f, c, letter * small * 2
    return b


def boulder(joint, centre, radius, seed):
    r = np.random.default_rng(seed)
    c = np.asarray(centre, float)
    planes = [(unit(r.standard_normal(3)), radius * r.uniform(0.78, 0.98)) for _ in range(14)]

    def field(p):
        d = np.linalg.norm(p - c, axis=-1) - radius
        for n, h in planes:
            d = np.maximum(d, (p - c) @ n - h)
        return d + weather(p, 0.7)

    return Block(joint, c, radius + 1, field, "ball")


def slab(joint, a, b, half, seed, up=(0, 1, 0), taper=0.0, cuts=5):
    """A rough box from a to b. `half` is half its height and half its depth."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    f = frame(up, b - a)
    c, length = (a + b) / 2, np.linalg.norm(b - a) / 2
    r = np.random.default_rng(seed)
    size = np.array([length, *half])
    planes = [(unit(np.sign(r.standard_normal(3)) * r.uniform(0.35, 1, 3)), r.uniform(0.72, 0.9)) for _ in range(cuts)]

    def field(p):
        q = (p - c) @ f
        thin = 1 - taper * (q[..., 0] / length * 0.5 + 0.5)
        s = np.stack([np.full_like(thin, length), half[0] * thin, half[1] * thin], -1)
        g = np.abs(q) - s + 0.3
        d = np.linalg.norm(np.maximum(g, 0), axis=-1) + np.minimum(g.max(-1), 0) - 0.3
        for n, h in planes:
            d = np.maximum(d, q @ n - h * (np.abs(n) @ size))
        return d + weather(p, 0.6)

    return Block(joint, c, np.linalg.norm(size) + 0.6, field, "slab")


def carve(block, other, room=GAP):
    """Makes room in `block` for `other`."""
    inner = block.field
    block.field = lambda p: np.maximum(inner(p), room - other.field(p))


# ------------------------------ head: a key on its edge, a slot, a cursor, and a jaw

NAPE = JOINT["Head"]
FACE = np.array([-0.5, NAPE[1] + 2.0, NAPE[2] + 5.3])
FRONT = unit([-0.07, -0.13, 1])
UP = unit([0.13, 1, 0.1])
head_f = frame(FRONT, np.cross(UP, FRONT))  # along = its left, up = front, across
SIDE, ACROSS = head_f[:, 0], head_f[:, 2]
TALL = -ACROSS if ACROSS[1] < 0 else ACROSS
helm = keycap("Head", FACE, FRONT, SIDE, (3.15, 3.9), 6.4, seed=4, broken=0.5, flare=0.11, dish=0.05)
SLOT = np.array([0.72, 2.75])


def slot(p, grow=0.0):
    q = p - FACE
    return np.maximum(np.maximum(np.abs(q @ SIDE + 0.1 + 0.05 * noise(p, 2)) - SLOT[0] - grow, np.abs(q @ TALL + 0.1) - SLOT[1] - grow), np.maximum(-(q @ FRONT) - 3.0, q @ FRONT - 3))


def split(p):
    """The crack that runs across the helm. Positive is the loose corner."""
    q = p - FACE
    return (q @ unit(SIDE * 0.95 + TALL * 0.75 - FRONT * 0.1)) - 2.35 + 0.22 * noise(p, 3) + 0.1 * noise(p, 1.2, 1)


whole = helm.field
helm.field = lambda p: np.maximum(np.maximum(whole(p), -slot(p)), split(p) + 0.13)
helm.kind = "head"
SHIFT = SIDE * 0.35 + TALL * 0.3 - FRONT * 0.25
corner = Block("Head", FACE + SIDE * 2.8 + TALL * 2.6 - FRONT * 2.5, 5.0, lambda p: np.maximum(whole(p - SHIFT), 0.13 - split(p - SHIFT)), "head")
EYE = FACE - FRONT * 1.25 - TALL * 0.1 - SIDE * 0.1


def cursor(p):
    q = p - EYE
    g = np.stack([np.abs(q @ SIDE) - 0.3, np.abs(q @ TALL) - 2.1, np.abs(q @ FRONT) - 0.22], -1)
    return g.max(-1)


eye = Block("Head", EYE, 2.6, cursor, "eye")
CHIN = FACE - TALL * 5.35 - FRONT * 1.1
jaw = slab("Head", CHIN - SIDE * 3.0, CHIN + SIDE * 3.0, (1.25, 2.6), 21, up=TALL, cuts=4)
jaw.kind = "jaw"
cheek = slab("Head", CHIN - SIDE * 3.4 + TALL * 1.0 - FRONT * 3.4, CHIN - SIDE * 3.2 + TALL * 1.2 - FRONT * 0.2, (1.5, 0.8), 25, up=TALL)
HEAD = [helm, corner, eye, jaw, cheek]

# ------------------------------ hands: keycap knuckles over rough finger bones

HANDS = []
for s, side in ((1, "l"), (-1, "r")):
    big = 1.0 if s > 0 else 1.12
    wrist = JOINT[f"hand_{side}"]
    base = [JOINT[f"{n}_01_{side}"] for n in ("index", "middle", "ring", "pinky")]
    mid = np.mean(base, 0)
    wide = np.linalg.norm(base[0] - base[3]) / 3
    for i, n in enumerate(("index", "middle", "ring", "pinky")):
        j = [JOINT[f"{n}_0{k}_{side}"] for k in (1, 2, 3)] + [JOINT[f"{n}_04_leaf_{side}"]]
        half = wide * (0.52 if i < 3 else 0.46)
        one = (j[0] + j[1]) / 2 + np.array([-s * 0.15, half * 1.25, 0])
        legend = {"l": ("Esc", "{", "0", ";"), "r": ("[", "1", "#", "/")}[side][i]
        HANDS.append(keycap(f"{n}_01_{side}", one, (0, 1, 0), (1, 0, 0), (np.linalg.norm(j[1] - j[0]) * 0.56, half * 0.84), half * 2.5, legend, seed=40 + i + s, broken=0.5 if i == 2 else 0.0, flare=0.09, letter=0.66))
        for k in (1, 2):
            HANDS.append(slab(f"{n}_0{k + 1}_{side}", j[k] - [s * 0.25, 0, 0], j[k + 1] + [s * 0.15, 0, 0], (half * (1.3 - 0.12 * k), half * 0.98), 60 + i * 3 + k + s, taper=0.12, cuts=4))
    palm = np.array([s * 1.0, 0, 0])
    for i, (lo, hi) in enumerate(((-0.5, 0.98), (1.06, 2.35), (2.43, 3.5))):
        z0, z1 = base[0][2] - wide * lo, base[0][2] - wide * hi
        a = np.array([wrist[0] - s * 0.4, mid[1], (z0 + z1) / 2])
        b = np.array([mid[0] - s * 0.35, mid[1], (z0 + z1) / 2])
        HANDS.append(slab(f"hand_{side}", a, b, (wide * (0.9 - 0.06 * i), abs(z1 - z0) / 2), 80 + i + s, cuts=5))
    t = [JOINT[f"thumb_0{k}_{side}"] for k in (1, 2, 3)] + [JOINT[f"thumb_04_leaf_{side}"]]
    for k in range(3):
        out = np.array([0, 0, 0.5])
        HANDS.append(slab(f"thumb_0{k + 1}_{side}", t[k] + out, t[k + 1] + out + (t[k + 1] - t[k]) * 0.1, (wide * 0.55, wide * 0.55), 90 + k + s, taper=0.15))

# ------------------------------ keycaps in the body


def skin_at(p, way):
    """The skin met when travelling from p along `way`."""
    p, way = np.asarray(p, float), unit(way)
    t = np.arange(0, 26, 0.1)
    line = p + t[:, None] * way
    d = body(line)
    hit = np.nonzero(d > 0)[0]
    return line[hit[0] if len(hit) else -1]


SHOULDER_L, SHOULDER_R = JOINT["upperarm_l"], JOINT["upperarm_r"]
CHEST = JOINT["spine_03"]
CAPS = []


def embed(joint, inside, way, along, half, height, proud, **kw):
    CAPS.append(keycap(joint, skin_at(inside, way) + unit(way) * proud, way, along, half, height, **kw))


# The great plate on its left shoulder, a second key wedged behind it, and what is left of the right one.
CAPS.append(keycap("clavicle_l", SHOULDER_L + np.array([0.6, 6.2, 0.8]), (0.42, 1, 0.22), (1, -0.4, 0.1), (6.1, 5.4), 4.6, "Esc", seed=3, broken=0.45))
CAPS.append(keycap("clavicle_l", SHOULDER_L + np.array([-4.2, 8.2, -5.2]), (-0.1, 0.75, -0.75), (1, 0.1, 0.1), 3.5, 4.0, "{", seed=7, broken=0.8))
CAPS.append(keycap("clavicle_r", SHOULDER_R + np.array([-0.6, 4.9, 0.9]), (-0.6, 1, 0.25), (1, 0.55, -0.15), (4.1, 3.7), 3.6, "#", seed=9, broken=0.95))
embed("spine_03", CHEST + [-5.4, 2.4, 0], (-0.18, 0.12, 1), (1, 0, 0.18), (3.5, 3.0), 3.4, 0.9, legend="0", seed=12, broken=0.3)
embed("spine_03", CHEST + [4.6, 0.6, 0], (0.2, 0.0, 1), (1, 0.12, -0.2), (2.3, 2.3), 2.8, 0.5, legend=";", seed=13, broken=0.7)
embed("spine_02", JOINT["spine_02"] + [-2.2, -0.6, 0], (-0.15, 0, 1), (1, -0.1, 0.15), (2.6, 1.7), 2.6, 0.4, legend="Tab", seed=14, broken=0.4)
for i, (j, y, h, mark) in enumerate((("spine_03", 5.8, 2.7, "1"), ("spine_03", 0.8, 2.4, "0"), ("spine_02", 0.6, 2.1, "1"), ("spine_01", 0.4, 1.8, "0"))):
    embed(j, JOINT[j] + [0.4 * (-1) ** i, y, -1], (0.05 * (-1) ** i, 0.18, -1), (1, 0, 0), h, 3.0, 1.5, legend=mark, seed=20 + i, broken=0.5 * (i % 2))
fore_l = (JOINT["lowerarm_l"] + JOINT["hand_l"]) / 2
fore_r = (JOINT["lowerarm_r"] + JOINT["hand_r"]) / 2
embed("lowerarm_l", fore_l + [-1.0, 0, 0], (0, 0.75, 0.65), (1, 0, 0), (2.9, 2.2), 2.5, 0.7, legend="Tab", seed=30, broken=0.3)
embed("lowerarm_r", fore_r + [0.8, 0, 0], (0, 1, 0.25), (1, 0, 0), (3.3, 2.6), 2.7, 0.9, legend="R", seed=31, broken=0.65)
embed("upperarm_l", (JOINT["upperarm_l"] + JOINT["lowerarm_l"]) / 2 + [1.0, 0, 0], (0, 0.3, 1), (1, 0, 0), 2.1, 2.2, 0.4, legend="]", seed=32, broken=0.6)

# ------------------------------ boulders that fill the joints when they bend

BALLS = [
    boulder("upperarm_l", SHOULDER_L, 5.0, 1), boulder("upperarm_r", SHOULDER_R, 4.4, 2),
    boulder("lowerarm_l", JOINT["lowerarm_l"], 3.0, 3), boulder("lowerarm_r", JOINT["lowerarm_r"], 3.0, 4),
    boulder("hand_l", JOINT["hand_l"], 3.6, 5), boulder("hand_r", JOINT["hand_r"], 4.0, 6),
    boulder("neck_01", JOINT["neck_01"] + [0, 1.2, 1.0], 3.6, 7),
]
# Shards that break the outline.
SPIKES = []
for i, (j, at, way, long, thick) in enumerate((
    ("clavicle_l", SHOULDER_L + [5.2, 4.6, -3.2], (0.55, 1, -0.35), 4.6, 2.3),
    ("clavicle_l", SHOULDER_L + [1.2, 5.6, -5.4], (0.12, 1, -0.55), 6.0, 2.6),
    ("lowerarm_r", JOINT["lowerarm_r"] + [-0.6, 0.6, -2.2], (0.75, 0.35, -0.9), 4.4, 1.9),
    ("lowerarm_l", JOINT["lowerarm_l"] + [0.4, 0.8, -1.9], (-0.8, 0.3, -0.8), 3.4, 1.5),
    ("spine_03", CHEST + [-7.5, 7.0, -4.0], (-0.35, 0.8, -0.8), 4.6, 2.2),
)):
    a = np.asarray(at)
    SPIKES.append(slab(j, a, a + unit(way) * long, (thick, thick * 0.75), 120 + i, up=(0.3, 0.2, 1), taper=0.3, cuts=7))

EXTRA = HEAD + CAPS + HANDS + SPIKES

# ------------------------------ the rest: warped, weighted cells


def segment(p):
    x, y = abs(p[0]), p[1]
    side = "l" if p[0] > 0 else "r"
    if y > JOINT["spine_02"][1] and x > JOINT["lowerarm_l"][0]: return f"lowerarm_{side}"
    if y > JOINT["spine_02"][1] and x > JOINT["upperarm_l"][0] - 0.8: return f"upperarm_{side}"
    if y > JOINT["neck_01"][1] - 0.5 and x < 4: return "neck_01"
    for j in ("spine_03", "spine_02", "spine_01"):
        if y > JOINT[j][1] - 1.0: return j
    return "pelvis" if y > -3.5 else f"thigh_{side}"


SPACING = {"neck_01": 3.0, "spine_03": 5.2, "spine_02": 4.6, "spine_01": 4.4, "pelvis": 6.0, "upperarm": 4.7, "lowerarm": 4.8, "thigh": 11.0}


def scatter():
    area = np.linalg.norm(np.cross(SKIN[FACES[:, 1]] - SKIN[FACES[:, 0]], SKIN[FACES[:, 2]] - SKIN[FACES[:, 0]]), axis=1)
    pick = FACES[rng.choice(len(FACES), 9000, p=area / area.sum())]
    p = (SKIN[pick] * rng.dirichlet((1, 1, 1), len(pick))[..., None]).sum(1)
    p = p[(np.abs(p[:, 0]) < WRIST - 0.6) & (p[:, 1] < NECK - 0.3) & (p[:, 1] > -15.5)]
    seeds = []
    for q in p:
        j = segment(q)
        r = SPACING[j.rsplit("_", 1)[0] if j[-2] == "_" and j[-1] in "lr" else j] * rng.choice([0.6, 0.85, 1.05, 1.35], p=[0.2, 0.3, 0.3, 0.2])
        if any(c.field(q[None])[0] < -0.4 for c in CAPS): continue
        if all(np.linalg.norm(q - s[0]) > 0.5 * (r + s[1]) + 0.35 * r for s in seeds): seeds.append((q, r, j))
    return seeds


SEEDS = scatter()
AT = np.array([s[0] for s in SEEDS])
RAD = np.array([s[1] for s in SEEDS])


def skin_normal(p):
    e = np.eye(3) * 0.8
    return unit([float(sample(BODY, (p + d)[None])[0] - sample(BODY, (p - d)[None])[0]) for d in e])


def cell(i):
    s, r, joint = SEEDS[i]
    out = skin_normal(s)
    far = np.linalg.norm(AT - s, axis=1)
    near = [k for k in np.argsort(far)[1:26]]
    rand = np.random.default_rng(1000 + i)
    cut = hewn(rand, s, out, r, 14, (0.24, 0.5))
    lift = rand.uniform(-0.3, 0.6)
    # The block straddles the joint plane unless it stops there, and would tear the arm when it bends.
    reach = min(r * 1.4 + 2, 12)

    def field(p):
        q = p + 0.32 * np.stack([noise(p, 4.0, k) for k in range(3)], -1)
        d = body(p) - lift
        d = cut(p, d) + weather(p)
        for k in near:
            gap = AT[k] - s
            dist = np.linalg.norm(gap)
            wall = (q - s) @ (gap / dist) - (dist * dist + 0.9 * (r * r - RAD[k] ** 2) * 0.5) / (2 * dist)
            d = np.maximum(d, wall + GAP)
        return d

    b = Block(joint, s - out * min(r * 0.5, 2.2), reach, field)
    for c in CAPS + SPIKES:
        if np.linalg.norm(c.centre - b.centre) < c.reach + reach: carve(b, c)
    return b


for b in CAPS:
    for o in SPIKES:
        if o.joint != b.joint: continue
        carve(o, b)
ROCKS = [cell(i) for i in range(len(SEEDS))]
BLOCKS = ROCKS + BALLS + EXTRA


# ---------------------------------------------------------------- meshing


def surface(field, lo, hi, step):
    """Naive surface nets over a box. Returns points, triangles, the sampled grid and its corner."""
    # A rough look first: the box is mostly empty.
    rough = [np.arange(lo[k], hi[k] + 0.9, 0.9) for k in range(3)]
    full = np.argwhere(field(np.stack(np.meshgrid(*rough, indexing="ij"), -1)) < 0.75)
    lo, hi = np.maximum(lo, lo + full.min(0) * 0.9 - 0.9), np.minimum(hi, lo + full.max(0) * 0.9 + 0.9)
    n = np.ceil((hi - lo) / step).astype(int) + 1
    ax = [lo[k] + np.arange(n[k]) * step for k in range(3)]
    p = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    g = field(p).astype(np.float32)
    # The box always closes the shape.
    for k in range(3):
        edge = [slice(None)] * 3
        for e in (0, -1):
            edge[k] = e
            g[tuple(edge)] = np.maximum(g[tuple(edge)], 0.01)
    inside = g < 0
    c = [inside[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d] for a in (0, 1) for b in (0, 1) for d in (0, 1)]
    count = sum(x.astype(np.int8) for x in c)
    live = (count > 0) & (count < 8)
    ids = np.full(live.shape, -1)
    ids[live] = np.arange(live.sum())
    at = np.argwhere(live)
    total, hits = np.zeros((len(at), 3)), np.zeros(len(at))
    for k in range(3):
        u, v = [m for m in range(3) if m != k]
        for a in (0, 1):
            for b in (0, 1):
                o = np.zeros(3, int)
                o[u], o[v] = a, b
                s = at + o
                e = s.copy()
                e[:, k] += 1
                ga, gb = g[tuple(s.T)], g[tuple(e.T)]
                cross = (ga < 0) != (gb < 0)
                t = np.where(cross, ga / np.where(cross, ga - gb, 1), 0)
                q = o.astype(float)[None].repeat(len(at), 0)
                q[:, k] = t
                total += q * cross[:, None]
                hits += cross
    pts = lo + (at + total / hits[:, None]) * step
    tris = []
    for k in range(3):
        u, v = (k + 1) % 3, (k + 2) % 3
        s = [slice(1, -1)] * 3
        s[k] = slice(0, n[k] - 1)
        a = inside[tuple(s)]
        s[k] = slice(1, n[k])
        b = inside[tuple(s)]
        e = np.argwhere(a != b)
        if not len(e): continue
        flip = a[tuple(e.T)]
        e = e + 1
        e[:, k] -= 1
        du, dv = np.zeros(3, int), np.zeros(3, int)
        du[u], dv[v] = 1, 1
        q = [ids[tuple((e - i * du - j * dv).T)] for i, j in ((1, 1), (0, 1), (0, 0), (1, 0))]
        quad = np.stack(q, -1)
        quad[~flip] = quad[~flip][:, ::-1]
        tris += [quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]]
    return pts, np.concatenate(tris), g, lo


def simplify(pts, tris, ratio):
    mesh = bpy.data.meshes.new("block")
    mesh.from_pydata(pts.tolist(), [], tris.tolist())
    obj = bpy.data.objects.new("block", mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("less", "DECIMATE")
    mod.ratio = ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh = obj.data
    mesh.calc_loop_triangles()
    out = np.array([v.co for v in mesh.vertices]), np.array([t.vertices for t in mesh.loop_triangles])
    bpy.data.objects.remove(obj)
    bpy.data.meshes.remove(mesh)
    return out


def facet(pts, tris, angle=32):
    """Splits the vertices along hard edges, as broken stone has. Returns points, normals and triangles."""
    a, b, c = pts[tris[:, 0]], pts[tris[:, 1]], pts[tris[:, 2]]
    face = np.cross(b - a, c - a)
    flat = unit(face + 1e-12)
    corner = tris.ravel()
    order = np.argsort(corner, kind="stable")
    count = np.bincount(corner, minlength=len(pts))
    first = np.concatenate([[0], np.cumsum(count)[:-1]])
    total = np.zeros((len(corner), 3))
    of = np.arange(len(corner)) // 3
    for k in range(count.max()):
        has = k < count[corner]
        other = of[order[np.minimum(first[corner] + k, len(corner) - 1)]]
        near = has & ((flat[of] * flat[other]).sum(1) > math.cos(math.radians(angle)))
        total += face[other] * near[:, None]
    normal = unit(total + 1e-12)
    key = np.concatenate([corner[:, None], np.round(normal * 24).astype(int)], 1)
    _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return pts[corner[one]], normal[one], back.reshape(-1, 3)


LEGENDS = ["Enter", "R", "P", "C", "[", "]", "/", ";", "Esc", "Tab", "{", "0", "1", "#"]
UNION = np.full(SHAPE, 9.0, np.float32)
HULL = BODY.copy()
grid = np.stack(np.meshgrid(*[LO[k] + np.arange(SHAPE[k]) * COARSE for k in range(3)], indexing="ij"), -1)
HULL = np.maximum(np.maximum(HULL, np.abs(grid[..., 0]) - WRIST), grid[..., 1] - NECK)


def stamp(target, block, shrink=0.0):
    lo = np.clip(np.floor((block.centre - block.reach - LO) / COARSE).astype(int), 0, SHAPE - 1)
    hi = np.clip(np.ceil((block.centre + block.reach - LO) / COARSE).astype(int) + 1, 1, SHAPE)
    s = tuple(slice(a, b) for a, b in zip(lo, hi))
    target[s] = np.minimum(target[s], block.field(grid[s]) + shrink)


def cut_out(i):
    """One block as points, triangles and its grid, or None when hardly anything is left of it."""
    b = BLOCKS[i]
    lo, hi = np.maximum(b.centre - b.reach, LO), b.centre + b.reach
    step = {"cap": 0.22, "head": 0.16, "jaw": 0.18, "eye": 0.14, "slab": 0.22}.get(b.kind, CELL)
    if b.kind == "cap" and b.reach < 3.2: step = 0.13
    try:
        pts, tris, g, lo = surface(b.field, lo, hi, step)
    except ValueError:
        return None
    if len(tris) < 260 and b.kind == "rock": return None
    # Only the largest piece of a cut block is kept.
    root = np.arange(len(pts))
    while True:
        low = root[tris].min(1)
        new = root.copy()
        np.minimum.at(new, tris.ravel(), np.repeat(low, 3))
        new = new[new]
        if (new == root).all(): break
        root = new
    keep = root == np.bincount(root).argmax()
    if keep.sum() < 100: return None
    tris = (np.cumsum(keep) - 1)[tris[keep[tris].all(1)]]
    return pts[keep], tris, g, lo, step


# Plain numpy, so the blocks can be cut on all cores.
with multiprocessing.get_context("fork").Pool(8) as pool:
    cuts = pool.map(cut_out, range(len(BLOCKS)), chunksize=1)
raw = [(b, *c) for b, c in zip(BLOCKS, cuts) if c]
print("CUT", len(raw), "of", len(BLOCKS), flush=True)
for b, *_ in raw:
    stamp(UNION, b)
    if b.kind in ("cap", "slab", "head", "jaw"): stamp(HULL, b, -0.05)

area = [np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1).sum() / 2 for _, p, t, *_ in raw]
want = np.array([a ** 0.8 * {"head": 4, "jaw": 3, "cap": 1.9, "eye": 0.5, "ball": 0.5, "slab": 1.4}.get(r[0].kind, 0.45 if "thigh" in r[0].joint or r[0].joint == "pelvis" else 1) for a, r in zip(area, raw)])
want = want / want.sum() * TRIANGLES

parts, table = [], []
joints = list(JOINT)
for n, ((b, pts, tris, g, lo, step), target) in enumerate(zip(raw, want)):
    pts, tris = simplify(pts, tris, min(1, target / len(tris)))
    pts, normal, tris = facet(pts, tris)
    open_ = np.mean([np.clip(sample(UNION, pts + normal * r) / r, 0, 1) for r in (0.8, 1.8, 4.0, 7.0)], 0)
    edge = 1 - np.clip(-sample(g, pts - normal * step * 3, step, lo) / (step * 3), 0, 1)
    deep = np.clip((-sample(HULL, pts) - 1.5) / 3.0, 0, 1)
    # Only what lies in a crack is hot. A face split off the outside has long cooled.
    deep = deep * smooth(0.42, 0.14, open_)
    if b.kind == "ball": deep = np.maximum(deep, 0.3 * smooth(0.6, 0.2, open_))
    if b.kind in ("eye", "head", "jaw"): deep = deep * 0
    if b.kind == "eye": deep = deep + 1
    uv = np.full((len(pts), 2), 3.5 / 4)
    if b.legend:
        k = LEGENDS.index(b.legend)
        q = (pts - b.top) @ b.frame
        sign = np.stack([q[:, 0], q[:, 2]], -1) / b.letter
        sign = np.clip(sign, -0.499, 0.499)
        uv = (np.array([k % 4, k // 4]) + 0.5 + sign) / 4
    color = np.stack([np.full(len(pts), n / 255), open_, edge, deep], -1)
    parts.append((pts, normal, uv, color, tris))
    c = pts.mean(0)
    table.append([joints.index(b.joint), *[round(float(v), 2) for v in c], round(float(np.linalg.norm(pts - c, axis=1).max()), 2), ["rock", "ball", "cap", "slab", "head", "jaw", "eye"].index(b.kind)])

assert len(parts) < 256
base = np.cumsum([0] + [len(p[0]) for p in parts])
pos, nor, uv, col = (np.concatenate([p[k] for p in parts]) for k in range(4))
idx = np.concatenate([p[4] + base[i] for i, p in enumerate(parts)])
extras = {
    "joints": [[n, joints.index(PARENT[n]) if PARENT[n] else -1, *[round(float(v), 3) for v in JOINT[n]]] for n in joints],
    "blocks": table,
    "eye": [round(float(v), 3) for v in EYE],
    "jaw": [round(float(v), 3) for v in CHIN],
}


def write_glb(path):
    chunks, views, accessors = [], [], []
    size = 0
    for data, kind, comp, target, norm in (
        (pos.astype("<f4"), "VEC3", 5126, 34962, False), (nor.astype("<f4"), "VEC3", 5126, 34962, False),
        (uv.astype("<f4"), "VEC2", 5126, 34962, False), (np.round(col * 255).astype("u1"), "VEC4", 5121, 34962, True),
        (idx.astype("<u4").ravel(), "SCALAR", 5125, 34963, False),
    ):
        blob = data.tobytes()
        views.append({"buffer": 0, "byteOffset": size, "byteLength": len(blob), "target": target})
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": len(data), "type": kind}
        if norm: a["normalized"] = True
        if kind == "VEC3": a["min"], a["max"] = data.min(0).tolist(), data.max(0).tolist()
        accessors.append(a)
        blob += b"\0" * (-len(blob) % 4)
        chunks.append(blob)
        size += len(blob)
    doc = {
        "asset": {"version": "2.0"}, "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [{"name": "null", "mesh": 0, "extras": extras}],
        "meshes": [{"name": "null", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2, "COLOR_0": 3}, "indices": 4}]}],
        "buffers": [{"byteLength": size}], "bufferViews": views, "accessors": accessors,
    }
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    data = b"".join(chunks)
    path.write_bytes(b"glTF" + struct.pack("<II", 2, 28 + len(text) + len(data)) + struct.pack("<I4s", len(text), b"JSON") + text + struct.pack("<I4s", len(data), b"BIN\0") + data)


write_glb(OUT / "null-raw.glb")
np.savez(OUT / "null.npz", pos=pos, nor=nor, uv=uv, col=col, idx=idx, extras=json.dumps(extras))
print("BLOCKS", len(parts), "triangles", len(idx), "vertices", len(pos), "size", pos.min(0), pos.max(0))
