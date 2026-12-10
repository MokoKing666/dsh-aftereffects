# dsh-aftereffects Tool Reference (Auto-Generated)

Total tools registered: **24**

| # | Tool | Required Params | Parameters | Summary |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `ae_status` | — | `action` | 检查 Adobe After Effects 是否可用，并列出它能做什么（含 3D 渲染器、工作色彩空间、输出模块模板与 CLI-Anything 状态）。 |
| 2 | `ae_compose` | `scene` | `scene`, `save` | 在 After Effects 里按声明式场景文档创建一个完整合成（composition），支持 AE 25–27 全能力： |
| 3 | `ae_template` | `template` | `template`, `options`, `save` | 用内置动效模板一键生成合成，不用手写场景文档。 |
| 4 | `ae_render` | `output` | `comp`, `output`, `format`, `stillAt` | 把 After Effects 里的合成渲染成视频或图片。 |
| 5 | `ae_run_script` | `code` | `code`, `payload`, `label`, `readOnly` | 在 After Effects 里执行任意 ExtendScript，是其余工具的逃生舱。 |
| 6 | `ae_layers` | — | `comp`, `compId`, `type`, `nameFilter`, `limit` | 列出一个合成的所有图层，每层带**稳定 id**、类型、变换快照与出入点。 |
| 7 | `ae_query` | `path` | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `path`, `time`, `maxKeys` | 读取图层上任意属性的真实值，支持按 matchName 点路径深入嵌套组。 |
| 8 | `ae_set` | `path` | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `path`, `value`, `expression`, `time` | 修改图层属性值，或给属性挂表达式。 |
| 9 | `ae_animate` | `path`, `keys` | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `path`, `keys`, `ease` | 给属性打关键帧并施加真实缓动 —— **默认线性是禁用的**，商业模板必须用曲线。 |
| 10 | `ae_scan_effects` | — | `query`, `includeObsolete`, `limit`, `refresh` | 扫描本机 After Effects 已安装的全部特效（原生 + 第三方，如 Particular / Deep Glow / Saber / Element 3D），导出「显示名 <-> matchName」完整映射。 |
| 11 | `ae_inspect_plugin_params` | — | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `matchName`, `effectName`, `effectIndex`, `maxDepth` | 深度读取某个图层上某个效果的完整参数树，用来安全地驱动第三方插件。 |
| 12 | `ae_apply_ffx_preset` | — | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `presetPath`, `roots`, `query`, `limit` | 扫描本机 .ffx 动画预设（含安装目录与用户目录），names 已做 URL 解码，可直接读。 |
| 13 | `ae_capture_preview` | — | `comp`, `compId`, `output`, `outputDir`, `time`, `longEdge`, `soloLayerId`, `count`, `startTime`, `endTime`, `sheetOutput`, `columns` | 渲染帧到 PNG 供视觉自检：文字溢出、字幕框边界、辉光过曝、粒子穿帮。 |
| 14 | `ae_essential_graphics` | — | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `properties`, `egpName`, `protectedRegion`, `masterOverrides`, `output`, `overwrite` | 把图层的文案、颜色、滑块、开关等控制器加进「基本图形」面板（Essential Graphics），这是一切可复用 .mogrt 模板的基础。 |
| 15 | `ae_audio_markers` | — | `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `sensitivity`, `threshold`, `minGapMs`, `maxMarkers`, `windowMs`, `onComp`, `clearExisting`, `includeWaveform` | 从音频素材的 **原始波形** 检测瞬态峰值，并自动在时间轴打 Marker —— 节奏卡点模板的基础。 |
| 16 | `ae_auto_fit_text` | — | `comp`, `compId`, `textLayerId`, `textLayerName`, `textLayerIndex`, `shapeLayerId`, `shapeLayerName`, `paddingX`, `paddingY`, `time`, `mode` | 让背景矩形自动跟随文字图层的真实字形边界 —— 商业模板字幕框的正确做法。 |
| 17 | `ae_checkpoint` | — | `action`, `dir`, `label`, `keep`, `checkpoint` | 创建并**验证**一份带时间戳的工程备份。破坏性操作前必须调用。 |
| 18 | `ae_project` | `action` | `action`, `path`, `sequence`, `folder`, `name`, `type`, `nameFilter`, `itemId`, `itemName`, `bitsPerChannel`, `workingSpace`, `linearizeWorkingSpace`, `workingGamma`, `expressionEngine` | After Effects 工程生命周期、素材资产与工作色彩空间管理。 |
| 19 | `ae_comp_ops` | `action` | `action`, `comp`, `compId`, `name`, `newName`, `width`, `height`, `duration`, `fps`, `background`, `renderer`, `motionBlur`, `shutterAngle`, `shutterPhase`, `workAreaStart`, `workAreaDuration`, `guides`, `guideAction`, `markers`, `markerAction`, `layers`, `moveAllAttributes` | After Effects 合成（Comp）精细操作：创建、更新属性（切换 ADBE Advanced 3d / ADBE Calder / ADBE Ernst 渲染器、运动模糊、快门角度、工作区）、 |
| 20 | `ae_layer_ops` | `action` | `action`, `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `spec`, `newName`, `enabled`, `solo`, `shy`, `locked`, `threeD`, `blend`, `parent`, `trackMatte`, `position`, `targetLayer`, `masks`, `maskAction`, `styles`, `material` | 单图层精细操作（不重建合成）：增删改排、复制、父子级（parent）、轨道遮罩（trackMatte: alpha/luma/inverted/none）、 |
| 21 | `ae_fonts` | `action` | `action`, `comp`, `compId`, `layerId`, `layerIndex`, `layerName`, `query`, `variableOnly`, `limit`, `font`, `size`, `color`, `characterRanges`, `paragraphRanges`, `variableAxes` | AE 最新字体库与 Variable Fonts 可变字体轴控制： |
| 22 | `ae_render_queue` | `action` | `action`, `comp`, `compId`, `projectPath`, `output`, `rsTemplate`, `omTemplate`, `itemIndex`, `render`, `startFrame`, `endFrame`, `multiprocess`, `reuse` | Render Queue 全管控与 `aerender -mp` 多帧并发后台渲染（支持输出后可选 ffprobe / PNG 媒体校验）。 |
| 23 | `ae_preview_bundle` | `action` | `action`, `comp`, `compId`, `layerId`, `layerName`, `time`, `count`, `longEdge`, `before`, `after`, `diffOutput`, `recipeName`, `recipe` | CLI-Anything 标准化 `preview-bundle/v1` 预览包管理与无头安全 JSON 特效配方引擎： |
| 24 | `ae_toolchain` | `action` | `action`, `path`, `input`, `output`, `preset`, `fps`, `scale`, `crf`, `audioInput`, `template`, `templateOptions`, `scene`, `dataset`, `outputDir`, `format`, `stillAt`, `dryRun`, `tool`, `args`, `cwd` | CLI-Anything 跨软件破局与路由引擎（当原生 AE 工具或传统 MCP 到达极限时无缝接管）： |

