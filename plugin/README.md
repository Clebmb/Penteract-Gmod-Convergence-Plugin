# GMod Convergence

The official Penteract plugin for Garry's Mod and Source content. It reads a map you already have on this computer and
brings it into Penteract at 1:1, with its own polygons, its props, its materials and its sounds.

The package is declarative. It carries no code, no file and no host: Penteract reads the `.bsp` in a worker, shows a
preview and applies the result as one undo step. The package supplies the Source classname table and the icon.

## What this build imports

- **Maps:** Source `.bsp` files, including a map taken out of a `.gma` addon, as polygons at 1:1.
- **Props:** the map's static props as real models.
- **Textures:** the map's own `pakfile`, or a `.pk3`, `.zip`, `.vpk` or `.gma` from the map dialog's **Load texture
  pack…** button. A Garry's Mod archive is read through its `materials/**/*.vmt` files, and each `$basetexture` is
  decoded from VTF to a palette material.
- **Sounds:** an addon's `soundscripts` become named cues, and their bytes are stored so a saved world keeps them.

## What this build does not do

- On `gm_construct`, 77% of visible faces still take the fallback colour, because a brush's `nodraw` faces have no
  texture to find.
- A model needs a GLB chosen by hand before it can be spawned; a map's own model markers are not placeable yet.
- A map is not a voxel world. The voxel bake is an opt-in in the host, and the editable form of that path is not built.
- Displacements, water, cubemaps and physics do not cross one-to-one. The dialog lists what a bake loses.
- A Half-Life 2 campaign map is untested.

## Install

1. Pack the project: `npm.cmd run plugin:pack -- .plugins/Penteract-Gmod-Convergence/plugin`.
2. In Penteract: **Plugins → Discover → Add Plugin via Archive**, then pick the ZIP in `plugin/dist/`.
3. Read the sheet and accept. **Plugins → Installed** lists the plugin; **Import GMod content…** offers the preset.

## Limits

- The importer writes into the open world. The destination must have the same world size.
- Importing a map does not grant a licence to redistribute it or its textures. No game assets are included in this
  package or its tests.
- The source is MIT. Garry's Mod and Valve assets stay with their owners.
