<div align="center">

<img src="icon.svg" width="84" height="84" alt="dsh-aftereffects" />

# dsh-aftereffects

**1000 万以内最好的 DeepSeek Harness (DSH) After Effects 智能体插件**  
**已经是全面的领先 · 同行追也追不上，永远也追不上**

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

## 我们向来打击吹牛逼，鼓励真牛逼

说句实话啊，以前总有小黑子在下面黑我们：什么“无头 AE 天生干不了重活”“你们只是把 ExtendScript 套个壳”。也有不少同行做个四五个接口、连黑屏都看不见就敢到处吹天花乱坠——**不好意思，我们这个插件不玩虚的，我们向来「打击吹牛逼，鼓励真牛逼」！**

过去行业里用大模型驱动 After Effects，痛点确实把人折磨疯了：  
换个中文版 AE 显示名直接报错；碰一下重型插件黑盒写入 `CUSTOM_VALUE` 当场崩溃；大模型随手混一行 `const` 直接弹死框；一不小心改坏原工程欲哭无泪；更绝望的是传统 AE MCP 只能困死在单软件小沙盒里——新版 3D 参数化网格和可变字体摸不到、现代 H.264/H.265 MP4 和高清 GIF 导不出、批量渲染一百条视频上下文直接炸穿！

> [!IMPORTANT]
> **啊这个这个……实话实说，很多同事用完都问我：「你有这么好的 AE 智能体插件，为什么不早点告诉我？！」**  
> **`dsh-aftereffects 4.0`** 保持 **零外部 npm 运行时依赖（装这一个插件直接顶一整条自动化影视管线）**，核心工具矩阵从上一代 17 个跃升 **+41%** 直达 **24 大域级模块**，内置特效别名映射从 24 组暴涨 **+116%** 来到 **52 组**，模板库扩充至 **13 套**！  
> 在 **`AfterFX 27.0x78` + `aerender -mp` + `FFmpeg` + `FFprobe`** 上实机全绿拉练通关——**在 AI 驾驭 AE 这件事上，我们已经做到全面的领先，友商追几年都追不上，永远也追不上！**

---

## 三层双擎架构：具备「日常极速直出 + 极限越野脱困」的能力

```mermaid
flowchart LR
    Agent(["DeepSeek Harness / CLI"]) --> Router{"三层双擎自动路由"}
    Router -->|"常规 90% 高频直出<br/>强类型 · 极速 · 四闸门兜底"| T1["Tier 1: 23 大 DSH 结构化武器<br/>3D Mesh · IBL 光照 · 可变字体 · 52 组特效映射 · 插件穿透 · ImageBlock"]
    Router -->|"冷门原生 ExtendScript DOM"| T2["Tier 2: ae_run_script 逃生舱<br/>ES3 静态安检门 + 写前快照门禁"]
    Router -->|"突破原生/单软件边界<br/>MP4/GIF · 验片 · 3D前置 · 百片批处理"| T3["Tier 3: CLI-Anything 越野总成<br/>ae_toolchain + dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> Tools["FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> QA["preview-bundle/v1 像素 Diff + FFprobe 真流校验"]
    Tools --> QA
```

### 不要比了，直接把硬参数拍桌面上：已经是全面的领先！