## `ae_status`

检查 Adobe After Effects 是否可用，并列出它能做什么（含 3D 渲染器、工作色彩空间、输出模块模板与 CLI-Anything 状态）。
返回：安装路径、是否已启动无界面实例、AE 版本、可用渲染器/输出模板、内置模板与主题列表。
在调用 ae_compose / ae_template / ae_render 之前用它确认环境；也可用来在出错后诊断。
action="start" 会主动启动无界面 After Effects（首次启动约 10-20 秒）。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` |  | status（默认，只读检查）/ start（启动 AE）/ stop（关闭 AE 实例） (status / start / stop) |

## `ae_compose`

在 After Effects 里按声明式场景文档创建一个完整合成（composition），支持 AE 25–27 全能力：
scene 是一份 JSON：{ name, width, height, fps, duration, background, renderer("classic"|"advanced3d"|"calder"|"ernst"), motionBlur, shutterAngle, guides, bitsPerChannel, workingSpace, camera, layers: [...] }。
层类型：text（支持 boxText [w,h]、characterRanges、paragraphRanges、variableAxes 可变字体轴、charReveal、typewriter）、shape（rect/ellipse/polystar/path、gradientFill/Stroke、dashPattern、repeater、trim start/end/offset、roundCorners、wigglePaths）、solid、null、adjustment、footage（图片/视频/音频/序列/SVG/.glb/.obj）、precomp、mesh（ParametricMesh 3D: CUBE/SPHERE/PLANE/TORUS/CONE/CYLINDER + bevel + PBR material）、light（PARALLEL/SPOT/POINT/AMBIENT/ENVIRONMENT IBL）、camera。
通用层特性：threeD、xRotation/yRotation/zRotation/orientation、parent、trackMatte（alpha/luma/inverted）、masks（贝塞尔遮罩/羽化/扩展）、layerStyles、guideLayer、timeRemap、55+ effects（如 glow/lumetri/ocio/fractalnoise/turbulentdisplace/keylight/setmatte 等）及 animate。
默认会**替换同名合成**（并经过四闸门备份校验）；要保留旧合成可换 name 或设 scene.replace: false。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `scene` | `json` | ✓ | 场景文档。至少给 layers；name/width/height/fps/duration 有默认值（Comp / 1920 / 1080 / 30 / 8）。 |
| `save` | `string` |  | 可选。合成建好后把项目另存到这个 .aep 绝对路径。 |

## `ae_template`

用内置动效模板一键生成合成，不用手写场景文档。
可用模板：title、lower-third、cta、logo-reveal、countdown、stat、quote、kinetic、end-card、particles、gradient、3d-hero、badge-burst。
参数按模板不同：title 用 headline/subhead；lower-third 用 name/role；cta 用 label；logo-reveal 用 brand/tagline；countdown 用 from/step；stat 用 value/label；quote 用 quote/author；kinetic 用 words；end-card 用 headline/handle；particles/gradient 是背景板。
通用参数：theme（midnight/sunset/mint/paper/mono）、aspect（16:9/9:16/1:1/4:5/4:3/21:9）、duration、fps、colors（覆盖主题色，如 { accent: "#ff0055" }）、compName。
传 template="list" 只列模板不建合成。
想改细节就改用 ae_compose 直接写场景文档——模板只是它的预设。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `template` | `string` | ✓ | 模板名，或 "list"。可选：title, lower-third, cta, logo-reveal, countdown, stat, quote, kinetic, end-card, particles, gradient, 3d-hero, badge-burst |
| `options` | `json` |  | 模板参数对象，见工具说明。省略则全部用默认值。 |
| `save` | `string` |  | 可选。建好后把项目另存到这个 .aep 绝对路径。 |

## `ae_render`

把 After Effects 里的合成渲染成视频或图片。
format=mp4 出 H.264 视频；png 出 PNG 序列；mov 出 QuickTime；还有 avi/tif/psd。
给 stillAt 时只导出一张静帧 PNG，不走渲染队列——用来快速预览某一帧。
comp 省略则用项目里最新的合成。渲染是同步等待的，大合成请留足时间。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名或合成 id。省略则用最新的合成。 |
| `output` | `string` | ✓ | 输出文件的绝对路径。png 序列给目录下的文件名（不带帧号），实际会生成 <name>_00000.png 之类。 |
| `format` | `string` |  | 输出格式。默认 mp4。 (mp4 / png / mov / avi / tif / psd) |
| `stillAt` | `number` |  | 可选。给一个时间（秒），只导出这一帧 PNG，不渲染整条。 |

## `ae_run_script`

在 After Effects 里执行任意 ExtendScript，是其余工具的逃生舱。
**发送前会做 ES3 语法预检**：检测到 const / let / 箭头函数 / 模板字符串 / class / for-of / async 等 ES2015+ 语法时，直接在 DSH 侧拦截并指出行号列号——AE 不会执行任何代码，也不会有弹窗。
**写操作会先做工程备份**：脚本里出现 setValue / remove / addProperty / expression= / 各种属性赋值等写模式时，执行前会创建并校验 Checkpoint；无法备份时直接拒绝执行，不会裸跑。
**纯读取脚本不会被打断**：没有写模式时按只读放行（也可以显式传 readOnly: true），未保存的工程里读版本号、列图层都能正常执行。
执行时自动包在 undo 组里，出错返回精确的 e.message、e.line 与出错那一行源码。
payload 会成为脚本里的 payload 变量，用来传参数。返回值必须是可 JSON 序列化的值。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `code` | `string` | ✓ | 要执行的 ExtendScript 源码（纯 ES3）。 |
| `payload` | `json` |  | 传给脚本的 payload 变量。 |
| `label` | `string` |  | undo 组标签，默认 DSH_AE。 |
| `readOnly` | `boolean` |  | 声明这段脚本只读。只有确实不修改工程时才设 true；含写模式的脚本即使声明只读也会被备份保护。 |

## `ae_layers`

列出一个合成的所有图层，每层带**稳定 id**、类型、变换快照与出入点。
`id` 是持久句柄：改名、重排序都不变，比 index 可靠，是所有后续操作的推荐寻址方式。
可按 type（text/shape/solid/null/footage/camera/light）或 nameFilter 过滤。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id。 |
| `type` | `string` |  | 只返回该类型图层。 |
| `nameFilter` | `string` |  | 图层名模糊过滤。 |
| `limit` | `number` |  | 最多返回多少层，默认不限。 |

## `ae_query`

读取图层上任意属性的真实值，支持按 matchName 点路径深入嵌套组。
path 例：ADBE Transform Group.ADBE Position；也可用 propertyIndex 数字段。
给 time 时读该时刻的值；有 keyframes 时一并返回全部关键帧与时间点。
**customValue=true 的属性是 CUSTOM_VALUE 黑盒，只读不返回原值**。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `path` | `string` | ✓ | 属性点路径（matchName 链），如 ADBE Transform Group.ADBE Position。 |
| `time` | `number` |  | 读取该时刻（秒）的值。省略读当前值。 |
| `maxKeys` | `number` |  | 最多返回多少关键帧，默认 200。 |

## `ae_set`

修改图层属性值，或给属性挂表达式。
**拒绝写入 CUSTOM_VALUE** —— 那是第三方插件的二进制状态，赋值会静默损坏，工具会直接报错并提示用 .ffx 预设或改周边可读参数。
给 expression 时挂表达式；表达式同样跑在 AE 的 ES3 引擎上，所以**发送前会做 ES3 预检**，现代语法会被拦下并指出行列。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `path` | `string` | ✓ | 属性点路径（matchName 链）。 |
| `value` | `json` |  | 要设置的值（数字/数组/颜色）。与 expression 二选一。 |
| `expression` | `string` |  | 要挂的表达式（纯 ES3）。 |
| `time` | `number` |  | 在此时刻设值（打关键帧）。省略则改静态值。 |

## `ae_animate`

给属性打关键帧并施加真实缓动 —— **默认线性是禁用的**，商业模板必须用曲线。
ease: linear / in / out / both（默认）/ hold，或 0.1-100 的显式影响值。
内部用 setTemporalEaseAtKey() 逐个关键帧设置，不是靠默认插值。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `path` | `string` | ✓ | 属性点路径（matchName 链）。 |
| `keys` | `json` | ✓ | 关键帧数组 [{time, value}]，time 单位秒。 |
| `ease` | `string` |  | 缓动类型：linear/in/out/both(默认)/hold，或数字影响值。 |

## `ae_scan_effects`

扫描本机 After Effects 已安装的全部特效（原生 + 第三方，如 Particular / Deep Glow / Saber / Element 3D），导出「显示名 <-> matchName」完整映射。
显示名随 After Effects 语言变化，matchName 不变 —— 脚本里一律用 matchName 寻址，这是中文版 AE 不乱报错的关键。
返回项含 thirdParty 标记，一眼区分「AE 自带」和「装的插件」。可用 query 过滤，includeObsolete 包含已废弃特效。
调用第三方插件前先跑这个，拿到 matchName 再交给 ae_inspect_plugin_params 看参数。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `query` | `string` |  | 按显示名/matchName/分类/厂商模糊过滤，如 "glow"、"Particular"。 |
| `includeObsolete` | `boolean` |  | 是否包含 AE 标记为已废弃的特效。默认 false。 |
| `limit` | `number` |  | 最多返回多少条，默认不限制。 |
| `refresh` | `boolean` |  | 强制重新扫描并刷新本地缓存。默认 false（优先用缓存）。 |

## `ae_inspect_plugin_params`

深度读取某个图层上某个效果的完整参数树，用来安全地驱动第三方插件。
每个参数给出：数字索引 propertyIndex、matchName、propertyType、valueType（OneD/TwoD/ThreeD/COLOR/SHAPE…）。
**customValue=true 的项是 CUSTOM_VALUE —— 二进制黑盒属性，严禁脚本赋值**，赋值会静默损坏或直接抛错；这类参数只能靠 .ffx 预设或手动 UI 设置。
下拉菜单参数会带 menuItems 可选列表。修改参数请用 propertyIndex 或 matchName，不要用中文显示名。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `matchName` | `string` |  | 效果 matchName，如 "ADBE Glo2"。与 effectName / effectIndex 三选一。 |
| `effectName` | `string` |  | 效果显示名（中文版是中文），不推荐但可用。 |
| `effectIndex` | `number` |  | 效果在图层效果栈里的序号（1 起）。 |
| `maxDepth` | `number` |  | 递归深度上限，默认 8，最大 12。 |

## `ae_apply_ffx_preset`

扫描本机 .ffx 动画预设（含安装目录与用户目录），names 已做 URL 解码，可直接读。
**应用预设（presetPath）需要交互式 AE**：layer.applyPreset() 在无界面实例里会终止进程（已实测），工具会先探测并明确拒绝，同时给出替代方案。
替代方案：用 ae_run_script 按 propertyIndex 直接挂效果并设参数 —— 效果本身完全可脚本化，只有「预设」这个操作依赖 UI。
扫描能力不受限，用来找预设名、学习作者命名与效果组合仍然有用。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `presetPath` | `string` |  | 要应用的 .ffx 绝对路径。给了它就直接挂载。 |
| `roots` | `string` |  | 扫描根目录，多个用分号分隔。省略则扫默认预设目录。 |
| `query` | `string` |  | 按文件名模糊过滤预设。 |
| `limit` | `number` |  | 扫描上限，默认 800。 |

## `ae_capture_preview`

渲染帧到 PNG 供视觉自检：文字溢出、字幕框边界、辉光过曝、粒子穿帮。
longEdge 降采样（如 640）省 context；soloLayerId 隔离单层，专治「这层为什么看不见」；原尺寸用 longEdge=0，原 Solo 与 Resolution Factor 都会自动恢复。
count>1 时按区间采样多帧并**自动合成一张 Contact Sheet**（多帧判断运动比 N 张图省得多）。

**智能看图**：若当前 DSH 对话模型支持视觉输入且启用 inlinePreviewImages，图像将作为原生 ImageBlock 直接上屏（`imageInContext: true`）；文本通道或测试环境下自动优雅降级并返回文件路径供 `read_image` 检查。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略用最新的合成。 |
| `compId` | `number` |  | 合成 id。 |
| `output` | `string` |  | 单帧 PNG 的绝对路径（count<=1 时必填）。 |
| `outputDir` | `string` |  | 多帧序列输出目录（count>1 时必填）。 |
| `time` | `number` |  | 采样时间（秒）。默认当前时间。 |
| `longEdge` | `number` |  | 长边目标像素，如 640；0 表示原始分辨率。 |
| `soloLayerId` | `number` |  | 只渲染这一层（隔离排查用）。 |
| `count` | `number` |  | 采样帧数，>1 时走序列模式并合成 Contact Sheet。默认 1。 |
| `startTime` | `number` |  | 序列起始时间。 |
| `endTime` | `number` |  | 序列结束时间。 |
| `sheetOutput` | `string` |  | Contact Sheet 输出路径。省略则为 outputDir/contact-sheet.png。 |
| `columns` | `number` |  | Contact Sheet 列数。省略按平方根自动排。 |

## `ae_essential_graphics`

把图层的文案、颜色、滑块、开关等控制器加进「基本图形」面板（Essential Graphics），这是一切可复用 .mogrt 模板的基础。
properties 数组每项用 matchName 或 name 指定属性，例如文字层用 ADBE Text Properties.ADBE Text Document，颜色控制器用 effect 的 matchName。
绑定控制器在无界面实例里可用；**导出 .mogrt 需要交互式 AE**（headless 调用会终止进程，已实测），此时工具会绑定好控制器并明确提示你到 AE 界面里导出。
绑完建议用 ae_capture_preview 看一眼，确认模板占位符在画面里的位置合理。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `properties` | `json` |  | 要暴露为控制器的属性数组，如 [{"matchName":"ADBE Text Properties.ADBE Text Document"}]。 |
| `egpName` | `string` |  | 可选。设置基本图形模板显示名称。 |
| `protectedRegion` | `json` |  | 可选。响应式时间保护区（Responsive Design - Time），{ time, duration, comment } 或数组。 |
| `masterOverrides` | `json` |  | 可选。针对预合成层修改嵌套 Master Properties（ADBE Layer Overrides），键值对。 |
| `output` | `string` |  | 导出 .mogrt 的绝对路径。给了就导出。 |
| `overwrite` | `boolean` |  | 导出时是否覆盖同名文件。 |

## `ae_audio_markers`

从音频素材的 **原始波形** 检测瞬态峰值，并自动在时间轴打 Marker —— 节奏卡点模板的基础。
流程：AE 读取音频图层的源文件路径与时间映射 → Node 直接解析 WAV PCM 采样 → RMS/瞬态检测 → 换算成合成时间 → 写回 Marker。
**不是** 逐帧读 ADBE Audio Levels 那种电平表：那看不到帧间信号，也分不清持续响度与真正重拍。
支持 8/16/24/32-bit 整数 PCM 与 32/64-bit 浮点 WAV；多声道取绝对值最大的声道。
sensitivity 越大越挑剔；threshold 是绝对下限；minGapMs 控制最小间隔；maxMarkers 上限。
默认打在合成 Marker 上，onComp=false 改打图层 Marker；默认不删除已有 Marker。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层 id —— 跨语言/跨版本最稳定的寻址方式。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层显示名。 |
| `sensitivity` | `number` |  | 相对平均 RMS 的倍数，越大越挑剔。默认 1.4。 |
| `threshold` | `number` |  | 绝对振幅下限 0-1，默认 0.05。 |
| `minGapMs` | `number` |  | 两个 Marker 的最小间隔（毫秒），默认 180。 |
| `maxMarkers` | `number` |  | 最多打几个，默认 120。 |
| `windowMs` | `number` |  | 分析窗口大小（毫秒），默认 20。 |
| `onComp` | `boolean` |  | true 打合成 Marker（默认），false 打图层 Marker。 |
| `clearExisting` | `boolean` |  | 打之前是否清空已有 Marker。默认 false。 |
| `includeWaveform` | `boolean` |  | 是否在结果里带上波形包络（供检查）。 |

## `ae_auto_fit_text`

让背景矩形自动跟随文字图层的真实字形边界 —— 商业模板字幕框的正确做法。
用 `sourceRectAtTime()` 量文字，再通过 `toComp`/`fromComp` 把边界换算到形状图层的坐标空间，同时考虑 Anchor Point、Position、Scale 与 Rotation。
mode=background（默认，需给 shapeLayerId/Name）：把 Rect Size 与 Position 都挂上表达式；mode=text：只把文字图层的 Anchor 改成随字形居中，供其他表达式引用。
paddingX/paddingY 分别控制横纵留白。文字为空或没有字形时**不做任何修改**并说明原因。
这不是写死宽高——表达式每帧重新量，改文案、改字号、中英混排都会自动适应。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `comp` | `string` |  | 合成名。省略则用最新的合成。 |
| `compId` | `number` |  | 合成 id。 |
| `textLayerId` | `number` |  | 文字图层 id（推荐）。 |
| `textLayerName` | `string` |  | 文字图层名。 |
| `textLayerIndex` | `number` |  | 文字图层序号。 |
| `shapeLayerId` | `number` |  | 背景形状图层 id（background 模式必需）。 |
| `shapeLayerName` | `string` |  | 背景形状图层名。 |
| `paddingX` | `number` |  | 水平留白，默认 24。 |
| `paddingY` | `number` |  | 垂直留白，默认 24。 |
| `time` | `number` |  | 测量时刻（秒）。省略用当前时间。 |
| `mode` | `string` |  | background（默认）或 text。 |

## `ae_checkpoint`

创建并**验证**一份带时间戳的工程备份。破坏性操作前必须调用。
流程：确认工程已保存 → 原地 save → 复制副本 → 校验文件存在、字节数合理、.aep 签名正确、记录 SHA-256。
先原地保存再复制，所以打开中的工程仍指向用户原来的文件，不会被改道；绝不覆盖用户原工程。
未命名工程无法备份，返回 checkpoint_unavailable 并拒绝：高风险操作会被程序级门禁挡住。
action=list 列出既有检查点并逐个校验完整性；action=restore 前会先自动再备份一次。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` |  | create（默认）/ list / restore。 |
| `dir` | `string` |  | 备份目录。省略则为工程同级的 dsh-checkpoints。 |
| `label` | `string` |  | 备份标签，如 before-bulk-relayout。 |
| `keep` | `number` |  | 保留份数，默认 20。 |
| `checkpoint` | `string` |  | action=restore 时要恢复的备份绝对路径。 |

