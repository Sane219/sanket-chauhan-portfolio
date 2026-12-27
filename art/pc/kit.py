"""Modelling helpers for the computer. Units are centimetres, Z is up.

A part is one object whose material slots use the shared names in MATERIALS. The site swaps those names for its own
materials, so nothing about light or colour is exported except a baked occlusion value per vertex.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

# name: (preview colour, metalness, roughness)
MATERIALS = {
    "steel": ((0.62, 0.63, 0.65), 1.0, 0.32),
    "alu": ((0.34, 0.35, 0.37), 1.0, 0.42),
    "dark": ((0.035, 0.037, 0.042), 0.9, 0.42),
    "copper": ((0.83, 0.37, 0.17), 1.0, 0.24),
    "gold": ((0.95, 0.66, 0.26), 1.0, 0.25),
    "tin": ((0.75, 0.76, 0.77), 1.0, 0.3),
    "plastic": ((0.022, 0.023, 0.026), 0.0, 0.46),
    "epoxy": ((0.03, 0.031, 0.034), 0.0, 0.62),
    "ferrite": ((0.055, 0.056, 0.06), 0.1, 0.78),
    "ceramic": ((0.42, 0.31, 0.21), 0.0, 0.5),
    "tape": ((0.78, 0.5, 0.06), 0.0, 0.34),
    "pcb": ((0.012, 0.02, 0.022), 0.0, 0.36),
    "mark": ((0.75, 0.77, 0.78), 0.0, 0.6),
    "enamel": ((0.8, 0.77, 0.7), 0.0, 0.4),
    "glass": ((0.8, 0.85, 0.88), 0.0, 0.05),
    "glow": ((1.0, 0.42, 0.1), 0.0, 0.5),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, (color, metal, rough) in MATERIALS.items():
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        shader = m.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*color, 1)
        shader.inputs["Metallic"].default_value = metal
        shader.inputs["Roughness"].default_value = rough
        if name == "glow":
            shader.inputs["Emission Color"].default_value = (*color, 1)
            shader.inputs["Emission Strength"].default_value = 6


def use_gpu(samples):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples


# The first number of every group of loose pieces. The site reads the same table from die.json.
PIECES = {"brick": 1, "bar": 14, "volume": 22, "node": 30, "edge": 42, "leaf": 60, "cable": 71, "pair": 72, "led": 76, "count": 78}
# A piece number is stored in the green channel of the shade, in steps wide enough to survive eight bits.
PIECE_STEP = 3 / 255


class Part:
    """Collects shapes, each with a material, and welds them into one object.

    `piece` numbers whatever is added next, so the site can move or light it. 0 never moves. PIECES lists the numbers.
    """

    def __init__(self, name):
        self.name = name
        self.shapes = []
        self.piece = 0

    def _add(self, bm, material, bevel=0.0, segments=2, limit=30):
        mesh = bpy.data.meshes.new(self.name)
        bm.normal_update()
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(bpy.data.materials[material])
        bpy.context.view_layer.objects.active = obj
        if bevel:
            mod = obj.modifiers.new("bevel", "BEVEL")
            mod.width, mod.segments, mod.limit_method = bevel, segments, "ANGLE"
            mod.angle_limit = math.radians(limit)
            mod.harden_normals = False
            bpy.ops.object.modifier_apply(modifier=mod.name)
        mesh.attributes.new("piece", "FLOAT", "POINT").data.foreach_set("value", [float(self.piece)] * len(mesh.vertices))
        self.shapes.append(obj)
        return obj

    def box(self, material, size, at=(0, 0, 0), bevel=0.02, segments=2, turn=None, taper=None):
        """`at` is the centre of the bottom face. `taper` scales the top face."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            top = v.co.z > 0
            k = taper if taper and top else 1
            v.co = Vector((v.co.x * size[0] * k, v.co.y * size[1] * k, (v.co.z + 0.5) * size[2]))
        if turn:
            bm.transform(turn.to_4x4())
        bm.transform(Matrix.Translation(at))
        return self._add(bm, material, bevel, segments)

    def lathe(self, material, profile, at=(0, 0, 0), sides=40, turn=None, bevel=0.0):
        """Spins (radius, height) points round Z."""
        bm = bmesh.new()
        rings = []
        for r, z in profile:
            if r < 1e-5:
                rings.append([bm.verts.new((0, 0, z))])
            else:
                rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in (2 * math.pi * i / sides for i in range(sides))])
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                if len(a) == 1 and len(b) > 1:
                    bm.faces.new((a[0], b[i], b[j]))
                elif len(b) == 1 and len(a) > 1:
                    bm.faces.new((a[i], a[j], b[0]))
                elif len(a) > 1:
                    bm.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if turn:
            bm.transform(turn.to_4x4())
        bm.transform(Matrix.Translation(at))
        return self._add(bm, material, bevel)

    def tube(self, material, points, radius, sides=10, closed=False, squash=1.0):
        """Sweeps a round wire along points without twisting it."""
        pts = [Vector(p) for p in points]
        n = len(pts)
        bm = bmesh.new()
        rings, up = [], None
        for i, p in enumerate(pts):
            ahead = pts[(i + 1) % n] if closed or i < n - 1 else p
            behind = pts[i - 1] if closed or i > 0 else p
            along = (ahead - behind).normalized()
            if up is None:
                up = along.orthogonal().normalized()
            up = (up - along * up.dot(along)).normalized()
            side = along.cross(up)
            rings.append([bm.verts.new(p + (up * math.cos(a) * squash + side * math.sin(a)) * radius) for a in (2 * math.pi * k / sides for k in range(sides))])
        pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
        for a, b in pairs:
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        if not closed:
            bm.faces.new(rings[0][::-1])
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return self._add(bm, material)

    def extrude(self, material, outline, height, at=(0, 0, 0), turn=None, bevel=0.02, segments=2):
        """Pushes a flat outline up by `height`."""
        bm = bmesh.new()
        face = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
        out = bmesh.ops.extrude_face_region(bm, geom=[face])
        for v in (g for g in out["geom"] if isinstance(g, bmesh.types.BMVert)):
            v.co.z += height
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if turn:
            bm.transform(turn.to_4x4())
        bm.transform(Matrix.Translation(at))
        return self._add(bm, material, bevel, segments)

    def weld(self, smooth=35):
        bpy.ops.object.select_all(action="DESELECT")
        for o in self.shapes:
            o.select_set(True)
        obj = self.shapes[0]
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()
        obj.name = obj.data.name = self.name
        bpy.ops.object.shade_smooth()
        obj.data.set_sharp_from_angle(angle=math.radians(smooth))
        mod = obj.modifiers.new("normals", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        return obj


def bake_shade(obj, ground=True, distance=1.2):
    """Writes soft occlusion into the vertex colours. A floor stands in for the board."""
    for other in bpy.data.objects:
        other.hide_render = other is not obj
    floor = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.002))
        floor = bpy.context.active_object
    mesh = obj.data
    for a in list(mesh.color_attributes):
        mesh.color_attributes.remove(a)
    mesh.color_attributes.new("shade", "BYTE_COLOR", "POINT")
    mesh.color_attributes.active_color_index = mesh.color_attributes.render_color_index = 0
    world = bpy.context.scene.world or bpy.data.worlds.new("world")
    bpy.context.scene.world = world
    world.light_settings.distance = distance
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if floor:
        bpy.data.objects.remove(floor)
    # Red is shade, green is the piece.
    shade = mesh.color_attributes["shade"]
    colors = [0.0] * (len(shade.data) * 4)
    shade.data.foreach_get("color", colors)
    pieces = [0.0] * len(shade.data)
    mesh.attributes["piece"].data.foreach_get("value", pieces)
    colors[1::4] = [n * PIECE_STEP for n in pieces]
    colors[2::4] = [0.0] * len(pieces)
    shade.data.foreach_set("color", colors)


def export(objects, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.hide_render = False
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_texcoords=False, export_animations=False,
    )
