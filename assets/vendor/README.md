# Globe assets

The globe serves these pinned dependencies locally. It does not need a CDN
connection or an import map to start.

- `three/three.module.min.js`: Three.js **0.160.1**, the same version previously
  loaded from jsDelivr. Unmodified distribution from
  https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js.
  Its MIT license is included in `three/LICENSE`.
- `world-atlas/land-110m.json`: world-atlas **2.0.2**, the 110m land topology
  previously loaded through the `@2` URL. Unmodified distribution from
  https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json.
  Its license is included in `world-atlas/LICENSE`.

The SVG atlas stays visible until the renderer and coastline geometry have
painted successfully. If WebGL or a local dependency fails, the existing map
and city landmarks remain available.