## `ae_project`

After Effects 工程生命周期、素材资产与工作色彩空间管理。
支持：info（工程与色深状态）、open（打开 .aep/.aepx，受四闸门保护）、save（保存）、reset（新建空工程，受四闸门保护）、
import_media（导入视频/音频/图片/序列/.svg/.glb/.gltf/.obj）、list_items（列举条目与 missingFootage 标记）、
relink_footage（重链离线素材，受保护）、set_color（配置 8/16/32bpc、workingSpace/OCIO、expressionEngine）、collect_report（依赖资产体检）。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 工程操作类型。 (info / open / save / reset / import_media / list_items / relink_footage / set_color / collect_report) |
| `path` | `string` |  | open/save/import_media/relink_footage 的绝对路径。 |
| `sequence` | `boolean` |  | import_media/relink_footage 时是否作为图像序列导入。 |
| `folder` | `string` |  | import_media 时放置的目标工程文件夹名称。 |
| `name` | `string` |  | import_media 后的素材名。 |
| `type` | `string` |  | list_items 按类型过滤。 (comp / footage / folder) |
| `nameFilter` | `string` |  | list_items 按名称子串过滤。 |
| `itemId` | `number` |  | relink_footage 的目标条目 id。 |
| `itemName` | `string` |  | relink_footage 的目标条目名。 |
| `bitsPerChannel` | `number` |  | set_color 位深（8 / 16 / 32）。 (8 / 16 / 32) |
| `workingSpace` | `string` |  | set_color 工作色彩空间名称（如 Rec.709 / ACEScg 等）。 |
| `linearizeWorkingSpace` | `boolean` |  | set_color 是否线性化工作空间。 |
| `workingGamma` | `number` |  | set_color 工作 Gamma。 |
| `expressionEngine` | `string` |  | set_color 表达式引擎。 (javascript-1.0 / extendscript) |

