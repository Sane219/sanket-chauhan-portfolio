"""Renders Null in a few poses from clips.json, to judge the outline before it reaches the site.

    Blender -b --factory-startup --python art/null/sheet.py -- <picture folder> [pose ...]
"""
import base64
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).parent
out, *poses = sys.argv[sys.argv.index("--") + 1 :]
data = np.load(HERE / "out/null.npz")
extras = json.loads(str(data["extras"]))
clips = json.loads((HERE.parents[1] / "src/scene/motion/clips.json").read_text())
turns = np.frombuffer(base64.b64decode(clips["turns"]), "<i2").reshape(len(clips["poses"]), clips["frames"], len(clips["joints"]), 4) / 32767


def matrix(q):
    x, y, z, w = q / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def pose(name):
    pos, block = data["pos"], np.round(data["col"][:, 0] * 255).astype(int)
    if name == "rest": return pos
    joints = extras["joints"]
    world = {}
    for i, (n, parent, *at) in enumerate(joints):
        q = turns[clips["poses"].index(name), -1, clips["joints"].index(n)] if n in clips["joints"] else np.array([0, 0, 0, 1])
        if n[:-5] in ("index", "middle", "ring", "pinky"):
            a = (-1 if n.endswith("l") else 1) * (1.35 if "_01" in n else 1.5 if "_02" in n else 0.9) / 2
            q = np.array([0, 0, math.sin(a), math.cos(a)])
        r = matrix(q)
        at = np.array(at)
        if parent < 0: world[i] = (r, at)
        else:
            pr, pt = world[parent]
            world[i] = (pr @ r, pt + pr @ (at - np.array(joints[parent][2:])))
    result = np.empty_like(pos)
    for b, (j, *_) in enumerate(extras["blocks"]):
        m = block == b
        r, t = world[j]
        result[m] = (pos[m] - np.array(joints[j][2:])) @ r.T + t
    return result


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
stone = bpy.data.materials.new("stone")
stone.use_nodes = True
t = stone.node_tree
bsdf = t.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.9
attr = t.nodes.new("ShaderNodeVertexColor")
attr.layer_name = "look"
t.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
glow = t.nodes.new("ShaderNodeVertexColor")
glow.layer_name = "glow"
t.links.new(glow.outputs["Color"], bsdf.inputs["Emission Color"])
bsdf.inputs["Emission Strength"].default_value = 3

sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy, sun.data.color = 4, (1, 0.86, 0.7)
sun.rotation_euler = (math.radians(55), 0, math.radians(60))
scene.collection.objects.link(sun)
scene.world = bpy.data.worlds.new("sky")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.47, 0.65, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.type = "ORTHO"
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x, scene.render.resolution_y = 1000, 800
scene.view_settings.view_transform = "AgX"

for name in poses or ["rest", "loom", "slam", "guard"]:
    p = pose(name)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], -1).tolist(), [], data["idx"].tolist())
    mesh.shade_smooth()
    c = data["col"]
    heat = np.clip(c[:, 3], 0, 1)[:, None] ** 1.5
    shade = 0.42 * (0.25 + 0.75 * c[:, 1:2]) * (1 + 0.5 * c[:, 2:3])
    for layer, rgb in (("look", shade * np.array([1, 0.94, 0.86])), ("glow", heat * np.array([1, 0.25, 0.03]))):
        a = mesh.color_attributes.new(layer, "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.concatenate([rgb, np.ones((len(rgb), 1))], 1).ravel())
    obj = bpy.data.objects.new(name, mesh)
    mesh.materials.append(stone)
    scene.collection.objects.link(obj)
    cam.data.ortho_scale = 95 if name == "rest" else 72
    for tag, angle in (("front", 0), ("side", 50), ("back", 205)):
        look = Vector((0, 0, 8))
        a = math.radians(angle)
        cam.location = look + Vector((math.sin(a) * 150, -math.cos(a) * 150, 4))
        cam.data.clip_end = 400
        cam.rotation_euler = (look - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = f"{out}/{name}-{tag}.png"
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(obj)
