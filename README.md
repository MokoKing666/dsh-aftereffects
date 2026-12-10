<div align="center">

<img src="icon.svg" width="80" height="80" alt="dsh-aftereffects" />

# dsh-aftereffects

**DeepSeek Harness (DSH) × Adobe After Effects 25–27 · 24 Tools + CLI-Anything**

[![Version](https://img.shields.io/badge/version-4.0.0-4c8dff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects/releases/tag/v4.0.0)
[![After Effects](https://img.shields.io/badge/After%20Effects-25%20%7C%2026%20%7C%2027.0-9999ff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects)
[![Tools](https://img.shields.io/badge/Tools-24-00c48c?style=flat-square)](docs/TOOLS.md)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-success?style=flat-square)](package.json)
[![Tests](https://img.shields.io/badge/Tests-169%20Unit%20%2B%2034%20AE%20E2E-brightgreen?style=flat-square)](TEST.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)](LICENSE)

[中文](#中文) · [English](#english) · [工具手册](docs/TOOLS.md) · [Agent Skill](SKILL.md) · [实测报告](TEST.md)

<br />

<img src="docs/preview.svg" width="760" alt="dsh-aftereffects Preview" />

</div>

---

<a id="中文"></a>

## 简介

**1000 万以内最好的 DeepSeek Harness (DSH) After Effects 智能体插件——「优先 DSH/MCP 结构化工具直出，触及边界无缝切 CLI-Anything 破局」，重新定义 AI 动效生产力！**

过去行业里用大模型驱动 After Effects，痛点实在太多了：中文版 AE 找不到属性显示名报错、调不动第三方重型插件还容易把 `CUSTOM_VALUE` 写崩、脚本里混进一行 `const` 直接弹窗僵死、一不小心改废原工程；更难受的是，传统 AE MCP 被死死困在单软件沙盒里——最新版参数化 3D 和可变字体触不到、现代 H.264/H.265 MP4 和高清 GIF 导不痛快、批量裂变几百条模板更是直接哑火。

今天，我们把不可能变成可能。**`dsh-aftereffects 4.0`** 保持 **零外部 npm 运行时依赖（克隆即用，无需 `npm install`）**，全面打通 **Adobe After Effects 25–27 全量核心能力** 与 **CLI-Anything 全栈工具链**，经 **169 项全绿单元测试** 与基于 **`AfterFX.exe 27.0x78` + `aerender -mp` + `FFmpeg` + `FFprobe`** 的 **34 项实机 E2E 验证**，带来**代际级、遥遥领先**的自动化动效体验。

---

## 三层双擎架构：为什么全面领先传统 AE MCP？

```mermaid
flowchart LR
    Agent(["DeepSeek Harness / CLI"]) --> Router{"三层双擎路由"}
    Router -->|"常规 90% 高频操作<br/>强类型 · 极速 · 四闸门保护"| T1["Tier 1: 23 大 DSH 原生工具<br/>3D Mesh · IBL 光照 · 可变字体 · 52 组特效别名 · 插件穿透 · ImageBlock"]
    Router -->|"冷门原生 DOM 属性"| T2["Tier 2: ae_run_script 逃生舱<br/>ES3 静态安检门 + 写前备份门禁"]
    Router -->|"触及原生/单软件极限<br/>MP4/GIF · 验片 · 3D前置 · 批量裂变"| T3["Tier 3: CLI-Anything 破局总成<br/>ae_toolchain + dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> Tools["FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> QA["preview-bundle/v1 像素 Diff + FFprobe 流校验"]
    Tools --> QA
```

| 对比维度 | 传统官方 / 第三方 AE MCP | `dsh-aftereffects v4.0.0` |
| :--- | :--- | :--- |
| **路由能力** | 单一死通道，做不到就报错停摆 | **MCP/Tool-First 优先 + CLI-Anything 自动切档**：高频走 23 个结构化工具，突破上限直切第 24 号工具 `ae_toolchain` 与独立 CLI 接管 |
| **AE 25–27 覆盖** | 多停留在基础图层、文字和简单关键帧 | 实测打通 **`ParametricMeshLayer` + PBR 材质**、**`ENVIRONMENT` IBL 环境光**、景深光斑相机、**Variable Fonts 可变字体轴**、`characterRanges`、Polystar/Repeater、遮罩、`TrackMatte`、`Guides`、32bpc 色深 |
| **跨软件协同** | 困死在 AE 内部，无法生成外部素材或后处理 | 自动探测 `aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 与 `cli-anything-*`，**全工具链协同直出成片** |
| **批量裂变** | 模型在对话里逐条修改并渲染，极易超长超时 | **`dsh-ae batch` CLI / `batch_render`**：吃入 JSON/CSV 数据表一次性批量生成并渲染，支持 `--dry-run` 预演 |
| **成品验收** | 只看脚本没抛异常，黑屏错位无从感知 | **多模态 `ImageBlock` 直接上屏** + `preview-bundle/v1` 纯 Node **像素 MAE/PSNR Diff** + **`ffprobe` 流媒体实证校验** |
| **部署门槛** | 常见依赖笨重 Python 环境或手动启用 CEP 面板 | **零外部 npm 运行时依赖**，DSH 插件与独立 `dsh-ae` CLI 开箱即用 |

---

## 六大自研核心体系

<table>
<tr>
<td width="50%" valign="top">

### 玄武双擎 3D 合成架构
- 兼顾声明式 JSON 极速建片（`ae_compose` + **13 款商业模板**，新增 **`3d-hero`** 与 **`badge-burst`**）与精确到单层的增量微操（`ae_project` / `ae_comp_ops` / `ae_layer_ops`）。
- 支持 `ParametricMeshLayer` 参数化立体几何、IBL 环境光、父子级、`TrackMatte`、贝塞尔多遮罩、`Guides` 与 **52 组内置特效映射**；全程锁定语言无关 `matchName`，彻底免疫中文版 AE 显示名报错。

</td>
<td width="50%" valign="top">

### 盘古天眼与字体透视引擎
- `ae_scan_effects`（AE 27 实机扫描出 **1,106 个**原生及第三方特效）搭配 `ae_inspect_plugin_params` 递归参数穿透，精准读取 1-based 索引与值类型，彻底告别黑盒猜测。
- 全新 `ae_fonts` 直连 `app.fonts.allFonts`（实机枚举 **810 款**字体），透视可变字体 `designAxesData`，直接挂接可变轴动画与局部变量混排。

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 乾坤多模态视觉与感知引擎
- **原生 `ImageBlock` 直出（`ae_capture_preview`）**：支持视觉输入的对话路由下，静帧与纯 Node Contact Sheet 网格拼图直接作为 `ImageBlock` 进入上下文；文本通道平滑降级。
- **全位深音频卡点与自适应底栏**：`ae_audio_markers` 零依赖解析 8–64 bit WAV 峰值与 BPM；`ae_auto_fit_text` 基于 `sourceRectAtTime()` 自动贴合文字边框。

</td>
<td width="50%" valign="top">

### 麒麟 CLI-Anything 越野与多帧管线
- 集成第 24 号工具 `ae_toolchain` 与独立 Node CLI（`dsh-ae` / `cli-anything-aftereffects`，带彩色 ANSI REPL、`--json`、`--dry-run`、CSV/JSON `batch`）。
- 面对现代视频压制或跨软件制作难题时，`ae_render_queue` 先自动协调释放后台守护并拉起 **`aerender -mp`** 渲染母版，随后直连 **`ffmpeg`** 压制 H.264/H.265 MP4/WebM/双 Pass GIF，并由 **`ffprobe`** 核验流规格，同时支持生成 `preview-bundle/v1` 及双版像素回归 Diff。

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 昆仑 ES3 静态安检门
- `es3-guard.js` 对 `ae_run_script` 脚本与 `ae_set` 表达式执行同一道毫秒级静态安检。
- `const`、`let`、箭头函数、模板字符串、`class`、`for-of`、`async` 等 ES2015+ 语法在抵达 AE 前即被精确拦截到行列号，**绝不给 AE 弹窗报错卡死的机会**。

</td>
<td width="50%" valign="top">

### 鲲鹏四闸门与无头防火墙
- **安全是最大的豪华。** `ae_compose`、`ae_template`、`ae_run_script`、`ae_project(open/reset/relink_footage)`、`ae_comp_ops(delete)`、`ae_layer_ops(delete)` 与 `ae_checkpoint(restore)` 全程受四闸门检查点强制保护，每份 `.aep` 均经过 **SHA-256 与魔数校验**。
- 实测 `-noui` 必崩溃的原生 `.ffx` `applyPreset()` 与 `.mogrt` 导出提前拦截，并用 **`dsh-ae-recipe/v1` 纯 JSON 特效配方**提供 100% 安全的无头预设复用路径。

</td>
</tr>
</table>

---

## 24 大核心工具矩阵

<details>
<summary><b>展开查看全部 24 个工具（Core 5 + Pro 12 + AE 25-27 Domain 5 + CLI-Anything 2）</b></summary>

| 模块分类 | 工具名称 | 核心能力 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 检查 AE、`aerender`、版本、3D 渲染器、色彩空间与模板；启停无界面实例 |
| **核心引擎** | `ae_compose` | 声明式场景构建（2D/3D、ParametricMesh、IBL 光照、BoxText/VariableAxes、Masks/TrackMatte、52 组特效映射、Guides） |
| **核心引擎** | `ae_template` | 13 套内置 2D/3D 动效模板 + 5 主题 + 6 画幅一键出片 |
| **核心引擎** | `ae_render` | 渲染视频 / PNG 序列 / 静帧，自动附加输出流媒体探测 |
| **核心引擎** | `ae_run_script` | 严格 ES3 预检与写门禁保护的任意 ExtendScript DOM 逃生舱 |
| **精细操纵** | `ae_layers` | 返回稳定 `Layer.id`、效果/遮罩数、3D/父子级与 `trackMatteLayer` |
| **精细操纵** | `ae_query` | 按 `matchName` 路径只读查询属性值、关键帧与表达式 |
| **精细操纵** | `ae_set` | 设值或挂载 ES3 表达式，拦截 `CUSTOM_VALUE` 黑盒写入 |
| **精细操纵** | `ae_animate` | 批量关键帧与真实贝塞尔时间缓动 / 空间切线 |
| **天眼探测** | `ae_scan_effects` | 扫描原生及第三方特效，按 AE 版本缓存字典 |
| **天眼探测** | `ae_inspect_plugin_params` | 递归抽取插件完整参数树并标记 `CUSTOM_VALUE` 只读边界 |
| **天眼探测** | `ae_apply_ffx_preset` | 扫描 `.ffx` 预设并在 `-noui` 安全拦截，引导切换 JSON Recipe |
| **感知交付** | `ae_capture_preview` | 单帧/序列/Contact Sheet 拼图；视觉模型直接返回原生 `ImageBlock` |
| **感知交付** | `ae_essential_graphics` | 绑定基本图形控制器、Protected Regions 时间保护区与 Master Properties |
| **感知交付** | `ae_audio_markers` | 零依赖 8–64 bit WAV 瞬态峰值 / BPM 检测打 Marker |
| **感知交付** | `ae_auto_fit_text` | `sourceRectAtTime()` 自适应文本边框与底栏 |
| **安全守护** | `ae_checkpoint` | SHA-256 + AE 魔数校验 `.aep` 快照创建、列表与同工程恢复 |
| **AE 25-27 域** | `ae_project` | 打开/保存/重置、导入媒体/SVG/`.glb`/`.obj`、检索条目、重链素材、`8/16/32bpc` 色深、依赖体检 |
| **AE 25-27 域** | `ae_comp_ops` | 建改复删合成、切换 `Advanced 3d`/`Calder`/`Ernst` 渲染器、Guides、Markers、预合成 |
| **AE 25-27 域** | `ae_layer_ops` | 增量增删改排图层、父子级、`TrackMatte`、遮罩、Layer Styles 与 3D PBR 材质 |
| **AE 25-27 域** | `ae_fonts` | 搜索本机字体与 Variable Fonts 设计轴、局部字符/段落样式、动态轴动画 |
| **AE 25-27 域** | `ae_render_queue` | 队列模板枚举/管理，以及协调 **`aerender -mp` 多帧并发后台渲染** |
| **CLI-Anything** | `ae_preview_bundle` | 生产/查询/像素 Diff `preview-bundle/v1` 与无头安全 JSON 特效配方 |
| **CLI-Anything** | `ae_toolchain` | CLI 破局总开关：`discover`、`probe_media`（ffprobe）、`ffmpeg_export`、CSV/JSON `batch_render`、安全执行 `cli-anything-*` |

完整 Schema 清单请参考自动生成的 [docs/TOOLS.md](docs/TOOLS.md) 与 [docs/tool-schemas.json](docs/tool-schemas.json)。

</details>

---

## 快速开始

1. **开启 AE 脚本权限**：打开 Adobe After Effects（推荐 2025–2027），在 `编辑 -> 首选项 -> 脚本和表达式` 中勾选 **「允许脚本写入文件和访问网络」**。
2. **获取仓库并执行全量自检**（需 Node.js >= 18，零外部 npm 依赖）：

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 严格子集、文档同步检查
npm run test:unit    # 169 项单元测试与 CLI-Anything 集成测试
```

3. **在 DSH 中挂载，或直接使用独立 CLI / REPL**：

```bash
# 交互式 ANSI REPL
node bin/dsh-ae.mjs

# 探测本机 AE / aerender / ffmpeg / ffprobe / blender / cli-hub / cli-anything-*
node bin/dsh-ae.mjs toolchain discover --json

# CSV 数据表批量预演（不修改任何工程）
node bin/dsh-ae.mjs batch --template 3d-hero --data ./rows.csv --out ./renders --dry-run --json

# 计算前后两版渲染图的高亮像素级差异
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## 实测数据与已知工程边界

全部指标均于本机实测跑通，详细记录见 [TEST.md](TEST.md)：

| 检查套件 | 运行命令 | 实测结果 |
| :--- | :--- | :--- |
| 构建与 ES3 审计 | `node scripts/build.mjs` | 通过（34 文件洁净，4 个 `.jsx` 严格 ES3，24 工具 Schema 唯一合法） |
| DSH 规范全检 | `node scripts/check-spec.mjs` | 通过（`engines.dsh`、`cordis`、`locale` JSON/YML、文档路径与 Schema 严格子集） |
| 单元与 CLI 测试 | `node --test test/*.test.mjs` | **169 passed / 0 failed** |
| 实机 AE 27 E2E | `node scripts/test-ae.mjs` | **34 passed / 0 failed / 1 not run**（`AfterFX 27.0x78`：1,106 特效、810 字体、Advanced 3D 立方体 + PBR + 点光源 + BoxText + TrackMatte + Guides、`aerender -mp` + `ffmpeg` + `ffprobe`） |

> [!NOTE]
> **已知无头限制（实测确认，绝不隐藏）**：
> - `-noui` 进程下调用原生 `layer.applyPreset()` 与 `comp.exportAsMotionGraphicsTemplate()` 会导致 AE 宿主终止；插件已在执行前主动拦截，预设可通过 `ae_preview_bundle` 的 `dsh-ae-recipe/v1` 安全配方替代，`.mogrt` 请在绑好控制器后于交互式 AE 导出。
> - Windows 下后台常驻 `-noui` 守护进程与独立 `aerender.exe` 存在单实例互斥，`ae_render_queue(start_aerender)` 会自动先停止后台守护再拉起渲染（后续调用工具将自动按需重启守护）。

## 开源协议

[MIT](LICENSE) — 彻底开源，欢迎 Star 与 Fork。

---

<a id="english"></a>

## Overview

**`dsh-aftereffects`** (`v4.0.0`) is a zero-dependency **DeepSeek Harness (DSH)** plugin and **Agent-Native CLI (`dsh-ae` / `cli-anything-aftereffects`)** built on the Cordis architecture for **Adobe After Effects 25–27**.

It implements a **MCP/Tool-First → DOM Escape → CLI-Anything Escalation** routing model:

1. **Tier 1 — Fast Path (23 Strongly-Typed AE Tools)**: Author declarative compositions or surgical per-layer updates with stable `Layer.id` / `matchName` addressing, AE 25–27 `ParametricMeshLayer` + PBR materials + `ENVIRONMENT` IBL lights, Advanced 3D DOF cameras, Variable Font axes + `characterRanges`, Bezier masks, `TrackMatteType`, 52 effect aliases + live 3rd-party plugin parameter inspection (`CUSTOM_VALUE` writes blocked), Essential Graphics Protected Regions & Master Properties, WAV BPM beat markers, `sourceRectAtTime()` text fitting, and native multimodal `ImageBlock` previews behind SHA-256 + magic-header `.aep` checkpoints.
2. **Tier 2 — Strict ES3 Escape Hatch (`ae_run_script`)**: Arbitrary ExtendScript execution gated by static ES3 linting (`es3-guard.js`) and automatic write-mode project backups.
3. **Tier 3 — CLI-Anything Escalation (`ae_toolchain` + `ae_preview_bundle` + `dsh-ae`)**: When native ExtendScript or single-app MCP limits are reached, the plugin seamlessly transitions to allowlisted CLI execution for `aerender -mp` multi-frame renders, `ffmpeg` H.264/H.265/WebM/palettegen GIF transcoding, `ffprobe` stream validation, CSV/JSON `batch_render`, `preview-bundle/v1` pixel diffs, headless-safe JSON effect recipes, and external `cli-anything-*` / Blender / Inkscape / SoX orchestration.

## Architecture & Highlights

- **Zero Runtime Dependencies**: Plain Node.js ESM host + strict ES3 ExtendScript runtimes; no `npm install` or Python runtime required for DSH users.
- **24 Modular Tools**: Core (`ae_status`, `ae_compose`, `ae_template`, `ae_render`, `ae_run_script`), Pro (`ae_layers`, `ae_query`, `ae_set`, `ae_animate`, `ae_scan_effects`, `ae_inspect_plugin_params`, `ae_apply_ffx_preset`, `ae_capture_preview`, `ae_essential_graphics`, `ae_audio_markers`, `ae_auto_fit_text`, `ae_checkpoint`), Domain (`ae_project`, `ae_comp_ops`, `ae_layer_ops`, `ae_fonts`, `ae_render_queue`), and CLI-Anything (`ae_preview_bundle`, `ae_toolchain`).
- **13 Built-in Templates (`lib/templates.js`)**: Includes `3d-hero` (ParametricMesh + PBR + Lighting) and `badge-burst` (BoxText + Polystar Repeater + character range styling) across 5 themes and 6 aspect ratios.
- **DSH 0.2.x Compliant**: Validated against `@deepseek-ai/dsh-tools` strict JSON Schema subset rules, `engines.dsh`, synced `locale/*.json` & `*.yml`, `presentCall` UI metadata, optional `skills` bundled registration ([SKILL.md](SKILL.md)), and `AbortSignal` cancellation.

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

## Quick Start

1. In Adobe After Effects (`Preferences > Scripting & Expressions`), enable **Allow Scripts to Write Files and Access Network**.
2. Clone and verify:

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects
npm run build
npm run check:spec
npm run test:unit
```

3. Register `dsh-aftereffects` in DeepSeek Harness, or run the standalone CLI / interactive REPL:

```bash
node bin/dsh-ae.mjs                             # Interactive ANSI REPL
node bin/dsh-ae.mjs toolchain discover --json   # Probe local AE, FFmpeg, FFprobe & cli-anything-*
node bin/dsh-ae.mjs batch --template 3d-hero --data rows.csv --out ./renders --dry-run --json
```

## Verification & Known Limits

- **Unit & CLI Suite (`node --test test/*.test.mjs`)**: 169 passed, 0 failed.
- **Live AE `27.0x78` E2E (`node scripts/test-ae.mjs`)**: 34 passed, 0 failed, 1 `NOT RUN` (lazy sourceRect text expression re-eval), covering 1,106 scanned effects, 810 installed fonts, `ADBE Advanced 3d` ParametricMesh + PBR + Point Light + BoxText + TrackMatte + Guides, `preview-bundle/v1` pixel diff, and `aerender -mp` → `ffmpeg` H.264 → `ffprobe` validation. See [TEST.md](TEST.md).
- **Headless Constraints**: `layer.applyPreset()` and `comp.exportAsMotionGraphicsTemplate()` terminate `-noui` After Effects processes and are proactively gated by `capabilities()`. Use `ae_preview_bundle` JSON effect recipes (`dsh-ae-recipe/v1`) for headless preset reuse, or export `.mogrt` inside interactive AE after binding controllers with `ae_essential_graphics`.

## License

[MIT](LICENSE)
