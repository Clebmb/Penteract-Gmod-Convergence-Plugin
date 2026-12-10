# GMod Convergence

Adds a **Garry's Mod / Source map** preset to Penteract's **Import map…** action. The preset maps the classnames a
Garry's Mod map uses to Penteract spawns, lights and markers, and sets the fill and scale the importer starts with.

The package is declarative. It carries no code, no file and no host: Penteract reads the `.bsp` in a worker, shows a
preview and applies the bake as one undo step. The package only supplies the classname table and the icon.

## What this build imports

- **Maps:** Source `.bsp` files, including a map taken out of a `.gma` addon.
- **Textures:** the map dialog's **Load texture pack…** button accepts a `.pk3`, `.zip`, `.vpk` or `.gma`. A Garry's
  Mod archive is read through its `materials/**/*.vmt` files, and each `$basetexture` is decoded from VTF to a palette
  material.

## What this build does not import yet

Models (`.mdl`), sounds, Lua scripts and gamemodes are planned in the project roadmap. A map that needs them imports
its geometry and textures; the missing content is listed in the import report.

## Install

1. Pack the project: `npm.cmd run plugin:pack -- .plugins/Penteract-Gmod-Convergence/plugin`.
2. In Penteract: **Get Plugins → Add Plugin via Archive**, then pick the ZIP in `plugin/dist/`.
3. Read the sheet and accept. **Plugins → Installed** lists the plugin; **Import map…** offers the preset.

## Limits

- The importer writes the open world's geometry and entities. The destination must have the same world size.
- Displacements, water, cubemaps and physics are not imported one-to-one. The dialog lists what a bake loses.
- Importing a map does not grant a licence to redistribute it or its textures. No game assets are included in this
  package or its tests.
- The source is MIT. Garry's Mod and Valve assets stay with their owners.
