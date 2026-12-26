"""Renders one studio picture of every part, to judge the modelling before any of it reaches the site.

    Blender -b --factory-startup --python art/pc/sheet.py -- out.png module [part ...]
"""
import importlib
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
import kit

out, module, *names = sys.argv[sys.argv.index("--") + 1 :]
parts = importlib.import_module(module)
kit.reset()
kit.use_gpu(48)
x = 0
row = []
for make in parts.PARTS:
    if names and make.__name__ not in names:
        continue
    obj = make()
    size = obj.dimensions
    k = 3 / max(size)
    obj.scale = (k, k, k)
    obj.rotation_euler = (0, 0, math.radians(-28))
    obj.location = ((len(row) % 4) * 3.6, -(len(row) // 4) * 4.2, 0)
    bpy.context.view_layer.update()
    obj.location.z -= min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
    row.append(obj)
    print("TRIS", obj.name, sum(len(p.vertices) - 2 for p in obj.data.polygons))
bpy.ops.mesh.primitive_plane_add(size=200)
floor = bpy.context.active_object
floor.data.materials.append(bpy.data.materials["pcb"])


def light(at, size, power, color):
    bpy.ops.object.light_add(type="AREA", location=at)
    l = bpy.context.active_object
    l.data.size, l.data.energy, l.data.color = size, power, color
    l.rotation_euler = (kit.Vector((5, -4, 0)) - l.location).to_track_quat("-Z", "Y").to_euler()


light((-6, -14, 11), 6, 1500, (1, 0.72, 0.45))
light((16, 8, 9), 9, 1700, (0.6, 0.8, 1))
light((5, -2, 16), 5, 700, (1, 1, 1))
bpy.ops.object.camera_add(location=(5.4, -20, 14))
cam = bpy.context.active_object
cam.rotation_euler = (kit.Vector((5.4, -4, 0.6)) - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.data.lens = 48
scene = bpy.context.scene
scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = 1600, 1100
scene.view_settings.view_transform = "AgX"
scene.cycles.use_denoising = True
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