## `ae_comp_ops`

After Effects 合成（Comp）精细操作：创建、更新属性（切换 ADBE Advanced 3d / ADBE Calder / ADBE Ernst 渲染器、运动模糊、快门角度、工作区）、
复制、删除（受四闸门保护）、参考线 Guides（add/list/clear，px/percentage）、时间标记 Markers（支持 Protected Regions）、以及一键预合成 precompose。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 合成操作类型。 (create / update / duplicate / delete / guides / markers / precompose) |
| `comp` | `string` |  | 目标合成名（省略用最新合成）。 |
| `compId` | `number` |  | 目标合成 id。 |
| `name` | `string` |  | create 时的合成名。 |
| `newName` | `string` |  | update/duplicate/precompose 时的新名称。 |
| `width` | `number` |  | 宽度（px）。 |
| `height` | `number` |  | 高度（px）。 |
| `duration` | `number` |  | 时长（秒）。 |
| `fps` | `number` |  | 帧率。 |
| `background` | `string` |  | 背景十六进制颜色。 |
| `renderer` | `string` |  | 3D 渲染器：ADBE Classic / ADBE Advanced 3d / ADBE Calder / ADBE Ernst。 |
| `motionBlur` | `boolean` |  | 合成级运动模糊开关。 |
| `shutterAngle` | `number` |  | 快门角度（度）。 |
| `shutterPhase` | `number` |  | 快门相位。 |
| `workAreaStart` | `number` |  | 工作区起点（秒）。 |
| `workAreaDuration` | `number` |  | 工作区时长（秒）。 |
| `guides` | `json` |  | 参考线数组：[{ orientation:"vertical"\|"horizontal", position, unit:"pixel"\|"percentage", locked }]。 |
| `guideAction` | `string` |  | action=guides 时的子命令。 (list / add / clear) |
| `markers` | `json` |  | 时间标记数组：[{ time, comment, duration, protectedRegion, chapter }]。 |
| `markerAction` | `string` |  | action=markers 时的子命令。 (list / add / clear) |
| `layers` | `json` |  | action=precompose 时要打包的图层名称或 id 数组。 |
| `moveAllAttributes` | `boolean` |  | precompose 是否将属性带入预合成（默认 true）。 |

