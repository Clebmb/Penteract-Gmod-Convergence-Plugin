# Penteract GMod Convergence

The official Penteract plugin for Garry's Mod and Source content. It brings a map, its materials and its entities
into a Penteract world, and it tells you what it kept and what it changed.

Requires Penteract 0.1.0 or later.

## Install

1. Open **Plugins** in Penteract.
2. Select **Install from archive** and pick `gmod.convergence.penteract-plugin.zip`.
3. Open the **Addons** menu. The map import is under **Import map**.

The map picker reads `.bsp` files directly. You do not need the Source game installed to open a map that you already
have on disk.

## Map import

Choose a map, set the world size, and check the preview. The dialog reports the map's real counts before anything is
written: lumps, geometry, brushes, entities, textures and solid cells. **Apply to world** writes the result and closes
the dialog.

The import reads Source `VBSP` version 20, including LZMA-compressed lumps and the game lump. A map that is larger than
the world size is scaled to fit.

### What comes across

Solid brush geometry becomes voxels, and every face keeps its material. Entity origins become Penteract entities:
spawns become player spawns, lights become lights, and everything else becomes a marker with the Source classname and
its keys stored on it. A map's own `pakfile` textures are read with the same path as a `.vpk` or `.gma`.

### What does not come across

Nothing drops silently. The import keeps what maps cleanly. Where it must approximate, the result says so. Where there
is no honest result, it refuses the feature and names it. The dialog shows this table.

| Feature | Decision | Reason |
| --- | --- | --- |
| Solid brush geometry | kept | Walls, floors and ceilings become voxels; faces keep their material. |
| Water, lava and slime | approximated | The top face becomes a flat liquid surface; depth and flow are not simulated. |
| Displacements | approximated | The parent face is baked flat; the terrain mesh is not tessellated. |
| Sky and `sky_camera` | approximated | Sky faces get the sky material; a 3D skybox has no equivalent. |
| Cubemaps | refused | Penteract has no reflection probe, so the entity is not written. |
| Overlays and decals | refused | Map overlays are not read; only a registered decal can be placed. |
| Brush entities | approximated | A marker records the name and fitted bounds; the moving brush is not a prefab. |
| Baked lighting | approximated | Light entities become live lights; the map's lightmaps are not read. |
| Fog | refused | There is no fog volume for the map's controller. |
| Static props | refused | The `sprp` game lump is counted, not imported. |
| Entity I/O | approximated | The keys ride on the entity; no script is generated from them. |

## Materials

The reader takes `$basetexture`, `$bumpmap`, `$surfaceprop`, `$color2`, `$translucent`, `$alphatest` and
`patch`/`include` from a VMT. The surface property sets the palette row's gloss and metalness. Every other key is
ignored on purpose and never stops an import.

A map texture resolves in this order: a material you picked, a material registered from the map's own pak, then the
built-in fallback. The texture table shows which one each face uses, and the list under it names every fallback, so a
grey wall is never a surprise.

## Files

A `.vpk` and a `.gma` are ZIP containers of `materials/`, `models/`, `sound/` and `lua/` folders. The plugin reads the
container and passes each folder to the part of Penteract that owns it. A `.gma` that holds a map also imports that map.

## Limits

The reader works on measured files, not on guesses. The following are known limits today:

- Displacement meshes are not tessellated.
- The `sprp` static prop list is counted but not imported.
- Large GMod maps do not bake into a 256³ world yet. `gm_construct.bsp` is about 31,000 Source units wide, so one
  cell at 256³ is about 121 units and the current fill has to test each cell against all 2,203 brushes. Two
  replacement fills were written and measured: a brush-driven pass did not finish in 120 s, and a surface plus flood
  fill did not finish in 180 s. Both were reverted. The dialog stays honest and writes nothing; smaller maps,
  including the CTF test map, bake in about half a second.
- Addon libraries and `.gma`/`.vpk` import are in progress.

## Development

The source lives in this repository under `src/plugins/source/`. The maps, VMTs and container readers are covered by
`tests/source-*.test.ts`. The browser path is covered by `tests/plugin-source-real-map.spec.ts`, which imports a real
map, applies it, saves it and reloads it with the network off.

```sh
npm.cmd run typecheck
npx vitest run tests/source-lzma.test.ts tests/source-pak.test.ts
npx playwright test tests/plugin-source-real-map.spec.ts
```

The plugin is made by the Penteract team.
