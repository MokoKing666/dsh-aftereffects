![Chat prompt driving Adobe After Effects layers, timeline keyframes, and final rendered output](preview.svg)

# dsh-aftereffects v4.0.2 — AE 25-27 Full-Stack + CLI-Anything Agent Plugin

> **MCP/Tool-First fast path for everyday authoring; seamless escalation to CLI-Anything whenever native AE or MCP limits are reached.**

## Highlights

- **24 Cohesive Tools Covering AE 25–27**:
  - **3D & Lighting**: `ParametricMeshLayer` (Cube, Sphere, Plane, Torus, Cone, Cylinder + Bevel + PBR materials), Point/Spot/Parallel/Ambient/`ENVIRONMENT` IBL lights, Advanced 3D camera DOF/iris optics, and `.glb`/`.gltf`/`.obj`/`.svg` imports.
  - **Modern Typography & Vector Art**: `app.fonts.allFonts` search + `designAxesData` inspection, variable font axis animators (`variableAxes`), `boxText`, `characterRanges` / `paragraphRanges`, `polystar`, `repeater`, gradient fills/strokes, dashed strokes, Bezier masks, `TrackMatteType`, `Guides`, and 55+ built-in effect mappings.
  - **Project & Render Pipelines**: Full lifecycle (`ae_project`, `ae_comp_ops`, `ae_layer_ops`, `ae_fonts`, `ae_render_queue` with multi-frame `aerender -mp`), plus Essential Graphics Protected Regions and Master Properties.
- **CLI-Anything Escalation Beyond Single-App AE MCPs**:
  - **`ae_toolchain` + `dsh-ae` / `cli-anything-aftereffects` CLI**: Zero-dependency Node CLI (`--json`, `--dry-run`, interactive ANSI REPL) that discovers `aerender`, `ffmpeg`, `ffprobe`, `blender`, `inkscape`, `magick`, `sox`, `cli-hub`, and installed `cli-anything-*` tools; transcodes renders into H.264/H.265 MP4/WebM/GIF with `ffprobe` stream validation; runs CSV/JSON `batch_render`; and safely invokes allowlisted external CLIs.
  - **`ae_preview_bundle`**: Emits `preview-bundle/v1` snapshots (`manifest.json`, `summary.json`, `session.json`, `trajectory.json`, `contact-sheet.png`), runs pure-Node pixel MAE/PSNR diffs, and stores headless-safe JSON effect recipes (`dsh-ae-recipe/v1`).
- **DeepSeek Harness (0.2.x, 0.3.0-rc & 0.4.0-rc) Alignment & Safety**:
  - `ae_capture_preview` attaches native `ImageBlock` previews directly on vision-capable model routes and degrades cleanly on text-only channels.
  - Strict ES3 pre-flight linting and Four-Gate SHA-256 + magic-header `.aep` checkpoints guard destructive mutations.