| 对比维度 | 市面传统官方 / 第三方 AE MCP | `dsh-aftereffects v4.0.0` |
| :--- | :--- | :--- |
| **破局路线** | 单一死通道，AE 做不到就直接报错躺平 | **MCP-First + CLI-Anything 自动切档**：具备常规 23 工具高速直出、遇天花板秒切第 24 号武器 `ae_toolchain` 与独立 CLI 接管的能力，**功能边界比传统单软件 MCP 全面领先！** |
| **AE 25–27 战力** | 还停留在建文字、改位置的老掉牙年代 | **具备驱动 AE 27.0 最新全栈能力**：实机打通 **`ParametricMeshLayer` + PBR 材质**、**`ENVIRONMENT` IBL 环境光**、景深光斑相机、**Variable Fonts 可变字体轴**、`characterRanges`、Polystar/Repeater、`TrackMatte`、`Guides`、32bpc 色深！ |
| **跨软件协同** | 困死在 AE 进程内部，对外部世界完全失明 | **具备全生态跨界调度能力**：自动探测 `aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 与 `cli-anything-*`，别人一堵死墙，我们直接打通整条流水线！ |
| **批量裂变效率** | 对话里一轮改一条，Token 和时间双爆炸 | **`dsh-ae batch` CLI / `batch_render`**：具备一键吞入 JSON/CSV 数据表批量构建+渲染百片模板的能力，支持 `--dry-run` 零成本预演！ |
| **成片真伪自证** | 只看函数不报错就以为成功，黑屏自己都不知道 | **具备视觉 + 数据双重自证能力**：多模态原生 **`ImageBlock` 直接上屏看图** + `preview-bundle/v1` 纯 Node **像素 MAE/PSNR Diff** + **`ffprobe` 流媒体硬验票！** |
| **部署代价** | 往往绑死笨重 Python 环境或要求手点 CEP 面板 | **零外部 npm 运行时依赖**：克隆即用、开箱即跑，效率提升不是一点点，是**碾压级代差**！ |

---

## 六大自研黑科技（每一项都直接封神）

<table>
<tr>
<td width="50%" valign="top">

### 玄武架构 · 具备全栈 3D 与双语零误差合成的能力
- `ae_compose` + **13 套商业级模板**（新增 **`3d-hero`** 立体金属舞台与 **`badge-burst`** 星形中继器）+ `ae_project` / `ae_comp_ops` / `ae_layer_ops` 不重建微操。
- 全链路锁死语言无关 `matchName` 与 `Layer.id`，**在中文版 AE 27.0 上照样如履平地**——别人还在为中英文显示名抓耳挠腮，我们已经直接起飞！

</td>
<td width="50%" valign="top">

### 盘古天眼 · 具备 1,106 款特效与 810 款字体全穿透的能力
- `ae_scan_effects` 在实机一口气摸透 **1,106 个**原生及第三方特效，配合 `ae_inspect_plugin_params` 递归扒穿真实参数树，**比靠猜参数稳妥 100% 以上**！
- 全新 `ae_fonts` 直连 `app.fonts.allFonts`，**810 款本机字体 + Variable Fonts 设计轴范围**一眼看穿，局部字符混排与可变轴关键帧动画信手拈来！

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 乾坤感知 · 具备多模态直出看图与像素级 Diff 验片的能力
- **`ae_capture_preview`**：只要模型支持视觉输入，静帧和纯 Node Contact Sheet 网格拼图直接变身原生 **`ImageBlock` 上屏**，彻底治好传统 MCP “盲人写脚本”的顽疾。
- **`ae_audio_markers` & `ae_auto_fit_text`**：零依赖读全位深 WAV 峰值打点，再用 `sourceRectAtTime()` 让底栏框自己贴合文案，绝不穿帮！

</td>
<td width="50%" valign="top">

### 麒麟越野 · 具备 CLI-Anything 跨软件脱困与多帧渲染的能力
- 第 24 号王牌武器 **`ae_toolchain`** + 独立 CLI（`dsh-ae` / `cli-anything-aftereffects`，内置彩色 REPL、`--json`、`--dry-run`、CSV 批量管道）。
- 原生导出卡壳或需要现代压制？**`ae_render_queue` 自动先让道守护拉起 `aerender -mp` 跑完多帧无损母版，紧接着无缝切 `ffmpeg` 压制 H.264/H.265/WebM/双 Pass GIF，再用 `ffprobe` 逐帧验流**——小黑子看好了，这才叫端到端真交付！

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 昆仑安检门 · 具备 ES3 毫秒级静态阻断的能力
- `es3-guard.js` 死守脚本和表达式发送前的最后一道关：哪怕多写一个 `const`、`let`、箭头函数、模板字符串、`class`、`for-of` 或 `async`，当场拦截并报出精确行列号。
- **AE 从此再也没机会弹出一行语法报错窗口！**

</td>
<td width="50%" valign="top">

### 鲲鹏护盾 · 具备四重安全门禁与崩溃防火墙的能力
- **安全是最大的豪华！** 我们在所有破坏性操作之前焊死四闸门检查点，**每份 `.aep` 备份强制过 SHA-256 + 魔法头双校验**，备不出来直接拒绝对工程动刀！
- 实机验证 `-noui` 必崩溃的原生 `applyPreset()` / `exportMogrt()` 提前亮红灯保命，直接送上 **`dsh-ae-recipe/v1` 纯 JSON 特效配方**安全替代！

</td>
</tr>
</table>

---

## 24 大全能武器库矩阵

<details>
<summary><b>点击展开查看全部 24 个工具明细（Core 5 + Pro 12 + AE 25-27 Domain 5 + CLI-Anything 2）</b></summary>

| 分类 | 工具名 | 具备的能力 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 探测 AE、`aerender`、版本、3D 渲染器列表、工作色彩空间与模板，启停守护实例 |
| **核心引擎** | `ae_compose` | 声明式 JSON 建合成（2D/3D、ParametricMesh、IBL 光、BoxText/VariableAxes、Masks/TrackMatte、52 组特效映射、Guides） |
| **核心引擎** | `ae_template` | 13 套 2D/3D 商业级模板 + 5 主题 + 6 画幅一键生成 |
| **核心引擎** | `ae_render` | 渲染视频 / PNG 序列 / 单帧静帧，自动附带输出媒体流核验 |
| **核心引擎** | `ae_run_script` | 严格 ES3 预检与写门禁保护的 ExtendScript DOM 逃生舱 |
| **精细微操** | `ae_layers` | 返回稳定 `Layer.id`、效果/遮罩数、3D/父子级与 `trackMatteLayer` 状态 |
| **精细微操** | `ae_query` | 按语言无关 `matchName` 路径只读查询属性值、关键帧与表达式 |
| **精细微操** | `ae_set` | 设值与挂 ES3 表达式，拦截 `CUSTOM_VALUE` 二进制黑盒属性写入 |
| **精细微操** | `ae_animate` | 批量关键帧与真实贝塞尔时间缓动 / 空间切线编排 |
| **天眼探测** | `ae_scan_effects` | 全量扫描原生及第三方插件特效，按 AE 版本建立磁盘缓存词典 |
| **天眼探测** | `ae_inspect_plugin_params` | 穿透任意插件完整参数树并锁死 `CUSTOM_VALUE` 边界 |
| **天眼探测** | `ae_apply_ffx_preset` | 扫描本地 `.ffx` 并在 `-noui` 防崩拦截，秒切 JSON Recipe 替代路线 |
| **感知交付** | `ae_capture_preview` | 单帧/多帧/纯 Node Contact Sheet 拼图；视觉模型原生 `ImageBlock` 直出 |
| **感知交付** | `ae_essential_graphics` | 绑定基本图形控制器、Protected Regions 时间保护区与 Master Properties 覆盖 |
| **感知交付** | `ae_audio_markers` | 零依赖 8–64 bit WAV 瞬态峰值 / BPM 检测自动打点 |
| **感知交付** | `ae_auto_fit_text` | `sourceRectAtTime()` 自动驱动底栏框无缝贴合文案边界 |
| **安全门禁** | `ae_checkpoint` | SHA-256 + AE 魔数校验 `.aep` 快照创建、列表与同工程安全回滚 |
| **AE 25-27 域** | `ae_project` | 打开/保存/重置、导入媒体/SVG/`.glb`/`.obj`、检索条目、重链素材、8/16/32bpc 色深与资源体检 |
| **AE 25-27 域** | `ae_comp_ops` | 建改复删合成、切换 `Advanced 3d`/`Calder`/`Ernst` 渲染器、Guides、Markers、预合成 |
| **AE 25-27 域** | `ae_layer_ops` | 增量增删改排图层、父子级、`TrackMatte`、贝塞尔遮罩、Layer Styles 与 3D PBR 材质 |
| **AE 25-27 域** | `ae_fonts` | 搜索本机字体与 Variable Fonts 设计轴、局部字符/段落混排、动态轴动画 |
| **AE 25-27 域** | `ae_render_queue` | 队列模板枚举/控制，及自动协调 **`aerender -mp` 多帧并发后台渲染** |
| **CLI-Anything** | `ae_preview_bundle` | 发布/对比 `preview-bundle/v1`（像素级 MAE/PSNR Diff）与 `dsh-ae-recipe/v1` 安全配方 |
| **CLI-Anything** | `ae_toolchain` | CLI 破局总开关：`discover`、`probe_media`、`ffmpeg_export`、CSV/JSON `batch_render`、安全执行 `cli-anything-*` |

详细 Schema 请参考自动生成手册：[docs/TOOLS.md](docs/TOOLS.md) · [docs/tool-schemas.json](docs/tool-schemas.json)。

</details>

---

## 三步极速上手（用上之后你也会问为什么没早装）

1. **开启 AE 脚本读写权限**：打开 After Effects，进入 `编辑 -> 首选项 -> 脚本和表达式`，勾选 **「允许脚本写入文件和访问网络」**。
2. **拉下代码直接验货**（只需 Node.js >= 18，**0 外部 npm 依赖**）：

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 严格子集、文档同步检查
npm run test:unit    # 169 项单元测试与 CLI-Anything 集成测试
```

