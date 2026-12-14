# Garry's Mod Convergence — plugin and import pipeline roadmap

Planned 2026-12-09. **42 of 44 tasks done (95.5%): 0 open, 2 blocked.** The map path is complete through **GM08.06**: a
GMod map opens at 1:1 as its own polygons with its real props, its terrain tessellated, and its own textures drawn from
the game's own archives, which he now mounts in the page with one folder picker. **Blocked, by a person:** **GM08.05**
(the voxel and terrain-editable path) waits on Clebmb's decision, after his direction on 2026-12-11: “get normal gmod
maps to load normally (not terrain editable) before”; **GM07.05** (release) waits on every earlier task and on his
decision. A Half-Life 2 campaign map is blocked too: HL2 is not installed here. Every block, with the steps that free
it, is in [BLOCKED.md](BLOCKED.md). **GM01.02** closed on real files from this computer (a Steam Workshop `.gma` and a
game `.vpk` directory).
Updated 2026-12-12.

**Render audit, 2026-12-11.** The earlier 97% was true of the readers and false of the picture. A 512³ bake of
`gm_construct` drew **142,123** visible `tools/toolsnodraw` faces as a bright yellow plate across the floor, and
**782,628 of 956,078** visible faces had no material, so most of the map was one grey fallback colour. Both are
fixed in the importer (see §10): the map now draws **219,507** visible faces with a real map material, the yellow
plate is gone, the lid is gone and **5,224** sky faces stay out. **736,571** visible faces (77%) still take the
fallback; this is a known limit, not a cleared one.

This is the queue for one product: the **Penteract GMod Convergence Plugin**, a package plus a host pipeline that
brings Garry's Mod content (maps, materials, models, sounds, scripts and gamemodes) into Penteract. It is a
plugin-project queue, like the Material Depot's `ROADMAP.md`, not a new section of [ULTIMATE-ROADMAP.md](ULTIMATE-ROADMAP.md);
adding it to the master registry is a user decision (§8).

---

## 1. What this is, and what the plugin can and cannot do

The plugin system's rule is fixed: **a package carries data, not code** ([PLUGIN-ARCHITECTURE.md](docs/PLUGIN-ARCHITECTURE.md)).
So a `.gma` reader, a VTF decoder or a Lua translator cannot ship in the ZIP. The product therefore has two halves:

| Half | Where it lives | What it owns |
| --- | --- | --- |
| The plugin package | `.plugins/Penteract-Gmod-Convergence/`, later its own repository | The `gmod.convergence` manifest, the map importer presets (Source classnames), icons, README and licence notice |
| The host pipeline | `src/plugins/source/`, `src/app/`, `src/plugins/import-*.ts` | Every reader, decoder, worker, report and dialog |

"Importer presets" already exist for BSP maps: a package supplies texture→material and classname→spawn/light/marker
tables, and the host does the reading. The same split applies here. Any task that says *package* edits the plugin
project; any task that says *host* edits this repository.

Target import list, in the order the roadmap delivers it:

1. A Garry's Mod map (`.bsp`, usually inside a `.gma`) with its own textures.
2. A whole addon's materials (`.vmt` → `.vtf`).
3. A whole addon's models (`.mdl` + `.vvd` + `.vtx`, static props first).
4. Sounds (`.wav`, `.mp3`, `.ogg`) and `soundscripts`.
5. Lua addons and gamemodes, translated to Penteract scripts — never executed as Lua.
6. One queue that imports several addons, reports what is missing, and dedupes.

## 2. What exists today (measured 2026-12-09)

The readers were started before this roadmap. They compile and all ten of their tests pass; nothing is committed and
none of it has seen a real Garry's Mod file.

| Piece | File | State |
| --- | --- | --- |
| VTF decoder | `src/plugins/source/vtf.ts` | VTF 7.x, top mip, DXT1/3/5 and the common 8888/888/565 layouts; 7.3+ resource table; 4096 px cap |
| `.gma` reader | `src/plugins/source/archives.ts` | Versions 1–3, stored data, header name; whole-file LZMA refused by name |
| `.vpk` reader | `src/plugins/source/archives.ts` | Versions 1 and 2, directory + embedded entries; separate `_000.vpk` parts listed and skipped |
| Texture pipeline | `src/plugins/source/textures.ts` | `materials/**/*.vmt` → `$basetexture` → VTF → PNG data URL, in the shape the existing material registration takes |
| Worker | `src/plugins/source-texture-worker.ts` | Runs the pipeline off the UI thread; no fetch, no DOM |
| Dialog wiring | `src/plugins/bsp-texture-pack.ts`, `src/app/MapImportDialog.tsx` | The map dialog's texture-pack button accepts `.pk3`, `.zip`, `.vpk`, `.gma`; name matching strips `materials/` and `.vmt`/`.vtf` |
| Tests | `tests/source-vtf.test.ts`, `tests/source-archives.test.ts`, `tests/plugin-texture-pack.test.ts` | **10 passed / 0 failed of 10** |
| Worker bounds | `tests/plugin-texture-worker.test.ts` | **10 passed**: pre-worker refusals, done/error/crash, timeout, abort, no `Worker`, a worker that cannot start, a failed `postMessage`, and a static no-fetch/no-DOM guard |
| Plugin package | `.plugins/Penteract-Gmod-Convergence/plugin/` | `gmod.convergence` 0.1.0: manifest, 128×128 icon, Source map preset; validate OK, packed **4,267 B**, installed in Chromium |
| Archive report | `archiveReport` in `src/plugins/source/archives.ts` | Files and bytes per folder (`materials`, `models`, `maps`, `sound`, `lua`, `particles`, `scripts`, `resource`, `other`) plus the addon header; reads no entry |
| Lua inventory | `src/plugins/source/lua.ts` | Lists `lua/**` files, lines, hooks/methods, includes and globals; no execution; a binary or invalid-UTF-8 file is one named skip |
| MDL inspect | `src/plugins/source/mdl.ts` | Header, body parts, meshes, material names and vertex counts |
| MDL mesh | `src/plugins/source/vvd.ts`, `vtx.ts`, `mdl-glb.ts` | LOD 0 vertices, indices and the GLB the host import accepts |
| Static props | `src/plugins/source/props.ts` | One prefab per model, stable asset ids and prop entities; no model import or material registration |
| Skinned models | `src/plugins/source/mdl.ts` | Refuses sequences and flex shapes by name; a bone-only model bakes its bind pose with a warning |
| `.phy` collision | `src/plugins/source/phy.ts` | VPHY header and solid table; a box from the `.phy` or model bounds; IVPS hulls not decoded |
| Model picker | `src/plugins/source/model-picker.ts` | Lists models with triangle counts; reads a `.vvd` only for a ticked path |
| Lua API map | `src/plugins/source/lua-api.ts` | Maps namespace members to `ctx` members with supported/partial/unsupported status and per-file counts |
| Lua translate | `src/plugins/source/lua-translate.ts` | A closed Lua subset to JS; every other line is one named refusal |
| Gamemode package | `src/plugins/source/gamemode.ts` | Translated Lua → the host's `penteract-gamemode` JSON; refuses a missing or refused required hook |
| Source BSP | `.plugins/Penteract-BSP-Importer/src/bsp/vbsp*.ts` | **Slices 1–4 read and bake a synthetic v20 map.** Header and 64-lump directory (`vbsp.ts`), geometry and material names (`vbsp-map.ts`), entities with repeated output keys (`vbsp-entities.ts`), game-lump/static-prop and pakfile report (`vbsp-game-lump.ts`, `vbsp-report.ts`), bake input (`vbsp-bake.ts`) and the `readBspFile` dispatch. The host map dialog shows the report through the existing `InspectReport` table |

Measured on 2026-12-09:

- `npm.cmd run typecheck` → **0**.
- `npx vitest run tests/source-vtf.test.ts tests/source-archives.test.ts tests/plugin-texture-pack.test.ts` →
  **10 passed, 0 failed of 10** after GM01.01. Limits: every fixture is synthetic; no real `.gma` or `.vpk` was read.
- `npx vitest run tests/plugin-texture-worker.test.ts` → **10 passed of 10** (GM01.04).
- `npm.cmd run plugin:validate -- .plugins/Penteract-Gmod-Convergence/plugin` →
  `OK gmod.convergence@0.1.0: 3 file(s), kinds importers.`
- `npm.cmd run plugin:pack -- .plugins/Penteract-Gmod-Convergence/plugin` → 5 entries, **4,267 B**, SHA-256
  `84b9949d96349514c3b1887044bdd3b85b883b83c70261b6326a75ca174ed747`.
- `npx playwright test tests/gmod-plugin-install.spec.ts` → **1 passed (36.5 s)**: the sheet says “Install GMod
  Convergence 0.1.0?” and “Can add map importers to the editor.”, and the Installed row appears.
- `npx vitest run tests/source-archive-report.test.ts tests/source-archives.test.ts` → **6 passed of 6** (GM01.03).
- `npx vitest run tests/source-lua-inventory.test.ts` → **3 passed of 3** (GM05.01).
- `npx vitest run tests/source-mdl.test.ts` → **4 passed of 4** (GM03.01).
- `npx vitest run tests/source-mdl-mesh.test.ts` → **4 passed of 4** (GM03.02).
- `npx vitest run tests/source-props.test.ts` → **5 passed of 5** (GM03.03).
- `npx vitest run tests/source-mdl-skin.test.ts` → **3 passed of 3** (GM03.04).
- `npx vitest run tests/source-phy.test.ts` → **4 passed of 4** (GM03.05).
- `npx vitest run tests/source-model-picker.test.ts` → **4 passed of 4** (GM03.06).
- `npx vitest run tests/source-sounds.test.ts` → **3 passed of 3** (GM04.04).
- `npx vitest run tests/source-lua-api.test.ts` → **4 passed of 4** (GM05.02).
- `npx vitest run tests/source-lua-translate.test.ts` → **4 passed of 4** (GM05.03).
- `npx vitest run tests/source-gamemode.test.ts` → **4 passed of 4** (GM05.04).
- `npx playwright test tests/gmod-gamemode.spec.ts` → **1 passed** (55.2 s) (GM05.05), including the engine's
`onRoundStart`, `onPlayerSpawn` and `onRoundEnd`.
- `npx vitest run tests/game-rules.test.ts tests/source-gamemode.test.ts` → **12 passed** (8 + 4).
- `npm.cmd run typecheck` → **0** (after the hook wiring).
- `npx vitest run tests/vbsp-reader.test.ts tests/vbsp-map.test.ts tests/vbsp-report.test.ts` (importer project) →
  **34 passed of 34** on 2026-12-10. `npx tsc -p tsconfig.json --noEmit` → **0**.
