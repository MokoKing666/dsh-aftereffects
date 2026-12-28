![对话气泡驱动 After Effects 合成：带标题的画面、图层栈与带播放头的关键帧时间轴，最终汇入渲染结果](preview.svg)

# dsh-aftereffects v4.0.2 —— AE 25–27 全能版 + CLI-Anything 双擎智能体插件

> **日常用 MCP/DSH 结构化工具高速构建；一旦触及原生或协议边界，瞬间切入 CLI-Anything 工具链完成破局！**

## 核心能力亮点

- **AE 25–27 全量原生 DOM 覆盖（24 个高内聚工具）**：
  - **3D 与光照**：参数化 3D Mesh（Cube / Sphere / Plane / Torus / Cone / Cylinder + Bevel + PBR 材质）、IBL `ENVIRONMENT` 环境光与点/聚光/平行灯、Advanced 3D 景深光斑摄像机、`.glb`/`.gltf`/`.obj`/`.svg` 导入。
  - **现代文字与图形**：系统 `app.fonts.allFonts` 与可变字体（Variable Fonts）设计轴联动、局部变量 `characterRanges` / `paragraphRanges`、`boxText`、Polystar / Repeater / 渐变填充描边 / Trim Start+End / Masks / Track Matte / Guides。
  - **色深与工程全生命周期**：`ae_project`（打开/保存/重链离线素材/8-16-32bpc/OCIO 空间/依赖报告）、`ae_comp_ops`、`ae_layer_ops`、`ae_render_queue`（含 `aerender -mp` 多帧并发渲染）。
- **CLI-Anything 破局切档（超越传统 AE MCP 的上限）**：
  - **`ae_toolchain` + `dsh-ae` / `cli-anything-aftereffects` CLI**：内置零外部依赖 `--json` CLI 与彩色 ANSI REPL，支持 `discover` 自动探测 `ffmpeg` / `ffprobe` / `aerender` / `blender` / `inkscape` / `magick` / `sox` / `cli-hub` / `cli-anything-*`、FFmpeg 一键压制 H.264/H.265 MP4 与双 Pass GIF + FFprobe 验流、CSV/JSON 数据驱动 `batch_render`、以及白名单安全调度跨软件 CLI 工具。
  - **`ae_preview_bundle`**：生成标准 `preview-bundle/v1`、`session.json` / `trajectory.json` 与纯 Node 像素 Diff（MAE/RMSE/PSNR），并用 JSON 特效配方绕开 `-noui` 下崩溃的原生 `applyPreset()`。
- **DSH 0.2.x / 0.3.0-rc / 0.4.0-rc 原生体验与安全底座**：
  - 多模态模型下 `ae_capture_preview` 自动回传原生 `ImageBlock` 直接审片（文本通道自动降级）；
  - 严格 ES3 预检门禁 + 四闸门 `.aep` SHA-256 与魔数校验检查点。

## 配置说明

插件配置已完整接入 DSH 面板（`enableCliEscalation`、`inlinePreviewImages`、`executable`、`ffmpegPath` / `ffprobePath`、`workDir` 等），零 npm 运行时依赖，安装即用。请先在 AE 首选项开启 **允许脚本写入文件和访问网络**。
