# A Place of My Own — 3D room website starter

A Vite + Three.js starter for a cozy multi-room portfolio website.

## Requirements
- Node.js 18+ (Node 20+ recommended)
- Your complete-room `.glb` files

## Run locally
1. Extract this folder.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL Vite prints (usually http://localhost:5173).

## Add your GLB files
Put the models in `public/models/` using these exact filenames:
- `living-room.glb`
- `bedroom.glb`
- `library.glb`
- `studio.glb`

Then refresh the page.

If you have different filenames or fewer rooms, edit the `ROOMS` array near the top of `src/main.js`. Each entry has:
- `id`: unique identifier
- `name`: room label
- `description`: short caption
- `model`: path under `public/`
- `target`: camera orbit target `[x, y, z]` in model coordinates
- `plan`: floor-plan cell placement and small symbol

## Camera behavior
- **Explore** starts from an interior-friendly angle.
- **Overview** starts farther away to show more of the whole model.
- Both use OrbitControls: drag to rotate, scroll to zoom, and right-drag to pan.

The initial camera positions are calculated from the model's bounding box. Different GLB exports may need different `target` coordinates or camera multipliers. The `target` values are not automatically scaled; adjust them to suit each model.

## Important model preparation tips
- Export each room with a sensible origin, ideally near the center of the room at floor level.
- Apply transforms before export where possible.
- Check that the model faces the expected direction and uses a consistent unit scale.
- Optimize large textures and geometry before putting the site online.
- If a model is too large, compress it with glTF Transform / Draco or Meshopt and configure the matching decoder before using compressed assets.

## Current starter limitations
- Room switching loads one room at a time.
- The floor plan is a selectable 2x2 room index, not a measured architectural floor plan yet.
- Room thumbnails and real floor-plan geometry can be added once the actual rooms are known.
- No GLB files are included in this starter.
