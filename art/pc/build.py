"""Builds the machine's model file and the baked floor shade of both boards into art/pc/out/.

    python3 art/pc/layout.py
    Blender -b --factory-startup --python art/pc/build.py -- [parts] [floors]
"""
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import bpy
import kit
import layout
import parts
import parts_board
import parts_die
import parts_start

RAW = HERE / "out"
RAW.mkdir(exist_ok=True)
want = set(sys.argv) & {"parts", "floors"} or {"parts", "floors"}

kit.reset()
kit.use_gpu(32)
made = {}
for module in (parts, parts_board, parts_die, parts_start):
    for make in module.PARTS:
        made[make.__name__] = make()
total = sum(len(p.vertices) - 2 for o in made.values() for p in o.data.polygons)
print("BUILT", len(made), "parts,", total, "triangles")

# Parts that hang in the air, so no floor may darken them.
AIRBORNE = {"toroid", "fan_rotor", "fan_frame", "cooler_fins", "cooler_pipes", "cpu_lid", "coil_strap", "coil_terminals", "fan_guard", "fuse", "braid", "work_lamp", "net_plug"}
# Parts too far above the board to shade it.
HIGH = {"cooler_fins", "cooler_pipes", "memory", "fan_frame", "fan_rotor"}


def shade_parts():
    for name, obj in made.items():
        reach = min(max(max(obj.dimensions) * 0.22, 0.12), 1.4)
        kit.bake_shade(obj, ground=name not in AIRBORNE and not name.startswith("glyph"), distance=reach)
        print("SHADED", name)
    kit.export(made.values(), str(RAW / "machine-raw.glb"))


def shade_floor(zone, cx, cy, w, h):
    for o in bpy.data.objects:
        o.hide_render = True
    copies = []
    for part, x, y, z, turn, where in layout.places:
        if where != zone or part in HIGH:
            continue
        c = bpy.data.objects.new(part, made[part].data)
        c.location = (x, y, z)
        c.rotation_euler = (0, math.pi / 2 if part == "toroid" else 0, math.radians(turn))
        bpy.context.collection.objects.link(c)
        copies.append(c)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(cx, cy, 0))
    floor = bpy.context.active_object
    floor.scale = (w, h, 1)
    image = bpy.data.images.new(zone, 1536, int(1536 * h / w))
    paint = bpy.data.materials.new("floor-" + zone)
    paint.use_nodes = True
    node = paint.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    paint.node_tree.nodes.active = node
    floor.data.materials.append(paint)
    scene = bpy.context.scene
    scene.world = scene.world or bpy.data.worlds.new("world")
    scene.world.light_settings.distance = 1.6
    bpy.ops.object.select_all(action="DESELECT")
    floor.select_set(True)
    bpy.context.view_layer.objects.active = floor
    bpy.ops.object.bake(type="AO")
    image.filepath_raw, image.file_format = str(RAW / f"floor-{zone}.png"), "PNG"
    image.save()
    for c in (*copies, floor):
        bpy.data.objects.remove(c)
    print("FLOOR", zone)


def write_inside():
    """The chip's floor plan, and a stretch of the transistors under it."""
    # Along the corridor in the order the site lists the projects: bricks, market bars, graph, pages.
    swap = {"block_market": "block_pages", "block_pages": "block_market"}
    die = [[swap.get(part, part), x, y, z, turn] for part, (x, y, z), turn in parts_die.layout()]
    row = []
    for bed in (-12, 0, 12):
        row.append(["fin_bed", bed, 0, 0, 0])
        row.append(["wire_layer", bed, 0, 5.1, 0])
        row += [["gate", bed + x, y, 0, 0] for x in (-5.25, -2.25, 0.75, 3.75) for y in (-3, 3)]
        for x in (-3.75, -0.75, 2.25, 5.25):
            row += [["epi", bed + x, (fin - 3.5) * parts_die.FIN_PITCH, 0, 0] for fin in range(8)]
            # The wires' lowest posts come down on these fins.
            row += [["contact", bed + x, (fin - 3.5) * parts_die.FIN_PITCH, 2.7, 0] for fin in (0, 2, 3, 5, 6)]
    # What the project blocks are made of, so the site can take them apart and find its way through them.
    loose = {
        "pieces": kit.PIECES,
        "bricks": [[round((c + w / 2 - 4) * 0.57, 3), round((r + d / 2 - 4) * 0.57, 3), level] for c, r, w, d, level, _ in parts_die.BRICKS],
        "nodes": len(parts_die.NODES),
        "edges": [[a, b] if parts_die.NODES[a][2] <= parts_die.NODES[b][2] else [b, a] for a, b in parts_die.EDGES],
        "ways": [[*[round(v, 3) for point in path for v in point], round(z, 3)] for path, z in (parts_die.edge_path(a, b) for a, b in parts_die.EDGES)],
        "leaves": [[round(v, 4) for v in parts_die.leaf_lean(k)] for k in range(parts_die.LEAVES)],
    }
    path = HERE.parents[1] / "src/night/die.json"
    path.write_text(json.dumps({"die": die, "gate": row, **loose}, separators=(",", ":")) + "\n")


write_inside()
if "parts" in want:
    shade_parts()
if "floors" in want:
    kit.use_gpu(96)
    shade_floor("board", 0, 0, layout.W, layout.H)
    shade_floor("supply", layout.PSU[0] - 0.5, layout.PSU[1], 21, 16)
