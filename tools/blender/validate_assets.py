#!/usr/bin/env python3
"""Validate generated static GLB assets against the Family Character Studio manifest."""
import json
import pathlib
import struct
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2] / "assets" / "characters" / "stylized-child"
MANIFEST = ROOT / "manifest.json"


def read_glb(path):
    data = path.read_bytes()
    if len(data) < 20:
        raise ValueError(f"{path}: file is too small to be a GLB")
    magic, version, declared_length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF" or version != 2 or declared_length != len(data):
        raise ValueError(f"{path}: invalid GLB header")
    chunk_length, chunk_type = struct.unpack_from("<I4s", data, 12)
    if chunk_type != b"JSON" or 20 + chunk_length > len(data):
        raise ValueError(f"{path}: missing/invalid JSON chunk")
    document = json.loads(data[20:20 + chunk_length].decode("utf-8").rstrip(" \\t\\r\\n\\0"))
    if document.get("animations"):
        raise ValueError(f"{path}: animation clips are not allowed")
    if document.get("skins"):
        raise ValueError(f"{path}: rigged/skinned assets are not allowed")
    return document


def main():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    errors = []
    paths = [manifest["base"]]
    for category in manifest["slots"].values():
        paths.extend(category.values())
    checked = 0
    for relative in paths:
        path = ROOT / relative
        if not path.is_file():
            errors.append(f"missing: {relative}")
            continue
        try:
            doc = read_glb(path)
            if not doc.get("meshes"):
                errors.append(f"no meshes: {relative}")
            checked += 1
        except Exception as exc:
            errors.append(str(exc))
    if errors:
        print("ASSET VALIDATION FAILED")
        for error in errors:
            print("-", error)
        return 1
    print(f"Validated {checked} static GLB assets.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
