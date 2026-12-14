# Garry's Mod import — user guide and format reference

The GMod Convergence plugin reads Garry's Mod and Source content that you already have on this computer: maps,
materials, models, sounds and scripts (`GMod-Convergence-Roadmap.md`). This page says what works, what the numbers are,
and what to do when something is refused. Every claim names the file that makes it true.

## Import a map

1. Install `gmod.convergence.penteract-plugin.zip` from **Plugins → Install from archive** (`.plugins/Penteract-Gmod-Convergence/README.md`).
2. Open **Addons** and press **Import GMod content…**; choose the map `.bsp` and the import dialog opens
   (`src/app/PluginInstalledTab.tsx`). The dialog holds the texture pack, the addon queue, the content report, the
   skybox, the sound cues and the licence sentence, so this one action is the whole path.
3. Optional: **Load texture pack…** with the same addon's `.gma`/`.vpk`, so faces get their real materials instead of
   Concrete (`src/app/MapImportDialog.tsx`).
4. Set **World size** to the size of the open world. A different size is refused, because the apply must be one undo
   step (`src/editor/editor.ts`, `applyImportedWorld`).
5. **Update preview**, read the counts, then **Apply to world**.

`gm_construct.bsp`, measured on 2026-12-11 in the Edge window: bake 26 s, apply 34 s, 6,470 chunks, 475,723 solid
cells, 207 entities, 9 props, 218 palette entries, 136 distinct face materials, 173,450 mapped faces of 2,854,338 face
slots (`scripts/gm-world-report.mjs`). The compact binary is 11,143,729 B and reopens in 3.5 s.

Expect many fallback faces on a Source map: a brush's `nodraw` faces are untextured, so they count as fallback
(`.plugins/Penteract-BSP-Importer/src/convert/materials.ts`).

## Materials, packs and the addon library

A map texture resolves in this order: a material you picked, a material from the map's own `pakfile`, then the
built-in fallback (`src/plugins/source/map-materials.ts`). The texture table names the source of every row, and the
fallback list is printed below it.

**Choose addons…** queues several `.gma`/`.vpk` files; **Import ticked** reads them one at a time; **Cancel addons**
stops before the next row and names the rows it did not read (`src/plugins/source/addon-queue.ts`).

**Content this map needs** compares the map's textures and models with the paths the chosen addons carry; a missing
row names the game it most likely comes from and the reason, and **Copy missing list** copies the same rows as text
(`src/plugins/source/dependencies.ts`). Two addons that ship one path resolve later-wins, with both sources on the row.

Imported textures live in IndexedDB with a 512 MB budget (`MATERIAL_LIBRARY_IDB_CHARS` in `src/plugins/limits.ts`,
`src/editor/material-store.ts`). A refused write names what was kept and what was not.

**Measured on real files** (2026-12-11): a Steam Workshop addon, `rag_morph.gma`, 48,397 B, reads as version 3,
“Rag Morph”, 14 files and 47,499 B with 0 skipped, and both of its VMT/VTF pairs decode to 16×16 PNGs. A real
`platform_misc_dir.vpk` from the Garry's Mod install, 14,073 B, lists 393 files and 4,414,937 B; all of them live in the
sibling `_000.vpk`, so they are counted and named but not read. A `.vpk` directory whose data is in a separate part
never counts against the size caps (`src/plugins/source/archives.ts`), which used to refuse 10 of the 14 `_dir.vpk`
files on this computer.

## Sounds and cues

An addon's `sound/**` WAV, MP3 and OGG files are adopted into the sound library and their bytes are kept in IndexedDB
with the same 512 MB budget and the same refusal sentence as the imported textures (`src/editor/sound-store.ts`,
`src/plugins/source/sounds.ts`). A sound therefore survives a page reload.

**Sound cues** lists the cues of the addon's `scripts/soundscripts` (`src/plugins/source/soundscripts.ts`). **Place
cue** adds one sound emitter at the world centre with the cue's volume and loop, so Play hears it; the emitter is world
data and the sound's bytes are stored, so the same world hears it after a save and a reload. A cue whose waves are not
in the addon is refused by name (`cueSound`).

**Measured** (2026-12-11, Edge): the library held **0 sounds, 0 characters**; a 0.5 s 22,050 Hz WAV chosen in **Import
media** and imported left **1 sound (`sound:60dba4e1`, 29,460 characters)**, and after a page reload the same sound, id and
character count came back with a rebuilt `blob:` URL. A world saved with one audio emitter for that sound reopened with
the emitter and its sound resolved. The refusal beyond 512 MB is proven by `tests/sound-store.test.ts` (a store with a
small budget refuses with the same sentence shape as the material library).

## What the map looks like, measured (2026-12-11)

A 512³ bake of `gm_construct` from the real `.bsp` plus the 198-texture pack, applied in the Edge window:

| Number | Before the fix | After |
| --- | --- | --- |
| Visible faces with a real map material | 173,450 | **219,507** |
| Visible `tools/toolsnodraw` faces drawn as a yellow plate | 142,123 | **0** |
| Visible `tools/toolsinvisible` faces drawn | 1,204 | **0** |
| Visible faces with no material (fallback) | 782,628 | **736,571** |
| Sky faces left out | 5,224 | 5,224 |
| Entities / model markers | 207 / 9 | 207 / 9 |

