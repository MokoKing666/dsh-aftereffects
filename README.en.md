<div align="center">

<img src="icon.svg" width="84" height="84" alt="dsh-aftereffects" />

# dsh-aftereffects

**Adobe After Effects 25–27 Full-Stack Agent Plugin & CLI for DeepSeek Harness**

[![Version](https://img.shields.io/badge/version-4.0.2-4c8dff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects/releases/tag/v4.0.2)
[![After Effects](https://img.shields.io/badge/After%20Effects-25%20%7C%2026%20%7C%2027.0-9999ff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects)
[![Tools](https://img.shields.io/badge/Tools-24-00c48c?style=flat-square)](docs/TOOLS.md)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-success?style=flat-square)](package.json)
[![Tests](https://img.shields.io/badge/Verified-170%20Unit%20%2B%2034%20AE%20E2E-brightgreen?style=flat-square)](TEST.md)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-lightgrey?style=flat-square)](LICENSE)

[中文 README](README.md) · **English** · [Tool Reference](docs/TOOLS.md) · [Agent Skill](SKILL.md) · [Test Report](TEST.md)

<br />

<img src="docs/preview.svg" width="760" alt="dsh-aftereffects Architecture Preview" />

</div>

---

## Overview

**`dsh-aftereffects`** (`v4.0.2`) is a zero-dependency **DeepSeek Harness (DSH)** plugin and **Agent-Native CLI (`dsh-ae` / `cli-anything-aftereffects`)** built on the Cordis architecture for **Adobe After Effects 25–27**.

It implements a **MCP/Tool-First → DOM Escape → CLI-Anything Escalation** execution model:

1. **Tier 1 — Fast Path (23 Strongly-Typed AE Tools)**: Author declarative compositions or surgical per-layer updates using language-independent `Layer.id` / `matchName` addressing across AE 25–27 (`ParametricMeshLayer` + PBR materials, `ENVIRONMENT` IBL lights, Advanced 3D DOF cameras, Variable Font axes + `characterRanges`, Bezier masks, `TrackMatteType`, 52 effect aliases, live third-party plugin parameter inspection with `CUSTOM_VALUE` protection, Essential Graphics Protected Regions & Master Properties, WAV BPM beat markers, `sourceRectAtTime()` auto-fit text, and native multimodal `ImageBlock` previews) gated behind SHA-256 + magic-header `.aep` checkpoints.
2. **Tier 2 — Strict ES3 Escape Hatch (`ae_run_script`)**: Arbitrary ExtendScript DOM execution guarded by static pre-flight ES3 linting (`es3-guard.js`) and write-mode project checkpoints.
3. **Tier 3 — CLI-Anything Escalation (`ae_toolchain` + `ae_preview_bundle` + `dsh-ae`)**: Whenever native ExtendScript or single-app MCP boundaries are reached, the agent switches seamlessly to allowlisted CLI execution for `aerender -mp` multi-frame renders, `ffmpeg` H.264/H.265/WebM/palettegen GIF transcoding, `ffprobe` stream verification, CSV/JSON `batch_render`, `preview-bundle/v1` pixel diffs, headless-safe JSON effect recipes, and external `cli-anything-*` / Blender / Inkscape / SoX orchestration.

---

## Architecture

```mermaid
flowchart LR
    Agent(["DeepSeek Harness / CLI"]) --> Router{"Three-Tier Routing"}
    Router -->|"Fast Path (Default)<br/>Typed · Fast · Checkpointed"| T1["Tier 1: 23 DSH Native Tools<br/>3D Mesh · IBL · Variable Fonts · 52 Effect Aliases · Plugin Inspector · ImageBlock"]
    Router -->|"Obscure ExtendScript DOM"| T2["Tier 2: ae_run_script<br/>ES3 Linter + Write-Mode Checkpoint"]
    Router -->|"Beyond Single-App Limits<br/>MP4/GIF · Probe · Batch · Cross-CLI"| T3["Tier 3: CLI-Anything Escalation<br/>ae_toolchain + dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> Tools["FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> QA["preview-bundle/v1 Pixel Diff + FFprobe Stream Verification"]
    Tools --> QA
```

---

## Highlights

- **Zero Runtime Dependencies**: Pure Node.js ESM host + strict ES3 ExtendScript runtimes; works out of the box without `npm install` or Python runtime setup for DSH users.
- **24 Modular Tools**:
  - **Core (5)**: `ae_status`, `ae_compose`, `ae_template`, `ae_render`, `ae_run_script`
  - **Inspection, Perception & Vault (12)**: `ae_layers`, `ae_query`, `ae_set`, `ae_animate`, `ae_scan_effects`, `ae_inspect_plugin_params`, `ae_apply_ffx_preset`, `ae_capture_preview`, `ae_essential_graphics`, `ae_audio_markers`, `ae_auto_fit_text`, `ae_checkpoint`
  - **AE 25–27 Domains (5)**: `ae_project`, `ae_comp_ops`, `ae_layer_ops`, `ae_fonts`, `ae_render_queue`
  - **CLI-Anything (2)**: `ae_preview_bundle`, `ae_toolchain`
- **13 Built-in Templates (`lib/templates.js`)**: Includes `3d-hero` (ParametricMesh + PBR + Lighting) and `badge-burst` (BoxText + Polystar Repeater + character range accents) across 5 themes and 6 aspect ratios.
- **DSH 0.2.x, 0.3.0-rc & 0.4.0-rc Spec Compliant**: Verified against `@deepseek-ai/dsh-tools@0.4.0-rc.1` strict JSON Schema subset constraints, `engines.dsh` (`>=0.2.0-rc.2 <0.5.0-0`), Cordis `4.3.0` peer compatibility, explicit `systemPrompt` `interpolate: false`, synced `locale/*.json` & `*.yml`, `presentCall` UI metadata, optional bundled skill registration (`SKILL.md`), and `AbortSignal` cancellation.

<details>
<summary><b>Tool Reference Summary (24 Tools)</b></summary>

| Category | Tools | Reference |
| :--- | :--- | :--- |
| **Core** | `ae_status`, `ae_compose`, `ae_template`, `ae_render`, `ae_run_script` | [docs/TOOLS.md](docs/TOOLS.md) |
| **Inspection & Motion** | `ae_layers`, `ae_query`, `ae_set`, `ae_animate`, `ae_scan_effects`, `ae_inspect_plugin_params`, `ae_apply_ffx_preset` | [docs/TOOLS.md](docs/TOOLS.md) |
| **Perception & Vault** | `ae_capture_preview`, `ae_essential_graphics`, `ae_audio_markers`, `ae_auto_fit_text`, `ae_checkpoint` | [docs/TOOLS.md](docs/TOOLS.md) |
| **AE 25–27 Domains** | `ae_project`, `ae_comp_ops`, `ae_layer_ops`, `ae_fonts`, `ae_render_queue` | [docs/TOOLS.md](docs/TOOLS.md) |
| **CLI-Anything** | `ae_preview_bundle`, `ae_toolchain` | [docs/tool-schemas.json](docs/tool-schemas.json) |

</details>

---

## Quick Start

1. In Adobe After Effects (`Preferences > Scripting & Expressions`), enable **Allow Scripts to Write Files and Access Network**.
2. Clone and run verification checks (Node.js >= 18):

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS syntax, strict ES3 ExtendScript scan & 24-tool schema check
npm run check:spec   # DSH manifest, locale parity, JSON Schema subset & docs sync
npm run test:unit    # 169 unit & CLI-Anything integration tests
```

3. Register `dsh-aftereffects` in DeepSeek Harness, or use the standalone CLI / interactive REPL directly:

```bash
node bin/dsh-ae.mjs                             # Interactive ANSI REPL
node bin/dsh-ae.mjs toolchain discover --json   # Discover local AE, FFmpeg, FFprobe & cli-anything-*
node bin/dsh-ae.mjs batch --template 3d-hero --data rows.csv --out ./renders --dry-run --json
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## Verification & Known Limits

- **Unit & CLI Suite (`node --test test/*.test.mjs`)**: 169 passed, 0 failed.
- **Live AE `27.0x78` E2E (`node scripts/test-ae.mjs`)**: 34 passed, 0 failed, 1 `NOT RUN` (lazy `sourceRectAtTime` text expression re-evaluation), verifying 1,106 scanned effects, 810 installed fonts, `ADBE Advanced 3d` ParametricMesh + PBR + Point Light + BoxText + TrackMatte + Guides, `preview-bundle/v1` pixel diff, and `aerender -mp` → `ffmpeg` H.264 → `ffprobe` validation. See [TEST.md](TEST.md).
- **Headless Constraints**: `layer.applyPreset()` and `comp.exportAsMotionGraphicsTemplate()` terminate `-noui` After Effects processes and are proactively blocked by `capabilities()`. Use `ae_preview_bundle` (`dsh-ae-recipe/v1`) for headless-safe preset reuse, and export `.mogrt` interactively after binding controllers via `ae_essential_graphics`.

## License

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE) (`LicenseRef-MITNC-1.0`, source-available)
