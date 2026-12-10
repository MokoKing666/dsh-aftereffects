<div align="center">

<img src="icon.svg" width="84" height="84" alt="dsh-aftereffects logo" />

# dsh-aftereffects `v4.0.0`

**Adobe After Effects 25–27 Full-Stack Agent Plugin & CLI for DeepSeek Harness**

[![Version](https://img.shields.io/badge/version-4.0.0-4c8dff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects/releases/tag/v4.0.0)
[![After Effects](https://img.shields.io/badge/After%20Effects-25%20%7C%2026%20%7C%2027.0-9999ff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects)
[![Tools](https://img.shields.io/badge/DSH%20Tools-24%20Modules-00c48c?style=flat-square)](docs/TOOLS.md)
[![CLI-Anything](https://img.shields.io/badge/CLI--Anything-Built--in%20%26%20Bridge-ff7a45?style=flat-square)](SKILL.md)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero%20Runtime-success?style=flat-square)](package.json)
[![Tests](https://img.shields.io/badge/Tests-169%20Unit%20%2B%2034%20AE%20E2E-brightgreen?style=flat-square)](TEST.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

<br />

[🇨🇳 中文发布会版（余承东现场）](#中文) &nbsp;·&nbsp; [🇺🇸 English Documentation](#english) &nbsp;·&nbsp; [📘 工具手册](docs/TOOLS.md) &nbsp;·&nbsp; [🧭 Agent Skill](SKILL.md) &nbsp;·&nbsp; [🧪 实测报告](TEST.md)

<br />

<img src="docs/preview.svg" alt="dsh-aftereffects Architecture Preview" width="760" />

</div>

---

<a id="中文"></a>

## 🎤 发布会开场：为什么我们要做 `dsh-aftereffects 4.0`？

> **“大家上午好，非常感谢大家来到现场，我是余承东。今天，我们要正式向大家推出 `dsh-aftereffects 4.0`——可以说是 1000 万以内最好的 DeepSeek Harness After Effects 智能体插件。不对，在 AI 全链路驾驭 AE 这件事情上，目前行业里几乎没有对手！”**

说句大实话，过去这几年，行业里用大模型驱动 After Effects，我看着都有点替开发者着急——痛点实在太多了：

1. **中文版 AE 天生水土不服**：很多开源插件还在用英文显示名找属性，一换中文版 AE 直接找不到属性报错；
2. **重型插件与新版能力全盲**：遇到第三方插件参数黑盒、`CUSTOM_VALUE` 乱写当场崩溃，新版 AE 25–27 的 **参数化 3D 网格、IBL 环境光、可变字体轴** 更是一个也摸不着；
3. **写错一个 `const` 直接弹窗卡死**：AE 引擎跑的是古老的 ES3，大模型随手写个 `let`、箭头函数或者模板字符串，脚本还没干活窗口先僵住了；
4. **单软件 MCP 天花板死死卡住脖子**：传统 AE MCP 只能困在 AE 自己的小圈子里，**现代 H.264/H.265 MP4 和高清 GIF 导不出来、导完黑屏没法自证、想做 3D `.glb` 资产或批量裂变 100 条模板视频更是直接哑火！**

今天，我们用一句话定义破局哲学：

> [!IMPORTANT]
> **平时城区用结构化工具（MCP/Tool-First）高速稳开；一旦撞上原生边界，毫秒级切换「CLI-Anything 极限越野脱困模式」全接管！**
> 零外部 npm 依赖，克隆即用！在 **`Adobe After Effects 2027 (27.0x78)`** 上实测跑通：**169 项单元测试全绿 + 34 项真机 AE E2E + `aerender -mp` + `FFmpeg`/`FFprobe` 实证闭环！**

---

## ⚡ 三层双擎架构：那不是升级，是代际碾压！

很多人问我：“余总，为什么你们既做了 24 个工具，又非要把 **CLI-Anything** 塞进插件里？”  
大家看下面这张图就明白——我们不玩虚的，直接解决大模型和专业软件之间最后那道“不可能墙”：

```mermaid
flowchart LR
    U(["💬 DeepSeek Harness / 终端用户"]) --> R{"三层双擎自动路由"}
    R -->|"日常 90% 高频直出<br/>快 · 稳 · 有备份门禁"| T1["🚀 Tier 1: 23 大 DSH 原生工具<br/>3D Mesh · IBL 光照 · 可变字体 · 52 组预设映射 · 插件透视 · ImageBlock"]
    R -->|"冷门 ExtendScript 属性"| T2["🛡️ Tier 2: ae_run_script 逃生舱<br/>毫秒级 ES3 静态安检门 + 写前检查点"]
    R -->|"触及原生/单软件边界<br/>MP4/GIF · 验片 · 3D前置 · 100x批处理"| T3["🔥 Tier 3: CLI-Anything 脱困总成<br/>ae_toolchain & dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["🎬 Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> EXT["🧰 FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> VERIFY["✅ Preview Bundle v1 像素 Diff + FFprobe 真流校验"]
    EXT --> VERIFY
```

### 📊 凭什么敢说「遥遥领先」？把参数直接摆桌面上对比！

| 核心维度 | 传统开源 / 官方 AE MCP | `dsh-aftereffects v4.0.0` |
| :--- | :--- | :--- |
| **执行路线** | 单一死通道，AE 做不到就直接报错甩锅 | **MCP-First + CLI-Anything 无缝切档**：日常走强类型结构化工具；突破上限一键切 `ae_toolchain` / `dsh-ae` CLI |
| **AE 25–27 代际能力** | 仅停留在基础图层/文字/基础属性 | 实测打通 **`ParametricMeshLayer` + PBR 材质**、**`ENVIRONMENT` IBL 环境光**、景深光斑相机、**Variable Fonts 可变轴**、`characterRanges`、Polystar/Repeater、`TrackMatte`、`Guides`、32bpc/OCIO |
| **跨软件协同** | 死困在 AE 进程内部，完全孤立 | 自动探测 `aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 与 `cli-anything-*`，**全生态串联出片** |
| **批量裂变生产** | 模型一轮对话改一条，Context 瞬间爆炸 | **`dsh-ae batch` CLI / `batch_render`**：直接吞入 JSON/CSV 数据表一次性裂变构建+渲染百条成片，支持 `--dry-run` 预演 |
| **交付防翻车自证** | 只看函数没抛异常就汇报“成功” | **多模态 `ImageBlock` 直接上屏看图** + `preview-bundle/v1` 纯 Node **像素级 MAE/PSNR Diff** + **`ffprobe` 流媒体硬校验** |
| **安装复杂度** | 经常要求装重型 Python 环境或手动点开 CEP 面板 | **零外部 npm 运行时依赖**，主插件 + 独立 CLI (`dsh-ae`) 开箱即用 |

---

## 🔥 六大自研核心黑科技（全栈自研，一分水分没有）

<table>
<tr>
<td width="50%" valign="top">

### 1. 玄武双擎 3D 合成架构
- **声明式极速建片（`ae_compose`）**：一份 JSON 直接拉起 2D/3D 合成，兼容 **13 套内置商业模板**（新增 **`3d-hero` 参数化 3D 舞台** 与 **`badge-burst` 星形中继器**）、5 套主题与 6 种画幅。
- **毫米级微操不重建（`ae_comp_ops` / `ae_layer_ops`）**：稳定 `Layer.id` 寻址、语言无关 `matchName` 路径、父子级、`TrackMatte`、贝塞尔多遮罩与 Layer Styles，**中文版 AE 永远稳如泰山**。

</td>
<td width="50%" valign="top">

### 2. 盘古插件天眼与字体透视引擎
- **1,106 款特效一网打尽（实机扫描）**：`ae_scan_effects` 自动建立原生 + 第三方插件（Trapcode / Saber / Optical Flares 等）缓存字典；`ae_inspect_plugin_params` 穿透真实 1-based 参数树。
- **810 款本机字体透视（实机检索）**：全新 **`ae_fonts`** 直连 `app.fonts.allFonts`，自动识别可变字体设计轴 `designAxesData`，直接挂上可变轴动画与字符区间混排样式。

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 3. 乾坤多模态与 `preview-bundle/v1` 视觉引擎
- **原生 `ImageBlock` 直出上屏（`ae_capture_preview`）**：当你的模型支持看图时，静帧与纯 Node Contact Sheet 网格拼图**直接塞进对话视觉上下文**，免二次折腾；纯文本模型平滑降级。
- **标准化预览协议（`ae_preview_bundle`）**：固化 `manifest.json`、`summary.json`、`session.json`、`trajectory.json`，并能在纯 Node 端算前后两帧**像素 MAE / RMSE / PSNR 差异**，与 `cli-hub previews` 完全互通。

</td>
<td width="50%" valign="top">

### 4. 麒麟 CLI-Anything 极限越野总成
- **第 24 号王牌武器 `ae_toolchain`**：当原生 Render Queue 出不来现代 MP4/GIF 时，**`ae_render_queue` 先优雅协同 `aerender -mp` 多帧并发出无损母版，随即无缝切 `ffmpeg` 压制 H.264/H.265/WebM/双 Pass GIF，再用 `ffprobe` 校验音视频流**。
- **独立 Agent-Native CLI（`bin/dsh-ae.mjs`）**：暴露 `dsh-ae`、`dsh-aftereffects`、`cli-anything-aftereffects`，默认开启彩色 ANSI REPL，支持 `--json`、`--dry-run`、CSV 批量管道与白名单调用外部 `cli-anything-*`。

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 5. 昆仑 ES3 静态安检门
- **毫秒级前置拦截（`es3-guard.js`）**：无论是 `ae_run_script` 脚本还是 `ae_set` 表达式，只要混进 `const`、`let`、箭头函数 `=>`、模板字符串、`class`、`for-of`、`async`，发送前当场拦截并精确报错到**第几行第几列**。
- **绝不把错误带进 AE 弹窗**，更不会让无头实例僵死。

</td>
<td width="50%" valign="top">

### 6. 鲲鹏四闸门与崩溃防火墙
> **“安全是最大的豪华！怎么折腾，都不允许把用户的原工程改废！”**
- 在 `ae_compose`、`ae_template`、`ae_run_script`、`ae_project(open/reset/relink)`、`ae_comp_ops(delete)`、`ae_layer_ops(delete)` 与 `ae_checkpoint(restore)` 前强制生成经过 **SHA-256 + `RIFX`/`AEGP`/`RIFF` 魔法头校验** 的 `.aep` 检查点，建不出备份就直接拒绝对工程动刀。
- 实测 `-noui` 必崩溃的 `.ffx` `applyPreset()` 与 `.mogrt` 导出提前红灯拦截，并用 **`dsh-ae-recipe/v1` JSON 特效配方**在无头模式下 100% 安全替代！

</td>
</tr>
</table>

---

## 🛠️ 24 大全能工具矩阵（点击展开完整清单）

<details>
<summary><b>展开查看 24 个工具详细能力分布（Core 5 + Pro 12 + Domain 5 + CLI-Anything 2）</b></summary>

| 分类 | 工具名称 | 核心职责 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 探测 AE、`aerender`、版本、3D 渲染器列表、工作色彩空间与模板，启停守护进程 |
| **核心引擎** | `ae_compose` | 声明式 JSON 建合成（2D/3D、ParametricMesh、Environment 光、BoxText/VariableAxes、Masks/TrackMatte、52 组特效别名、Guides） |
| **核心引擎** | `ae_template` | 13 套商业 2D/3D 动效模板 + 5 套主题 + 6 种画幅一键生成 |
| **核心引擎** | `ae_render` | 导出 MP4 / MOV / PNG 序列 / 单帧静帧，自动附带输出媒体探测结果 |
| **核心引擎** | `ae_run_script` | ES3 严格安检 + 写操作备份门禁保护的 ExtendScript DOM 逃生舱 |
| **精细操纵** | `ae_layers` | 列举图层与不可变 `Layer.id`、效果/遮罩数量、3D/父子级/`trackMatteLayer` 状态 |
| **精细操纵** | `ae_query` | 按语言无关 `matchName` 路径只读查询值、关键帧与表达式 |
| **精细操纵** | `ae_set` | 设值与挂载 ES3 表达式，严格拦截 `CUSTOM_VALUE` 二进制黑盒写入 |
| **精细操纵** | `ae_animate` | 批量关键帧 + 真实贝塞尔时间缓动与空间切线控制 |
| **天眼探测** | `ae_scan_effects` | 全量扫描原生与第三方特效，按 AE 版本建立磁盘缓存词典 |
| **天眼探测** | `ae_inspect_plugin_params` | 试挂并递归抽取插件完整参数树、索引及只读/黑盒标记 |
| **天眼探测** | `ae_apply_ffx_preset` | 扫描 `.ffx` 目录并在 `-noui` 拦截崩溃，路由至无头安全 JSON 配方 |
| **感知交付** | `ae_capture_preview` | 单帧/多帧/纯 Node Contact Sheet 拼图；视觉模型直接内联 `ImageBlock` |
| **感知交付** | `ae_essential_graphics` | 暴露基本图形控制器、**Protected Regions 保护区**与 **Nested Master Properties** |
| **感知交付** | `ae_audio_markers` | 纯 Node 读取 8~64-bit WAV 瞬态峰值与 BPM 写入时间轴 Marker |
| **感知交付** | `ae_auto_fit_text` | `sourceRectAtTime()` + `toComp/fromComp` 自适应文本框与底栏 |
| **安全守护** | `ae_checkpoint` | SHA-256 + AE 魔数校验 `.aep` 检查点创建、列表与同工程安全回滚 |
| **AE 25-27 域** | `ae_project` | 打开/保存/重置、导入媒体/SVG/`.glb`/`.obj`、条目检索、重链素材、8/16/32bpc 色深与资源体检 |
| **AE 25-27 域** | `ae_comp_ops` | 建改复删合成、切换 `Advanced 3d`/`Calder`/`Ernst` 渲染器、Guides、Markers、预合成 |
| **AE 25-27 域** | `ae_layer_ops` | 单层精准增删改排、父子级、`TrackMatte`、贝塞尔遮罩、Layer Styles、3D PBR 材质参数 |
| **AE 25-27 域** | `ae_fonts` | 搜索系统字体与 Variable Fonts 设计轴、局部字符/段落样式、动态轴动画 |
| **AE 25-27 域** | `ae_render_queue` | 渲染队列与系统模板枚举，支持 **`aerender -mp` 多帧并发后台渲染** |
| **CLI-Anything** | `ae_preview_bundle` | 发布/对比标准 `preview-bundle/v1`（像素级 MAE/PSNR Diff）与 `dsh-ae-recipe/v1` 安全配方 |
| **CLI-Anything** | `ae_toolchain` | **破局路由总成**：`discover`、`probe_media`（ffprobe）、`ffmpeg_export`、CSV/JSON `batch_render`、安全执行 `cli-anything-*` |

更多完整 Schema 见自动同步文档：[docs/TOOLS.md](docs/TOOLS.md) · [docs/tool-schemas.json](docs/tool-schemas.json)。

</details>

---

## 🚀 三步极速上手（零依赖，克隆即用）

### 1. 开启 AE 脚本权限
打开 **Adobe After Effects**（推荐 2025–2027），进入 `编辑 -> 首选项 -> 脚本和表达式`，勾选 **「允许脚本写入文件和访问网络」**。

### 2. 克隆与全量门禁自检
```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 严格子集、文档一致性检查
npm run test:unit    # 169 项单元测试 + CLI-Anything 集成测试
```

### 3. 在 DSH 中调用，或直接跑独立 CLI-Anything 终端！
在 DeepSeek Harness 配置中挂载本目录并重启，24 个工具、`SKILL.md` 捆绑技能与三层路由规则自动生效。同时，你也能直接把 AE 当成一条命令行工具来编排：

```bash
# 1) 启动彩色交互式 REPL（带项目状态提示与命令补全）
node bin/dsh-ae.mjs

# 2) 一键探测本机一切 CLI-Anything 装备（已装 aerender / ffmpeg / ffprobe / blender / cli-hub 等）
node bin/dsh-ae.mjs toolchain discover --json

# 3) 用 CSV 数据表批量预演 3D 模板生成（--dry-run 安全零副作用）
node bin/dsh-ae.mjs batch --template 3d-hero --data ./rows.csv --out ./renders --dry-run --json

# 4) 两版渲染帧像素级 Diff 回归验收
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## 🧪 实测成绩与「实话实说」工程边界

我们做产品向来实事求是，有一说一。所有数据均在本机真实环境下跑出，完整日志见 [TEST.md](TEST.md)：

- **静态构建 & DSH 规范自检**：34 个源码与脚本全部洁净、4 个 `.jsx` 严格 ES3 零违规、24 个工具 100% 通过 DSH 严格 JSON Schema 子集验收。
- **单元测试（`node --test test/*.test.mjs`）**：**169 passed / 0 failed**。
- **实机 AE `27.0x78` + `aerender -mp` + `ffmpeg` + `ffprobe` E2E（`node scripts/test-ae.mjs`）**：**34 passed / 0 failed**（1 项 `"改文案后自动收缩"` 记为 `NOT RUN`）：
  - 实机扫出 **1,106 个**特效、**810 款**本机字体；
  - 实机验证 `ADBE Advanced 3d` ParametricMesh 立方体 + PBR 材质 + 点光源 + BoxText + TrackMatte + Guides；
  - 实机通过 `aerender.exe -mp` 渲染 10 帧无损母版并无缝交接 `ffmpeg` 压出 H.264 MP4，`ffprobe` 校验通过。

> [!NOTE]
> **关于边界，绝不藏着掖着：**
> - **无界面（`-noui`）AE 原生禁用区**：已实机确认 `layer.applyPreset()` 与 `comp.exportAsMotionGraphicsTemplate()` 在 `-noui` 进程下会引发宿终崩溃。插件已主动通过 `capabilities()` 拦截：预设复用请走 `ae_preview_bundle` 的 `dsh-ae-recipe/v1` JSON 配方；`.mogrt` 在绑好控制器与 Protected Regions 后于交互式 AE 界面一键导出即可。
> - **守护进程与 `aerender` 单实例互斥**：同一台机器同时跑后台 `-noui` 守护与独立 `aerender.exe` 会撞单实例锁，现在 `ae_render_queue(start_aerender)` 会在起跑前自动优雅停止后台守护（后续任意工具调用会再次按需拉起）。

## 📄 开源协议

[MIT](LICENSE) — 彻底开源，欢迎 Star 与 Fork！

---

<a id="english"></a>

## Overview

**`dsh-aftereffects`** (`v4.0.0`) is a zero-dependency **DeepSeek Harness (DSH)** plugin and **Agent-Native CLI (`dsh-ae` / `cli-anything-aftereffects`)** built on the Cordis architecture for **Adobe After Effects 25–27**.

It follows a pragmatic **MCP/Tool-First → DOM Escape → CLI-Anything Escalation** execution model:

1. **Tier 1 — Fast Path (23 Strongly-Typed AE Tools)**: Author declarative compositions or surgical per-layer updates with stable `Layer.id` / `matchName` addressing, AE 25–27 `ParametricMeshLayer` + PBR materials + `ENVIRONMENT` IBL lighting, Advanced 3D DOF cameras, Variable Font axes + `characterRanges`, Bezier masks, `TrackMatteType`, 52 effect aliases + live 3rd-party plugin parameter inspection (`CUSTOM_VALUE` writes blocked), Essential Graphics Protected Regions & Master Properties, WAV BPM beat markers, `sourceRectAtTime()` text fitting, and native multimodal `ImageBlock` previews behind SHA-256 + magic-header `.aep` checkpoints.
2. **Tier 2 — Strict ES3 Escape Hatch (`ae_run_script`)**: Arbitrary ExtendScript execution gated by static ES3 linting (`es3-guard.js`) and automatic write-mode project backups.
3. **Tier 3 — CLI-Anything Escalation (`ae_toolchain` + `ae_preview_bundle` + `dsh-ae`)**: When native ExtendScript or single-app MCP limits are hit, the plugin cleanly transitions to allowlisted CLI execution for `aerender -mp` multi-frame renders, `ffmpeg` H.264/H.265/WebM/palettegen GIF transcoding, `ffprobe` stream validation, CSV/JSON `batch_render`, `preview-bundle/v1` pixel diffs, headless-safe JSON effect recipes, and external `cli-anything-*` / Blender / Inkscape / SoX orchestration.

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
2. Clone and run verification checks:

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects
npm run build
npm run check:spec
npm run test:unit
```

3. Register `dsh-aftereffects` in DeepSeek Harness, or run the standalone CLI / interactive REPL directly:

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
