<div align="center">

<img src="icon.svg" width="84" height="84" alt="dsh-aftereffects" />

# dsh-aftereffects

**1000 万以内最好的 DeepSeek Harness (DSH) After Effects 智能体插件**  
**24 大域级工具 × AE 25–27 全量引擎 × CLI-Anything 跨软件破局总成**

[![Version](https://img.shields.io/badge/version-4.0.0-4c8dff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects/releases/tag/v4.0.0)
[![After Effects](https://img.shields.io/badge/After%20Effects-25%20%7C%2026%20%7C%2027.0-9999ff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects)
[![Tools](https://img.shields.io/badge/Tools-24-00c48c?style=flat-square)](docs/TOOLS.md)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-success?style=flat-square)](package.json)
[![Tests](https://img.shields.io/badge/Verified-169%20Unit%20%2B%2034%20AE%20E2E-brightgreen?style=flat-square)](TEST.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square)](LICENSE)

**中文主页** · [English README](README.en.md) · [24 工具全集](docs/TOOLS.md) · [Agent Skill](SKILL.md) · [实机战报](TEST.md)

<br />

<img src="docs/preview.svg" width="760" alt="dsh-aftereffects Architecture Preview" />

</div>

---

## 这就是断代式领先

不要拿市面上那些只会发两句半吊子脚本、动不动报错卡死的传统 AE MCP 跟我们比——**在 AI 驾驭 After Effects 这件事上，我们已经把天花板直接掀翻了！**

说句实话，过去用大模型去操控 After Effects，整个行业几乎都在凑合：  
换个中文版 AE，靠显示名找属性直接抓瞎报错；调一下 Particular、Keylight 这类重型插件，不小心写入 `CUSTOM_VALUE` 当场崩溃；大模型随手写个 `const` 或箭头函数，弹窗卡到天荒地老；手一滑改坏原工程更是欲哭无泪。更憋屈的是，传统单软件 MCP 天生就被困死在 AE 小沙盒里——**最新版参数化 3D 网格、IBL 环境光、可变字体轴摸不到，现代高精度 H.264/H.265 MP4 和高清调色板 GIF 导不出来，黑屏错位全靠蒙，做一百条模板批量裂变更是当场把上下文烧穿！**

> [!IMPORTANT]
> **别人做不到，不代表我们做不到！今天，我们把不可能全部变成可能！**  
> **`dsh-aftereffects 4.0`** 做到 **零外部 npm 运行时依赖（装一个插件直接顶一整条自动化影视管线）**，首创 **「日常优先结构化 MCP 工具高速稳开，触及原生天花板瞬间无缝切 CLI-Anything 极限越野」** 三层双擎架构——经 **169 项单元测试全绿通关**、**`AfterFX 27.0x78` + `aerender -mp` + `FFmpeg` + `FFprobe` 34 项实机实战拉练**，真正的 **代际级、遥遥领先！**

---

## 三层双擎路线：平时稳得像旗舰，遇墙直接越野脱困

```mermaid
flowchart LR
    Agent(["DeepSeek Harness / CLI"]) --> Router{"三层双擎自动路由"}
    Router -->|"常规 90% 高频直出<br/>强类型 · 极速 · 四闸门兜底"| T1["Tier 1: 23 大 DSH 结构化武器<br/>3D Mesh · IBL 光照 · 可变字体 · 52 组特效别名 · 插件穿透 · ImageBlock"]
    Router -->|"极冷门原生 ExtendScript 属性"| T2["Tier 2: ae_run_script 逃生舱<br/>ES3 静态安检门 + 写前快照门禁"]
    Router -->|"突破原生/单软件边界<br/>MP4/GIF · 验片 · 3D前置 · 百片批处理"| T3["Tier 3: CLI-Anything 越野总成<br/>ae_toolchain + dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> Tools["FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> QA["preview-bundle/v1 像素 Diff + FFprobe 真流校验"]
    Tools --> QA
```

### 为什么同行追都追不上？把参数直接拍在桌面上对比！

| 核心战场 | 传统官方 / 第三方 AE MCP | `dsh-aftereffects v4.0.0` |
| :--- | :--- | :--- |
| **破局架构** | 单一死胡同，AE 原生 API 没有就直接摆烂报错 | **MCP-First + CLI-Anything 自动切档**：23 个原生工具高速直出，摸到边界一秒切第 24 号王牌 **`ae_toolchain`** 与独立 CLI 接管！ |
| **AE 25–27 全量战力** | 还停留在建文字、调坐标的老掉牙接口 | 实机打通 **`ParametricMeshLayer` + PBR 材质**、**`ENVIRONMENT` IBL 环境光**、景深光斑相机、**Variable Fonts 可变字体轴**、`characterRanges`、Polystar/Repeater、`TrackMatte`、`Guides`、32bpc 色深！ |
| **跨软件大生态** | 死困在 AE 沙盒里，对外界工具一无所知 | 自动探测并白名单调度本机 **`aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 及已装 `cli-anything-*`**，别人一堵墙，我们一条龙！ |
| **海量裂变出片** | 让大模型一轮一轮改字渲染，Context 直接炸裂 | **`dsh-ae batch` CLI / `batch_render`**：直接吞入 JSON/CSV 数据表一次性批量生成并渲染成片，还支持 `--dry-run` 零成本预演！ |
| **防盲眼自证** | 只看脚本没报错就敢说“渲染成功”，黑屏自己都不知道 | **多模态原生 `ImageBlock` 直接上屏看图** + `preview-bundle/v1` 纯 Node **像素 MAE/PSNR Diff** + **`ffprobe` 音视频流硬核验票！** |
| **部署成本** | 动不动强绑重型 Python 环境或手点 CEP 面板 | **零外部 npm 运行时依赖**，克隆即用、开箱即跑、全平台支持！ |

---

## 六大自研核心黑科技（每一项都打穿行业无人区）

<table>
<tr>
<td width="50%" valign="top">

### 玄武双擎 3D 合成架构
- **一句话生成商业级 3D 舞台**：`ae_compose` + **13 套内置模板**（新增 **`3d-hero`** 立体金属立方体与 **`badge-burst`** 星形中继器）+ `ae_project` / `ae_comp_ops` / `ae_layer_ops` 毫米级不重建微操。
- **别人靠文本显示名碰运气，我们全链路写死语言无关 `matchName` 与 `Layer.id`**：中文版、英文版、日文版 AE 统统稳如泰山，从不挑环境！

</td>
<td width="50%" valign="top">

### 盘古天眼与字体透视引擎
- **1,106 款特效实机摸透**：`ae_scan_effects` 自动建立原生 + 第三方插件（Trapcode / Saber / Optical Flares 等）磁盘词典；`ae_inspect_plugin_params` 直接穿透真实 1-based 参数树。
- **810 款字体实机检索**：全新 `ae_fonts` 直连 `app.fonts.allFonts`，自动扒出可变字体设计轴范围 `designAxesData`，直接绑定动态轴动画与局部字符混排！

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 乾坤多模态与像素级验片引擎
- **原生 `ImageBlock` 直接上屏（`ae_capture_preview`）**：支持视觉的对话模型直接看到静帧与纯 Node Contact Sheet 网格拼图，**再也不用像传统 MCP 一样“盲人摸象猜画面”**。
- **全位深 WAV 卡点 + `sourceRectAtTime()` 自适应底栏**：8–64 bit 波形鼓点一帧不落自动上标，文字变长底框跟着无缝撑开！

</td>
<td width="50%" valign="top">

### 麒麟 CLI-Anything 极限越野总成
- **第 24 号王牌武器 `ae_toolchain` + 独立 CLI（`dsh-ae` / `cli-anything-aftereffects`）**：自带彩色交互式 REPL、`--json`、`--dry-run`、CSV 批量管道。
- 原生 Queue 缺现代编码？**`ae_render_queue` 先自动协调后台守护拉起 `aerender -mp` 多帧并发输出无损母版，紧接着切 `ffmpeg` 压制 H.264/H.265 MP4、WebM 或双 Pass 调色板 GIF，再过 `ffprobe` 校验分辨率与编码**——一气呵成，绝不掉链子！

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 昆仑 ES3 静态安检门
- `es3-guard.js` 守在脚本和表达式进入 AE 的咽喉要道上：只要敢混进哪怕一个 `const`、`let`、箭头函数、模板字符串、`class`、`for-of` 或 `async`，毫秒级原地拦截并报出精确行列号！
- **连让 AE 弹窗报错的机会都不给！**

</td>
<td width="50%" valign="top">

### 鲲鹏四闸门与崩溃防火墙
- **安全是最大的豪华！** 再智能的 Agent，改废一次客户工程也是不可挽回的事故。我们在一切高危入口全面焊死四重门禁，**强制生成经过 SHA-256 哈希 + AE 魔法头校验的 `.aep` 检查点**，建不出可信备份绝对不准动刀！
- 实机测明 `-noui` 调用原生 `applyPreset()` / `exportMogrt()` 必崩？提前亮红灯精准拦截，并用 **`dsh-ae-recipe/v1` 纯 JSON 特效配方** 在无头环境下 100% 安全复现！

</td>
</tr>
</table>

---

## 24 大全能武器库总览

<details>
<summary><b>点击展开全部 24 个工具矩阵（Core 5 + Pro 12 + AE 25-27 Domain 5 + CLI-Anything 2）</b></summary>

| 分类 | 工具名 | 核心杀手锏 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 探测 AE、`aerender`、版本、3D 渲染器列表、工作色彩空间与模板，启停守护实例 |
| **核心引擎** | `ae_compose` | 声明式 JSON 建合成（2D/3D、ParametricMesh、IBL 光、BoxText/VariableAxes、Masks/TrackMatte、52 组特效别名、Guides） |
| **核心引擎** | `ae_template` | 13 套 2D/3D 商业级模板 + 5 主题 + 6 画幅一键出片 |
| **核心引擎** | `ae_render` | 渲染视频 / PNG 序列 / 单帧静帧，自动附加流媒体自检 |
| **核心引擎** | `ae_run_script` | 严格 ES3 预检与写门禁保护的任意 ExtendScript DOM 逃生舱 |
| **精细微操** | `ae_layers` | 返回稳定 `Layer.id`、效果/遮罩数量、3D/父子级与 `trackMatteLayer` 状态 |
| **精细微操** | `ae_query` | 按语言无关 `matchName` 路径只读查询值、关键帧与表达式 |
| **精细微操** | `ae_set` | 设值与挂 ES3 表达式，拦截 `CUSTOM_VALUE` 黑盒属性写入 |
| **精细微操** | `ae_animate` | 批量关键帧与真实贝塞尔时间缓动 / 空间切线编排 |
| **天眼探测** | `ae_scan_effects` | 全量扫描原生及第三方插件特效，按 AE 版本建立磁盘缓存 |
| **天眼探测** | `ae_inspect_plugin_params` | 穿透任意插件完整参数树并锁死 `CUSTOM_VALUE` 边界 |
| **天眼探测** | `ae_apply_ffx_preset` | 扫描本地 `.ffx` 并在 `-noui` 下防崩拦截，秒切 JSON Recipe 替代路线 |
| **感知交付** | `ae_capture_preview` | 单帧/多帧/纯 Node Contact Sheet 拼图；视觉模型原生 `ImageBlock` 直出 |
| **感知交付** | `ae_essential_graphics` | 绑定基本图形控制器、Protected Regions 时间保护区与 Master Properties 覆盖 |
| **感知交付** | `ae_audio_markers` | 零依赖 8–64 bit WAV 瞬态峰值 / BPM 检测自动打点 |
| **感知交付** | `ae_auto_fit_text` | `sourceRectAtTime()` 自动驱动底栏框无缝贴合文案边界 |
| **安全门禁** | `ae_checkpoint` | SHA-256 + 魔数校验 `.aep` 快照创建、列表与同工程安全回滚 |
| **AE 25-27 域** | `ae_project` | 打开/保存/重置、导入媒体/SVG/`.glb`/`.obj`、检索条目、重链素材、8/16/32bpc 色深与资源体检 |
| **AE 25-27 域** | `ae_comp_ops` | 建改复删合成、切换 `Advanced 3d`/`Calder`/`Ernst` 渲染器、Guides、Markers、预合成 |
| **AE 25-27 域** | `ae_layer_ops` | 增量增删改排图层、父子级、`TrackMatte`、贝塞尔遮罩、Layer Styles 与 3D PBR 材质 |
| **AE 25-27 域** | `ae_fonts` | 搜索本机字体与 Variable Fonts 设计轴、局部字符/段落混排、动态轴动画 |
| **AE 25-27 域** | `ae_render_queue` | 队列模板枚举/控制，及自动协调 **`aerender -mp` 多帧并发后台渲染** |
| **CLI-Anything** | `ae_preview_bundle` | 发布/对比 `preview-bundle/v1`（像素级 MAE/PSNR Diff）与 `dsh-ae-recipe/v1` 安全配方 |
| **CLI-Anything** | `ae_toolchain` | CLI 破局总开关：`discover`、`probe_media`、`ffmpeg_export`、CSV/JSON `batch_render`、安全执行 `cli-anything-*` |

详细字段见自动生成文档：[docs/TOOLS.md](docs/TOOLS.md) · [docs/tool-schemas.json](docs/tool-schemas.json)。

</details>

---

## 三步极速上手

1. **开启 AE 脚本读写权限**：在 After Effects 中打开 `编辑 -> 首选项 -> 脚本和表达式`，勾选 **「允许脚本写入文件和访问网络」**。
2. **拉下仓库立即验货**（需 Node.js >= 18，**零外部 npm 依赖**）：

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 严格子集、文档同步检查
npm run test:unit    # 169 项单元测试与 CLI-Anything 集成测试
```

3. **在 DSH 中直接召唤，或者单开独立 CLI / REPL 开干**：

```bash
# 进入彩色交互式 REPL
node bin/dsh-ae.mjs

# 探测本机 AE / aerender / ffmpeg / ffprobe / blender / cli-hub / cli-anything-*
node bin/dsh-ae.mjs toolchain discover --json

# 用 CSV 数据表批量预演百片模板裂变（--dry-run 零副作用）
node bin/dsh-ae.mjs batch --template 3d-hero --data ./rows.csv --out ./renders --dry-run --json

# 计算前后两帧渲染图像素级差异并出热点图
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## 真刀真枪实测成绩单

我们绝不搞 PPT 参数，所有数据全在本机真机跑通，完整记录见 [TEST.md](TEST.md)：

| 测试维度 | 执行命令 | 真实战绩 |
| :--- | :--- | :--- |
| 构建与 ES3 安检 | `node scripts/build.mjs` | 通过（34 文件干净，4 份 `.jsx` 严格 ES3 零违规，24 工具唯一合法） |
| DSH 规范校验 | `node scripts/check-spec.mjs` | 通过（`engines.dsh`、`cordis`、`locale` 互校、文档与严格 JSON Schema 子集） |
| 单元与 CLI 套件 | `node --test test/*.test.mjs` | **169 passed / 0 failed** |
| **真机 AE 27 E2E** | `node scripts/test-ae.mjs` | **34 passed / 0 failed / 1 not run**（`AfterFX 27.0x78`：1,106 特效、810 字体、`ADBE Advanced 3d` ParametricMesh + PBR + 点光源 + BoxText + TrackMatte + Guides、`aerender -mp` + `ffmpeg` H.264 + `ffprobe` 校验） |

> [!NOTE]
> **有话直说，工程边界同样亮在明面上：**
> - 无头 `-noui` 进程下原生 `layer.applyPreset()` 与 `comp.exportAsMotionGraphicsTemplate()` 会引发宿主终止，插件已在底层通过 `capabilities()` 主动拦死：预设复用请走 `ae_preview_bundle` 的 `dsh-ae-recipe/v1` 安全配方，`.mogrt` 在绑完控制器与 Protected Regions 后于交互式 AE 界面一键导出。
> - Windows 上常驻 `-noui` 守护进程与独立 `aerender.exe` 存在单实例锁互斥，`ae_render_queue(start_aerender)` 会先自动优雅停止后台守护再发起多帧渲染，随后任意工具调用会自动重新拉起守护。

## 开源协议

[MIT](LICENSE) — 彻底开源，一分钱不收，欢迎 Star 与 Fork！