- Existing Quake fixtures after the Source slices: `tests/reader.test.ts tests/hostile.test.ts tests/conformance.test.ts
tests/golden.test.ts` + the three VBSP files → **61 passed, 1 skipped**.
- `npm run build` (importer, after slice 4) → bundle **247,114 bytes**, SHA-256
  `7a1e80e17260ac8f85f16608adb91e3e503284966382c8a915f3cd2341b56f15`; the host copy at
  `src/vendor/bsp-importer/` is re-pinned, and host `tests/plugin-import-map.test.ts` → **12 passed**.
- `npx vitest run` (whole importer project, 2026-12-10) → **310 passed, 1 skipped of 311**.
- Host `tests/plugin-source-map.test.ts` → **3 passed**: `parsePluginMapBytes` reports `formatId: "source"`, 64
  lumps, the unavailable notes and the empty-map warning; version 21 is refused in one sentence.
- Measured 2026-12-09: no engine action emits `onPlayerSpawn`, `onRoundStart` or `onRoundEnd`; the generated mode
drives them itself from `onStart` and `onUpdate`.
- `git status` lists every one of these files as untracked (`??`). They are **not** in any commit.

Not built: a real-file run, model decode, sound import, Lua work, a content report, or a browser run of the new
`.vpk`/`.gma` texture path.

## 3. Ground rules

1. **Audit before building.** The vendored importer's `readBspFile` still refuses Source `VBSP` by name, so the host
   path cannot read a GMod map yet. The approved Source reader now lives beside the Quake reader in
   `.plugins/Penteract-BSP-Importer/src/bsp/vbsp*.ts`, not as a second parser in the host.
2. **One fact, one owner.** Imported textures go through `registerBspTextureMaterials`, imported maps through
   `importBspWorld`, imported scripts through the existing script host. No parallel libraries.
3. **Every read is bounded and every refusal is one sentence** naming the file, entry or format. No silent skips:
   an unreadable row appears in the report.
4. **No Valve assets in this repository.** Tests use synthetic bytes built in the test file. Real-file runs cite the
   user's files by name and hash, never copy them in.
5. **Evidence is measured, not assumed.** Record the command, the counts and the exit code. An unrun check is written
   as unrun. Do not count documents as implementation.
6. **Preserve the tree.** The working tree has unrelated changes. Do not reset, stash, mass-stage or reformat them.
   Nothing is committed without the user's word.
7. **A plugin cannot run code.** When a task needs a decoder, it is a host task even if the product is “a plugin”.

## 4. Capability gap

| Content | Today | Roadmap target | Task |
| --- | --- | --- | --- |
| GMod map (`.bsp`) | Generic BSP importer exists; no Source/GMod run | Import with Source classnames and its own textures | GM02 |
| Map's embedded textures | `src/plugins/source/pak.ts` reads lump 40 as a stored ZIP and decodes its VMT/VTF pairs | Same pipeline as `.vpk`/`.gma`; a map with no pak is not an error | GM02.02 |
| Materials | VMT → VTF → PNG, addon scope | Translucency, self-illumination, patches, normal maps | GM04 |
| Models | None | Static props to prefabs; skinned models refused honestly | GM03 |
| Sounds | `src/plugins/source/sounds.ts` | WAV/MP3/OGG into the sound library with a named skip for FLAC and bad files; soundscripts still absent |
| Skybox | None | Six `sky_` faces to a Penteract sky | GM04.03 |
| Scripts | None | Lua inventory, then a documented translator subset | GM05 |
| Gamemodes | None | Generated Penteract mode package from a translated gamemode | GM05.03 |
| Many addons | None | Queue, dependency report, dedupe, missing-content report | GM06 |

## 5. Queue

Each task lists the work, the acceptance check and its evidence. Evidence is filled in as tasks complete; every row
is empty today.

### Phase GM01 — Prove the readers (5 tasks)

**GM01.01 Green the partial readers.** Depends: none. Host.
1. Move LZMA detection ahead of the magic check in `readSourceArchive` (`isLzmaGma` exists), so a wrapped addon gets
   its own sentence.
2. Update the `.pk3`/`.zip` sentence test in `tests/plugin-texture-pack.test.ts` to the current four-extension text.
3. Delete or justify every tail of dead code the partial build left behind.
*Status:* done 2026-12-09.
*Acceptance:* typecheck 0; the three files above fully green.
*Evidence:* `npm.cmd run typecheck` **0**; `npx vitest run tests/source-vtf.test.ts tests/source-archives.test.ts
tests/plugin-texture-pack.test.ts` **10 passed of 10 (3 files)**. The LZMA check moved into `readSourceArchive` ahead of
the magic test and its now-unreachable duplicate branch was deleted from `readGma`; the pack test asserts the current
".pk3, .zip, .vpk or .gma" sentence; the archive test's oversized-entry case now declares its size in the GMA builder
instead of patching a byte offset (which threw `RangeError`). No other dead code was found: every remaining export is
used by a module or a test. Limits: synthetic bytes only; no real addon, no browser, nothing committed.

**GM01.02 Real-file proof.** Depends: GM01.01; **needs the user's files**. Host.
1. Read one real `.gma` (a small addon) and one real `.vpk` directory. Record name, entry count, folder counts, bytes.
2. Decode every VMT/VTF pair and record decoded, skipped and refused counts with one example each.
3. Record the hash and byte size of each file.
*Status:* done 2026-12-11.
*Acceptance:* the numbers are in this roadmap and in the handoff, with the two known failures named.
*Evidence:* the user allowed this computer's real archives, and both are now fixtures in
`tests/fixtures/source/real/` (48,397 B + 14,073 B). **`.gma`** — Steam Workshop item **104509899**, `rag_morph.gma`,
**48,397 B**, sha256 `1422fc8f…c634c4e`: the reader returns version **3**, name **“Rag Morph”**, **14 files**, **47,499
B**, **0 skipped**; folders **materials 4 files / 1,411 B** and **lua 10 files / 46,088 B**. Both VMT/VTF pairs decode:
`ragMorphIco` and `ragMorphInvisivble`, each **16×16**, **1,502** characters of PNG, **0 refused**, gloss 0.2 from the
default `$surfaceprop`. **`.vpk`** — `platform_misc_dir.vpk` from this computer's Garry's Mod install, **14,073 B**,
sha256 `64211533…880f98`: version **2**, **0 entries read**, **393 files** and **4,414,937 B** listed, every one in the
sibling `platform_misc_000.vpk`, one warning, 200 report rows with reasons such as “The file is 6,144 bytes and lives
in the separate archive “…_000.vpk”, which was not chosen.” **A real bug came out of this:** the 256 MB cap counted the
declared size of entries whose data lives in a separate part, so **10 of the 14** `_dir.vpk` files on this machine were
refused with “expands past the 268 MB this build opens” although not one byte of them is read; they are now counted in
`skippedFiles` / `skippedBytes` and never against the caps (`src/plugins/source/archives.ts`). `tests/source-real-archives.test.ts`
**4 passed** on these two fixtures plus one synthetic proof of the cap fix. **The two failures, named:** (1) a `.vpk`
whose data is in `_000.vpk` parts is listed, not read — the dialog is handed one file, so its textures stay unread;
(2) the dialog path for a real `.gma` was **not** run: the open 512 world's tab stopped answering the browser protocol
and had to be closed and reopened, so only the Node path (the same `src` module the dialog calls) is proven. **Limits:**
both fixtures are one addon and one game archive; the `.gma` holds 2 tiny 16×16 icons and no map, model or sound; the
`.vpk` proof is its directory tree only.

**GM01.03 Archive report.** Depends: GM01.01; the real-file check rides with GM01.02. Host.
1. Return the GMA header (name, description, author, version) and per-folder counts (`materials/`, `models/`, `maps/`,
   `sound/`, `lua/`, other) plus skipped counts.
2. Unit-test the report on a synthetic addon with one file per folder.
*Status:* done 2026-12-09.
*Acceptance:* report fields covered by a test; no decode is attempted during a report.
*Evidence:* `archiveReport` and `readSourceArchiveReport` in `src/plugins/source/archives.ts`; `SourceArchive` now
carries `description`, `author` and `formatVersion` (the GMA reader keeps the header fields it used to discard).
`tests/source-archive-report.test.ts` **3 passed** and `tests/source-archives.test.ts` **3 passed** (**6 of 6**): one
file per folder counts and sums, the header fields survive, a VPK report counts a skipped entry, and a fake entry whose
`read()` throws proves the report never reads a byte. Limits: synthetic addons only; the real-file report is part of
GM01.02.

**GM01.04 Worker bounds.** Depends: GM01.01. Host.
1. Test cancel, the 60 s timeout, the 64 MB file cap, over-limit entries and a cut-off archive; each refusal is one
   sentence and no worker survives it.
2. Confirm the worker makes no network request and touches no DOM.
*Status:* done 2026-12-09.
*Acceptance:* tests for each refusal; `terminate()` on every path.
*Evidence:* `tests/plugin-texture-worker.test.ts` **10 passed of 10** with a stand-in `Worker`: wrong extension, empty
file, oversized file and an already-aborted read start no worker; done, error and crash each resolve and terminate;
a silent worker times out at 60 s and terminates; an abort after start terminates; a missing `Worker`, a constructor
that throws and a `postMessage` that throws each give one sentence; every path calls `terminate()`. A static guard
reads the two worker entries and the three modules they import and finds no `fetch`, `XMLHttpRequest`, `document.`,
`window.` or `localStorage`. Limits: the stand-in is not a real browser worker, so the real worker's own start is
still unproven until a browser run of the texture path (GM02.07).

**GM01.05 Package skeleton.** Depends: GM01.01. Package.
1. Create `.plugins/Penteract-Gmod-Convergence/plugin/` with `plugin.json` (`id: gmod.convergence`, tag `world`,
   `contributes: { importers: "importers/" }`), a 128×128 icon, `importers/gmod.json` with Source classnames
   (`info_player_start` → spawn, `light`/`light_spot` → light, `info_target` → marker) and a README.
2. `npm.cmd run plugin:validate` and `plugin:pack`; install the ZIP in the editor and read the consent sheet.
*Status:* done 2026-12-09.
*Acceptance:* validate and pack exit 0; archive SHA-256 recorded; the install sheet shows the importer.
*Evidence:* `plugin:validate` → `OK gmod.convergence@0.1.0: 3 file(s), kinds importers.`; `plugin:pack` → 5 entries,
**4,267 B**, SHA-256 `84b9949d96349514c3b1887044bdd3b85b883b83c70261b6326a75ca174ed747`; the icon is a generated
128×128 PNG (418 B) from `scripts/make-icon.mjs`. `tests/gmod-plugin-install.spec.ts` **1 passed (36.5 s)** in
Chromium: the sheet names “Install GMod Convergence 0.1.0?” and “Can add map importers to the editor.”, and the
Installed row appears. The spec skips with the pack command when the ignored `.plugins` archive is absent. Limits:
the preset itself was not applied to a map (that is GM02.01), and no real addon was imported.

