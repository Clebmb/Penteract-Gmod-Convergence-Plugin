# Penteract GMod Convergence

The official Penteract plugin for Garry's Mod and Source content. Point it at a map you already have on this
computer and it brings the map in at 1:1 with its own polygons, its props, its materials and its sounds, then tells you
what it kept and what it could not find.

Penteract is a 3D world editor you build in and play in, in the browser, made by Clebmb. This plugin installs into it
and does its work inside the editor. Nothing here is a separate tool, and no Source game has to be installed to open a
map you have on disk.

Requires Penteract 0.1.0 or later. Plugin id `gmod.convergence`, version 0.1.0, Penteract API 2.

## Install

1. Open **Plugins** in Penteract.
2. Choose **Add plugin via archive** and pick `gmod.convergence-0.1.0.penteract-plugin.zip`.
3. Open **Plugins → Installed** and choose **Import GMod content…**. The map picker opens there.

This repository carries the package source, not the built zip. Build it from `plugin/` with Penteract's own packer:

```sh
npm run plugin:pack -- plugin/
```

The archive and its SHA-256 land in `plugin/dist/`, which is ignored by git.

## Import a map

Choose the `.bsp`, set the world size, press **Update preview** and read the counts before anything is written: lumps,
geometry, brushes, entities, textures and solid cells. **Apply to world** writes the result and closes the dialog, as one
undo step.

The map comes across as its own polygons at 1:1, so walls keep their slopes and cut corners. Its static props arrive as
real models, and its own `pakfile` textures are read the same way as a `.vpk` or a `.gma`.

A texture resolves in this order: a material you picked, a material from the map's own pak, then the built-in fallback.
The texture table names the source of every row, and every fallback face is listed under it.

**Addons.** **Choose addons…** queues several `.gma` or `.vpk` files as rows. Each row has its own tick box and its own
sentence; **Import ticked** reads them one at a time and **Cancel addons** stops before the next row and names every row
it did not read. **Content this map needs** compares the map's textures and models with the paths your addons carry: a
missing row names the game it most likely comes from, and **Copy missing list** puts those rows on the clipboard as text.

**Sounds.** A `soundscripts` file becomes named cues. **Place cue** adds one sound emitter at the world centre with the
cue's volume and loop, so Play hears it. The sound bytes are stored in the browser, so a saved world still has them after
a reload, and a cue whose waves are missing is refused by name.

## What a map import keeps

- Geometry as polygons at the map's own scale, including slopes and cut corners.
- Static props as real models, with their materials.
- Face materials from a VMT: `$basetexture`, `$bumpmap`, `$surfaceprop`, `$color2`, `$translucent`, `$alphatest`, and
  `patch`/`include`. Every other key is ignored on purpose and never stops an import.
- Textures from the map's `pakfile`, or from the addons you queued.
- Sound cues from an addon's scripts, and the sound bytes behind them.
- A report of every lump, texture, model and entity it read, and every one it could not find.

## What it does not do

- **Most faces still fall back on `gm_construct`.** The render audit of 2026-12-11 counts 956,078 visible faces, 219,507
  of them with a real map material and 736,571 (77%) on the fallback colour. A brush's `nodraw` faces have no texture to
  find, so a grey wall is expected on a Source map.
- **A model needs a GLB picked by hand before you can spawn it.** A converted map's own model markers are not placeable
  from the Spawn menu yet, and a model with a missing file is not listed at all.
- **A map is not a voxel world.** The code keeps a voxel bake of an imported map as an opt-in, but the editable form of
  that path is not built, so a GMod map opens as its own polygons and changes by importing it again rather than by
  carving it.
- **A Half-Life 2 campaign map is untested.**
- **Importing does not grant a licence to share the map.** The map, its textures, models and sounds stay on the machine
  that imported them. Do not redistribute Valve or Garry's Mod content without permission.

## Planned features

The roadmap holds 44 tasks and **42 are done (95.5%)**. What is left:

- A voxel and terrain-editable path for imported Source maps, so a map can be carved like a Penteract world. It needs a
  cell size that suits a map tens of thousands of units wide, and materials for the faces with no surface behind them.
- Imported Source models in the Spawn menu, with thumbnails, and a model that names a missing file shown as unavailable
  instead of hidden.

`docs/ROADMAP.md` has the full queue, task by task.

## Docs

- [docs/GMOD-CONVERGENCE.md](docs/GMOD-CONVERGENCE.md) — the user guide and format reference: what works, the measured
  numbers, and what to do when something is refused.
- [docs/ROADMAP.md](docs/ROADMAP.md) — the plugin and import pipeline roadmap, 44 tasks in eight phases. Paths inside it
  that start with `src/`, `tests/` or `docs/` name files in the Penteract repository, which owns the readers.
- [plugin/README.md](plugin/README.md) — the sheet Penteract shows before you install.
- [NOTICE.txt](NOTICE.txt) — the licence notice.

## What is in this repository

| Path | What it is |
| --- | --- |
| `plugin/plugin.json` | The manifest: id `gmod.convergence`, version 0.1.0, Penteract API 2. |
| `plugin/importers/gmod.json` | The Source classname table the import preset uses. |
| `plugin/icons/icon.png` | The 128×128 icon. |
| `plugin/types/penteract-plugin.d.ts` | The plugin API types. |
| `plugin/README.md` | The install sheet. |
| `scripts/make-icon.mjs` | Draws the icon. |
| `docs/` | The user guide and the roadmap. |
| `NOTICE.txt` | The licence notice. |

The package is declarative. It carries no code and no network access: Penteract reads the `.bsp` in a worker, shows a
preview and applies the result. The package supplies the classname table and the icon.

This repository holds no game files, no build output, and no keys or other secrets.

## Development

The readers live in Penteract itself, under `src/plugins/source/`, because they run in the editor rather than in the
package. From a Penteract working copy:

```sh
npm.cmd run typecheck
npx vitest run tests/source-lzma.test.ts tests/source-pak.test.ts
npx playwright test tests/plugin-source-real-map.spec.ts
```

## Licence

MIT. See [LICENSE](LICENSE).
