# `dsh-aftereffects` 4.0.0 升级指南 / Upgrade Guide

`v4.0.0` 将插件从商业模板工具套件全面进化为 **AE 25–27 全量能力引擎 + CLI-Anything 协同架构（MCP/Tool-First 优先，触及边界无缝切 CLI）**。

---

## 核心升级亮点 / Highlights

### 1. 工具体系升级：17 → 24 个全能工具（新增 7 大域武器）
在原有 5 个核心工具与 12 个 Pro 工具之上，新增 7 个高内聚专业工具：
- `ae_project`：工程打开/保存/重置、导入音视频/图像序列/`.svg`/`.glb`/`.gltf`/`.obj`、检索工程条目、重链离线素材、配置 `8/16/32bpc` 与工作色彩空间、依赖体检报告；
- `ae_comp_ops`：合成精细修改、切换渲染器（`ADBE Advanced 3d` / `ADBE Calder` / `ADBE Ernst` / `ADBE Classic`）、管理参考线 `Guides`、时间标记（支持 `Protected Regions`）与一键预合成；
- `ae_layer_ops`：不重建合成直接增删改排单层、父子级、`TrackMatte`（Alpha/Luma/Inverted）、贝塞尔多遮罩、`Layer Styles` 以及 3D PBR 材质参数；
- `ae_fonts`：检索本机全量 `app.fonts.allFonts`、枚举可变字体 `designAxesData`、施加 `characterRanges` / `paragraphRanges` 局部样式与可变字体轴动画；
- `ae_render_queue`：队列模板枚举/管理，以及独立拉起 **`aerender -mp`** 多帧并发后台渲染；
- `ae_preview_bundle`：CLI-Anything **`preview-bundle/v1`** 标准化快照、`session.json` / `trajectory.json` 轨迹与纯 Node 像素级 **MAE/RMSE/PSNR Diff**，外加无头安全 **JSON 特效配方（`dsh-ae-recipe/v1`）** 替代会崩溃的 `.ffx`；
- **`ae_toolchain`**（#24）：**MCP-First → CLI-Anything 自动切档引擎**：探测 `aerender` / `ffmpeg` / `ffprobe` / `blender` / `inkscape` / `magick` / `sox` / `cli-hub` / `cli-anything-*`，完成 H.264/H.265/WebM/调色板 GIF 压制、`ffprobe` 验流、CSV/JSON 批量裂变出片及白名单 `cli-anything-*` 跨软件协同。

### 2. `ae_compose` 宣言式引擎跃迁（AE 25.x / 26.x / 27.0）
- **3D 与光照**：原生 `type: "mesh"`（`ParametricMeshLayer`：CUBE / SPHERE / PLANE / TORUS / CONE / CYLINDER + Bevel + PBR `material`）、`type: "light"`（含 `ENVIRONMENT` IBL）、`type: "camera"`（景深/光圈/Iris 参数）；
- **现代文字与图形**：`boxText: [w, h]`、`characterRanges`、`paragraphRanges`、`variableAxes`、`perCharacter3D`；`polystar`、`repeater`、`gradientFill` / `gradientStroke`、`dashPattern`、`roundCorners`、`wigglePaths`、`trimStart` / `trimOffset`；
- **合成与层控制**：`threeD`、`parent`、`trackMatte`、`masks`、`adjustment`、`layerStyles`、`guides`、`bitsPerChannel`、`workingSpace`；内置特效词典由 24 项扩至 **50+ 项**（含 Lumetri Color、OCIO Color Space Transform、Fractal Noise、Turbulent Displace、Keylight 等）。

### 3. DeepSeek Harness (DSH 0.2.x & 0.3.0-rc) 规范深度对齐
- `ae_capture_preview`：检测到支持视觉输入的模型与 `attachments` 服务时直接回传原生 **`ImageBlock`** 上屏，纯文本或单测环境下自动平滑降级；
- `SKILL.md`：通过可选 `skills` 服务自动注册捆绑技能，并在 `systemPrompt` 内显式设置 `interpolate: false` 固化三层路由规则；
- 全面接入 `presentCall`、`isConcurrencySafe`、`AbortSignal` 与 `engines.dsh: ">=0.2.0-rc.2 <0.4.0-0"`（在 `v4.0.1` 起同时兼容 DSH `0.2.x` 与 `0.3.0-rc` / `0.3.x`，兼容 Cordis `4.2.x` 与 `dsh-tools@0.3.0-rc.1`）；
- 新增 `scripts/check-spec.mjs`、`lib/docs-gen.js` 与 DSH 严格 JSON Schema 子集门禁。

> **v4.0.1 兼容性更新**：放开 `engines.dsh` 上限 `<0.3.0-0` → `<0.4.0-0` 以原生放行 DSH `0.3.0-rc.1+`，`ctx.systemPrompt.section` 增加 `interpolate: false` 防止模板扫描误伤，`defineToolSafe` 转发 DSH 0.3.0-rc 新增的 `host` / `guidance` 可选元数据，`scripts/check-spec.mjs` 新增 prerelease semver 范围校验与 `docs/index.json` 同步校验。
>
> **v4.0.2 兼容性更新**：进一步放开 `engines.dsh` 上限 `<0.4.0-0` → `<0.5.0-0` 以原生放行 DSH `0.4.0-rc.1`（并实测兼容 `@deepseek-ai/cordis@4.3.0`、`dsh-tools@0.4.0-rc.1`、`dsh-system-prompt@0.4.0-rc.1`、`dsh-skill@0.4.0-rc.1` 与 `dsh-attachment@0.4.0-rc.1`）；同时将卸载钩子升级为 Cordis 4.x 原生 `ctx.effect()`（保留 `ctx.on('dispose')` 兼容极简测试 mock），修复 Cordis `4.3.0` `fork.dispose()` 时未触发旧 `dispose` 事件导致工具/守护进程未清理的问题。

### 4. Agent-Native CLI（零外部依赖开箱即用）
新增 `bin/dsh-ae.mjs`（同时注册 `dsh-ae`、`dsh-aftereffects`、`cli-anything-aftereffects`），默认进入彩色 ANSI REPL，支持 `--json`、`--dry-run`、`--project`、`batch` 与 `preview-bundle/v1`。
