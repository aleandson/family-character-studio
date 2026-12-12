import bpy
import math
import os
from mathutils import Vector, Matrix

# Family Character Studio — free Blender asset pipeline.
# Static, modular GLB clothing. No armatures, skins, or animations.
# Run: blender --background --python tools/blender/build_stylized_character.py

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


def smooth(obj, mat):
    obj.data.materials.append(mat)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.select_set(False)
    return obj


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
    smooth(mesh, mat)
    return mesh


def uv_mesh(name, location, scale, mat, segments=32, rings=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return smooth(obj, mat)


def ring_shell(name, levels, mat, segments=40):
    """Closed soft garment shell. Each level is (y, half_width, half_depth)."""
    verts, faces = [], []
    for y, rx, rz in levels:
        for i in range(segments):
            angle = 2.0 * math.pi * i / segments
            verts.append((rx * math.cos(angle), y, rz * math.sin(angle)))
    for ring in range(len(levels) - 1):
        for i in range(segments):
            a = ring * segments + i
            b = ring * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    faces.append(tuple(range(segments - 1, -1, -1)))
    last = (len(levels) - 1) * segments
    faces.append(tuple(last + i for i in range(segments)))
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bevel = obj.modifiers.new("Soft garment edges", "BEVEL")
    bevel.width = 0.025
    bevel.segments = 3
    smooth(obj, mat)
    return obj


def tube_between(name, start, end, radii, mat, segments=24):
    """A tapered sleeve/limb-like garment tube between two 3D points."""
    a, b = Vector(start), Vector(end)
    axis = (b - a).normalized()
    basis_u = axis.cross(Vector((0, 0, 1)))
    if basis_u.length < 0.001:
        basis_u = axis.cross(Vector((0, 1, 0)))
    basis_u.normalize()
    basis_v = axis.cross(basis_u).normalized()
    verts, faces = [], []
    for t, radius in zip((0.0, 0.48, 1.0), radii):
        center = a.lerp(b, t)
        for i in range(segments):
            angle = 2 * math.pi * i / segments
            p = center + basis_u * (math.cos(angle) * radius) + basis_v * (math.sin(angle) * radius * 0.88)
            verts.append(tuple(p))
    for ring in range(2):
        for i in range(segments):
            x = ring * segments + i
            y = ring * segments + (i + 1) % segments
            faces.append((x, y, y + segments, x + segments))
    faces.extend([tuple(range(segments - 1, -1, -1)), tuple(2 * segments + i for i in range(segments))])
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    smooth(obj, mat)
    return obj


def torus_detail(name, location, major, minor, mat, rotation=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=12, location=location,
                                    major_radius=major, minor_radius=minor, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    return smooth(obj, mat)


def export_glb(objects, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Character coordinates are authored Y-up for Three.js. Blender is Z-up;
    # rotate the complete assembly into Blender's world before export so the
    # glTF axis conversion returns it upright in the browser.
    y_up_to_blender = Matrix.Rotation(math.radians(90), 4, "X")
    for obj in objects:
        obj.matrix_world = y_up_to_blender @ obj.matrix_world
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_animations=False, export_skins=False, export_morph=False, export_materials="EXPORT",
    )
    bpy.ops.object.select_all(action="DESELECT")


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.metaballs, bpy.data.curves, bpy.data.materials):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)


