---
name: dsh-aftereffects
description: Drive Adobe After Effects 25-27 from DeepSeek Harness or CLI-Anything (`dsh-ae` / `cli-anything-aftereffects`): MCP/Tool-First priority across 24 domains (3D ParametricMesh, IBL Environment lighting, Variable Fonts, Masks/Track Mattes, 55+ effects, third-party plugin inspection, ImageBlock visual loop, aerender MFR, Four-Gate checkpoints) with seamless CLI escalation to FFmpeg, FFprobe, batch pipelines, preview-bundle/v1, and external cli-anything-* tools when hitting native AE/MCP boundaries.
---

# `dsh-aftereffects` Skill (v4.0.1)

Operate Adobe After Effects via the **MCP/Tool-First → DOM Script Escape → CLI-Anything Escalation** three-tier routing strategy.

## Tier Routing Protocol

1. **Tier 1 — Native DSH Tools First (23 AE Tools)**
   Use strongly typed tools first because they are validated by DSH JSON Schema, execute inside the warm headless daemon without launch overhead, and enforce Four-Gate `.aep` Checkpoints automatically:
   - Environment & Project: `ae_status`, `ae_project` (`info`, `open`, `save`, `reset`, `import_media`, `list_items`, `relink_footage`, `set_color`, `collect_report`), `ae_fonts`
   - Composition & Scene Authoring: `ae_template` (13 templates including `3d-hero` and `badge-burst`), `ae_compose` (declarative scenes with 3D `mesh`, `light`, `camera`, `text` with `boxText`/`characterRanges`/`variableAxes`, `shape` with `polystar`/`repeater`/`gradientFill`/`dashPattern`/`trim`, `masks`, `trackMatte`, `guides`, `renderer`), `ae_comp_ops`, `ae_layer_ops`
   - Inspection & Animation: `ae_layers`, `ae_query`, `ae_set`, `ae_animate`, `ae_scan_effects`, `ae_inspect_plugin_params`
   - Finishing & Delivery: `ae_auto_fit_text`, `ae_essential_graphics` (Protected Regions + Master Properties), `ae_audio_markers`, `ae_checkpoint`, `ae_capture_preview` (returns native `ImageBlock` when route accepts images), `ae_render`, `ae_render_queue` (`aerender -mp` multi-frame rendering)

2. **Tier 2 — ExtendScript DOM Escape Hatch (`ae_run_script`)**
   For rare AE ExtendScript properties outside the declarative DSL, write strict **ES3** (`var` + `function`, zero `const`/`let`/arrow/template strings). Pre-flight ES3 linting and write-mode backup gating protect the project.

3. **Tier 3 — Seamless CLI-Anything Escalation (`ae_toolchain` + `ae_preview_bundle` + `dsh-ae`)**
   Switch immediately to CLI tooling whenever native AE or single-tool MCP hits a boundary:
   - **Modern Video / GIF Transcoding + Verification**: Export master `.mov` or PNG sequence via `ae_render_queue(start_aerender)` / `ae_render`, then call `ae_toolchain(action="ffmpeg_export")` (`mp4_h264`, `mp4_h265`, `webm_vp9`, `prores`, palettegen `gif`) which automatically validates output streams with `ffprobe` (`probe_media`).
   - **Cross-App Asset Generation**: Run `ae_toolchain(action="discover")` to locate installed `blender`, `inkscape`, `magick`, `sox`, `cli-hub`, and `cli-anything-*` packages, execute via allowlisted `ae_toolchain(action="cli_anything_exec")`, then import `.glb`/`.svg`/`.wav` back via `ae_project(action="import_media")`.
   - **High-Volume Batch Production**: Use `ae_toolchain(action="batch_render")` or `cli-anything-aftereffects batch --data rows.csv --dry-run --json` for data-driven multi-variant rendering without wasting dialogue turns.
   - **Headless Crash Prevention**: Do NOT call native `layer.applyPreset()` (`.ffx`) or `comp.exportAsMotionGraphicsTemplate()` (`.mogrt`) in `-noui` mode. Use `ae_preview_bundle(action="save_recipe" | "apply_recipe")` for headless-safe JSON effect/keyframe presets.

## CLI-Anything Producer vs Consumer Surface

- **Producer**: `ae_preview_bundle` or `cli-anything-aftereffects preview capture --json` creates `preview-bundle/v1` snapshots (`manifest.json`, `summary.json`, `session.json`, `trajectory.json`, `artifacts/hero.png`, `contact-sheet.png`). Use `preview diff` to compute pixel-level `mae`, `rmse`, `psnr`, and changed-pixel ratios.
- **Consumer**: If `cli-hub` is installed, inspect published bundles read-only via `cli-hub previews inspect <bundle-or-session>` (never treat `cli-hub` as a renderer).
