"""Bakes key moments of community clips into src/scene/motion/clips.json.

node art/motion/unpack.mjs <folder>/m2m <folder>/m2m-plain
<python with numpy, such as Blender's own> -I art/motion/bake.py <folder with ual1/, ual2/ and m2m-plain/>

Sources are listed in public/textures/CREDITS.md. Each pose is a short run of frames that ends on the key moment, as
bone turns for a rig whose bones start axis aligned (src/scene/hero/rig.ts). Travel is dropped: saga.ts owns it.
"""
import base64, json, struct, sys
from pathlib import Path
import numpy as np

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "src/scene/motion/clips.json"
FRAMES = 8
# In the air there is no ground to measure his hips from.
AIR = {"glide", "vault", "leap", "fly", "wind", "punch", "flip", "caught", "tumble", "haul"}
LEGS = ("thigh", "calf", "foot", "ball")
UAL = {
    n: next((SRC / f"ual{n}/x").glob(f"**/Unreal-Godot/UAL{n}_Standard.glb")) for n in (1, 2)
}


def m2m(name): return (SRC / f"m2m-plain/{name}.glb", None)
def ual(n, clip): return (UAL[n], clip)


# pose: (source, first second, key second, options)
POSES = {
    "brace": (m2m("defend"), 0, 0.25, {}),
    "leap": (ual(1, "Jump_Start"), 0, 0.3, {}),
    "land": (m2m("land-three-point"), 0.5, 0.9, {}),
    "fly": (m2m("flying-forward-super"), 0, 0.3, {"upright": True}),
    "wind": (ual(2, "Melee_Hook"), 0, 0.13, {}),
    "punch": (ual(1, "Punch_Cross"), 0.1, 0.29, {}),
    "flip": (m2m("backflip"), 0.2, 0.71, {"upright": True}),
    "caught": (m2m("freefall"), 0, 0.62, {"upright": True}),
    "tumble": (ual(2, "Hit_Knockback"), 0, 0.23, {}),
    "haul": (m2m("rope-pull"), 0.2, 0.62, {"legs": (m2m("levitate-idle"), 0, 0.55)}),
    "jab": (ual(1, "Punch_Jab"), 0.05, 0.25, {}),
    "hook": (ual(2, "Melee_Hook"), 0.1, 0.32, {}),
    "block": (m2m("sword-block"), 0, 0.4, {}),
    "glide": (m2m("glide"), 0, 0.4, {"upright": True}),
    "vault": (ual(2, "NinjaJump_Start"), 0.1, 0.6, {}),
    "throw": (ual(2, "OverhandThrow"), 0.2, 0.7, {}),
    "blast": (ual(1, "Spell_Simple_Shoot"), 0, 0.2, {}),
    "burst": (m2m("power-burst"), 0.3, 1.2, {}),
    "loom": (m2m("walk-large"), 0.6, 0.81, {}),
    "reach": (m2m("two-hand-blast"), 0, 0.18, {}),
    "slam": (m2m("two-handed-overhead-slam"), 0.3, 0.92, {}),
    "watch": (m2m("zombie-yell"), 0, 0.3, {}),
    "guard": (m2m("defend"), 0, 0.25, {}),
    "reel": (m2m("idle-shield-break"), 0, 0.25, {}),
    "grasp": (m2m("bow-pull"), 0, 0.5, {}),
    "yank": (m2m("throw-ball"), 0.3, 0.79, {}),
    "gloat": (m2m("angry"), 0, 0.32, {}),
    "bound": (m2m("shiver"), 0, 0.1, {}),
    "break": (m2m("death-a"), 1, 2.62, {}),
    "sunk": (m2m("tired-kneeling"), 0, 0.3, {}),
    "swat": (ual(2, "Sword_Regular_A"), 0, 0.25, {}),
    "pound": (m2m("attack-ground-pound"), 0.4, 1.4, {}),
    "roar": (m2m("zombie-yell"), 0.3, 1.6, {}),
    "stagger": (m2m("dizzy"), 0.2, 1, {}),
    "scratch": (ual(2, "Zombie_Scratch"), 0.2, 0.9, {}),
    "crouch": (m2m("zombie-idle"), 0, 1.2, {}),
}


def mul(a, b):
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return np.array([aw*bx+ax*bw+ay*bz-az*by, aw*by-ax*bz+ay*bw+az*bx, aw*bz+ax*by-ay*bx+az*bw, aw*bw-ax*bx-ay*by-az*bz])
def inv(q): return np.array([-q[0], -q[1], -q[2], q[3]])
def turn(q, v): return mul(mul(q, np.array([*v, 0.0])), inv(q))[:3]