def curved_detail(name, points, radius, mat):
    curve = bpy.data.curves.new(name + "Curve", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 16
    curve.bevel_depth = radius
    curve.bevel_resolution = 4
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.object
    smooth(obj, mat)
    return obj


def build_base(skin):
    # Organic toy-like child proportions, authored as separate smooth meshes.
    # The garment slots remain independent and can be replaced without rebuilding the body.
    porcelain = material("EyeWhite", (1.0, 0.975, 0.93, 1.0), .24)
    iris = material("Iris", (.12, .065, .035, 1.0), .25)
    pupil = material("Pupil", (.008, .006, .01, 1.0), .18)
    highlight = material("EyeCatchlight", (1.0, 1.0, 1.0, 1.0), .12)
    blush = material("SoftBlush", (.88, .34, .34, 1.0), .72)
    lip = material("WarmMouth", (.43, .12, .12, 1.0), .55)
    brow = material("EyebrowHair", HAIR, .48)

    parts = []
    # Rounded head, soft jaw, ears and neck.
    parts.append(uv_mesh("Head_Sculpt", (0, 2.36, 0), (.535, .665, .475), skin, 64, 48))
    parts.append(uv_mesh("Ear_L", (-.515, 2.34, -.005), (.105, .155, .105), skin, 40, 28))
    parts.append(uv_mesh("Ear_R", (.515, 2.34, -.005), (.105, .155, .105), skin, 40, 28))
    parts.append(uv_mesh("Neck", (0, 1.77, 0), (.175, .24, .17), skin, 40, 28))

    # Soft shoulders, torso and pelvis give the silhouette a childlike pear shape.
    parts.append(uv_mesh("Torso_Sculpt", (0, 1.31, 0), (.425, .565, .285), skin, 56, 40))
    parts.append(uv_mesh("Pelvis_Sculpt", (0, .83, 0), (.345, .285, .255), skin, 48, 36))

    # Arms are tapered, gently bent, and end in rounded palms with separate fingers.
    for side in (-1, 1):
        parts.append(uv_mesh("Shoulder_L" if side < 0 else "Shoulder_R",
                             (side * .385, 1.58, 0), (.205, .22, .205), skin, 40, 28))
        parts.append(tube_between("UpperArm", (side * .43, 1.56, 0), (side * .49, 1.25, .025),
                                  (.155, .145, .125), skin, 32))
        parts.append(uv_mesh("Elbow", (side * .49, 1.24, .025), (.13, .14, .13), skin, 32, 24))
        parts.append(tube_between("Forearm", (side * .49, 1.22, .025), (side * .51, .98, .07),
                                  (.125, .105, .09), skin, 32))
        parts.append(uv_mesh("Hand_Palm", (side * .51, .91, .075), (.135, .145, .105), skin, 40, 28))
        for finger in range(4):
            offset = (finger - 1.5) * .055
            parts.append(uv_mesh("Finger", (side * .51 + offset, .805, .09),
                                 (.032, .09 if finger in (1, 2) else .078, .035), skin, 20, 16))
        parts.append(uv_mesh("Thumb", (side * .39, .89, .09), (.045, .085, .04), skin, 20, 16))

    # Separate rounded legs and feet create a stable, readable full-body silhouette.
    for side in (-1, 1):
        parts.append(uv_mesh("Thigh", (side * .205, .57, 0), (.19, .37, .205), skin, 48, 36))
        parts.append(uv_mesh("Knee", (side * .205, .34, .025), (.145, .16, .16), skin, 36, 28))
        parts.append(uv_mesh("LowerLeg", (side * .205, .22, .015), (.135, .22, .145), skin, 40, 30))
        parts.append(uv_mesh("Foot", (side * .205, .105, .12), (.16, .115, .27), skin, 40, 30))

    # Expressive face: large inset-looking eyes, layered irises and catchlights.
    for side in (-1, 1):
        x = side * .185
        parts.append(uv_mesh("EyeSocket", (x, 2.405, .402), (.142, .177, .075), skin, 40, 32))
        parts.append(uv_mesh("EyeWhite", (x, 2.405, .458), (.112, .145, .055), porcelain, 48, 36))
        parts.append(uv_mesh("Iris", (x + .008, 2.395, .504), (.064, .086, .026), iris, 40, 32))
        parts.append(uv_mesh("Pupil", (x + .01, 2.395, .523), (.034, .052, .016), pupil, 32, 24))
        parts.append(uv_mesh("EyeCatchlight", (x - .012, 2.438, .538), (.018, .024, .009), highlight, 20, 16))
        parts.append(curved_detail("Eyebrow", [(x - .085, 2.59, .455), (x, 2.625, .478),
                                                (x + .085, 2.59, .455)], .018, brow))
        parts.append(uv_mesh("CheekBlush", (side * .305, 2.205, .394), (.085, .045, .018), blush, 32, 24))

    # Small sculpted nose and a subtle curved smile, not a flat decal.
    parts.append(uv_mesh("NoseBridge", (0, 2.285, .455), (.055, .095, .07), skin, 32, 24))
    parts.append(uv_mesh("NoseTip", (0, 2.245, .493), (.072, .047, .055), skin, 32, 24))
    parts.append(curved_detail("Smile", [(-.105, 2.105, .435), (-.052, 2.075, .466),
                                          (0, 2.068, .472), (.052, 2.075, .466),
                                          (.105, 2.105, .435)], .012, lip))
    return parts


def build_top(top_mat, style="tee"):
    # Shared body fit; sleeve length, neckline, hem and construction vary by garment.
    objects = []
    levels = [
        (1.02, 0.37, 0.245), (1.10, 0.49, 0.285), (1.34, 0.535, 0.305),
        (1.55, 0.49, 0.275), (1.68, 0.34, 0.215), (1.73, 0.245, 0.17),
    ]
    if style == "hoodie":
        levels = [(1.00, .39, .26), (1.12, .51, .30), (1.36, .55, .32), (1.57, .51, .29), (1.70, .36, .23), (1.75, .27, .19)]
    elif style == "jacket":
        levels = [(1.04, .38, .25), (1.13, .50, .30), (1.39, .55, .32), (1.59, .52, .29), (1.72, .36, .23)]
    elif style == "sweater":
        levels = [(1.08, .40, .26), (1.18, .50, .30), (1.40, .54, .31), (1.61, .49, .28), (1.72, .34, .21)]
    elif style == "shirt":
        levels = [(1.06, .38, .25), (1.15, .49, .29), (1.40, .53, .30), (1.61, .48, .27), (1.72, .34, .21)]
    objects.append(ring_shell("Top_" + style.title() + "_Torso", levels, top_mat))

    sleeve_end = 1.36 if style == "tee" else (1.18 if style in ("hoodie", "sweater", "jacket") else 1.28)
    sleeve_radius = .145 if style == "tee" else (.19 if style == "hoodie" else .165)
    for side in (-1, 1):
        start = (side * .39, 1.57, 0)
        end = (side * (.48 if style == "tee" else .54), sleeve_end, 0.015)
        objects.append(tube_between("Top_" + style + "_Sleeve", start, end,
                                    (sleeve_radius, sleeve_radius * .91, sleeve_radius * .84), top_mat))
        if style in ("hoodie", "sweater"):
            cuff_mat = material(style.title() + "Cuff", (0.58, 0.11, 0.27, 1.0) if style == "hoodie" else (0.65, 0.15, 0.31, 1.0))
            objects.append(tube_between(style.title() + "Cuff", (end[0], sleeve_end + .045, end[2]),
                                        (end[0] * 1.015, sleeve_end - .025, end[2]),
                                        (sleeve_radius * .88, sleeve_radius * .88, sleeve_radius * .88), cuff_mat))

    if style == "hoodie":
        objects.append(uv_mesh("HoodieHood", (0, 1.78, -0.19), (.30, .30, .22), top_mat))
        objects.append(uv_mesh("HoodiePocket", (0, 1.22, .292), (.25, .13, .025), top_mat))
        objects.append(tube_between("HoodieDrawstringL", (-.07, 1.66, .30), (-.07, 1.48, .31), (.012, .012, .012), material("Drawstring", (0.95, .82, .72, 1))))
        objects.append(tube_between("HoodieDrawstringR", (.07, 1.66, .30), (.07, 1.48, .31), (.012, .012, .012), material("Drawstring", (0.95, .82, .72, 1))))
    elif style == "shirt":
        collar = material("ShirtCollar", (0.96, .88, .80, 1))
        objects.append(torus_detail("ShirtCollar", (0, 1.705, .015), .145, .035, collar))
        for y in (1.48, 1.37, 1.26):
            objects.append(uv_mesh("ShirtButton", (0, y, .306), (.018, .018, .012), collar, 16, 12))
    elif style == "jacket":
        trim = material("JacketTrim", (0.94, .78, .60, 1))
        objects.append(uv_mesh("JacketZip", (0, 1.36, .312), (.012, .24, .012), trim, 16, 12))
        for side in (-1, 1):
            objects.append(uv_mesh("JacketPocket", (side * .30, 1.25, .286), (.105, .09, .018), top_mat))
    elif style == "sweater":
        rib = material("SweaterRib", (0.64, .12, .30, 1))
        objects.append(ring_shell("SweaterHemRib", [(1.06, .405, .265), (1.13, .49, .295)], rib))
        objects.append(torus_detail("SweaterNeckRib", (0, 1.70, 0), .14, .035, rib))
    elif style == "tee":
        neck = material("TeeNeckRib", (0.94, .70, .72, 1))
        objects.append(torus_detail("TeeNeckRib", (0, 1.70, 0), .14, .025, neck))
    return objects


def build_bottom(bottom_mat, style="pants"):
    if style == "skirt":
        return [ring_shell("Bottom_Skirt", [
            (.58, .43, .29), (.66, .39, .27), (.82, .29, .22), (.96, .31, .23)
        ], bottom_mat)]

    short = style == "shorts"
    objects = [
        # A continuous hip/waist shell bridges both legs and meets the top hem.
        # This prevents the skin pelvis from showing through between separate leg tubes.
        ring_shell(
            "Bottom_" + style.title() + "_Waist",
            [(.60, .34, .245), (.70, .385, .275), (.88, .405, .285), (.995, .385, .27)],
            bottom_mat,
        )
    ]
    end_y = .53 if short else .20
    for side in (-1, 1):
        objects.append(tube_between(
            "Bottom_" + style.title() + "_Leg",
            (side * .205, .91, 0.0),
            (side * .205, end_y, 0.025),
            (.205, .215, .185) if not short else (.205, .19, .17),
            bottom_mat,
        ))
    return objects


def build_shoes(shoe_mat):
    return [uv_mesh("Sneaker", (side * .205, .30, .13), (.19, .12, .29), shoe_mat) for side in (-1, 1)]


def main():
    clear_scene()
    os.makedirs(ROOT, exist_ok=True)
    skin = material("Skin", SKIN, .56)
    base = build_base(skin)
    export_glb(base, os.path.join(ROOT, "base.glb"))

    for style in ("hoodie", "shirt", "tee", "jacket", "sweater"):
        clear_scene()
        export_glb(build_top(material("Top_" + style, TOP), style),
                   os.path.join(ROOT, "slots", "top", style + ".glb"))

    for style in ("pants", "shorts", "skirt"):
        clear_scene()
        export_glb(build_bottom(material("Bottom", BOTTOM), style),
                   os.path.join(ROOT, "slots", "bottom", style + ".glb"))

    clear_scene()
    export_glb(build_shoes(material("Shoes", SHOE, .42)),
               os.path.join(ROOT, "slots", "shoes", "sneakers.glb"))

    clear_scene()
    hair = material("Hair", HAIR, .4)
    hair_obj = metaball_mesh("Hair_Short", [
        ((0, 2.79, -.02), .57, 2.0), ((-.34, 2.72, .20), .25, 2.0), ((.34, 2.72, .20), .25, 2.0)
    ], hair, .04)
    export_glb([hair_obj], os.path.join(ROOT, "slots", "hair", "short.glb"))
    print("Static stylized child assets exported to:", ROOT)


if __name__ == "__main__":
    main()