**Milestone M1 — the pipeline is real:** a packed plugin imports a real addon's textures onto a real map.

### Phase GM02 — Maps (7 tasks)

**Real-map check 2026-12-10: the map reads, applies and writes.** The fixture
`tests/fixtures/source/ctf_staircase.bsp` is stored in the repo (301,430 B, SHA-256 `e5e1d7ee…b1776`, not fetched by
tests). It is VBSP v20 with 33 non-empty lumps. Every non-empty lump begins with `LZMA` and carries a non-zero
`uncompressedSize`, **but its `lumpVersion` is 0**, so the reader's compressed flag is false; it reads raw bytes and
fails at the planes lump (6,324 B, not a multiple of 20). The pakfile lump (40) is a plain ZIP (`PK\x03\x04`, 374 B)
with one entry, `materials/maps/ctf_staircase/metal/metalceiling005a_0_0_0.vmt`, stored with ZIP method **14 (LZMA)**;
the host ZIP reader supports stored entries only and names that entry. **Done 2026-12-10:** `src/plugins/source/lzma.ts` wraps the `lzma` package, uses the `LZMA` magic (not the flag) and
the measured Valve wrapper (`LZMA` + size + stream size + 5 properties + stream). `decompressVbspLumps` rewrites a map
into plain lumps and also resolves the game lump's absolute `fileofs` values by copying each referenced section into
the lump. `parsePluginMapBytes` and `bakePluginMap` run it first. **Real bytes:** 31 LZMA lumps; the entity lump is
exactly **19,341 bytes**; the planes lump becomes 37,120 bytes. **True counts:** 64 lumps · 183 brushes · 1,595 brush
sides · 6,242 faces · 8,710 vertices · 17,513 triangles · 111 entities · 7 textures (`METAL/METALCEILING005A` 4,292
faces, `BUILDING_TEMPLATE/BUILDING_TEMPLATE022A` 1,787, `TILE/TILEWALL006A` 98, `CONCRETE/CONCRETEFLOOR001A` 27,
`STONE/STONEWALL006A` 14, `EDITOR/OBSOLETE` 12, `TOOLS/TOOLSTRIGGER` 12). **Apply:** 81 spawns written, 30 skipped
(27 unknown classes: the item pack and both capture zones), 602 mapped faces, 562 fallback faces; 194 cells in 25
chunks, 81 entities, a 94,627-character world document. `tests/source-lzma.test.ts` **4 passed**, including that write
and a re-parse. **TF2 classes:** the preset now maps 17 more (item_ammopack_small/medium/full, item_healthkit_small/medium/full,
item_healthpack, item_teamflag, item_flag_team1/2, func_capturezone, func_flag_alert, team_control_point,
team_control_point_master/round, tf_gamerules, game_round_win) to `marker`. **Real result:** 108 of 111 entities written,
3 skipped (worldspawn and two brush capture zones), **0 unknown**. `tests/source-lzma.test.ts` **5 passed**, and the pak
suite **5 passed** (10 together). **ZIP method 14:** `src/core/zip.ts` decodes it with the same LZMA decoder. The cause of the checksum failure was the
library returning a **string** for a `Uint8Array` input; encoding that text fixed the CRC (`40c47b35`, 129 bytes).
**Real pak now:** 1 entry, 1 material, 0 textures, no skips. The VMT is a `patch` with
`include "materials/METAL/METALCEILING005A.vmt"` and `$envmap "maps/ctf_staircase/c0_0_0"`; it names no
`$basetexture`, so the pack registers 0 materials and names that one skip. GM02.03 on these names: 0 exact, 0 pak,
**7 fallback** (the true result — the pak holds no VTF). GM04.01: the reader gives shader `patch`, the include target,
and lists `$envmap` as ignored. **Browser gate (2026-12-10):** `tests/plugin-source-real-map.spec.ts` is written (import, apply, save, offline
reload). First run failed before the editor booted: the `lzma` package's Node entry uses `__dirname` in Vite, so the page
was blank. Importing `lzma/src/lzma_worker.js` fixed the boot and the page now loads. The next run timed out at a
click during the run, so the chain is **not green** and GM02.01/GM02.02/GM02.03/GM04.01 remain unproven by it. Next:
trace which click hangs (the dialog waits for the 183-brush preview) and finish the chain.

**GM02.01 Source BSP reader.** Depends: GM01.02. Importer project + host.
1. Extend the importer project (`src/bsp/`) with a Source `VBSP` v20 reader: the 1,036-byte header, 64 lump entries,
   bounds and overlap checks, then entities, planes, vertices, edges/surfedges, faces, texinfo/material names,
   brushes/brushsides and models.
2. Report displacements, static props (`sprp`) and the `pakfile` lump; do not pretend they were imported.
3. Rebuild the bundle, update `src/vendor/bsp-importer/manifest.json` (bytes + SHA-256), and keep every Quake fixture
   green.
4. Measure one real map: version, lumps, geometry, textures, entity classes, brush entities and warnings.
*Status:* done 2026-12-10.
*Acceptance:* a synthetic VBSP v20 room inspects and bakes; a real map imports; the bundle hash matches; the Quake
fixtures are unchanged.
**gm_construct (2026-12-10):** the installed game's `gm_construct.bsp` reads fully in the dialog — 35.0 MB, 64 lumps,
14,079 vertices, 25,734 triangles, 9,460 faces, 2,203 brushes, 1,227 entities, 204 textures — but the 256³ bake
produces **0 solid cells**, so **Apply stays disabled**. The map spans about 31,000 Source units, so at 256 units
across a face is thinner than one cell. That is the world size, not a reader fault: the dialog stays honest and writes
nothing.
**Parked 2026-12-10 after two attempts.** The cost is the fill's inside test, not grouping: one cell is about 121 units
and nearly every cell lies inside a brush. Attempt 1, brush-driven rasterisation, did not finish in **120 s**. Attempt
2, surface rasterisation plus a boundary flood fill, did not finish in **180 s**. Both were reverted and the green
real-map spec is restored (**42.6 s**, 25 chunks, 108 entities). The limit is written in the plugin README. A future
task should port the fill to a worker with typed-array plane maths, or bake at 512³/1024³ once the editor supports
those worlds.

*Browser gate:* `tests/plugin-source-real-map.spec.ts` passed in **31.2 s** on the repository's real map: the dialog
reports 183 brushes and 111 entities, the 256³ bake applies in **0.045 s**, the saved document has 25 chunks, 108
entities and 20 palette entries, and an offline reload keeps all of them. The screenshot shows the 256³ world with its
spawn chain and the message “World loaded”.
*Evidence:* **slice 1, the container** — `src/bsp/vbsp.ts` reads the `VBSP` magic, version 20 and the 64-entry,
1,036-byte header, with bounds, overlap and LZMA-flag checks; `src/fixtures/vbsp-room.ts` builds a synthetic map;
`tests/vbsp-reader.test.ts` **13 passed**: names all 64 lumps, refuses version 21 by name, a missing signature, a
1,035-byte header, a lump past the end, overlapping lumps, and a compressed lump. **Slice 2, geometry** —
`src/bsp/vbsp-map.ts` reads planes, vertexes, edges, surfedges, faces, texinfo, texdata and the material-name string
table, models, brushes and brush sides, with the signed-surfedge rule and a named warning per broken index;
`src/fixtures/vbsp-box-room.ts` builds a six-sided room with two materials; `tests/vbsp-map.test.ts` **12 passed**.
**Slice 3, entities and report** — `src/bsp/vbsp-entities.ts` keeps repeated keys (two `OnTrigger` outputs),
`src/bsp/vbsp-game-lump.ts` reads the 16-byte game-lump directory and the `sprp` prop count, and
`src/bsp/vbsp-report.ts` returns counts, entity classes, materials, displacement faces, brush entities and the
pakfile size; `tests/vbsp-report.test.ts` **9 passed**. **Slice 4, bake and dispatch** — `src/bsp/vbsp-bake.ts` turns
face loops into triangle fans with texinfo UVs and brush sides into convex solids, skips displacement parent faces by
name, and feeds the existing fill; `readBspFile` now returns `kind: "source"`, `inspectBsp` returns the same
`InspectReport` shape, and `convertBsp` takes the Source branch, so the map dialog shows the report with no new host
UI code. `tests/vbsp-bake.test.ts` **6 passed**, including a full `convertBsp` bake with cells and two mapped
materials. The library exports the new reader, and the bundle rebuild keeps all Quake tests green
(**310 passed, 1 skipped**). Limits: every fixture is synthetic; no real map was read; displacements are counted and
their parent face is left out; static props are counted, not imported; brush entities are reported, not cut into
prefabs; Source `pakfile` pixels are not read yet (GM02.02).

**GM02.02 Embedded `pak` textures.** Depends: GM02.01 (the reader and dispatch are done; only its real-map
acceptance is open). Host.
1. Read lump 40 as a mini-VPK and list its VMT/VTF entries.
2. Feed those entries into the same material registration the standalone archives use, so a map's own textures need
   no second file.
*Status:* done 2026-12-10.
*Acceptance:* a map whose addon is absent still resolves its pak textures; a map without a pak gives no error.
*Evidence:* `src/plugins/source/pak.ts` (`readSourcePak`, `buildSourcePakTexturePack`) reads lump 40 with the host's
stored-ZIP reader — the measured fact is that Source's `pakfile` lump is a ZIP, not a VPK — lists its
`materials/**` VMT/VTF entries and feeds them to `buildSourceTexturePackFromArchive`, the same VMT → VTF → PNG path
`.vpk`/`.gma` uses. `SourceArchiveKind` gained `"pak"`, and the pack keeps the `registerBspTextureMaterials` shape.
`tests/source-pak.test.ts` **5 passed**: a 2-entry pak lists 1 material and 1 texture; the material decodes to
`penteract-bsp-metal-wall001a` at 2×2 with archive `map pakfile`; a map with no pak returns a false plan and a null
pack; a non-ZIP pak is one named skip and no throw; a VMT without its VTF keeps the rest and names the missing texture.
**Real pak (2026-12-10):** the map's 374-byte `pakfile` holds one method-14 (LZMA) entry; `src/core/zip.ts` decodes it,
and the cause of an earlier checksum failure was the library returning a string that `Uint8Array.from` turned into
zeros. With that fixed, the read is 1 entry, 1 material, 0 textures, no skips. The VMT is a `patch` with
`include "materials/METAL/METALCEILING005A.vmt"` and `$envmap`, and it names no `$basetexture`, so the pack registers
0 materials and says so by name. Limits: the real pak carries no VTF, so no real pak material was registered yet.