Source never draws `tools/toolsnodraw`; the importer now ignores those textures in the surface pass, so a real wall
that shares the face wins it. A face with no covering surface takes the material of the cell beside it along the same
plane, and then its own cell's material. 77% of visible faces still take the fallback: a shell fill leaves each solid
cell with about one face on real geometry and the other five a cell away from it.

gm_construct has **9** model-carrying entities and no `prop_static`, so a faithful import keeps 9 props. The Spawn
menu's Props tab lists the 3 built-in props only; imported GMod models are not listed there yet (`GM03.07`).

## Skybox

**Load skybox…** takes six faces under `materials/skybox/`, named `<sky><face>.vmt` with `rt`, `lf`, `bk`, `ft`, `up`
and `dn`, decodes each VTF and composes one 2:1 panorama in one undo step (`src/plugins/source/skybox.ts`). A set with
a missing face is refused by name. The composed image is sampled nearest-pixel, so it has no blur and no invented
colour; the map's own sky rotation is not applied.

## Format reference

| Format | Reader | What it reads | Limits |
| --- | --- | --- | --- |
| `.bsp` (Source VBSP 20) | `src/bsp/vbsp-*.ts`, `src/bsp/vbsp-bake.ts` | 64 lumps, LZMA, planes, vertexes, edges, surfedges, faces, texinfo, texdata, models, brushes, brush sides, entities, game lump (`sprp`) | Version 20 only; displacements are counted, not tessellated |
| `.gma` (v1–v3) | `src/plugins/source/archives.ts` | Stored entries, header name, description, author; LZMA refused by name | 8,192 entries, 64 MB per entry, 256 MB total |
| `.vpk` (v1–v2) | `src/plugins/source/archives.ts` | Embedded entries; a sibling-file entry is one named skip | Same as `.gma` |
| `.vtf` (7.x) | `src/plugins/source/vtf.ts` | DXT1/3/5 and common uncompressed formats, largest mip | Format and dimension limits in `VTF_LIMITS`; only the top face and the top mip |
| `.vmt` | `src/plugins/source/vmt.ts` | `$basetexture`, `$bumpmap`, `$surfaceprop`, `$color2`, `$translucent`, `$alphatest`, `patch`/`include` | Every other key is listed as ignored; bump maps are named, not decoded |
| `.mdl` | `scripts/gmod-model-table.mjs` | Header bounds for the models a map uses, as a marker box | A model missing from the table becomes a 32-unit stand-in box and is counted |
| `scripts/soundscripts` | `src/plugins/source/soundscripts.ts` | Cue name, waves (direct or `rndwave`), volume, pitch, channel, sound level | 8 files, 500 cues, 8 waves per cue; nothing is played or saved yet |

## Limits, measured

| Limit | Value | Where |
| --- | --- | --- |
| Open world text | 48,000,000 B | `src/world/limits.ts` |
| Imported texture budget | 512 MB in IndexedDB | `src/plugins/limits.ts` |
| Sky panorama | the sky envelope's character limit (4 MB) | `src/plugins/source/skybox.ts` |
| Display copy of a texture | 256 px by default, under the 512 px ceiling | `src/plugins/source/textures.ts` |
| Props | inert marker box, no mesh, no skin, no collision | `src/plugins/source/props.ts` |
| Sounds | 512 MB in IndexedDB, the same budget as textures | `src/editor/sound-store.ts` |
| Home pose | a world opens at its first spawn, looking into the map; a spawn the map's own geometry does not surround falls back to the map's interior | `src/renderer/viewport.ts` |
| VPK data in a separate part | listed by name and size, not read | `src/plugins/source/archives.ts` |
| A face one cell away from real geometry | takes the cell's own material, not a UV-correct one | `.plugins/Penteract-BSP-Importer/src/convert/surface.ts` |
| Cell size | 61.1 map units per voxel at 512³ (244.5 at 128³) | `.plugins/Penteract-BSP-Importer/src/convert/fit.ts` |
| GMod props in the spawn menu | not built: the Spawn menu lists 3 built-in props | `GM03.07`, `src/app/SpawnLibrary.tsx` |

## Troubleshooting

- **“This map targets 512³, but the open world is 256³.”** Start a world of the same size, or choose the open world's
  size in the import settings. The apply replaces the world, so the sizes must match (`src/editor/editor.ts`).
- **Faces are all Concrete.** No texture pack was loaded, or the names do not match. Load the addon's `.gma`/`.vpk`
  and read the “Registered N material(s)” line (`src/app/MapImportDialog.tsx`).
- **A few textures still fall back.** Structural water and reflective glass have no honest palette row; they are named
  under the texture table (`src/plugins/source/map-materials.ts`).
- **“World file exceeds 48 MB.”** The world is too large to open; choose a smaller size (`src/world/limits.ts`).
- **“The utility process stopped.”** The texture worker was interrupted; load the pack again
  (`src/plugins/source-texture-worker.ts`).
- **An addon row says “no texture to register.”** The archive held no `materials/**/*.vmt`, so the row is a skip, not a
  failure (`src/app/MapImportDialog.tsx`).
- **A skybox is refused.** The set is missing a face, or one face's texture is not in the archive; the sentence names
  the face (`src/plugins/source/skybox.ts`).

## Licence

Importing does not grant a licence to redistribute Valve or Garry's Mod assets: the files stay on this computer and
nothing is uploaded.

The same sentence is the one the dialog shows and the one in `NOTICE.txt`; `src/plugins/source/licence.ts` holds it once
and `tests/gmod-licence.test.ts` fails if the three drift apart.
