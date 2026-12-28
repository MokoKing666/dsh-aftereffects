<div align="center">

<img src="icon.svg" width="84" height="84" alt="dsh-aftereffects" />

# dsh-aftereffects

**1000 万以内最好的 DeepSeek Harness (DSH) After Effects 智能体插件**  
**从被看不起，到看不懂，到彻底追不上 · 绝对对得起“那四个字”**

[![Version](https://img.shields.io/badge/version-4.0.2-4c8dff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects/releases/tag/v4.0.2)
[![After Effects](https://img.shields.io/badge/After%20Effects-25%20%7C%2026%20%7C%2027.0-9999ff?style=flat-square)](https://github.com/MokoKing666/dsh-aftereffects)
[![Tools](https://img.shields.io/badge/Tools-24-00c48c?style=flat-square)](docs/TOOLS.md)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-success?style=flat-square)](package.json)
[![Tests](https://img.shields.io/badge/Verified-170%20Unit%20%2B%2034%20AE%20E2E-brightgreen?style=flat-square)](TEST.md)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-lightgrey?style=flat-square)](LICENSE)

**中文主页** · [English README](README.en.md) · [24 工具全集](docs/TOOLS.md) · [Agent Skill](SKILL.md) · [实机战报](TEST.md)

<br />

<img src="docs/preview.svg" width="760" alt="dsh-aftereffects Architecture Preview" />

</div>

---

## 领先同行不止一代，直接掀起行业天花板

实话讲，以前行业里做无头驱动 After Effects 的方案，一开始大家几乎都是看不起的：  
外面很多同类 MCP，写个脚本动不动报错、弹窗、卡死、改废原工程——换中文版 AE 直接找不到属性抓瞎，碰一下第三方插件 `CUSTOM_VALUE` 当场崩溃，混进一个 ES6 关键字直接把无头实例干熄火，导个现代 H.264 MP4 和高清 GIF 都困难重重，黑了屏自己都蒙在鼓里。整个圈子都在将就着做“玩具”。

但我们的理念和传统方案完全不一样！经过 4 个大版本的极限打磨，**`dsh-aftereffects 4.0`** 交出了一份**比优秀更优秀**的工程答卷——**让所有还在单一 MCP 通道里内卷的同行，从最初的看不起，到现在彻底看不懂，最后连尾灯都追不上！**

> [!IMPORTANT]
> **没有虚无缥缈的 PPT 概念，每一项能力都是实打实砸出来的技术无人区：**  
> **`dsh-aftereffects 4.0`** 坚持 **零外部 npm 运行时依赖（装这一个插件，直接顶一整条自动化影视管线）**，工具矩阵较上一代扩容 **+41%** 跃升至 **24 大域级武器**，内置特效别名映射较上一代暴涨 **+116%** 来到 **52 组**，商业模板扩至 **13 套**！  
> 在真实 **`Adobe After Effects 2027 (27.0x78)` + `aerender -mp` + `FFmpeg` + `FFprobe`** 环境下一口气干穿 **170 项单元测试 + 34 项真机 E2E 实战**——用实力说话，**强得飞起，绝对对得起“那四个字”！**

---

## 三层双擎路线：具备「城区智驾稳开 + 极限越野突围」的能力

```mermaid
flowchart LR
    Agent(["DeepSeek Harness / CLI"]) --> Router{"三层双擎自动路由"}
    Router -->|"常规 90% 高频直出<br/>强类型 · 极速 · 四闸门兜底"| T1["Tier 1: 23 大 DSH 结构化武器<br/>3D Mesh · IBL 光照 · 可变字体 · 52 组特效映射 · 插件穿透 · ImageBlock"]
    Router -->|"极冷门原生 ExtendScript DOM"| T2["Tier 2: ae_run_script 逃生舱<br/>ES3 静态安检门 + 写前快照门禁"]
    Router -->|"突破原生/单软件极限<br/>MP4/GIF · 验片 · 3D前置 · 百片批处理"| T3["Tier 3: CLI-Anything 越野总成<br/>ae_toolchain + dsh-ae / cli-anything-aftereffects CLI"]
    T1 --> AE["Adobe After Effects 25–27 (-noui / aerender -mp)"]
    T2 --> AE
    T3 --> Tools["FFmpeg · FFprobe · Blender · Inkscape · cli-hub · cli-anything-*"]
    AE --> QA["preview-bundle/v1 像素 Diff + FFprobe 真流校验"]
    Tools --> QA
```

### 参数直接摊桌面上对比，高下立判

| 对比维度 | 市面常规官方 / 第三方 AE MCP | `dsh-aftereffects v4.0.2` |
| :--- | :--- | :--- |
| **执行上限** | 单通道死胡同，原生接口没有就直接报错摊手 | **MCP-First + CLI-Anything 双擎切档**：具备 23 个结构化工具高速直出、摸到天花板一秒切第 24 号王牌 **`ae_toolchain`** 与独立 CLI 接管的能力，**突破行业所有单软件 MCP 边界！** |
| **AE 25–27 代际战力** | 还停留在 2D 文字和基础变换年代 | **具备驾驭 AE 27.0 全量最新特性的能力**：实机验证 **`ParametricMeshLayer` + PBR 材质**、**`ENVIRONMENT` IBL 环境光**、景深光斑相机、**Variable Fonts 可变字体轴**、`characterRanges`、Polystar/Repeater、`TrackMatte`、`Guides`、32bpc 色深！ |
| **跨软件协同力** | 彻底孤立在 AE 沙盒内，做不了前后置处理 | **具备全生态工具链打通能力**：自动探测并白名单调度本机 **`aerender -mp`、`ffmpeg`、`ffprobe`、`blender`、`inkscape`、`magick`、`sox`、`cli-hub` 与 `cli-anything-*`**，别人走到死墙，我们直接通车！ |
| **批量裂变生产力** | 对话里一轮改一条，算力与时间成本直接爆炸 | **`dsh-ae batch` CLI / `batch_render`**：具备一键吞入 JSON/CSV 数据表批量构造+并发渲染成片的能力，自带 `--dry-run` 零副作用预演！ |
| **交付真伪自证** | 只看脚本没报错就盲报“成功”，全黑也看不见 | **具备超越人眼盲猜的双重校验能力**：多模态原生 **`ImageBlock` 直接上屏看图** + `preview-bundle/v1` 纯 Node **像素 MAE/PSNR Diff** + **`ffprobe` 流媒体硬验票！** |
| **落地零门槛** | 常常强绑重型 Python 环境或手点 CEP 面板 | **零外部 npm 运行时依赖**：拉下来直接能用，全栈体验**不只是领先一点点，而是彻底的代差！** |

---

## 六大自研核心黑科技

<table>
<tr>
<td width="50%" valign="top">

### 玄武架构 · 具备全栈 3D 与多语言 AE 零误差合成的能力
- `ae_compose` + **13 套内置模板**（新增 **`3d-hero`** 立体金属立方体与 **`badge-burst`** 星形中继器）+ `ae_project` / `ae_comp_ops` / `ae_layer_ops` 增量微操，改一层绝不重建整条合成。
- 全链路锁死语言无关 `matchName` 与不可变 `Layer.id`，**中文版、英文版、日文版 AE 通吃如履平地**——把友商最头疼的本地化崩盘彻底踩在脚下！

</td>
<td width="50%" valign="top">

### 盘古天眼 · 具备 1,106 款特效与 810 款字体全穿透的能力
- `ae_scan_effects` 在 AE 27 实机一口气扫穿 **1,106 个**原生及第三方特效，配合 `ae_inspect_plugin_params` 递归剥开 1-based 参数树，**确定性比盲写参数高出整整一个数量级**！
- 全新 `ae_fonts` 直连 `app.fonts.allFonts`，**810 款字体与 Variable Fonts 设计轴 `designAxesData`** 实时透明，局部字符混排与动态轴关键帧信手拈来！

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 乾坤视觉 · 具备多模态直接上屏与像素级回归自证的能力
- **`ae_capture_preview`**：只要模型路由支持图像输入，静帧和纯 Node Contact Sheet 网格拼图直接生成原生 **`ImageBlock` 进入视觉上下文**，彻底终结“盲人驾车式剪辑”。
- 配合 **`ae_audio_markers`** 全位深 WAV 瞬态卡点与 **`ae_auto_fit_text`** `sourceRectAtTime()` 自适应底栏，交付精度全面对齐商业成片水准！

</td>
<td width="50%" valign="top">

### 麒麟越野 · 具备 CLI-Anything 跨软件接管与多帧并发的能力
- 第 24 号核心武器 **`ae_toolchain`** + 独立 Node CLI（`dsh-ae` / `cli-anything-aftereffects`，自带彩色 REPL、`--json`、`--dry-run`、CSV 批量管道）。
- 遇到原生 Queue 缺失现代编码或超大规模出片时，**`ae_render_queue` 自动让道守护拉起 `aerender -mp` 多帧渲染无损母版，紧接着无缝切入 `ffmpeg` 压出 H.264/H.265/WebM/双 Pass 调色板 GIF，再交 `ffprobe` 校验分辨率、编码与时长**，一条链路跑到底，**稳得强得飞起！**

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 昆仑安检门 · 具备 ES3 毫秒级静态阻断、零误入的能力
- `es3-guard.js` 死守脚本和表达式进入 AE 之前的咽喉关口：只要混入任何 `const`、`let`、箭头函数、模板字符串、`class`、`for-of` 或 `async`，当场拦截并精确指到**第几行第几列**。
- **至今保持 ES3 语法违规 0 放行纪录，AE 根本没有弹窗卡死的机会！**

</td>
<td width="50%" valign="top">

### 鲲鹏护盾 · 具备四重安全门禁与崩溃防火墙的能力
- **安全才是最大的豪华！** 我们深知再聪明的大模型，一旦失手毁掉一份核心 `.aep` 工程就是不可挽回的灾难。所有高危写入口全面焊死四闸门检查点，**每份快照必须通过 SHA-256 哈希 + AE 魔法头双重硬校验**，无法备份就断然拒绝对原工程动刀！
- 对 `-noui` 无界面模式下实测会引发退出的 `applyPreset()` / `exportMogrt()` 提前亮红灯保命，同时提供 **`dsh-ae-recipe/v1` 纯 JSON 特效配方**安全替代！

</td>
</tr>
</table>

---

## 24 大全能工具矩阵

<details>
<summary><b>展开查看全量 24 个工具分布（Core 5 + Pro 12 + AE 25-27 Domain 5 + CLI-Anything 2）</b></summary>

| 模块分类 | 工具名 | 具备的能力 |
| :---: | :--- | :--- |
| **核心引擎** | `ae_status` | 探测 AE、`aerender`、版本、3D 渲染器列表、工作色彩空间与模板，启停守护实例 |
| **核心引擎** | `ae_compose` | 声明式 JSON 建合成（2D/3D、ParametricMesh、IBL 光、BoxText/VariableAxes、Masks/TrackMatte、52 组特效别名、Guides） |
| **核心引擎** | `ae_template` | 13 套 2D/3D 商业级模板 + 5 主题 + 6 画幅一键出片 |
| **核心引擎** | `ae_render` | 渲染视频 / PNG 序列 / 单帧静帧，自动附带输出媒体流核验 |
| **核心引擎** | `ae_run_script` | 严格 ES3 预检与写门禁保护的 ExtendScript DOM 逃生舱 |
| **精细微操** | `ae_layers` | 返回稳定 `Layer.id`、效果/遮罩数量、3D/父子级与 `trackMatteLayer` 状态 |
| **精细微操** | `ae_query` | 按语言无关 `matchName` 路径只读查询属性值、关键帧与表达式 |
| **精细微操** | `ae_set` | 设值与挂 ES3 表达式，拦截 `CUSTOM_VALUE` 二进制黑盒写入 |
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

详细字段与 JSON Schema 见自动生成文档：[docs/TOOLS.md](docs/TOOLS.md) · [docs/tool-schemas.json](docs/tool-schemas.json)。

</details>

---

## 三步极速上手（一旦用上就彻底回不去）

1. **打开 AE 脚本写入开关**：在 After Effects 中进入 `编辑 -> 首选项 -> 脚本和表达式`，勾选 **「允许脚本写入文件和访问网络」**。
2. **拉取代码一键验货**（只需 Node.js >= 18，**零外部 npm 依赖**）：

```bash
git clone https://github.com/MokoKing666/dsh-aftereffects.git
cd dsh-aftereffects

npm run build        # JS 解析 + 严格 ES3 门禁 + 24 工具 Schema 检查
npm run check:spec   # DSH 规范、locale 对齐、JSON Schema 严格子集、文档同步检查
npm run test:unit    # 169 项单元测试与 CLI-Anything 集成测试
```

3. **在 DSH 里直接调用，或终端拉起独立 CLI / REPL 开干**：

```bash
# 进入彩色交互式 REPL
node bin/dsh-ae.mjs

# 探测本机 AE / aerender / ffmpeg / ffprobe / blender / cli-hub / cli-anything-*
node bin/dsh-ae.mjs toolchain discover --json

# 用 CSV 数据表批量预演模板裂变（--dry-run 安全预演零副作用）
node bin/dsh-ae.mjs batch --template 3d-hero --data ./rows.csv --out ./renders --dry-run --json

# 计算前后两帧像素级差异并生成热力对比图
node bin/dsh-ae.mjs preview diff ./before.png ./after.png --out ./diff.png --json
```

---

## 真机实测战绩 & 工程边界勘误

口号归口号，工程看实测。以下每一条数字均在本机真实运行通过，完整明细见 [TEST.md](TEST.md)：

| 检验项目 | 执行命令 | 实测战绩 |
| :--- | :--- | :--- |
| 构建与 ES3 安检 | `node scripts/build.mjs` | 通过（34 文件洁净，4 份 `.jsx` 严格 ES3 零违规，24 工具全绿） |
| DSH 规范校验 | `node scripts/check-spec.mjs` | 通过（支持 DSH `0.2.x` / `0.3.0-rc` / `0.4.0-rc`：`engines.dsh`、`cordis 4.3`、`locale` 互校、文档同步与严格 JSON Schema 子集） |
| 单元与 CLI 套件 | `node --test test/*.test.mjs` | **170 passed / 0 failed** |
| **真机 AE 27 E2E** | `node scripts/test-ae.mjs` | **34 passed / 0 failed / 1 not run**（`AfterFX 27.0x78`：1,106 特效、810 字体、`ADBE Advanced 3d` ParametricMesh + PBR + 点光源 + BoxText + TrackMatte + Guides、`aerender -mp` + `ffmpeg` H.264 + `ffprobe` 校验） |

> [!NOTE]
> **说完“强得飞起”，工程上的边界也严谨说准——不该硬刚的底层禁区绝不硬刚：**
> - 在 `-noui` 无界面模式下，AE 底层调用 `layer.applyPreset()` 或 `comp.exportAsMotionGraphicsTemplate()` 会导致进程直接退出。插件已在 `capabilities()` 阶段主动拦截并亮红灯护航：预设请切 `ae_preview_bundle` 的 `dsh-ae-recipe/v1` 安全 JSON 配方；`.mogrt` 在绑完控制器与 Protected Regions 后回交互式 AE 界面点一下导出即可，千万别蒙头硬调。
> - Windows 下常驻 `-noui` 守护进程与独立 `aerender.exe` 存在单实例锁互斥，`ae_render_queue(start_aerender)` 会先自动优雅退出后台守护再发起多帧渲染，下次调用工具会自动重新拉起，无需人工干预。

## 开源协议

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)（`LicenseRef-MITNC-1.0`，源码可用） — 一分钱不收，欢迎 Star 与 Fork！