class Clip:
    def __init__(self, path, name):
        raw = Path(path).read_bytes()
        size = struct.unpack_from("<I", raw, 12)[0]
        self.doc = json.loads(raw[20:20 + size]); self.bin = raw[28 + size:]
        self.nodes = self.doc["nodes"]
        self.parent = {c: i for i, n in enumerate(self.nodes) for c in n.get("children", [])}
        anims = self.doc["animations"]
        anim = anims[0] if name is None else next(a for a in anims if a["name"].split("|")[-1] == name)
        self.tracks = {}
        for ch in anim["channels"]:
            s = anim["samplers"][ch["sampler"]]
            if ch["target"]["path"] in ("rotation", "translation"):
                self.tracks[ch["target"]["node"], ch["target"]["path"]] = (self.read(s["input"]), self.read(s["output"]), s.get("interpolation"))
        # Rest is the bind pose of the skin, not whatever pose the nodes were saved in.
        skin = self.doc["skins"][0]
        binds = self.read(skin["inverseBindMatrices"]).reshape(-1, 4, 4)
        self.rest = {j: np.linalg.inv(m.T.astype(float)) for j, m in zip(skin["joints"], binds)}

    def read(self, i):
        a = self.doc["accessors"][i]; v = self.doc["bufferViews"][a["bufferView"]]
        kind = {5126: "<f4", 5122: "<i2", 5120: "i1", 5121: "u1", 5123: "<u2"}[a["componentType"]]
        width = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16}[a["type"]]
        assert "sparse" not in a
        item = np.dtype((np.void, width * np.dtype(kind).itemsize))
        data = np.ndarray(a["count"], item, self.bin, v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or item.itemsize)
        data = np.frombuffer(data.tobytes(), kind).reshape(-1, width)
        return data / np.iinfo(kind).max if a.get("normalized") else data

    def local(self, i, path, t):
        still = self.nodes[i].get(path, [0, 0, 0, 1] if path == "rotation" else [0, 0, 0])
        if (i, path) not in self.tracks: return np.array(still, float)
        times, values, how = self.tracks[i, path]
        times = times[:, 0]
        if how == "CUBICSPLINE": values = values[1::3]
        k = int(np.clip(np.searchsorted(times, t) - 1, 0, max(len(times) - 2, 0)))
        if len(times) == 1: return values[0].astype(float)
        f = np.clip((t - times[k]) / (times[k + 1] - times[k]), 0, 1)
        a, b = values[k].astype(float), values[k + 1].astype(float)
        if path == "rotation" and a @ b < 0: b = -b
        v = a + (b - a) * f
        return v / np.linalg.norm(v) if path == "rotation" else v

    def world(self, i, t):
        q = self.local(i, "rotation", t); p = self.local(i, "translation", t)
        while i in self.parent:
            i = self.parent[i]
            s = np.array(self.nodes[i].get("scale", [1, 1, 1]), float)
            r = self.local(i, "rotation", t)
            p = turn(r, p * s) + self.local(i, "translation", t); q = mul(r, q)
        return q, p

    def moment(self, t):
        """Turn of every joint away from rest in model space, and how high the hips are, 1 at rest."""
        out = {}; hips = 1.0
        for j, rest in self.rest.items():
            name = self.nodes[j]["name"].split(":")[-1]
            name = "Head" if name == "head" else name
            q, p = self.world(j, t)
            out[name] = mul(q, inv(quat(rest[:3, :3])))
            if name == "pelvis": hips = p[1] / rest[1, 3]
        return out, hips


def quat(m):
    m = m / np.linalg.norm(m, axis=0)
    w, v = np.linalg.eigh(np.array([
        [m[0,0]-m[1,1]-m[2,2], 0, 0, 0], [m[1,0]+m[0,1], m[1,1]-m[0,0]-m[2,2], 0, 0],
        [m[2,0]+m[0,2], m[2,1]+m[1,2], m[2,2]-m[0,0]-m[1,1], 0],
        [m[2,1]-m[1,2], m[0,2]-m[2,0], m[1,0]-m[0,1], m[0,0]+m[1,1]+m[2,2]]]) / 3, UPLO="L")
    return v[:, 3]


hero = json.loads((lambda b: b[20:20 + struct.unpack_from("<I", b, 12)[0]])((OUT.parents[3] / "public/models/hero.glb").read_bytes()))
ids = hero["skins"][0]["joints"]
up = {c: i for i, n in enumerate(hero["nodes"]) for c in n.get("children", [])}
name_of = lambda i: hero["nodes"][i]["name"]
JOINTS = [name_of(i) for i in ids if name_of(i) != "root" and "leaf" not in name_of(i)]
PARENT = {name_of(i): name_of(up[i]) for i in ids if i in up}
clips = {}
def load(src):
    if src not in clips: clips[src] = Clip(*src)
    return clips[src]


data, hips = [], {}
for pose, (src, start, key, opt) in POSES.items():
    hips[pose] = []
    clip = load(src)
    for f in range(FRAMES):
        t = f / (FRAMES - 1)
        now, high = clip.moment(start + (key - start) * t)
        legs = None
        if "legs" in opt:
            lsrc, l0, l1 = opt["legs"]
            legs = load(lsrc).moment(l0 + (l1 - l0) * t)[0]
        hips[pose].append(1 if pose in AIR else round(float(high), 3))
        fix = None
        if opt.get("upright"):
            # Stand him up: saga.ts lays him down again, in the direction he flies.
            spine = turn(now["spine_03"], [0, 1, 0]); a = np.arctan2(spine[2], spine[1])
            fix = np.array([np.sin(-a / 2), 0, 0, np.cos(-a / 2)])
        for j in JOINTS:
            use = legs if legs and j.startswith(LEGS) else now
            d = use.get(j, np.array([0, 0, 0, 1.0])); p = use.get(PARENT.get(j), np.array([0, 0, 0, 1.0]))
            if PARENT.get(j) == "root":
                q = mul(fix, d) if fix is not None else d
            else: q = mul(inv(p), d)
            data.append(q / np.linalg.norm(q) * np.sign(q[3] or 1))
packed = np.round(np.array(data) * 32767).astype("<i2").tobytes()
OUT.write_text(json.dumps({"frames": FRAMES, "joints": JOINTS, "poses": list(POSES), "hips": hips, "turns": base64.b64encode(packed).decode()}))
print(len(JOINTS), "joints", len(POSES), "poses", OUT.stat().st_size // 1024, "KB", {p: h[-1] for p, h in hips.items()})
