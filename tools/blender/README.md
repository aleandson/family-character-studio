# Stylized 3D CGI asset pipeline

This directory contains a free Blender pipeline for producing the first modular character asset set.

## Requirements
- Blender 4.x or newer (free).
- No external add-ons, paid APIs, generated images, or animation clips.

## Generate
From the repository root:

```bash
blender --background --python tools/blender/build_stylized_character.py
python3 tools/blender/validate_assets.py
```

The builder writes GLB files under `assets/characters/stylized-child/`:
- `base.glb`: smooth child body and facial features.
- `slots/top/*.glb`: independently replaceable upper-body clothing.
- `slots/bottom/*.glb`: independently replaceable lower-body clothing.
- `slots/shoes/sneakers.glb`: separate footwear.
- `slots/hair/short.glb`: separate hair mesh.

## Runtime contract
- GLB files are static: no armature, skinning, morph targets, or animation clips.
- Each wardrobe slot is exported independently and shares the same character coordinate system.
- Character origin is centered on the floor; vertical proportions are approximately 3 Blender units.
- Clothing is designed to sit over the base body. The runtime must replace the prior slot group, never stack alternatives.
- Keep the current procedural character as a fallback until every GLB is loaded and visually checked on a phone.

## Validation boundary
The validator checks GLB headers, JSON chunks, mesh presence, and rejects animation/skin data. It does not prove artistic quality, fit, or absence of mesh intersections. Those still require a visual inspection in Blender and the mobile app.

Do not connect or publish these assets until they pass both structural and visual checks.