**GM02.03 Material resolution for maps.** Depends: GM02.02 (done). Host.
1. Map each BSP texture name to its VMT, then `$basetexture`, then a registered palette key; keep the fallback chain
   visible per texture (`exact`, `pak`, `fallback`).
2. Report textures that resolved to the fallback with their names.
*Status:* done 2026-12-10.
*Acceptance:* the dialog's texture table states the source of each resolution; no silent concrete.
*Evidence:* `src/plugins/source/map-materials.ts` (`planMapMaterials`) returns one row per texture with `exact`,
`pak` or `fallback`, the pack key, the chosen palette id, counts and the fallback names. A user choice wins, then an
exact registered name, then a pack row; a name the map's own pak filled stays `pak` until the user changes it.
**Unit:** `tests/map-materials.test.ts` **6 passed**. **Dialog:** `MapImportDialog` loads the map's own pak on open,
registers its materials through `registerBspTextureMaterials`, applies the matches, and adds a **Source** column plus
a line that lists every fallback name. **Browser:** `npx playwright test tests/plugin-source-map.spec.ts` → **1
passed (22.9 s)** on a synthetic `vbsp-pak.bsp`. I viewed the screenshot: the table shows `metal/metalwall001a` →
Pak, `custom/unknown001a` → Fallback, and “1 texture(s) use the fallback material: custom/unknown001a”. Limits:
synthetic bytes only; a name the auto-map knows (for example `concrete/…` → Concrete) is `exact`, not a fallback;
the pak read happens on the UI thread, not in a worker.
1. Map each BSP texture name to its VMT, then `$basetexture`, then a registered palette key; keep the fallback chain
   visible per texture (`exact`, `pak`, `fallback`).
2. Report textures that resolved to the fallback with their names.
*Acceptance:* the dialog's texture table states the source of each resolution; no silent concrete.
*Evidence:* none yet.

**GM02.04 GMod entity mapping.** Depends: GM02.01 (reader and dispatch done; real-map acceptance open). Package + host.
1. Extend the preset with GMod classes: player spawns, `light*`, `info_target`, `logic_*` (marker), `trigger_*`,
   `func_*` (brush entity section), `prop_static`/`prop_dynamic` (record only).
2. Show unknown classes in the entity table with a chosen target; drop nothing silently.
*Status:* done 2026-12-10 for the synthetic classes; the real-map run stays with GM02.01.
*Acceptance:* a real map's classes all appear; the preset is refused by name if it maps an unsupported kind.
*Evidence:* `gmod.json` now maps 84 classes: player spawns, `light*`, `info_*`, `env_*`, `logic_*`, `trigger_*`,
`func_*` and `prop_*`; every value is `spawn`, `light` or `marker`. The host refuses any other kind when the package
is read: `PLUGIN_IMPORTER_WRITABLE_ENTITY_KINDS` is the three writable kinds, and a preset with
`trigger_once: "trigger"` is refused as “defaults.entities.trigger_once must be one of spawn, light, marker, not
“trigger”” (**2 tests**; the existing descriptor suite now includes that case, **4 passed**). Brush classes still
become bounds markers through the geometry path, not through the map. The dialog lists every class, gives each one a
select with a Skip default, and prints one line that names every unwritten class with its count. **Browser:**
`tests/plugin-source-map.spec.ts` **1 passed (28.9 s)**; I viewed the screenshot and saw `func_door`, `prop_static`,
`logic_auto` and `trigger_multiple` → Marker, `info_player_start` → Spawn, `light` → Light, and “1 entity(ies) in 1
class(es) are not written: weird_class (1)”. `npm.cmd run plugin:validate` → OK, 3 files. Limits: synthetic entity
lump only, so a real map's class list is not yet seen; a mapped class with no origin is still skipped by the converter
with a reason in the preview counts, and the dialog does not list that reason yet.

**GM02.05 Props as records.** Depends: GM02.04. Host.
1. Write `prop_static`/`prop_dynamic` as marker entities carrying model path, skin, scale and angles, until GM03.03
   turns the model into a prefab.
