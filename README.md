# Penteract GMod Convergence

The official Penteract plugin for Garry's Mod and Source content. It brings a map, its materials and its entities
into a Penteract world, and it tells you what it kept and what it changed.

Penteract is a voxel world editor by Clebmb. This plugin is part of it, not a separate tool: the import runs inside
the editor, and the result is a normal Penteract world that you can save, edit and play.

Requires Penteract 0.1.0 or later.

## Install

1. Open **Plugins** in Penteract.
2. Select **Install from archive** and pick `gmod.convergence.penteract-plugin.zip`.
3. Open **Addons**. The map import is under **Import map**.

This repository does not carry the built ZIP. Build it from `plugin/` with Penteract's plugin packer
(`npm run plugin:pack -- plugin/`), which writes the archive and its SHA-256 into `plugin/dist/`.

The map picker reads `.bsp` files directly. You do not need the Source game installed to open a map that you already
have on disk.

## Map import

Choose a map, set the world size, and check the preview. The dialog reports the map's real counts before anything is
written: lumps, geometry, brushes, entities, textures and solid cells. **Apply to world** writes the result and closes
the dialog.

The import reads Source `VBSP` version 20, including LZMA-compressed lumps and the game lump. A map that is larger than
the world size is scaled to fit.

### What comes across

Solid brush geometry is imported as voxels, and every face keeps its material. Entity origins become Penteract entities:
spawns become player spawns, lights become lights, and everything else becomes a marker with the Source classname and
its keys stored on it. A map's own `pakfile` textures are read with the same path as a `.vpk` or `.gma`.

### What does not come across

Nothing drops silently. The import keeps what maps cleanly. Where it must approximate, the result says so. Where there
is no honest result, it refuses the feature and names it. The dialog shows this table.

| Feature | Decision | Reason |
| --- | --- | --- |
| Solid brush geometry | import | Walls, floors and ceilings become voxels; faces keep their material. |
| Water, lava and slime brushes | approximated | The top face becomes a flat liquid surface; depth and flow are not simulated. |
| Displacements | approximated | The parent face is baked flat; the terrain mesh is not tessellated. |
| Sky surfaces and sky_camera | approximated | Sky faces get the sky material; a 3D skybox has no equivalent. |
| Cubemaps (env_cubemap) | refused | Penteract has no reflection probe, so the entity is not written. |
| Overlays and decals | refused | Map overlays are not read; only a registered decal can be placed. |
| Brush entities (func_*, trigger_*) | approximated | A marker records the name and fitted bounds; the moving brush is not a prefab. |
| Baked lighting (lightmaps) | approximated | Light entities become live lights; the map's lightmaps are not read. |
| Fog (env_fog_controller) | refused | There is no fog volume for the map's controller. |
| Static props (sprp game lump) | refused | The `sprp` game lump is counted, not imported. |
| Entity I/O (OnTrigger and similar) | approximated | The keys ride on the entity; no script is generated from them. |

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
- `gm_construct.bsp` bakes at 512³ in the dialog in about 26 s and applies in about 34 s: 6,470 chunks, 207
  entities, 218 palette entries and 136 distinct face materials.
- Three texture names still fall back to Concrete: two water textures and a reflective glass.
- A sky set is composed into one 2:1 panorama (`src/plugins/source/skybox.ts`); a set with a missing face is refused
  by name, and the map's own `sky_camera` rotation is not applied.
- Soundscripts are read into named cues (`src/plugins/source/soundscripts.ts`); a cue places one sound emitter, not a
  scripted sequence, and its channel and sound level are read but not applied.
- A prop is an inert marker box (`src/plugins/source/props.ts`), not a mesh: no model geometry, skin or collision.

## Development

The readers are part of Penteract itself, in the Penteract repository under `src/plugins/source/`. This repository
holds the plugin package, the icon script and these docs. The commands below run in a Penteract working copy:

```sh
npm.cmd run typecheck
npx vitest run tests/source-lzma.test.ts tests/source-pak.test.ts
npx playwright test tests/plugin-source-real-map.spec.ts
```

## What is in this repository

| Path | What it is |
| --- | --- |
| `plugin/plugin.json` | The manifest: id `gmod.convergence`, version 0.1.0, Penteract API 2. |
| `plugin/importers/gmod.json` | The Source classname table the import preset uses. |
| `plugin/icons/icon.png` | The 128×128 icon. |
| `plugin/types/penteract-plugin.d.ts` | The plugin API types. |
| `plugin/README.md` | The sheet Penteract shows before you install. |
| `scripts/make-icon.mjs` | Draws the icon. |
| `NOTICE.txt` | The licence notice. |

This repository holds no game files, no build output and no keys or other secrets.

## Sounds

An addon's `sound/**` WAV, MP3 and OGG files are adopted into the sound library, and their bytes are kept in IndexedDB
with the same 512 MB budget and refusal sentence as the imported textures (`src/editor/sound-store.ts`). A sound
therefore survives a page reload.

**Sound cues** lists the cues of the addon's `scripts/soundscripts`. **Place cue** adds one sound emitter at the world
centre with the cue's volume and loop, so Play hears it; the emitter is world data and the sound is stored, so the same
world hears it after a save and a reload. A cue whose waves are not in the addon is refused by name.

## Addon library

**Import GMod content…** in the Addons panel opens the map dialog, which holds the whole path: the map, the texture
pack, the addon queue, the content report, the skybox, the sound cues and the licence sentence
(`src/app/PluginInstalledTab.tsx`).

**Choose addons…** in the map dialog queues several `.gma`/`.vpk` files as rows (`src/plugins/source/addon-queue.ts`).
Each row has its own tick box and its own sentence; **Import ticked** reads them one at a time and **Cancel addons**
stops before the next row, naming every row it did not read. A row that registers no texture is skipped, not failed.

**Content this map needs** compares every texture and model the map names with the paths the chosen addons carry
(`src/plugins/source/dependencies.ts`). A missing row names the game it most likely comes from, and **Copy missing
list** puts the same rows on the clipboard as text. Two addons that ship one path resolve later-wins, with both
sources recorded.

The budget line shows how many imported sets the material library holds, whether they are in IndexedDB or
localStorage, and the character budget (`src/editor/material-store.ts`). A refused write names what was kept and what
was not.

## Licence

Importing does not grant a licence to redistribute Valve or Garry's Mod assets: the files stay on this computer and
nothing is uploaded.

- The map, textures, models and sounds you import stay in this browser's storage.
- No game file is downloaded, and no imported file is uploaded.
- Do not redistribute Valve or Garry's Mod content without permission.

The same wording lives in `NOTICE.txt` and in `src/plugins/source/licence.ts`, and `tests/gmod-licence.test.ts` fails
if the three drift apart.

Penteract and this plugin are made by Clebmb.
