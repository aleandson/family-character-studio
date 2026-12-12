# Stylized 3D CGI asset pipeline

This directory contains the Blender pipeline for producing the first modular character asset set.

## Requirements
- Blender 4.x or newer (free).
- No external add-ons, paid APIs, generated images, or animation clips.

## Generate
From the repository root:

```bash
blender --background --python tools/blender/build_stylized_character.py
```

The script writes GLB files under `assets/characters/stylized-child/`:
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

## Important
The generated meshes are a first organic stylized prototype, not final art direction. Before connecting them to the live editor, inspect silhouette, intersections, face proportions, mobile performance, and each clothing fit. Do not publish this pipeline output until those checks pass.