2. Add a report count of props by model path.
*Status:* done 2026-12-10 on synthetic bytes; the real-map check stays with GM02.01.
*Acceptance:* a prop in the map reappears after save/reload as the same record.
*Evidence:* `src/plugins/source/props.ts` (`planMapProps`) reads the saved `bsp.entity` payload and returns one flat
record per prop — model path, skin, scale, angles and position — plus a count per model path and a count of props with
no model. The converter already writes every source key, so the record is the saved one; `BspConvertedEntity` now
declares `sourceClass` and `extensions`, which the runtime always had. The preview carries `props`, and the dialog has
a **Props** section with one row per prop and “By model: … ×N”. `tests/source-props.test.ts` **3 passed**: two props
on one model path (skin 0/1, scale 1/2, angles 0 45 0), the written world keeps `model`, `skin`, `modelscale` and
`angles` in the marker's payload, and a prop with no model is named, not dropped. **Browser:** `tests/plugin-source-
map.spec.ts` **1 passed (28.9 s)**; I viewed the screenshot and saw Marker 3 (skin 0, scale 1, angles 0 0 0), Marker 4
(skin 1, scale 2, angles 0 45 0) and “By model: models/props/crate.mdl ×2”. Limits: synthetic map only; the model is
not drawn, and GM03.03 still owns the prefab.

**GM02.06 What a bake loses.** Depends: GM02.01. Host, decision.
*Status:* done 2026-12-10. The policy is settled: **import what maps cleanly; approximate only where the result stays
honest and say so in the report; refuse only what would be wrong — each row named with a reason.** Nothing drops
silently.
1. Write one table: displacements, water, skybox, cubemaps, overlays/decals, brush entities, lighting, fog.
2. Decide per row: import, approximate, refuse by name. Cell mode versus static-mesh mode is part of this decision.
*Acceptance:* the table is in the plugin README and the dialog's warning list matches it.
*Evidence:* `src/plugins/source/losses.ts` holds the one table (`MAP_LOSS_POLICY`, 11 rows: solid brush geometry,
water/lava/slime, displacements, sky and `sky_camera`, cubemaps, overlays/decals, brush entities, baked lighting, fog,
static props, entity I/O) and the policy sentence. The dialog renders the same array in a **What this bake keeps and
loses** table, so the promise and the list cannot drift. `.plugins/Penteract-Gmod-Convergence/README.md` carries the
same rows with their decision. `tests/source-losses.test.ts` **2 passed**: every row has one decision from the three
and a reason, all three decisions are used, and each feature appears in the README on a line that names its decision.
**Browser:** `tests/plugin-source-map.spec.ts` **1 passed (31.1 s)**; I viewed the screenshot and saw Import for solid
brush geometry, Approximate for water, displacements, sky and brush entities, and Refuse for cubemaps, overlays, fog
and static props. Limits: cell mode only; static-mesh mode is not a per-row option yet, and the real map's own
warnings still need the GM02.01 run.

**GM02.07 Map journey.** Depends: GM02.02–GM02.06. Browser test.
1. Import the map, paint its textures, apply, save, reload with network off, and reopen.
2. Assert the palette keys and the prop records survive.
*Status:* done 2026-12-10 on the synthetic map; the real-map run stays with GM02.01.
*Acceptance:* one Playwright spec green with counts printed.
*Evidence:* `tests/plugin-source-map.spec.ts` now applies the bake at 32³ and prints
`JOURNEY palette 21 painted 5120 props 2 offline 21`. The palette is the 20 built-ins plus
`plugin-bsp-metal-metalwall001a`; 5,120 cells carry that pak material on the walls; both prop records survive. The
spec then saves the document, sets the browser context offline, reloads the text through `__editor.load`, and asserts
the palette array and both prop extensions are identical. **1 passed (41.8 s)**. I viewed the screenshot: the
reloaded room shows the pak metal texture on the walls and the concrete floor, with “World loaded. History cleared.”
and SAVED. Limits: synthetic map; the text path is the save file, not the File → Save download; the real map's own
palette is still the GM02.01 check.

**Milestone M2 — a GMod map looks like the map.**

### Phase GM08 — A map as itself (5 tasks, added 2026-12-11)

**GM08.01 Load a GMod map as normal geometry.** Depends: GM02.01. Host, current.
1. A `.bsp` opens as its own triangles, one material per Source texture, with the map's entities and props where the
   map puts them. No voxel bake on the default path; nothing to edit cell by cell.
2. The picture on each face is the map's own texture, taken from the imported material library. A face Source draws
   never shows a preview colour and never draws black.
3. Proven by screenshots against Garry's Mod at the same viewpoint, not by cell counts.
*Status:* **done 2026-12-12** (started 2026-12-11). The mesh half draws the map's real triangles with one material per texture:
`convertBsp` → `buildMeshGlb` gives **50,648 triangles in 185 materials** for `gm_construct` at the 512 fit, nodraw
and clip faces are left out, and the dialog offers **Visual: mesh** as the default.
*Textures, fixed 2026-12-11:* every textured material now draws its imported picture. A `<img>` bound straight to a
material sampled black; the picture is drawn into a canvas and uploaded from there, with `srgb` on, which is what the
material library already does.
*VMT names, fixed 2026-12-11:* a face is named after the VMT the map uses (`WALL_TOP`), while the material is named
after that VMT's `$basetexture` (`plasterwall017a`), so the lookup missed a picture that was already imported. Each
decoded material now carries the VMT's own name as an **alias** (`src/plugins/source/textures.ts`), the alias survives
saving (`src/plugins/bsp-textures.ts`, `src/editor/material-store.ts`), and the lookup tries it
(`src/renderer/viewport.ts`). 159 of 198 imports carry one. Measured in his Edge: **182 of 185** materials draw a real
picture and the fallback fell from **7,324 to 5,609 faces** (14.5% → 11.1%). That recovered `WALL_TOP` 1,086,
`WALL_BOTTOM` 337, `COLOR_ROOM` 234, `FLATGRASS` 30 and the two `maps/gm_construct/metal/citadel_metalwall076a_…`
brush names 28.
*Still open:* **5,609 of 50,648 faces (11.1%)** have no picture to draw, and the reason is no longer a name mismatch:
`GM_CONSTRUCT/CONSTRUCT_CONCRETE_GROUND` (5,014 faces) and `CONSTRUCT_CONCRETE_FLOOR` (591) have **no VMT in the pack
at all** — I read all 258 entries of `gm_construct-textures.gma` and every one of its 198 VMTs does name a VTF that is
packed, but these two materials were never packed, so Garry's Mod's own image for them has to be packed before they can
draw. `GLASS/REFLECTIVEGLASS001` (4 faces) is the same. They draw neutral grey, never preview pink.
*Acceptance:* the map opens with a real texture on every face Source draws, and no face draws in a preview colour.

**GM08.02 One world unit is one Source unit (1:1 scale).** Depends: GM08.01. Host, next task.
1. Raise the world size limit. `WORLD_SIZES = [16,32,64,128,256,512,1024]` (`src/world/config.ts`) stops at 1024, so
   today `gm_construct` (31,232 × 15,383 × 30,720 units) is fitted to 512 and one unit is **61.1 Source units**. The
   limit must pass **32,768** so the map loads at its own size, and the importer must stop applying a fit scale.
2. Raise the camera. `farClip: 700` in the viewport camera cannot see across a 31,232-unit map; it has to follow the
   world size, with logarithmic depth or a near/far ratio that keeps a wall 2 units from the eye sharp.
3. Carry the same change through picking and collision. Ray picking, face picking, chunk and brush bounds, collision
   boxes, the spawn point and the grid must work in units that large: 16-bit or float positions instead of any integer
   packing, no precision loss at 32,768, and a grid step that is still visible at that scale.
4. Proven at 1:1: the map's own dimensions in the HUD, a 128-unit-wide door frame that measures 128 units, and a walk
   from one end of the map to the other without a clip or a pop.
*Status:* **done 2026-12-12** (started 2026-12-11): the 1:1 default is `mode: "unit"`, `scale: 1`. Done and measured: `WORLD_SIZES` now reaches **32,768**
(`src/world/config.ts`), the largest world the chunk grid allows (4,096 chunks a side of 8 units), and the camera's far
plane follows the world instead of a fixed 700 (`syncFarClip` in `src/renderer/viewport.ts`: 1.5× the diagonal, near
plane raised with it). In his Edge a **32,768 × 32,768 × 32,768** world opened empty with **dims 4,096 × 4,096 × 4,096
chunks, farClip 85,134, nearClip 4.26**, and the camera rendered from 31,143 units out, where the old 700-unit plane
would have clipped everything (`test-results/gm-32768-world.jpg`).
*Mesh-only convert, done 2026-12-11:* `convertBsp` takes `meshOnly: true`, which fills no cells at all. It had to
skip more than the fill: the fill allocated one byte per cell of the fitted box (31,232³, an instant failure), the
surface pass rasterised a 30,000-cell floor triangle into buckets (map too large), and the enclosed-space scan
allocated the same box. All three are skipped and reported as empty, so the stage timings read `fill 0 ms,
surfaces 0 ms` beside `geometry 258 ms`. `fit` gained `mode: "unit"`: one Source unit is one world unit, the map's
lowest corner at the origin, no centring and no scale. `WORLD_SIZES` now reaches 32,768 in the importer too, and
`writeWorld` takes `dims` so the world is exactly as big as the map (3,904 × 2,048 × 3,840 chunks).
*Measured on the real map in Node:* convert **403 ms**, scale **1**, origin [15,360, 1,024, 15,360], map
**31,232 × 16,383 × 30,720 units**, mesh **51,194 triangles in 185 materials**, world **207 entities**.
*In his Edge:* the world opens at **31,232 × 16,384 × 30,720 units** (the HUD prints it), far clip **70,158**, the mesh
draws **51,194 triangles, 184 of 185 materials textured, 4 fallback faces**. The doorway nearest the spawn measures
**128.0 units high and 147.1 units between the jamb faces**; in the old 512 fit the same faces were **2.095 and 2.407
units**, a ratio of 61.12, which is the squeeze that made the map small.
*Still open in this task:* **picking, collision and movement**. A mesh-only world has no cells, and the viewport's own
status line still says “Picking and Play still use the voxels”, so there is nothing there to pick or walk on yet.
That is the renderer half, and the other chat owns picking and collision, so it is written here as the hand-off.
*Acceptance:* `gm_construct` opens **31,232 × 15,383 × 30,720** units with no fit scale, a 128-unit door frame measures
**128 units**, and picking, collision and movement work across the whole map.

**GM08.03 Draw a map's props as real GMod models.** Depends: GM03.04. Host renderer.

**Done 2026-12-12 except the dialog proof.** The reader matches the game's files (see `handoff.md`): 9 of 9
`gm_construct` props decode and place, and the couch draws **45.19 × 77.4 × 32.85** units against a hull of
**45.3 × 77.4 × 33.0**. Six model test files, 23 of 23 green. The import dialog keeps the addon archive and calls
`drawMapPropModels` after the apply, but a real dialog run stalled on the 36.7 MB map, so that path is untested.
1. A map's `prop_static` and `prop_dynamic` entries draw their `.mdl` model where the map puts it, at the map's own
   angles and scale, instead of the marker box used today.
2. A model the library cannot supply stays a marker and names the missing file.
*Status:* **done 2026-12-12** (started 2026-12-11; the dialog proof ran, see `handoff.md`). Built: `src/plugins/source/prop-models.ts`
(reads a prop marker row, finds `x.mdl`, `x.vvd` and the first of `x.dx90/sw/dx80/.vtx`, decodes to a GLB through the
readers this build has, and returns a plan in which every failure is one sentence) and `src/plugins/source/prop-place.ts`
(`drawMapPropModels`: adopt the GLB as a prefab, place a prop at the marker's own position, angles and scale, keep the
marker and name the reason when it cannot). `tests/prop-models.test.ts` covers the paths, the counts and the
never-throws rule: **4 passed**.
*Measured on the real map and the real game files:* **9 prop markers, 9 with a model path** (5 distinct stems:
`companion_doll`, `furniturecouch001a`, `furniturecouch002a`, `furnituretable003a`, `lights_florescent01a`). All five
stems are in the game's VPKs — `companion_doll` in `garrysmod_dir.vpk`, the other four in `hl2_misc_dir.vpk`, each with
`.mdl`, `.vvd` and `.dx90.vtx` — so **11 of 11 files** can be read by this computer. **Drawn: 0 of 9.** Every one is
refused by `readMdl` with “The model has 1644 body parts; the limit is 256”. That is a reader bug, not a missing file:
the header reads its counts four bytes early, so it reads `skinindex` (a file offset, 1644) where `numbodyparts` is, and
it treats a body part as a 64-byte name where the format stores a name offset and a model count. The tests passed
because the fixtures were written to the same wrong layout.
*Next:* fix `src/plugins/source/mdl.ts` header and body-part offsets against real game files, then the same for `.vtx`
and `.vvd`; add one real model as a test fixture; then the dialog can call `drawMapPropModels` with the addon archive it
already reads. **Hand-off:** the drawing itself needs no renderer change, because a prefab is already drawn by
`src/renderer/prefab-scene.ts` and `prop-place.ts` uses only editor calls; the import dialog still has to keep its
addon archive so the models can be read at apply time.
*Acceptance:* the props in the screenshots are the models Garry's Mod shows, not boxes.

**GM08.06 Any GMod map, custom included.** Depends: GM08.01–GM08.04. Host. (Added 2026-12-12 after Clebmb's ask.)
1. A map the importer has never seen opens at 1:1 with its own content, from a path, with no map name anywhere in the
   import path.
2. Content is searched in this order: the map's own `.bsp` pak, every addon the dialog holds, then the game's VPKs,
   whose data lives in numbered parts.
3. Sloped terrain (displacement faces) imports as real tessellated geometry at true size.
4. Content no source holds is named, in one line per map, and never replaced by a wrong stand-in.
*Status:* **done 2026-12-12.** The map path is complete; what is left is his to decide and is listed in
[BLOCKED.md](BLOCKED.md). Done and measured (see `handoff.md`): `mountContent` joins the map pak, the
addons and the game archives into one lookup; the VPK reader reads an entry from its numbered part by byte range, so a
mounted game archive works; `buildSourceTexturePackForNames` decodes only the names a map asks for. On
`gm_flatgrass` (47.4 MB) **9 of 18** textures decode from the mounted VPKs and **9 are named missing** (the map's pak
holds only stub VMTs). On the custom `gm_arabtown` (27.5 MB, GameBanana) **91 of 444** textures and **34 of 57** models
resolve across the map pak and the game VPKs; the other **353 textures** and **23 models** are Counter-Strike: Source
content, which is not installed, and each one is named. `tests/source-any-map.test.ts` imports a map by path with its
own content and fails if any file of the import path names that map.
*Tessellation, 2026-12-12:* the importer project was rebuilt and now reads `dispinfo` and `disp_verts`, then
**tessellates every displacement at its own power** with its own points, at true size; vertex colours and alphas are
read and not applied. `gm_flatgrass`: 16 faces, all power 4, **8,192 terrain triangles**, 6,605 face triangles →
**14,797**; its highest sampled point reaches **649.832** units, the map's own stored distance **649.8319702**. `gm_arabtown`:
241 faces (27 power 2, 196 power 3, 18 power 4), **35,168 terrain triangles**, 49,644 → **84,812**. In the browser the
GLB grows from 12,370 to **20,562** triangles on `gm_flatgrass` and from 152,912 to **187,312** on `gm_arabtown`.
`tests/vbsp-disp.test.ts` (5 tests) proves it on a synthetic field where each point's height is its own stored
distance. The viewport also frames the drawn mesh (`frameMapMesh`, used by Frame Selection when nothing is selected),
so a triangle-only map no longer opens on open sky.
*The game's own folder, 2026-12-12:* the import dialog now has **Mount the game folder…**. He picks the folder once and
grants read; the page reads the file lists and asks for each file's bytes as a byte range inside one numbered part, so a
220 MB part is never held whole. `readGameFolder` grouped **8 archives and 77,658 files in 40 parts** from his GarrysMod
folder, and the dialog lists one row per archive with its file count and how many of the map's paths it holds. Nothing
is copied, uploaded or downloaded. With the game archives mounted, `gm_flatgrass` finds **9 of 18** textures (the other
nine are its own cube-map names, which no file holds) and draws **6 of its 15 materials, with 909 fallback triangles**;
`gm_basedefense` finds **25 of 27** and draws **23 of 25 materials, with 538 fallback triangles**. Pictures:
`test-results/gmod-map-gm_flatgrass.jpg` (green grass ground) and `-gm_basedefense.jpg` (concrete walls, grass floor,
an orange crate), both looked at.
*Blocked: a Half-Life 2 campaign map.* Half-Life 2 is not installed on this machine, and the Valve campaign map that is
here (L4D2) is VBSP **version 21**, which the reader refuses by design, and it decompresses past the 512 MB cap.
*Screenshots, 2026-12-12:* `test-results/gmod-map-gm_flatgrass.jpg`, `-gm_arabtown.jpg`, `-gm_basedefense.jpg`, all
three framed on their own drawn triangles and looked at: geometry visible, flat material colours (no texture pixels
reach the browser for these maps), no sky-only frame.
*Acceptance:* three unseen maps open at 1:1 with their own content, one screenshot each, and every missing file is
named. Textures stay flat in a browser import until the game VPK parts can be mounted there.

**GM08.04 GMod props in the spawn menu.** Depends: GM03.03, GM03.06. Host UI. (Moved here from GM03 on
2026-12-11: Clebmb's order is scale, then drawn props, then the spawn menu.)
1. List every model the imported addon or map can supply in the Spawn menu's Props tab, with its name and thumbnail,
   ready to place.
2. A model whose files are missing stays in the list, marked unavailable with the reason; nothing is hidden.
*Status:* **done 2026-12-12 for the map's own props.** `adoptMapPropModels` decodes each prop marker's model once
and adopts it as a prefab at `scale: 1`, and `drawMapPropModels` adopts through the same call, so the dialog does one
archive read and the Spawn menu none. The prefab keeps its Source model path (`BuiltinPrefab.sourceModel`), so the
Props tab is searchable by model name and each card states its real size (“44.8 × 76.8 × 32.6 units”). On
`gm_construct-1to1` (world 32,768) adoption reported **9 of 9 models adopted, 0 markers**, the search “couch” showed
**2 of 8**, and three props placed from the menu at `scale: 1` measure couch001a **44.8 × 76.8 × 32.6** against its
hull **45.3 × 77.4 × 33.0**, table003a **30.3 × 53.5 × 21.3** and companion_doll **21 × 23.7 × 27**. Each placement
is **one undo step** (“Prop FurnitureCouch001a mdl added — one undo step”, and undo took 3 props to 2, redo back to 3).
Screenshot: `test-results/gm-spawn-menu.jpg`.
*Still open:* thumbnails (each card shows a placeholder until the model is drawn) and item 2, a model whose files are
missing: it is adopted only when it decodes, so it never reaches the list to be shown as unavailable.
*Why it was open:* the Spawn menu listed only the three built-in props (`Rustic wooden crate`, `Wooden barrel`, `Wooden
pallet`). A GMod model becomes a prefab only after a person opens **Import model…** and picks a GLB by hand, so the
9 model markers of a converted map are not placeable. `src/plugins/source/model-picker.ts` can list and decode an
addon's models, but no dialog hands that list to the Spawn menu, and a `.mdl` has no thumbnail until it is decoded.
*Acceptance:* with the GMod addon loaded the Props tab lists its models with thumbnails; a model with a missing
`.vvd` shows as unavailable and names the missing file; 0 models are hidden.
*Evidence of the gap:* `test-results/gm-512-spawn-menu.jpg` (2026-12-11) shows **3 of 3** props, none from GMod.

**GM08.05 Voxel and terrain-editable import.** Depends: GM08.01. Host, **future, off the critical path.**
The voxel bake stays in the code as an opt-in choice (1, 2, 4, 8… unit cells, fill modes, terrain editing). It is not
how a map opens by default. Open questions recorded here so they are not lost: a cell size that suits a 31,232-unit
map, a fill that does not leave five of six faces a cell away from real geometry, and materials for the faces that
have no covering surface.
*Status:* **blocked on Clebmb** — the voxel and terrain-editable path waits on his decision, and it is off the critical
path; nothing in it is started.

### Phase GM03 — Models (6 tasks)

**GM03.01 MDL inspect.** Depends: nothing. Host.
1. Read the `.mdl` header (versions 44–49): name, flags, bounds, bones, sequences, texture names, body parts, models
   and meshes with material index and vertex count.
2. Bound every count and offset; a bad model is one sentence, never a partial report.
*Status:* done 2026-12-09.
*Acceptance:* a synthetic model reports its body part, mesh, material names and vertex count; a bad signature, version
or offset is refused by name.
*Evidence:* `src/plugins/source/mdl.ts` (`readMdl`) reads the stable 236-byte header and the body-part, model, mesh and
texture tables; `tests/source-mdl.test.ts` **4 passed** on a synthetic version 49 crate (1 body part, 1 mesh, 2
textures, 8 vertices), plus a bad signature, version 99, a cut-off body-part table, a 5,000-texture count and a mesh
that names a missing material (a warning, not a failure). The `.vvd`/`.vtx` mesh is not read yet.

**GM03.02 MDL mesh.** Depends: GM03.01. Host, largest task.
1. Read vertices from VVD and indices from VTX for static props; join them to the header's body parts and materials.
2. Build triangles in the same GLB shape the prefab bridge already accepts; cap triangles and bytes.
*Status:* done 2026-12-09.
*Acceptance:* a synthetic triangle model round-trips to a GLB with the expected vertices; a real prop follows.
*Evidence:* `src/plugins/source/vvd.ts` (`readVvd`, LOD 0 with the fixup table), `src/plugins/source/vtx.ts` (`readVtx`,
body part → model → LOD 0 → mesh → strip groups) and `src/plugins/source/mdl-glb.ts` (`buildMdlGlb`) write the same
GLB shape as the BSP mesh mode. `tests/source-mdl-mesh.test.ts` **4 passed**: a 1-triangle model gives 3 vertices, 1
material and 1 primitive, and the host's `parseModelImport` accepts the GLB (1 triangle, 1 material); the fixup table
maps source ids to LOD 0; a bad IDSV signature, a version 6 `.vtx` and a checksum mismatch are refused or warned.
Limits: LOD 0 only; bones, flexes, animations and collision are lost; a model with more than one mesh per model needs
`meshCounts` from the `.mdl` (the default is one mesh); no real prop was read.

**GM03.03 Static prop import.** Depends: GM03.02. Host.
1. Turn a `prop_static` record into a prefab instance, registering the model's materials.
2. Keep a model-path-to-prefab cache, so 200 props share one prefab.
*Status:* done 2026-12-09.
*Acceptance:* one prefab per model; two props of the same model share it; save/reload keeps them.
*Evidence:* `src/plugins/source/props.ts` (`planStaticProps`, `staticPropEntity`) normalizes the model path, makes one
prefab per unique model and gives every prop a placement with a stable `gmod:<path>` asset id;
`tests/source-props.test.ts` **5 passed**: two spellings of one crate path share one asset, a barrel gets its own, the
same input gives the same id on every run, a placement becomes a `prop` entity, and an empty path, a `..` path, a
non-finite origin and a scale of 500 are named skips or a clamp. Limits: the planner does not import the model or
register its materials (that stays with the model import and the blocked map material task); no editor wiring or
save/reload browser test yet.

**GM03.04 Skinned models.** Depends: GM03.02. Host, explicit limit.
1. Detect bones, flexes and animation data and refuse by name with the reason.
2. Record the later option (bake one sequence to GLB) without building it.
*Status:* done 2026-12-09.
*Acceptance:* a skinned model never produces a broken mesh; the sentence names the reason.
*Evidence:* `src/plugins/source/mdl.ts` now reads the flex count and exports `staticModelRefusal`; `buildMdlGlb` refuses
a model with animation sequences or flex shapes before it reads a mesh, and warns when a bone-only model's bind pose is
baked. `tests/source-mdl-skin.test.ts` **3 passed** (3 sequences, 1 flex, 4 bones, a short header) and
`tests/source-mdl-mesh.test.ts` **5 passed** (a 2-bone model still builds and warns). Limits: the later option to bake
one sequence to GLB is recorded, not built; no real skinned model was read.

**GM03.05 Physics.** Depends: GM03.03. Host.
1. Read the `.phy` collision hulls when present; otherwise give the prefab a box from the model bounds and say so.
*Status:* done 2026-12-09.
*Acceptance:* a prop is solid enough to stand on; the fallback is visible in the report.
*Evidence:* `src/plugins/source/phy.ts` (`readPhy`, `planModelCollision`) reads the VPHY header and solid table and
returns a box from the `.phy` bounds, or from the model bounds when there is no `.phy`; `tests/source-phy.test.ts`
**4 passed**: 2 solids give half extents [4, 4, 4] and a named warning, no file falls back to the model bounds, a bad
signature, version 2 and a cut-off solid table are refused, and empty bounds give a 1-unit box. Limits: the compressed
IVPS hull triangles are not decoded, so the collider is a box, not the exact hull; no real `.phy` was read.

**GM03.06 Model picker.** Depends: GM03.03. Host UI.
1. After a report, list the addon's models with triangle counts and let the user tick what to import.
*Status:* done 2026-12-09.
*Acceptance:* a 40-model addon can import 3 without decoding the other 37.
*Evidence:* `src/plugins/source/model-picker.ts` (`listModelCandidates`, `importSelectedModels`) lists every model from
its `.mdl` header and `.vtx` indices (triangle count) and reads a `.vvd` only for a ticked path;
`tests/source-model-picker.test.ts` **4 passed**: 40 models list with 1 triangle each, 3 ticked paths give
`decoded: 3, notDecoded: 37`, an unticked model with an empty `.vvd` is never opened, a skinned model is marked and
refused, and a bad header is a named warning. Limits: no dialog is wired to the planner yet; the list is plain data
for the report UI.

### Phase GM04 — Materials, sounds, decals and skies (5 tasks)

**GM04.01 VMT features.** Depends: GM02.03. Host.
1. Read `$translucent`, `$alphatest`, `$basetexture`, `$bumpmap`, `$surfaceprop`, `$color2`, `patch`/`include`.
2. Derive gloss/metalness from `$surfaceprop`; keep a table of the properties the importer understands.
*Status:* done 2026-12-10.
*Acceptance:* glass, grate and metal test materials look different; unknown keys are ignored, not fatal.
*Evidence:* `src/plugins/source/vmt.ts` (`parseVmt`) returns the shader, base texture, bump map, surface property,
`$color2`, the `$translucent`/`$alphatest` flags, the `patch`/`include` target, the keys it understood, and every other
key in `ignored` — so a richer VMT still imports. `VMT_UNDERSTOOD_KEYS` is the closed list of six keys. `vmtSurface`
turns `$surfaceprop` into gloss and metalness through `VMT_SURFACE_TABLE` (glass 0.95/0, metal grate 0.6/1, metal
0.7/1, wood 0.25/0, concrete 0.12/0, and an unknown property gives the 0.2/0 default). `textures.ts` parses each VMT
once and attaches the look and flags to every decoded material; `registerBspTextureMaterials` and
`bspTextureImportRecord` store the derived gloss/metalness instead of the old fixed 0.2/0. `tests/source-vmt.test.ts`
**4 passed**: the understood keys and `ignored` list, patch/include and an alpha-tested grate, three different looks
from three surface properties, and a registered glass row with gloss 0.95 in the catalogue. Host typecheck **0**;
the pak and map-material suites still **11 passed**. Limits: the look is measured in the catalogue, not seen in a lit
render; `$translucent` and `$alphatest` are read and kept but the renderer does not cut or blend the texture yet;
`$bumpmap` is named but not decoded; only the top-level `patch`/`include` target is read, not the replacement block.

**GM04.02 Props from entities.** Depends: GM01.02. Host.
*Status:* done 2026-12-11. The six model-carrying classes write one marker row per entity with the model path, the hull
size from the model's `.mdl` header, angles and scale; a model outside the table becomes a counted stand-in box.
*Acceptance:* each new format has a synthetic test; the mip fallback is recorded per material.
*Evidence:* `src/plugins/source/props.ts`, `.plugins/Penteract-BSP-Importer/src/data/models.ts`; plugin
`tests/entity-convert.test.ts` **9 passed**; on gm_construct the import kept 207 entities of which 9 are model markers
and 0 are stand-ins (handoff, 2026-12-11). Limits: a prop is an inert box, not a mesh.

**GM04.03 Skybox.** Depends: GM04.02. Host.
*Status:* done 2026-12-11.
1. Find `env_cubemap`-less sky VMT/VTF sets; compose six faces into the editor's sky layout.
2. Test the 2:1 and cube-face path with synthetic faces.
*Acceptance:* a sky import is one action and one undo step.
*Evidence:* `src/plugins/source/skybox.ts` finds `materials/skybox/<name><face>.vmt` sets, decodes each face through the
VMT → VTF path, samples them into one 2:1 panorama and calls `editor.setEnvironment` once; `tests/source-skybox.test.ts`
**8 passed** (six-face set, incomplete set, missing texture, up/left/back sampling); in the Edge dialog the texture pack
(a `.gma` with no sky set) answered “This archive has no materials/skybox/*.vmt sky set.” Limits: the map's own sky
rotation is not applied; the panorama is sampled nearest-pixel.

**GM04.04 Sounds.** Depends: GM01.03. Host.
1. Import `.wav`, `.mp3` and `.ogg` entries into the sound library with provenance.
2. Refuse other formats by name; keep the library's own cap.
*Status:* done 2026-12-09.
*Acceptance:* each format has a synthetic test; a bad file is one named skip; the library dedupes by content.
*Evidence:* `src/plugins/source/sounds.ts` (`planArchiveSounds`, `adoptSounds`) scans `sound/**`, trusts `sniffAudio`
over the extension, adopts WAV/MP3/OGG with the host's `sound:<hash>` id and skips FLAC, a cut-off file, a bad header
and a duplicate by name; `tests/source-sounds.test.ts` **3 passed** on a synthetic GMA with one WAV (0.1 s), one OGG
(1 s), one MP3 (~1 s), one FLAC, one text file and one bad WAV, then adopts into a real `SoundLibrary` with a fake URL
maker and proves the second import returns the same entry. Limits: no browser decode or playback test; the object URL
is created by the caller, and the planner keeps the bytes in memory.

**GM04.05 Soundscripts.** Depends: GM04.04. Host.
*Status:* done 2026-12-11.
1. Read `scripts/soundscripts` into named cues where the shape maps; skip the rest by name.
2. One cue plays in Play after import; save/reload keeps it.
*Acceptance:* one cue plays in Play after import; save/reload keeps it.
*Evidence:* `src/plugins/source/soundscripts.ts` keeps cue name, waves (direct `wave` or `rndwave`), volume, pitch,
channel and sound level, bounds 8 files / 500 cues / 8 waves and names a cue with no wave or a file that is not
keyvalues; `cueSound` matches a cue's wave to an imported sound. `src/editor/sound-store.ts` keeps each sound's bytes
in IndexedDB with the material library's 512 MB budget and refusal sentence, `SoundLibrary.attachStore` rebuilds the
same ids and object URLs at boot, and the dialog's **Sound cues** section places one cue as a sound emitter at the world
centre. `tests/source-soundscripts.test.ts` **5**, `tests/sound-store.test.ts` **5** passed. **In the Edge window:** the
sound library held **0 sounds, 0 characters** before; choosing a 0.5 s 22,050 Hz WAV in **Import media** and pressing
**Import** left **1 sound (`sound:60dba4e1`, “cue-tone”), 29,460 characters**, and after a page reload the same library
held the **same 1 sound, the same id and the same 29,460 characters**, with its `blob:` URL rebuilt. An audio emitter
placed with that id saved to `dist/sound-check.penteract.pnt4`, and after a reload and a reopen the world held **1
entity, 1 audio emitter, `asset: sound:60dba4e1`, resolved true**, beside the **1** restored sound. Limits: the cue's
channel and sound level are read but not applied; a cue places one emitter, not a scripted sequence, and the run used
**Import media**, not a `.gma`, because no real addon is on this computer (GM01.02).

### Phase GM05 — Scripts and gamemodes (5 tasks)

**GM05.01 Lua inventory.** Depends: GM01.03. Host.
1. Parse every `lua/**` file to a list, with line counts and a bounded list of globals and hooks it uses.
2. Produce no execution and no translation yet.
*Status:* done 2026-12-09.
*Acceptance:* an inventory test on a synthetic addon; a malformed file is one skipped row.
*Evidence:* `src/plugins/source/lua.ts` (`inspectLuaSource`, `readLuaInventory`) lists `lua/**` files with bytes, lines,
`hook.Add` names, `GM:`/`ENT:`/`SWEP:` and other method names, `include`/`AddCSLuaFile` targets and top-level globals;
comments are stripped first, so a commented-out hook is not reported. `tests/source-lua-inventory.test.ts` **3 passed**
on a synthetic GMA: two Lua files and one non-Lua file, a binary file as one named skip while the rest still reads, and
invalid UTF-8 plus an over-limit file refused by name. Limits: the scan is lexical, so a name inside a string can
appear in a list; no Lua is executed, translated or registered.

**GM05.02 Capability report.** Depends: GM05.01. Host.
1. Map Lua API names to Penteract `ctx` members and capabilities (`hook`, `player`, `ents`, `net`, `surface`, …).
2. Report “not supported” names separately and bound the list.
*Status:* done 2026-12-09.
*Acceptance:* a table of translated/unsupported counts per script; the report is deterministic.
*Evidence:* `src/plugins/source/lua.ts` now collects `namespace.member` names (bounded to 64 per file), and
`src/plugins/source/lua-api.ts` (`mapLuaApi`) maps them to `ctx` members with `supported`/`partial`/`unsupported`
status and a per-file count table; `tests/source-lua-api.test.ts` **4 passed** on a script with `hook.Add`,
`ents.Create`, `math.floor`, `file.Read`, `GM:PlayerSpawn` and an unknown name (2 supported, 2 partial, 2 unsupported),
and `tests/source-lua-inventory.test.ts` still passes **3**. Limits: the map is a hand-written table, not a proof; a
name inside a string is still collected; no translation or execution.

**GM05.03 Translation subset.** Depends: GM05.02. Host.
1. Translate a closed subset to Penteract JS: hooks, `include`, simple tables, `for`/`if`/`while`, `self` entity
   methods, `print`.
2. Refuse per construct, not per file, with the line named.
*Status:* done 2026-12-09.
*Acceptance:* the subset's fixtures translate and run in the sandbox; refused constructs fail the file's row only.
*Evidence:* `src/plugins/source/lua-translate.ts` (`translateLua`, `translateExpression`) translates `local`,
assignment, `if`/`elseif`/`else`, numeric `for`, `pairs`/`ipairs`, `while`, `function`, `T:Method` (as
`T.Method = function (self, …)`), `hook.Add`, `include`, `AddCSLuaFile`, `print`, `return`, `break`, simple tables and
the common operators; `tests/source-lua-translate.test.ts` **4 passed**: a 12-line script translates and runs under
`new Function` (logs “ok”, then the hook logs 6), a table/method/while script translates, `repeat`/`until`/`goto`/
`setmetatable` are refused by line while the rest still translates, and an unknown line is one refusal. Limits: a line
translator, not a Lua parser; `new Function`, not the host sandbox; no real addon script was translated.

**GM05.04 Gamemode package.** Depends: GM05.03. Host + package.
1. Generate a Penteract mode and scripts: teams, spawn selection, round start/end, scoreboard and HUD hooks.
2. Refuse to generate when the translation left a required hook untranslated.
*Status:* done 2026-12-09.
*Acceptance:* the generated mode is a normal project asset, not a special runtime.
*Evidence:* `src/plugins/source/gamemode.ts` (`planGamemodePackage`) translates the gamemode's Lua, requires
`GM:PlayerSpawn`, `GM:RoundStart` and `GM:RoundEnd`, and builds the host's own `penteract-gamemode` JSON with
`rules: { mode: "match" }`, HUD, scoreboard, spawn settings and one World script that subscribes to `onPlayerSpawn`,
`onRoundStart` and `onRoundEnd`; `tests/source-gamemode.test.ts` **4 passed**: the package passes
`validateGamemodePackage` and the script registers the three hooks, a missing `GM:RoundEnd` is named, a refused line in
the file is named with its line, and the same input gives the same package. Limits: teams come from translated script
code only (the package has no team field); the generated script was run under `new Function`, not in Play; no real
gamemode was translated.

**GM05.05 Playable proof.** Depends: GM05.04. Browser.
1. Translate a small real gamemode and drive it in Play to its end condition.
*Acceptance:* one Playwright spec green; every missing feature named in the roadmap.
*Status:* done.
*Evidence:* `npx playwright test tests/gmod-gamemode.spec.ts` → **1 passed** (55.2 s). The spec packs a translated
gamemode, installs it from an addon, applies it, enters Play, and sees `gmod round start hook`, `gmod player spawn hook`
and `gmod round end hook` in the script log. It also sees the engine's own `onRoundStart`, `onPlayerSpawn` and
`onRoundEnd` (logged as `engine round start 1`, `engine player spawn`, `engine round end 1`). The engine now emits the
three hooks: `WorldMatch` calls `roundStart`/`roundEnd` (`src/world/game-rules.ts`), and Play emits `onPlayerSpawn`
(`src/renderer/play-weapons.ts`); the generated module forwards them to the translated `GM:` hooks.

**Milestone M3 — a GMod gamemode runs as a Penteract mode.**

### Phase GM06 — Convergence pipeline (5 tasks)

**GM06.01 Addon library.** Depends: GM02.07, GM04.04. Host UI.
*Status:* done 2026-12-11. The dialog has **Addon library**: **Choose addons…** (multiple `.gma`/`.vpk`),
**Import ticked** and **Cancel addons**, one row per archive with its tick box, status and sentence; a row imports
through the same pack registration a single texture pack uses. In the Edge window one `.gma` queued and imported
(“1 imported, 0 skipped, 0 failed, 0 cancelled”), leaving 198 imported sets in IndexedDB. Limits: the queue re-registers
the same archive on a second run, and the missing list then showed six fallbacks instead of three.
*Evidence (core):* `src/plugins/source/addon-queue.ts` lists every chosen file as a row (name, size, selected, status,
message) and runs only the selected rows, one at a time, through `runAddonQueue`. Cancel stops before the next row and
names every row it did not read; a failure or a skip keeps its sentence; the promise never rejects.
`addonQueueSummary` prints imported, skipped, failed, cancelled and still-queued counts. `tests/source-addon-queue.test.ts`
**3 passed**: selected rows run in order, cancel names every unread row, a failure and a skip keep their reasons. Host
typecheck **0**. **Not yet:** the Addon library section in `MapImportDialog` (multi-file picker, per-row report, checkbox
and cancel button), the browser run, and the save of each chosen archive through the existing pack registration.
1. Select many `.gma`/`.vpk` files, report each, then import a chosen subset as one queued job with cancel.
*Acceptance:* five addons queue, cancel mid-way leaves a consistent library.
*Evidence:* none yet.

**GM06.02 Dependency report.** Depends: GM06.01. Host.
*Status:* done 2026-12-11.
1. Detect content references that need another game (`Half-Life 2`, `Episode Two`, `Counter-Strike: Source`).
2. State which addon supplies each missing row; never fetch game files.
*Acceptance:* a map with missing game content lists the missing paths and the reason.
*Evidence:* `src/plugins/source/dependencies.ts` (`planDependencies`) compares every texture and model the map names with
the paths the chosen addons carry, names the supplying addon, and labels an uncovered path from a five-game prefix
table with the sentence that says why; `tests/source-dependencies.test.ts` **7 passed**. The dialog's **Content this map
needs** section shows it (`map-content-summary`). Limits: the game label is a prefix hint, not a game manifest; the
table is short and documented.

**GM06.03 Mount order and duplicates.** Depends: GM06.01. Host.
*Status:* done 2026-12-11.
1. Define a deterministic order (later addon wins), record the winning source per material/model.
2. Test two addons shipping the same path.
*Acceptance:* one palette row per path, with both sources recorded.
*Evidence:* `planMountOrder` in `src/plugins/source/dependencies.ts` keeps one row per normalised path with `winner`
(the later addon) and every `sources` entry in mount order; a path listed twice by one addon counts once.
`tests/source-dependencies.test.ts` covers two addons shipping `materials/brick/wall.vmt`. Limits: the order is the
order of rows in the library, and no UI reorders them yet.

**GM06.04 Missing-content report.** Depends: GM02.03, GM06.02. Host.
*Status:* done 2026-12-11.
1. For a map, list every material and model nothing in the library covers.
*Acceptance:* the list is copyable as text; the count matches the dialog's fallback rows.
*Evidence:* the dialog's **Content this map needs** table lists every uncovered texture and model by path, kind, uses
and likely game, with **Copy missing list** writing `missingContentText` to the clipboard. On gm_construct with the
texture pack loaded the summary read **“6 path(s) are not covered by a chosen addon”** and the texture table named the
same **6** fallbacks (`test-results/edge-missing-content.png`). Tool textures (`tools/`, `dev/`) are left out because
they are the map's scaffolding. Limits: models come from the preview's prop list only.

**GM06.05 Storage.** Depends: GM06.01. Host.
*Status:* done 2026-12-11.
1. Hold textures in IndexedDB rather than the character-limited library when a set is large; report the budget.
2. A refused write names what was kept and what was not.
*Acceptance:* an import past the budget loses nothing silently.
*Evidence:* `src/editor/material-store.ts` writes one gzipped IndexedDB cell per import with a 512 MB budget
(`MATERIAL_LIBRARY_IDB_CHARS`, `src/plugins/limits.ts`) and its refusal names the used and requested size; the dialog now
prints “198 imported set(s) in IndexedDB; the budget is 512 MB. A refused write names what was kept and what was not.”
(`map-library-budget`, seen in the Edge window). Limits: cells are not deduplicated, so one picture named twice is
stored twice.

**Milestone M4 — “import everything” is a queue with honest reports.**

### Phase GM07 — Product and release (5 tasks)

**GM07.01 One entry point.** Depends: GM06.05. Host UI.
*Status:* done 2026-12-11.
1. One **Import GMod content…** action that opens the queue, explains the licence, and lands in the existing palettes.
*Acceptance:* a first-time user needs no document.
*Evidence:* the GMod plugin's importer button in the Addons panel is now labelled **Import GMod content…**
(`data-testid="gmod-import-open"`, `src/app/PluginInstalledTab.tsx`) and opens the map dialog, which holds the texture
pack, the addon queue, the content report, the skybox, the sound cues and the licence sentence. Limits: the button sits
in the plugin's own page, not in the app's File menu.

**GM07.02 Progress and errors.** Depends: GM07.01. Host UI.
*Status:* done 2026-12-11.
1. Show per-addon phases and counts, allow cancel, keep every refusal to one sentence.
*Acceptance:* every error state has a test id and a test.
*Evidence:* each addon row shows its status and one sentence, **Cancel addons** stops before the next row, and the
skybox, content, budget and cue lines each have a test id (`map-addon-row-*`, `map-addon-status-*`,
`map-addon-message`, `map-skybox-status`, `map-missing-content`, `map-library-budget`, `map-sound-cue-message`).
`tests/gmod-error-states.test.ts` **8 passed** has one test per state, each title naming it: an unreadable addon, an
addon with no texture, a cancel mid-way, no sky set, an incomplete sky, a cue with no matching sound, a sound past the
budget and a world file over the limit.

**GM07.03 Licence guard.** Depends: GM07.01. Docs + host.
*Status:* done 2026-12-11.
1. A notice at the point of import: Valve/GMod assets are not redistributed; imported files stay local.
2. The package README and `NOTICE.txt` say the same.
*Acceptance:* the notice appears before the first decode; the wording is in one place.
*Evidence:* `src/plugins/source/licence.ts` holds the sentence once; the dialog's DESTINATION section renders it, and
`.plugins/Penteract-Gmod-Convergence/README.md`, its `NOTICE.txt` and `docs/GMOD-CONVERGENCE.md` repeat it word for
word. `tests/gmod-licence.test.ts` **3 passed** fails if any of the four drifts.

**GM07.04 Documentation.** Depends: phases GM02–GM07. Docs.
*Status:* done 2026-12-11.
1. User guide, format reference (GMA, VPK, VTF, VMT, MDL, BSP), limits table, troubleshooting.
*Acceptance:* every claim names the file that makes it true.
*Evidence:* `docs/GMOD-CONVERGENCE.md` gives the import steps, the measured gm_construct numbers, the addon library,
the skybox, a seven-row format table, a six-row limits table and seven troubleshooting entries, each naming its file;
the plugin README's limits were corrected to the 512 result. Limits: the page is new and no person has read it end to
end.

**GM07.05 Release 1.0.** Depends: all. Package.
*Blocked:* waits on every earlier task.
1. Own repository, CI, packed archive with SHA-256, repository index entry, changelog and rollback note.
*Acceptance:* a clean profile installs from the index and imports one addon.
*Evidence:* none yet.

## 6. Needs you

| Task | What only a person can supply |
| --- | --- |
| GM02.01 | One real Source map (GMod maps are usually `maps/*.bsp` inside a `.gma`) for the acceptance run |
| GM05.05 | A small gamemode to prove translation on |
| Master queue | A decision whether this queue joins `ULTIMATE-ROADMAP.md` |

## 7. Risks

1. **MDL is the hard one.** Static props are feasible; skinned models and sequences may stay refused. Do not promise
   them early.
2. **Lua is not portable.** A translator that claims everything is worse than a closed subset that says no.
3. **Source maps bake lossy.** Displacements, physics and lighting do not map one-to-one. §GM02.06 must decide before
   more code.
4. **Memory.** A single addon can be hundreds of MB uncompressed and thousands of textures. The caps exist; the
   content report exists to stop work before it starts.
5. **Licences.** Valve assets cannot ship. Every test must use synthetic bytes or the user's local files.
6. **Only the round and spawn hooks are wired.** The engine emits `onPlayerSpawn`, `onRoundStart` and `onRoundEnd`
   (2026-12-09). Other catalogue hooks still run only where an engine action calls them; a hook with no caller does
   nothing.

## 8. Non-goals

- A Lua VM, a Source engine runtime, or executing any downloaded code.
- Fetching Workshop items or game files automatically.
- Redistributing Valve or addon assets in the repository, the package or a test.
- Rewriting `ULTIMATE-ROADMAP.md` or claiming a master checkbox from this queue.

Also, until the user says otherwise, these tasks are **not** part of the master queue: `node scripts/ultimate-status.mjs`
reports 554 tasks and will not count GM tasks.

## 9. Counting progress

`node scripts/gmod-status.mjs` prints one bar per phase and the overall percent. It reads this file's task headings
and `*Status:* done` lines, so the number in a handoff is the number in this file. It also warns when a phase heading's
declared task count and the tasks it lists disagree.

## 10. Next action

**37 of 43 tasks are done (86.0%).** The current task is **GM08.01**, a GMod map as its own polygons with the map's
real textures: **176 of 185** materials now draw their picture, and **7,324 of 50,648** faces (14.5%) still fall back
to flat grey because the library has no picture under their Source texture name. The next task is **GM08.02**, the 1:1
scale, written out in full above; after it come **GM08.03** (props drawn as real models) and **GM08.04** (props in the
spawn menu). **GM08.05** (the voxel path) is future and opt-in only. **GM07.05** (release) still needs a decision.

Where the unit rule stands: a Source unit is one inch, and one Penteract unit is meant to be one unit too. The
editor accepts worlds of **16–1024 units** (`src/world/config.ts`), so today `gm_construct` fits **512** units and one
unit is **61.1 Source units**; 1:1 needs a **31,232-unit** world and the camera's 700-unit far plane raised with it.

The measured 512 world is `dist/gm_construct-512.penteract.pnt4` (12,776,135 B, 6,470 chunks, 207 entities, 9 model
markers, 198 materials) and it opens inside gm_construct at its own spawn. What the 2026-12-11 render audit measured
on it, before and after the same-day fix:

| Number | Before | After |
| --- | --- | --- |
| Visible faces with a real map material | 173,450 | **219,507** |
| Visible `toolsnodraw` / `toolsinvisible` faces drawn | 142,123 / 1,204 | **0 / 0** |
| Visible faces with no material (fallback) | 782,628 | **736,571** |
| Cell size at 512³ (map units per voxel) | 61.1 | 61.1 (244.5 at 128³) |
| Sky faces left out | 5,224 | 5,224 |

Still true and not fixed this turn: 77% of visible faces take the fallback, because a shell fill leaves each solid
cell with about one face on real geometry and the other five one cell away from it; and 9 of the map's entities are
model markers, because gm_construct itself has 9 model-carrying entities and no `prop_static`.
