import bpy
import math
import os
from mathutils import Vector

# Family Character Studio — free Blender asset pipeline.
# Run: blender --background --python tools/blender/build_stylized_character.py
# Output: public/assets/characters/stylized-child/

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "assets", "characters", "stylized-child"))
SKIN = (0.72, 0.40, 0.25, 1.0)
HAIR = (0.12, 0.065, 0.045, 1.0)
TOP = (0.78, 0.19, 0.38, 1.0)
BOTTOM = (0.12, 0.20, 0.36, 1.0)
SHOE = (0.92, 0.89, 0.84, 1.0)


def material(name, color, roughness=0.48):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Coat Weight"].default_value = 0.22
    bsdf.inputs["Coat Roughness"].default_value = 0.35
    return mat


def metaball_mesh(name, blobs, mat, resolution=0.075):
    data = bpy.data.metaballs.new(name + "Field")
    data.resolution = resolution
    data.render_resolution = resolution
    data.threshold = 0.62
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    for location, radius, stiffness in blobs:
        element = data.elements.new()
        element.co = location
        element.radius = radius
        element.stiffness = stiffness
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    mesh = bpy.context.object
    mesh.name = name
    mesh.data.materials.append(mat)
    for polygon in mesh.data.polygons:
        polygon.use_smooth = True
    mesh.select_set(False)
    return mesh


def uv_mesh(name, location, scale, mat, segments=32, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.select_set(False)
    return obj


def export_glb(objects, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_materials="EXPORT",
    )
    bpy.ops.object.select_all(action="DESELECT")


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.metaballs, bpy.data.curves, bpy.data.materials):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)


def build_base(skin):
    # Rounded child proportions; smooth, connected silhouettes rather than hard-edged primitives.
    blobs = [
        ((0, 1.34, 0), 0.60, 2.0),       # torso
        ((0, 1.82, 0), 0.24, 2.0),       # neck
        ((0, 2.38, 0), 0.83, 2.0),       # oversized head
        ((-0.48, 2.35, 0), 0.19, 2.0),   # ears
        ((0.48, 2.35, 0), 0.19, 2.0),
        ((-0.43, 1.55, 0), 0.19, 2.0),   # upper arms
        ((0.43, 1.55, 0), 0.19, 2.0),
        ((-0.48, 1.10, 0.02), 0.15, 2.0),
        ((0.48, 1.10, 0.02), 0.15, 2.0),
        ((-0.20, 0.76, 0), 0.23, 2.0),   # legs
        ((0.20, 0.76, 0), 0.23, 2.0),
        ((-0.20, 0.34, 0.08), 0.18, 2.0),
        ((0.20, 0.34, 0.08), 0.18, 2.0),
    ]
    body = metaball_mesh("BaseBody", blobs, skin, 0.045)
    eyes = []
    eye_white = material("EyeWhite", (1.0, 0.97, 0.93, 1.0))
    iris = material("Iris", (0.16, 0.09, 0.055, 1.0))
    pupil = material("Pupil", (0.015, 0.012, 0.02, 1.0))
    blush = material("SoftBlush", (0.82, 0.28, 0.28, 1.0))
    for side in (-1, 1):
        eyes.append(uv_mesh("EyeWhite", (side * 0.19, 2.40, 0.385), (0.115, 0.15, 0.075), eye_white))
        eyes.append(uv_mesh("Iris", (side * 0.19, 2.395, 0.45), (0.063, 0.082, 0.032), iris))
        eyes.append(uv_mesh("Pupil", (side * 0.19, 2.395, 0.477), (0.033, 0.05, 0.018), pupil))
        eyes.append(uv_mesh("CheekBlush", (side * 0.30, 2.22, 0.345), (0.085, 0.04, 0.018), blush))
    return [body] + eyes


def build_top(top_mat, style="hoodie"):
    blobs = [
        ((0, 1.36, 0), 0.63, 2.0),
        ((-0.40, 1.55, 0), 0.205, 2.0),
        ((0.40, 1.55, 0), 0.205, 2.0),
        ((-0.48, 1.27, 0.01), 0.15, 2.0),
        ((0.48, 1.27, 0.01), 0.15, 2.0),
    ]
    if style == "hoodie":
        blobs.append(((0, 1.79, -0.17), 0.29, 2.0))
    garment = metaball_mesh("Top_" + style.title(), blobs, top_mat, 0.045)
    details = []
    if style == "hoodie":
        details.append(uv_mesh("HoodiePocket", (0, 1.20, 0.48), (0.23, 0.13, 0.025), top_mat))
    return [garment] + details


def build_bottom(bottom_mat, style="pants"):
    if style == "skirt":
        skirt = metaball_mesh("Bottom_Skirt", [
            ((0, 0.80, 0), 0.30, 2.0),
            ((0, 0.55, 0), 0.48, 2.0),
        ], bottom_mat, 0.04)
        return [skirt]
    short = style == "shorts"
    end_y = 0.57 if short else 0.28
    blobs = []
    for side in (-1, 1):
        blobs.extend([
            ((side * 0.20, 0.82, 0), 0.245, 2.0),
            ((side * 0.205, (0.82 + end_y) / 2, 0), 0.17, 2.0),
            ((side * 0.205, end_y, 0), 0.15, 2.0),
        ])
    return [metaball_mesh("Bottom_" + style.title(), blobs, bottom_mat, 0.045)]


def build_shoes(shoe_mat):
    parts = []
    for side in (-1, 1):
        parts.append(uv_mesh("Sneaker", (side * 0.205, 0.30, 0.13), (0.19, 0.12, 0.29), shoe_mat))
    return parts


def main():
    clear_scene()
    os.makedirs(ROOT, exist_ok=True)
    skin = material("Skin", SKIN, 0.56)
    hair = material("Hair", HAIR, 0.4)
    top_mat = material("Top", TOP)
    bottom_mat = material("Bottom", BOTTOM)
    shoe_mat = material("Shoes", SHOE, 0.42)

    base = build_base(skin)
    export_glb(base, os.path.join(ROOT, "base.glb"))

    # Every wardrobe category is exported independently for safe replacement in the editor.
    for style in ("hoodie", "shirt", "tee", "jacket", "sweater"):
        clear_scene()
        top_mat = material("Top", TOP)
        export_glb(build_top(top_mat, style), os.path.join(ROOT, "slots", "top", style + ".glb"))

    for style in ("pants", "shorts", "skirt"):
        clear_scene()
        bottom_mat = material("Bottom", BOTTOM)
        export_glb(build_bottom(bottom_mat, style), os.path.join(ROOT, "slots", "bottom", style + ".glb"))

    clear_scene()
    shoe_mat = material("Shoes", SHOE, 0.42)
    export_glb(build_shoes(shoe_mat), os.path.join(ROOT, "slots", "shoes", "sneakers.glb"))

    clear_scene()
    hair_mat = material("Hair", HAIR, 0.4)
    hair_obj = metaball_mesh("Hair_Short", [
        ((0, 2.79, -0.02), 0.57, 2.0),
        ((-0.34, 2.72, 0.20), 0.25, 2.0),
        ((0.34, 2.72, 0.20), 0.25, 2.0),
    ], hair_mat, 0.04)
    export_glb([hair_obj], os.path.join(ROOT, "slots", "hair", "short.glb"))

    print("Stylized child assets exported to:", ROOT)


if __name__ == "__main__":
    main()
