# dsh-aftereffects

[中文](#中文) | [English](#english)

---

<a id="中文"></a>
## 简介

**1000 万以内最好的 DeepSeek Harness (DSH) After Effects 智能体插件——「优先 DSH/MCP 结构化工具直出，触及边界无缝切 CLI-Anything 极限破局」，重新定义 AI 动效生产力！**

过去行业里无论是官方还是第三方 AE MCP，天花板实在太低了：
- 要么被困死在 AE 沙盒里，**做不出 3D 立体模型、切不进新版 AE 的 ParametricMesh 与 IBL 环境光、导不出现代高精度 H.264/H.265 MP4 与调色板 GIF、更没有 `ffprobe` 真出片验流**；
- 要么只能在无状态会话里盲发脚本，写错一行 ES6 直接弹窗卡死、一不小心改废原工程、面对百条模板批量裂变更是狂烧上下文；
- 要么为了覆盖参数把上百个工具 Schema 塞进 Prompt，每轮对话都在交海量 Token 智商税。

今天，**`dsh-aftereffects v4.0.0`** 把不可能变成可能！在 **零外部 npm 运行时依赖（克隆即用，无需 `npm install`）** 的底座之上，我们率先融合 **AE 25.x / 26.x / 27.0 全量 DOM 能力 + HKUDS CLI-Anything 全栈标准**，通过 **169 项全绿单元测试**、**四段式构建 + DSH 规范校验** 以及基于真实 **`Adobe After Effects 2027 (27.0x78)` + `aerender.exe -mp` + `FFmpeg` + `FFprobe`** 的 **34 项实机 E2E 验证**，真正做到**代际领先、遥遥领先！**

---

## 为什么这套方案能吊打传统官方与第三方 AE MCP？

| 对比维度 | 传统官方 / 第三方 AE MCP | `dsh-aftereffects v4.0.0`（24 工具 × CLI-Anything 双擎） |
| :--- | :--- | :--- |
| **执行路由哲学** | 单调死板的 MCP 单通道，做不到就报错躺平 | **三层双擎自动切档**：高频 90% 走 **23 个强类型 DSH 工具**（极速、安全门禁）；冷门属性走 **ES3 DOM 逃生舱**；**触及原生或单软件上限，瞬间切第 24 号武器 `ae_toolchain` / `dsh-ae` CLI 脱困！** |
| **AE 25–27 全能力** | 多停留在建合成/文字/位置等老旧 API | **实机测通 AE 27.0**：参数化 3D Mesh（Cube/Sphere/Plane/Torus/Cone/Cylinder + PBR 材质）、`ENVIRONMENT` IBL 环境光、高级景深摄像机、Variable Fonts 可变字体轴、`characterRange` 局部变量排版、Polystar/Repeater/渐变、`Masks`、`TrackMatte`、`Guides`、8/16/32bpc OCIO、55+ 特效 |
| **跨软件协同边界** | 只认识 AE 自己，无法生产 `.glb`/`.svg` 或后期压制 | **万物皆 CLI**：自动探测并白名单安全调度本机 `aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 与已安装的 **`cli-anything-*`**，把外部 3D/矢量/音频能力接入 AE 一条龙出片 |
| **批量裂变生产力** | 让大模型在对话里一条一条改文案渲染 | **`dsh-ae batch` / `ae_toolchain(batch_render)`**：直接吞入 JSON/CSV 数据表一次性批量生成并渲染成片，支持 `--dry-run` 预演 |
| **Render Gap 自证** | 脚本没抛异常就自以为成功，黑屏/偏色全靠猜 | 多模态对话 **`ImageBlock` 直接上屏看图** + **`preview-bundle/v1`**（`session.json`/`trajectory.json`）+ 纯 Node **像素级 MAE/PSNR Diff** + **`ffprobe` 流媒体硬核验流** |

---

## 六大自研核心黑科技（v4.0 全新进化）

- **玄武双擎合成架构（Xuanwu Dual-Engine 3D & Composition Architecture）**
  - `ae_compose` 声明式场景引擎 + **13 款商业模板**（新增 **`3d-hero` 参数化 3D 立方体舞台** 与 **`badge-burst` 星形中继框**），配合 `ae_project` / `ae_comp_ops` / `ae_layer_ops` 实现毫秒级增删改排、父子级、`TrackMatte`、贝塞尔遮罩、Layer Styles 与 Guides 参考线。
  - 全程锁定语言无关的 `matchName` 路径与真实贝塞尔缓动曲线，**彻底免疫中文版 AE 显示名报错**。
- **盘古插件天眼与字体透视引擎（Pangu Effect & Variable-Font Engine）**
  - `ae_scan_effects`（在 AE 27 实机扫出 **1,106 个** 原生及第三方特效）+ `ae_inspect_plugin_params` 递归穿透全部插件 1-based 参数树，精准锁定 `CUSTOM_VALUE` 二进制黑盒绝不乱写崩溃。
  - 全新 **`ae_fonts`** 直连 `app.fonts.allFonts`（实机检索 **810 款**本机字体与 `designAxesData`），打通 **Variable Fonts 可变字体轴动画** 与局部字符/段落排版。
- **乾坤多模态与 CLI-Anything 预览引擎（Qiankun Vision & `preview-bundle/v1` Engine）**
  - **多模态原生 `ImageBlock` 直出（`ae_capture_preview`）**：自动识别当前 DSH 模型路由是否具备视觉模态，支持时直接返回高清静帧或纯 Node Contact Sheet 拼图上屏审片；文本通道自动降级并提示 `read_image`。
  - **CLI-Anything `preview-bundle/v1`（`ae_preview_bundle`）**：固化 `manifest.json` / `summary.json` / `session.json` / `trajectory.json`，内置纯 Node PNG **像素级回归对比（MAE / RMSE / PSNR + 热点 Diff 图）**，并与 `cli-hub previews` 完全互通。
  - **零依赖波形卡点与自适应底栏**：`ae_audio_markers` 全位深 WAV 瞬态检测打 Marker；`ae_auto_fit_text` 基于 `sourceRectAtTime()` 自动贴合文字框。
- **麒麟 CLI-Anything 极限越野与多帧渲染管线（Kirin CLI-Anything Escalation & MFR Engine）**
  - **第 24 号武器 `ae_toolchain` + 独立 Node CLI（`dsh-ae` / `dsh-aftereffects` / `cli-anything-aftereffects`）**：自带彩色 ANSI REPL、`--json`、`--dry-run`、`--project` 与 CSV/JSON 数据驱动 `batch` 模式。
  - 原生 AE 队列不够快或缺少现代化编码？**`ae_render_queue` 自动协调守护进程拉起 `aerender -mp` 多帧并发渲染无损母版，随即无缝切 `ffmpeg` 压制 H.264/H.265/WebM/双 Pass 调色板 GIF，并用 `ffprobe` 检验真实分辨率、编码与时长，确保成片零翻车！**
- **昆仑 ES3 静态安检门（Kunlun ES3 Pre-Flight Guard）**
  - 脚本与表达式发送前毫秒级拦截 `const` / `let` / 箭头 / 模板字符串 / `class` / 解构 / `for-of` / `async`，精准指明行列号，AE 永远不会弹错误框。
- **鲲鹏四重安全门禁与无头防火墙（Kunpeng Four-Gate Vault & Crash Firewall）**
  - **安全是最大的豪华！** 四闸门强制校验 `ae_compose`、`ae_template`、`ae_run_script`、`ae_project(open/reset/relink_footage)`、`ae_comp_ops(delete)`、`ae_layer_ops(delete)` 与 `ae_checkpoint(restore)`——每份 `.aep` 备份强制带 **SHA-256 + `RIFX`/`AEGP`/`RIFF` 魔法头校验**。
  - 实测 `-noui` 下 `applyPreset()` / `exportAsMotionGraphicsTemplate()` 必崩？`capabilities()` 提前亮红灯拦截，并用 **`dsh-ae-recipe/v1` 纯 JSON 特效关键帧配方** 在无头环境下安全 100% 复现预设效果！

---

## 24 大全能工具矩阵

| 域 | 工具名称 | 核心能力 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 探测 AE、`aerender`、版本、3D 渲染器、色彩空间与模板，或启停守护实例 |
| **核心引擎** | `ae_compose` | 声明式 JSON 构建全能合成（3D Mesh/IBL/Camera/BoxText/VariableAxes/Masks/TrackMatte/55+ 特效/Guides） |
| **核心引擎** | `ae_template` | 13 套 2D/3D 商业模板 + 5 主题 + 6 画幅一键出片 |
| **核心引擎** | `ae_render` | 渲染导出视频/序列/静帧，附带输出流媒体校验与 CLI 转码衔接指引 |
| **核心引擎** | `ae_run_script` | 任意 ExtendScript DOM 逃生舱，强制通过 ES3 预检与写操作门禁 |
| **精细操纵** | `ae_layers` | 列举图层与稳定 `Layer.id`、效果/遮罩数、3D/父子级/`trackMatteLayer` 状态 |
| **精细操纵** | `ae_query` | 按语言无关的 `matchName` 点路径查询值、关键帧与表达式 |
| **精细操纵** | `ae_set` | 修改属性值或挂 ES3 表达式，拦截 `CUSTOM_VALUE` 黑盒属性 |
| **精细操纵** | `ae_animate` | 打关键帧并施加真实贝塞尔时间缓动与空间切线 |
| **天眼探测** | `ae_scan_effects` | 全量扫描原生与第三方特效，按 AE 版本持久化缓存词典 |
| **天眼探测** | `ae_inspect_plugin_params` | 穿透任意插件参数树与 `CUSTOM_VALUE` 边界 |
| **天眼探测** | `ae_apply_ffx_preset` | 扫描本地 `.ffx` 预设并在 `-noui` 下拦截崩溃引导至 JSON Recipe |
| **感知与交付** | `ae_capture_preview` | 单帧/多帧/Contact Sheet 拼图渲染；多模态模型直传原生 `ImageBlock` |
| **感知与交付** | `ae_essential_graphics` | 绑定基本图形控制器、**Protected Regions 时间保护区** 与 **Master Properties 覆盖** |
| **感知与交付** | `ae_audio_markers` | 8~64-bit WAV PCM 瞬态峰值与 BPM 检测打 Marker |
| **感知与交付** | `ae_auto_fit_text` | `sourceRectAtTime()` 驱动文本框与底栏自动贴合 |
| **安全门禁** | `ae_checkpoint` | SHA-256 + AE 魔数校验的 `.aep` 检查点创建/列表/安全回滚 |
| **AE 25-27 域** | `ae_project` | 打开/保存/重置、导入媒体/SVG/`.glb`/`.obj`、检索条目、重链离线素材、配置 `8/16/32bpc`/工作色彩空间、资源体检 |
| **AE 25-27 域** | `ae_comp_ops` | 建改复删合成、切换 `Advanced 3d`/`Calder`/`Ernst` 渲染器、Guides、Markers、一键 `precompose` |
| **AE 25-27 域** | `ae_layer_ops` | 不重建合成精细增删改排图层、父子级、`TrackMatte`、贝塞尔遮罩、Layer Styles、PBR 3D 材质 |
| **AE 25-27 域** | `ae_fonts` | 搜索本机 `app.fonts.allFonts` 与可变轴、局部字符/段落样式、动态可变字体轴 |
| **AE 25-27 域** | `ae_render_queue` | 渲染队列增删改查、系统模板枚举，以及 **`aerender -mp` 多帧并发后台渲染** |
| **CLI-Anything** | `ae_preview_bundle` | 生产/查询/像素 Diff `preview-bundle/v1`（兼容 `cli-hub previews`）+ 无头安全 JSON 特效配方 |
| **CLI-Anything** | `ae_toolchain` | **破局总开关**：`discover` 探测外部 CLI、`probe_media` (`ffprobe`)、`ffmpeg_export`（MP4/H.265/GIF/WebM）、CSV/JSON `batch_render`、安全执行 `cli-anything-*` |

---

## 快速开始

### 1. 环境准备

1. 打开 Adobe After Effects（推荐 AE 2025–2027），进入 `编辑` -> `首选项` -> `脚本和表达式`，勾选 **「允许脚本写入文件和访问网络」**。
2. 确保系统已安装 **Node.js >= 18**（零 npm 外部依赖，克隆即用）；建议安装 `ffmpeg` / `ffprobe` 以解锁 CLI-Anything 全套转码与流媒体核验能力。

### 2. 克隆与全量自检

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects
npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 子集与文档同步校验
npm run test:unit    # 运行全部 169 项单元测试与 CLI-Anything 测试
```

### 3. 挂载至 DeepSeek Harness / 作为 CLI-Anything 单独使用

- **在 DSH 中使用**：在 DeepSeek Harness 配置中挂载本目录后重启，全部 **24 个工具 + `SKILL.md` 捆绑技能 + 三层自动路由提示** 即刻就位。
- **作为独立 CLI / REPL 使用**：

```bash
# 进入彩色交互式 REPL
node bin/dsh-ae.mjs

# 机器 JSON 模式探测 AE 与外部 cli-anything-* / ffmpeg / blender 工具链
node bin/dsh-ae.mjs toolchain discover --json

# 用 CSV 数据表批量预演（不改任何工程）
node bin/dsh-ae.mjs batch --template 3d-hero --data rows.csv --out ./renders --dry-run --json

# 对比两版渲染帧像素级差异
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

## 已知工程边界

- **无界面 AE 原生限制**：实机探测 AE `27.0x78` 验证在 `-noui` 模式下调用原生 `layer.applyPreset()` 与 `comp.exportAsMotionGraphicsTemplate()` 会导致宿主终止；插件已在执行前主动拦截，前者可通过 `ae_preview_bundle` 的 JSON 特效配方无头替代，后者可在绑定控制器与 Protected Regions 后于交互式 AE 界面一键导出 `.mogrt`。
- **单实例互斥与多帧协调**：Windows 上后台常驻 `-noui` 守护进程与独立 `aerender.exe` 同时启动可能冲突，`ae_render_queue(start_aerender)` 已自动在启动独立渲染前优雅释放守护进程（除非显式传 `reuse: true`），后续任意工具调用会自动按需拉起。

## 开源协议

[MIT](LICENSE) — 彻底开源，一分钱不要，欢迎 Star 与 Fork。

---

<a id="english"></a>
## Overview

**`dsh-aftereffects v4.0.0`** is a zero-dependency, full-stack **DeepSeek Harness (DSH)** plugin and **Agent-Native CLI (`dsh-ae` / `cli-anything-aftereffects`)** built for **Adobe After Effects 25–27**.

Its defining design is **"MCP/Tool-First Priority with Seamless CLI-Anything Escalation"**:
1. **Tier 1 — Fast Path (23 Strongly-Typed AE Tools)**: Author declarative scenes or surgical layer edits with native `Layer.id` / `matchName` stability, AE 25–27 `ParametricMeshLayer` + PBR materials + `ENVIRONMENT` IBL lights, Advanced 3D DOF cameras, Variable Font axes + `characterRanges`, Bezier masks, `TrackMatteType`, 55+ effects, third-party plugin introspection (`CUSTOM_VALUE` locked), Essential Graphics Protected Regions & Master Properties, WAV BPM beat markers, `sourceRectAtTime` text fitting, and native `ImageBlock` previews — all gated behind SHA-256 + magic-header `.aep` checkpoints.
2. **Tier 2 — Strict ES3 Escape Hatch (`ae_run_script`)**: Arbitrary ExtendScript DOM execution guarded by pre-flight ES3 linting (`es3-guard.js`) and write-mode checkpoint gating.
3. **Tier 3 — Seamless CLI-Anything Escalation (`ae_toolchain` + `ae_preview_bundle` + `dsh-ae`)**: Whenever native AE or single-app MCP limits are reached (modern H.264/H.265/WebM/palettegen GIF encoding, `ffprobe` stream validation, CSV/JSON `batch_render`, `preview-bundle/v1` pixel MAE/PSNR diffs, headless-safe JSON effect recipes, or external `cli-anything-*` / Blender / Inkscape / Magick / SoX orchestration), DSH drops straight into allowlisted CLI execution without context bloat.

## Verification Highlights (Observed Live)

- **Build & ES3 Audit (`node scripts/build.mjs`)**: 34 shipped files clean, 4 ES3 `.jsx` runtimes verified, 24 unique DSH JSON-Schema-compliant tools.
- **DSH Spec Gate (`node scripts/check-spec.mjs`)**: Verified `engines.dsh`, `cordis.yml`/`cordis.patch.yml` parity, `locale/zh.json` <-> `locale/zh-CN.yml` & `locale/en.json` <-> `locale/en-US.yml`, `SKILL.md`, and synced `docs/TOOLS.md` + `docs/tool-schemas.json`.
- **Unit & CLI Suite (`node --test test/*.test.mjs`)**: **169 passed, 0 failed** (606.9ms).
- **Live AE `27.0x78` E2E (`node scripts/test-ae.mjs`)**: **34 passed, 0 failed** (1 `NOT RUN` lazy-expression case), verifying `1,106` scanned effects, `810` fonts, live `ADBE Advanced 3d` `ParametricMesh` + PBR + Point Light + BoxText + TrackMatte + Guides, `preview-bundle/v1` pixel diff, `aerender -mp` multi-frame render, and `ffmpeg` H.264 + `ffprobe` validation in 36s.

## Tools (24)

See the auto-generated [docs/TOOLS.md](docs/TOOLS.md) and [docs/tool-schemas.json](docs/tool-schemas.json) for full parameter and output schemas, and [SKILL.md](SKILL.md) for the agent routing playbook.

## Quick Start

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects
npm run build
npm run check:spec
npm run test:unit
```

Enable **Allow Scripts to Write Files and Access Network** inside After Effects Preferences (`Scripting & Expressions`), mount the plugin in DeepSeek Harness, or run the standalone CLI/REPL directly via `node bin/dsh-ae.mjs`.

## License

[MIT](LICENSE)
