# `dsh-aftereffects` v4.0.0 Test Plan & Verification Report

## 1. Test Inventory

| Suite | Scope | Command | Status |
| :--- | :--- | :--- | :--- |
| Build & ES3 Audit | 17 JS/MJS modules + 4 ES3 `.jsx` runtimes + 24 tool schemas + placeholder hygiene | `node scripts/build.mjs` | Executed & Passed |
| DSH Spec Conformance | `package.json`, `cordis.yml`/`cordis.patch.yml`, `locale/*.json` <-> `*.yml`, strict DSH JSON Schema subset, `SKILL.md`, `docs/DETAIL*.md` image links, `docs/TOOLS.md` parity | `node scripts/check-spec.mjs` | Executed & Passed |
| Unit & CLI Integration | 11 `.test.mjs` files covering checkpoint vault, ES3 guard, WAV parser, PNG Contact Sheet, effect cache, Four-Gate guard, tool schemas, CLI `--json`/`--dry-run` subprocesses, `preview-bundle/v1` pixel Diff, allowlist security | `node --test test/*.test.mjs` | **169 passed / 0 failed** (606.9ms) |
| Live AE Smoke | AE 27 boot, 13 templates (`1920x1080`), build comp, still PNG, H.264 render, PNG sequence, `.aep` round-trip, error reporting | `node test/smoke.mjs` | Passed on `AfterFX.exe 27.0x78` |
| Live AE E2E + CLI Escalation | Full 35-check integration against real `AfterFX.exe (27.0x78)` + `aerender.exe -mp` + `ffmpeg` H.264 + `ffprobe` | `node scripts/test-ae.mjs` | **34 passed / 0 failed / 1 not run** (36s) |

## 2. Realistic End-to-End Workflows Verified Live on AE `27.0x78`

1. **Daemon IPC & Bilingual MatchName Stability**: Booted headless `AfterFX.exe 27.0x78` (`zh_CN` locale), verified stable immutable `Layer.id`, `matchName` path reads, `1,106` scanned effects, `CUSTOM_VALUE` write refusal (`ADBE Easy Levels2-0002`), and exact ExtendScript exception line reporting (`L3`).
2. **AE 25–27 3D & Modern Layout Engine**: Built `V4Scene3D` using `ADBE Advanced 3d` renderer with `ParametricMeshLayer` (`CUBE` + Bevel + PBR metallic/roughness material), Point Light, `boxText` with `characterRange` accents, Polystar `Repeater` shape, Alpha `TrackMatte`, feathered Bezier Mask, and vertical comp `Guides` (`6` layers verified live).
3. **Typography & Design Axes Discovery**: Enumerated `810` installed system fonts via `app.fonts.allFonts`.
4. **Headless Safety & `preview-bundle/v1` Regression**:
   - Verified `capabilities()` safely blocks `-noui` `applyPreset` and `exportAsMotionGraphicsTemplate` before process crash.
   - Extracted and replayed `2` live effects via headless-safe `dsh-ae-recipe/v1` JSON recipes.
   - Captured multi-frame previews (`t=0s` & `t=1.5s`), generated `preview-bundle/v1` (`manifest.json`, `summary.json`, `session.json`, `trajectory.json`, `contact-sheet.png`), and verified pixel-level Diff (`mae=5.9397`, `changed=8.6%`).
5. **MCP-to-CLI Escalation (`aerender -mp` → `ffmpeg` → `ffprobe`)**:
   - Rendered frames `0..9` via standalone `aerender.exe -mp` (`6,919,600` bytes `.mov` in `12.1s`).
   - Escalated via `ae_toolchain` `transcodeWithFfmpeg()` (`mp4_h264`) to produce `v4_final.mp4` (`8,400` bytes) and verified H.264 stream (`640x360`, `0.333333s`) via `ffprobe`.

## 3. Known Explicit Non-Run / Coverage Notes

- Inside `scripts/test-ae.mjs`, `"改文案后自动收缩"` reported `NOT RUN` (not failure) because AE text document expressions dynamically updating `sourceRectAtTime` require an interactive evaluation tick when evaluated solely via `valueAtTime` on shape layer property in `-noui`.
- Interactive AE `.mogrt` export (`exportAsMotionGraphicsTemplate`) and native `.ffx` UI preset execution (`layer.applyPreset`) remain intentionally gated off in `-noui` mode because headless `AfterFX.exe 27.0x78` terminates on those native calls.