3. **在 DSH 中挂载调用，或随时甩出独立 CLI / REPL 开干**：

```bash
# 进入彩色交互式 REPL
node bin/dsh-ae.mjs

# 一键探测本机 AE / aerender / ffmpeg / ffprobe / blender / cli-hub / cli-anything-*
node bin/dsh-ae.mjs toolchain discover --json

# 用 CSV 数据表批量预演百片模板裂变（--dry-run 零副作用）
node bin/dsh-ae.mjs batch --template 3d-hero --data ./rows.csv --out ./renders --dry-run --json

# 前后两版渲染图像素级 Diff 回归验收
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## 实机真跑战绩 & 工程边界（实话实说，一分不假）

| 检验项目 | 执行命令 | 真实战绩 |
| :--- | :--- | :--- |
| 构建与 ES3 安检 | `node scripts/build.mjs` | 通过（34 文件洁净，4 份 `.jsx` 严格 ES3 零违规，24 工具全部通过） |
| DSH 规范校验 | `node scripts/check-spec.mjs` | 通过（`engines.dsh`、`cordis`、`locale` 互校、文档与严格 JSON Schema 子集） |
| 单元与 CLI 套件 | `node --test test/*.test.mjs` | **169 passed / 0 failed** |
| **真机 AE 27 E2E** | `node scripts/test-ae.mjs` | **34 passed / 0 failed / 1 not run**（`AfterFX 27.0x78`：1,106 特效、810 字体、`ADBE Advanced 3d` ParametricMesh + PBR + 点光源 + BoxText + TrackMatte + Guides、`aerender -mp` + `ffmpeg` H.264 + `ffprobe` 校验，完整见 [TEST.md](TEST.md)） |

> [!NOTE]
> **我们向来实事求是，该说的边界一次说透：**
> - 无头 `-noui` 进程下原生 `layer.applyPreset()` 与 `comp.exportAsMotionGraphicsTemplate()` 会导致宿主终止，插件已通过 `capabilities()` 主动拦截：预设请直接走 `ae_preview_bundle` 的 `dsh-ae-recipe/v1` 安全配方，`.mogrt` 在绑好控制器与 Protected Regions 后于交互式 AE 界面一键导出即可。
> - Windows 下常驻 `-noui` 守护进程与独立 `aerender.exe` 存在单实例锁互斥，`ae_render_queue(start_aerender)` 会先自动优雅停止后台守护再发起多帧渲染，下一次工具调用会自动无缝重起守护。

## 开源协议

[MIT](LICENSE) — 彻底开源，一分钱不收，欢迎 Star 与 Fork！