## `ae_layer_ops`

单图层精细操作（不重建合成）：增删改排、复制、父子级（parent）、轨道遮罩（trackMatte: alpha/luma/inverted/none）、
贝塞尔多遮罩（masks）、Layer Styles（dropShadow/outerGlow/stroke 等）、以及 3D Mesh / 3D 文本 PBR 材质（materials：baseColor/roughness/metallic/emission）。
支持直接向现有合成添加 ParametricMesh 3D（CUBE/SPHERE/PLANE/TORUS/CONE/CYLINDER）、Environment IBL 灯光、Camera、Adjustment 调整图层。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 图层操作类型。 (add / update / reorder / duplicate / delete / masks / styles / materials) |
| `comp` | `string` |  | 合成名（省略默认最新合成）。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层稳定 id。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层名。 |
| `spec` | `json` |  | action=add 时的完整图层定义（支持 mesh/light/camera/text/shape/adjustment/footage/precomp 等）。 |
| `newName` | `string` |  | 重命名或复制后新名称。 |
| `enabled` | `boolean` |  | 开关（眼睛）。 |
| `solo` | `boolean` |  | 独奏开关。 |
| `shy` | `boolean` |  | 隐藏开关。 |
| `locked` | `boolean` |  | 锁定开关。 |
| `threeD` | `boolean` |  | 3D 图层开关。 |
| `blend` | `string` |  | 混合模式。 |
| `parent` | `json` |  | 父级图层名或 id；传 null/0 解除父子级。 |
| `trackMatte` | `json` |  | { layer, type: "alpha"\|"alpha_inverted"\|"luma"\|"luma_inverted" } 或 "none"。 |
| `position` | `string` |  | reorder 位置：toBeginning / toEnd / before / after；或 [x,y,z] 见 spec。 |
| `targetLayer` | `json` |  | reorder before/after 时的目标图层名或 id。 |
| `masks` | `json` |  | masks 数组：[{ vertices, inTangents, outTangents, rect, mode, feather, opacity, expansion, inverted }]。 |
| `maskAction` | `string` |  | action=masks 子命令。 (add / list / clear) |
| `styles` | `json` |  | action=styles 的样式字典，如 { dropShadow: true, outerGlow: true }。 |
| `material` | `json` |  | action=materials 的 PBR 材质参数：{ baseColor, roughness, metallic, emission, opacity }。 |

