# 3D Fashion Mannequin Assets

Active model: **`public/models/fashion-mannequin.glb`**

## Source & License
- **Asset:** `Athletic Male Base Mesh`
- **Source:** **Mint.gg**
- **License:** **CC0 1.0 Universal** (Public Domain — commercial use, modification, and redistribution permitted without restriction)

## Verified File Metadata
- **Format:** glTF 2.0 binary (`.glb`)
- **Size:** `1.2 MB` (`1,297,536` bytes)
- **Vertices:** `12,228` (single organized node: `Mesh`)
- **Pose / Bounds:** Upright Y-up neutral A-pose (`X: -0.565..0.564`, `Y: -0.948..0.951`, `Z: -0.175..0.175`)
- **Finishes Supported:**
  - `Matte Porcelain` (`#E9E2D7`, roughness `0.44`, metalness `0.02`, subtle clearcoat `0.08`)
  - `Satin Chrome` (`#DCE0E6`, roughness `0.14`, metalness `0.88`)
- **Lighting:** `PMREMGenerator(RoomEnvironment)` + `ACESFilmicToneMapping` (`exposure: 0.92`)

## Viewer Integration
- Loaded automatically by `components/studio/FashionMannequin3D.tsx` via `GLTFLoader`.
- Auto-scaled to `1.80 m` height, centered horizontally, and grounded squarely on the circular display pedestal (`y = 0`).
- Live outfit changes update a `color` `Float32BufferAttribute` (`vertexColors: true`) directly on the loaded mesh without reloading WebGL or the GLB file.
