"""
BAYLINE Headless Blender Vehicle Preparation Pipeline.

Normalizes scale to verified OEM dimensions, centers on floor (Y=0 in glTF),
applies semantic material suffixes (__paint, __clear, __alloy, __rubber,
__carbon, __interior, __lamp_front, __lamp_rear, __caliper), and exports
Full, Light (45% ratio), and Far (15% ratio) Draco-compressed GLB variants.

Usage:
  blender --background --python scripts/blender-prepare-cars.py -- ^
    --input source-models/ --output public/models/
"""
import argparse
import os
import sys
import bpy

# Verified OEM lengths in meters (aligned with src/data/cars.ts)
TARGET_LENGTHS_M = {
    "ferrari-sf90-stradale": 4.710,
    "porsche-911-turbo-s-cabriolet-992": 4.535,
    "lamborghini-revuelto": 4.947,
    "bmw-i8-coupe": 4.689,
    "bmw-m2-f87": 4.468,
    "maserati-gt2-stradale": 4.669,
    "bugatti-chiron": 4.647,
}

SUFFIX_KEYWORDS = [
    ("__paint", ["paint", "body", "carpaint", "exterior", "hood", "door", "fender", "bumper"]),
    ("__clear", ["glass", "window", "windscreen", "windshield", "clear"]),
    ("__rubber", ["tire", "tyre", "rubber"]),
    ("__alloy", ["rim", "alloy", "wheel", "chrome", "metal", "brake_disc", "rotor"]),
    ("__caliper", ["caliper"]),
    ("__carbon", ["carbon", "splitter", "diffuser", "wing", "spoiler", "grill"]),
    ("__lamp_front", ["headlight", "headlamp", "drl", "front_light"]),
    ("__lamp_rear", ["taillight", "taillamp", "brake_light", "rear_light"]),
    ("__interior", ["interior", "seat", "dash", "steering", "leather", "cockpit"]),
]


def classify_suffix(name: str) -> str:
    low = name.lower()
    if "__" in low:
        return ""
    for suffix, keys in SUFFIX_KEYWORDS:
        if any(k in low for k in keys):
            return suffix
    return ""


def process_model(in_path: str, out_dir: str, stem: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ext = os.path.splitext(in_path)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=in_path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=in_path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=in_path)
    else:
        print(f"Skipping unsupported format: {in_path}")
        return

    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        print(f"No meshes found in {in_path}")
        return

    # Compute world bounding box
    from mathutils import Vector
    bbox_pts = [o.matrix_world @ Vector(corner) for o in meshes for corner in o.bound_box]
    xs = [p.x for p in bbox_pts]
    ys = [p.y for p in bbox_pts]
    zs = [p.z for p in bbox_pts]
    size_x = max(xs) - min(xs)
    size_y = max(ys) - min(ys)
    cur_len = max(size_x, size_y, 0.001)

    target_len = TARGET_LENGTHS_M.get(stem, cur_len)
    scale = target_len / cur_len
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    min_z = min(zs)

    bpy.ops.object.empty_add(type="PLAIN_AXES", location=(0, 0, 0))
    root = bpy.context.active_object
    for o in meshes:
        o.parent = root
    root.scale = (scale, scale, scale)
    root.location = (-cx * scale, -cy * scale, -min_z * scale)
    bpy.context.view_layer.update()

    # Tag mesh names by semantic material suffix
    for o in meshes:
        mat_name = o.active_material.name if o.active_material else ""
        sfx = classify_suffix(f"{o.name} {mat_name}")
        if sfx and not o.name.endswith(sfx):
            o.name = f"{o.name}{sfx}"

    def export_variant(suffix: str, decimate_ratio: float):
        if decimate_ratio < 0.99:
            for o in meshes:
                if len(o.data.polygons) > 1200:
                    mod = o.modifiers.new("BaylineDecimate", "DECIMATE")
                    mod.ratio = decimate_ratio
                    bpy.context.view_layer.objects.active = o
                    bpy.ops.object.modifier_apply(modifier=mod.name)
        out_file = os.path.join(out_dir, f"{stem}{suffix}.glb")
        bpy.ops.export_scene.gltf(
            filepath=out_file,
            export_format="GLB",
            export_apply=True,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_yup=True,
        )
        print(f"Exported {out_file} ({os.path.getsize(out_file) // 1024} KB)")

    export_variant("", 1.0)
    export_variant("-light", 0.45)
    export_variant("-far", 0.15)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="source-models")
    parser.add_argument("--output", default="public/models")
    args = parser.parse_args(argv)
    os.makedirs(args.output, exist_ok=True)
    for fname in sorted(os.listdir(args.input)):
        fpath = os.path.join(args.input, fname)
        if not os.path.isfile(fpath):
            continue
        stem, ext = os.path.splitext(fname)
        if ext.lower() in (".glb", ".gltf", ".fbx", ".obj"):
            process_model(fpath, args.output, stem)


if __name__ == "__main__":
    main()