## `ae_fonts`

AE 最新字体库与 Variable Fonts 可变字体轴控制：
list（检索本机 app.fonts.allFonts，支持按 variableOnly=true 筛选可变字体并读出 wght/wdth 等设计轴范围）、
inspect_layer（查看文本层当前字体与文本框尺寸）、
apply_style（支持局部 characterRanges 变色/字号/加粗与 paragraphRanges 排版）、
set_variable_axes（挂载动态可变字体轴 animator，可带关键帧渐变）。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 字体操作类型。 (list / inspect_layer / apply_style / set_variable_axes) |
| `comp` | `string` |  | 合成名（省略默认最新合成）。 |
| `compId` | `number` |  | 合成 id（优先于 comp）。 |
| `layerId` | `number` |  | 图层稳定 id。 |
| `layerIndex` | `number` |  | 图层序号（1 起）。 |
| `layerName` | `string` |  | 图层名。 |
| `query` | `string` |  | list 按字体族或 PostScript 名称搜索。 |
| `variableOnly` | `boolean` |  | list 仅返回支持 designAxes 的可变字体。 |
| `limit` | `number` |  | 最多返回字体数（默认 50，上限 200）。 |
| `font` | `string` |  | apply_style 目标 PostScript 字体名。 |
| `size` | `number` |  | 字号。 |
| `color` | `string` |  | 默认文字颜色。 |
| `characterRanges` | `json` |  | 局部字符范围样式数组：[{ start, end, color, size, font, fauxBold, fauxItalic }]。 |
| `paragraphRanges` | `json` |  | 局部段落范围样式数组：[{ start, end, align, spaceBefore, spaceAfter }]。 |
| `variableAxes` | `json` |  | 可变字体轴字典：{ "wght": 700 } 或动画 { "wght": { from: 200, to: 900, start: 0, end: 1.5 } }。 |

## `ae_render_queue`

Render Queue 全管控与 `aerender -mp` 多帧并发后台渲染（支持输出后可选 ffprobe / PNG 媒体校验）。
提示：若需将无损母版/PNG序列压制为高兼容 H.264/H.265 MP4、WebM 或高清调色板 GIF，渲染完成后可立即切换 `ae_toolchain(action="ffmpeg_export")`！

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 队列与渲染操作。 (list / list_templates / add / configure / remove / render_in_ae / start_aerender) |
| `comp` | `string` |  | 目标合成名。 |
| `compId` | `number` |  | 目标合成 id。 |
| `projectPath` | `string` |  | start_aerender 的 .aep 路径（省略则自动使用当前已保存工程路径）。 |
| `output` | `string` |  | 输出文件或帧序列模板路径（如 out_[#####].png）。 |
| `rsTemplate` | `string` |  | Render Settings 模板名。 |
| `omTemplate` | `string` |  | Output Module 模板名。 |
| `itemIndex` | `number` |  | configure/remove 的队列项序号（1 起）。 |
| `render` | `boolean` |  | configure 是否勾选渲染。 |
| `startFrame` | `number` |  | start_aerender 起始帧 -s。 |
| `endFrame` | `number` |  | start_aerender 结束帧 -e。 |
| `multiprocess` | `boolean` |  | start_aerender 是否启用 -mp 多帧并发（默认 true）。 |
| `reuse` | `boolean` |  | start_aerender 是否传 -reuse 复用常驻实例。 |

## `ae_preview_bundle`

CLI-Anything 标准化 `preview-bundle/v1` 预览包管理与无头安全 JSON 特效配方引擎：
• capture：抽取单帧或区间多帧固化为标准 preview-bundle/v1（manifest.json / summary.json / session.json / trajectory.json / contact-sheet.png），可与 `cli-hub previews` 无缝互通；
• latest / list：查询最近预览会话 head 与轨迹历史；
• diff：纯 Node 对两帧图像/预览包做像素级 MAE/RMSE/PSNR 回归对比并输出热点 Diff 图；
• save_recipe / apply_recipe / list_recipes：安全提取或套用 JSON 特效参数与关键帧配方（100% 绕开 -noui 下原生 .ffx applyPreset 崩溃）。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | 操作类型。 (capture / latest / list / diff / save_recipe / apply_recipe / list_recipes) |
| `comp` | `string` |  | 目标合成名（capture/save_recipe/apply_recipe）。 |
| `compId` | `number` |  | 目标合成 id。 |
| `layerId` | `number` |  | 图层 id（save_recipe/apply_recipe）。 |
| `layerName` | `string` |  | 图层名（save_recipe/apply_recipe）。 |
| `time` | `number` |  | capture 采样时间（秒）。 |
| `count` | `number` |  | capture 多帧数量（>1 自动附带 contact-sheet）。 |
| `longEdge` | `number` |  | 缩放长边像素（默认 640）。 |
| `before` | `string` |  | diff 基准图 PNG 路径或 bundle 目录。 |
| `after` | `string` |  | diff 新图 PNG 路径或 bundle 目录。 |
| `diffOutput` | `string` |  | diff 热力差异 PNG 输出路径（可选）。 |
| `recipeName` | `string` |  | save_recipe / apply_recipe 配方名称。 |
| `recipe` | `json` |  | apply_recipe 直接传入的 dsh-ae-recipe/v1 JSON 对象（可选，替代 recipeName）。 |

## `ae_toolchain`

CLI-Anything 跨软件破局与路由引擎（当原生 AE 工具或传统 MCP 到达极限时无缝接管）：
• discover：零副作用探测本机 aerender、ffmpeg、ffprobe、blender、inkscape、magick、sox、cli-hub 及所有 cli-anything-* CLI；
• probe_media：通过 ffprobe（或零依赖 PNG/WAV 降级）审计真实视频/音频流编码、分辨率、帧率与时长，杜绝“假成功”；
• ffmpeg_export：把 AE 导出的 MOV/PNG 序列用 ffmpeg 压制成 H.264/H.265 MP4、WebM 或调色板 GIF 并自动验片；
• batch_render：吃入 JSON/CSV 数据表批量参数化生成并渲染 N 条变体成片（支持 dryRun 预演）；
• cli_anything_exec：安全数组调用本机已探测发现的 cli-anything-* / cli-hub / Blender / Inkscape 等 CLI 完成前置 3D/矢量/音频制作。

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `action` | `string` | ✓ | CLI 协同操作类型。 (discover / probe_media / ffmpeg_export / batch_render / cli_anything_exec) |
| `path` | `string` |  | probe_media 目标文件绝对路径。 |
| `input` | `string` |  | ffmpeg_export 输入路径或序列格式（如 out_%05d.png）。 |
| `output` | `string` |  | ffmpeg_export 输出文件绝对路径。 |
| `preset` | `string` |  | ffmpeg_export 目标编码预设（默认 mp4_h264）。 (mp4_h264 / mp4_h265 / prores / webm_vp9 / gif) |
| `fps` | `number` |  | 输入序列帧率或 GIF 帧率。 |
| `scale` | `string` |  | ffmpeg 缩放，如 1280:-2 或 1080:1920。 |
| `crf` | `number` |  | 画质因子（如 H.264 默认 18）。 |
| `audioInput` | `string` |  | 可选混入的音频路径。 |
| `template` | `string` |  | batch_render 使用的内置模板名（与 scene 二选一）。 |
| `templateOptions` | `json` |  | batch_render 模板基础参数。 |
| `scene` | `json` |  | batch_render 带 {{token}} 占位符的通用场景文档。 |
| `dataset` | `json` |  | batch_render 数据行数组，或 .json/.csv 文件路径。 |
| `outputDir` | `string` |  | batch_render 输出目录。 |
| `format` | `string` |  | batch_render 单项格式。 (png / mov / avi / mp4) |
| `stillAt` | `number` |  | batch_render 仅渲染指定时间（秒）单帧并生成 preview-bundle。 |
| `dryRun` | `boolean` |  | batch_render 仅做变量展开校验，不真正打开 AE 渲染。 |
| `tool` | `string` |  | cli_anything_exec 的白名单 CLI 名，如 cli-anything-blender / cli-hub / ffmpeg。 |
| `args` | `json` |  | cli_anything_exec 的字符串参数数组（禁止 Shell 拼接）。 |
| `cwd` | `string` |  | cli_anything_exec 工作目录。 |
