/**
 * dsh-aftereffects — Domain Tool Pack (5 cohesive AE 25-27 domain tools)
 *
 * Exposes project lifecycle, composition controls, fine-grained layer/3D/mask/
 * material operations, installed + variable fonts, and Render Queue / aerender -mp.
 *
 * @module dsh-aftereffects/domain-tools
 */

import { guardDestructive } from './gate.js'

const text = (value) => [{ type: 'text', text: String(value) }]

function formatError(error) {
  const lines = [`After Effects 调用失败：${error.message}`]
  if (error.code) lines.push(`code: ${error.code}`)
  if (typeof error.line === 'number' && error.line > 0) lines.push(`extendscript line: ${error.line}`)
  if (error.detail) lines.push(`detail: ${error.detail}`)
  return lines.join('\n')
}

const COMP_OR_LAYER_SPEC = {
  comp: { type: 'string', description: '合成名（省略默认最新合成）。' },
  compId: { type: 'number', description: '合成 id（优先于 comp）。' },
  layerId: { type: 'number', description: '图层稳定 id。' },
  layerIndex: { type: 'number', description: '图层序号（1 起）。' },
  layerName: { type: 'string', description: '图层名。' },
}

/**
 * Register the 5 AE 25-27 domain tools (`ae_project`, `ae_comp_ops`,
 * `ae_layer_ops`, `ae_fonts`, `ae_render_queue`).
 */
export function registerDomainTools({ serial, bridge, register, defineTool, settings }) {
  const domain = (entry, payload, exec) =>
    serial(() => bridge.runtime(`domain:${entry}`, payload ?? {}, exec?.signal ? { signal: exec.signal } : undefined))

  /* ---------------------------------------------------------- ae_project */

  register(defineTool({
    name: 'ae_project',
    description: [
      'After Effects 工程生命周期、素材资产与工作色彩空间管理。',
      '支持：info（工程与色深状态）、open（打开 .aep/.aepx，受四闸门保护）、save（保存）、reset（新建空工程，受四闸门保护）、',
      'import_media（导入视频/音频/图片/序列/.svg/.glb/.gltf/.obj）、list_items（列举条目与 missingFootage 标记）、',
      'relink_footage（重链离线素材，受保护）、set_color（配置 8/16/32bpc、workingSpace/OCIO、expressionEngine）、collect_report（依赖资产体检）。',
    ].join('\n'),
    timeoutMs: 300_000,
    isConcurrencySafe: (args) => ['info', 'list_items', 'collect_report'].includes(String(args?.action ?? 'info').toLowerCase()),
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'open' || args?.action === 'reset' || args?.action === 'relink_footage' ? 'edit' : 'read',
        title: `AE 工程操作：${args?.action ?? 'info'}`,
        ...(args?.path ? { locations: [{ path: String(args.path) }] } : {}),
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['info', 'open', 'save', 'reset', 'import_media', 'list_items', 'relink_footage', 'set_color', 'collect_report'],
        description: '工程操作类型。',
      },
      path: { type: 'string', description: 'open/save/import_media/relink_footage 的绝对路径。' },
      sequence: { type: 'boolean', description: 'import_media/relink_footage 时是否作为图像序列导入。' },
      folder: { type: 'string', description: 'import_media 时放置的目标工程文件夹名称。' },
      name: { type: 'string', description: 'import_media 后的素材名。' },
      type: { type: 'string', enum: ['comp', 'footage', 'folder'], description: 'list_items 按类型过滤。' },
      nameFilter: { type: 'string', description: 'list_items 按名称子串过滤。' },
      itemId: { type: 'number', description: 'relink_footage 的目标条目 id。' },
      itemName: { type: 'string', description: 'relink_footage 的目标条目名。' },
      bitsPerChannel: { type: 'number', enum: [8, 16, 32], description: 'set_color 位深（8 / 16 / 32）。' },
      workingSpace: { type: 'string', description: 'set_color 工作色彩空间名称（如 Rec.709 / ACEScg 等）。' },
      linearizeWorkingSpace: { type: 'boolean', description: 'set_color 是否线性化工作空间。' },
      workingGamma: { type: 'number', description: 'set_color 工作 Gamma。' },
      expressionEngine: { type: 'string', enum: ['javascript-1.0', 'extendscript'], description: 'set_color 表达式引擎。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          data: {},
          gate: { type: 'string' },
          cliEscalation: {},
          error: { type: 'string' },
        },
      },
      render: (_args, v) => {
        if (v.error) return text(v.error)
        const head = `ae_project [${v.action}] 完成`
        const gateLine = v.gate ? `\n（安全检查点：${v.gate}）` : ''
        return text(`${head}${gateLine}\n${JSON.stringify(v.data ?? {}, null, 2)}`)
      },
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'info').toLowerCase()
      const gateMap = { open: 'openProject', reset: 'resetProject', relink_footage: 'replaceFootage' }
      let gate = ''
      if (gateMap[action]) {
        try {
          const guarded = await guardDestructive({ bridge, serial, operation: gateMap[action], context: { action }, fresh: true })
          if (guarded.checkpoint) gate = guarded.checkpoint
        } catch (error) {
          return { action, data: null, gate: '', cliEscalation: null, error: error.message }
        }
      }
      try {
        const data = await domain('projectOp', args, exec)
        const cliEscalation = action === 'collect_report' || action === 'import_media'
          ? { hint: '如需探测外部多媒体格式、编码或转换格式再导入，请切换 ae_toolchain(action="probe_media" | "cli_anything_exec")' }
          : null
        return { action, data, gate, cliEscalation, error: '' }
      } catch (error) {
        return { action, data: null, gate, cliEscalation: null, error: formatError(error) }
      }
    },
  }))

  /* --------------------------------------------------------- ae_comp_ops */

  register(defineTool({
    name: 'ae_comp_ops',
    description: [
      'After Effects 合成（Comp）精细操作：创建、更新属性（切换 ADBE Advanced 3d / ADBE Calder / ADBE Ernst 渲染器、运动模糊、快门角度、工作区）、',
      '复制、删除（受四闸门保护）、参考线 Guides（add/list/clear，px/percentage）、时间标记 Markers（支持 Protected Regions）、以及一键预合成 precompose。',
    ].join('\n'),
    timeoutMs: 300_000,
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'delete' ? 'delete' : 'edit',
        title: `合成操作：${args?.action ?? 'update'} (${args?.comp ?? 'active'})`,
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['create', 'update', 'duplicate', 'delete', 'guides', 'markers', 'precompose'],
        description: '合成操作类型。',
      },
      comp: { type: 'string', description: '目标合成名（省略用最新合成）。' },
      compId: { type: 'number', description: '目标合成 id。' },
      name: { type: 'string', description: 'create 时的合成名。' },
      newName: { type: 'string', description: 'update/duplicate/precompose 时的新名称。' },
      width: { type: 'number', description: '宽度（px）。' },
      height: { type: 'number', description: '高度（px）。' },
      duration: { type: 'number', description: '时长（秒）。' },
      fps: { type: 'number', description: '帧率。' },
      background: { type: 'string', description: '背景十六进制颜色。' },
      renderer: { type: 'string', description: '3D 渲染器：ADBE Classic / ADBE Advanced 3d / ADBE Calder / ADBE Ernst。' },
      motionBlur: { type: 'boolean', description: '合成级运动模糊开关。' },
      shutterAngle: { type: 'number', description: '快门角度（度）。' },
      shutterPhase: { type: 'number', description: '快门相位。' },
      workAreaStart: { type: 'number', description: '工作区起点（秒）。' },
      workAreaDuration: { type: 'number', description: '工作区时长（秒）。' },
      guides: { type: 'json', description: '参考线数组：[{ orientation:"vertical"|"horizontal", position, unit:"pixel"|"percentage", locked }]。' },
      guideAction: { type: 'string', enum: ['list', 'add', 'clear'], description: 'action=guides 时的子命令。' },
      markers: { type: 'json', description: '时间标记数组：[{ time, comment, duration, protectedRegion, chapter }]。' },
      markerAction: { type: 'string', enum: ['list', 'add', 'clear'], description: 'action=markers 时的子命令。' },
      layers: { type: 'json', description: 'action=precompose 时要打包的图层名称或 id 数组。' },
      moveAllAttributes: { type: 'boolean', description: 'precompose 是否将属性带入预合成（默认 true）。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, gate: { type: 'string' }, error: { type: 'string' } },
      },
      render: (_args, v) => v.error ? text(v.error) : text(`ae_comp_ops [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`),
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'update').toLowerCase()
      let gate = ''
      if (action === 'delete') {
        try {
          const g = await guardDestructive({ bridge, serial, operation: 'removeComp', context: { comp: args?.comp }, fresh: true })
          if (g.checkpoint) gate = g.checkpoint
        } catch (error) {
          return { action, data: null, gate: '', error: error.message }
        }
      }
      try {
        const data = await domain('compOp', args, exec)
        return { action, data, gate, error: '' }
      } catch (error) {
        return { action, data: null, gate, error: formatError(error) }
      }
    },
  }))

  /* -------------------------------------------------------- ae_layer_ops */

  register(defineTool({
    name: 'ae_layer_ops',
    description: [
      '单图层精细操作（不重建合成）：增删改排、复制、父子级（parent）、轨道遮罩（trackMatte: alpha/luma/inverted/none）、',
      '贝塞尔多遮罩（masks）、Layer Styles（dropShadow/outerGlow/stroke 等）、以及 3D Mesh / 3D 文本 PBR 材质（materials：baseColor/roughness/metallic/emission）。',
      '支持直接向现有合成添加 ParametricMesh 3D（CUBE/SPHERE/PLANE/TORUS/CONE/CYLINDER）、Environment IBL 灯光、Camera、Adjustment 调整图层。',
    ].join('\n'),
    timeoutMs: 300_000,
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'delete' ? 'delete' : 'edit',
        title: `图层操作：${args?.action ?? 'update'}`,
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['add', 'update', 'reorder', 'duplicate', 'delete', 'masks', 'styles', 'materials'],
        description: '图层操作类型。',
      },
      ...COMP_OR_LAYER_SPEC,
      spec: { type: 'json', description: 'action=add 时的完整图层定义（支持 mesh/light/camera/text/shape/adjustment/footage/precomp 等）。' },
      newName: { type: 'string', description: '重命名或复制后新名称。' },
      enabled: { type: 'boolean', description: '开关（眼睛）。' },
      solo: { type: 'boolean', description: '独奏开关。' },
      shy: { type: 'boolean', description: '隐藏开关。' },
      locked: { type: 'boolean', description: '锁定开关。' },
      threeD: { type: 'boolean', description: '3D 图层开关。' },
      blend: { type: 'string', description: '混合模式。' },
      parent: { type: 'json', description: '父级图层名或 id；传 null/0 解除父子级。' },
      trackMatte: { type: 'json', description: '{ layer, type: "alpha"|"alpha_inverted"|"luma"|"luma_inverted" } 或 "none"。' },
      position: { type: 'string', description: 'reorder 位置：toBeginning / toEnd / before / after；或 [x,y,z] 见 spec。' },
      targetLayer: { type: 'json', description: 'reorder before/after 时的目标图层名或 id。' },
      masks: { type: 'json', description: 'masks 数组：[{ vertices, inTangents, outTangents, rect, mode, feather, opacity, expansion, inverted }]。' },
      maskAction: { type: 'string', enum: ['add', 'list', 'clear'], description: 'action=masks 子命令。' },
      styles: { type: 'json', description: 'action=styles 的样式字典，如 { dropShadow: true, outerGlow: true }。' },
      material: { type: 'json', description: 'action=materials 的 PBR 材质参数：{ baseColor, roughness, metallic, emission, opacity }。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, gate: { type: 'string' }, error: { type: 'string' } },
      },
      render: (_args, v) => v.error ? text(v.error) : text(`ae_layer_ops [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`),
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'update').toLowerCase()
      let gate = ''
      if (action === 'delete') {
        try {
          const g = await guardDestructive({ bridge, serial, operation: 'removeLayer', context: { layer: args?.layerName ?? args?.layerId }, fresh: true })
          if (g.checkpoint) gate = g.checkpoint
        } catch (error) {
          return { action, data: null, gate: '', error: error.message }
        }
      }
      try {
        const data = await domain('layerOp', args, exec)
        return { action, data, gate, error: '' }
      } catch (error) {
        return { action, data: null, gate, error: formatError(error) }
      }
    },
  }))

  /* ----------------------------------------------------------- ae_fonts */

  register(defineTool({
    name: 'ae_fonts',
    description: [
      'AE 最新字体库与 Variable Fonts 可变字体轴控制：',
      'list（检索本机 app.fonts.allFonts，支持按 variableOnly=true 筛选可变字体并读出 wght/wdth 等设计轴范围）、',
      'inspect_layer（查看文本层当前字体与文本框尺寸）、',
      'apply_style（支持局部 characterRanges 变色/字号/加粗与 paragraphRanges 排版）、',
      'set_variable_axes（挂载动态可变字体轴 animator，可带关键帧渐变）。',
    ].join('\n'),
    timeoutMs: 120_000,
    isConcurrencySafe: (args) => ['list', 'inspect_layer'].includes(String(args?.action ?? 'list').toLowerCase()),
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'list' || args?.action === 'inspect_layer' ? 'read' : 'edit',
        title: `字体与排版：${args?.action ?? 'list'}`,
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['list', 'inspect_layer', 'apply_style', 'set_variable_axes'],
        description: '字体操作类型。',
      },
      ...COMP_OR_LAYER_SPEC,
      query: { type: 'string', description: 'list 按字体族或 PostScript 名称搜索。' },
      variableOnly: { type: 'boolean', description: 'list 仅返回支持 designAxes 的可变字体。' },
      limit: { type: 'number', description: '最多返回字体数（默认 50，上限 200）。' },
      font: { type: 'string', description: 'apply_style 目标 PostScript 字体名。' },
      size: { type: 'number', description: '字号。' },
      color: { type: 'string', description: '默认文字颜色。' },
      characterRanges: { type: 'json', description: '局部字符范围样式数组：[{ start, end, color, size, font, fauxBold, fauxItalic }]。' },
      paragraphRanges: { type: 'json', description: '局部段落范围样式数组：[{ start, end, align, spaceBefore, spaceAfter }]。' },
      variableAxes: { type: 'json', description: '可变字体轴字典：{ "wght": 700 } 或动画 { "wght": { from: 200, to: 900, start: 0, end: 1.5 } }。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, error: { type: 'string' } },
      },
      render: (_args, v) => v.error ? text(v.error) : text(`ae_fonts [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`),
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'list').toLowerCase()
      try {
        const data = await domain('fontsOp', args, exec)
        return { action, data, error: '' }
      } catch (error) {
        return { action, data: null, error: formatError(error) }
      }
    },
  }))

  /* ----------------------------------------------------- ae_render_queue */

  register(defineTool({
    name: 'ae_render_queue',
    description: [
      'Render Queue 全管控与 `aerender -mp` 多帧并发后台渲染（支持输出后可选 ffprobe / PNG 媒体校验）。',
      '提示：若需将无损母版/PNG序列压制为高兼容 H.264/H.265 MP4、WebM 或高清调色板 GIF，渲染完成后可立即切换 `ae_toolchain(action="ffmpeg_export")`！',
    ].join('\n'),
    timeoutMs: 1_800_000,
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'list' || args?.action === 'list_templates' ? 'read' : 'execute',
        title: `渲染队列 / MFR：${args?.action ?? 'list'}`,
        ...(args?.output ? { locations: [{ path: String(args.output) }] } : {}),
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['list', 'list_templates', 'add', 'configure', 'remove', 'render_in_ae', 'start_aerender'],
        description: '队列与渲染操作。',
      },
      comp: { type: 'string', description: '目标合成名。' },
      compId: { type: 'number', description: '目标合成 id。' },
      projectPath: { type: 'string', description: 'start_aerender 的 .aep 路径（省略则自动使用当前已保存工程路径）。' },
      output: { type: 'string', description: '输出文件或帧序列模板路径（如 out_[#####].png）。' },
      rsTemplate: { type: 'string', description: 'Render Settings 模板名。' },
      omTemplate: { type: 'string', description: 'Output Module 模板名。' },
      itemIndex: { type: 'number', description: 'configure/remove 的队列项序号（1 起）。' },
      render: { type: 'boolean', description: 'configure 是否勾选渲染。' },
      startFrame: { type: 'number', description: 'start_aerender 起始帧 -s。' },
      endFrame: { type: 'number', description: 'start_aerender 结束帧 -e。' },
      multiprocess: { type: 'boolean', description: 'start_aerender 是否启用 -mp 多帧并发（默认 true）。' },
      reuse: { type: 'boolean', description: 'start_aerender 是否传 -reuse 复用常驻实例。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, cliEscalation: {}, error: { type: 'string' } },
      },
      render: (_args, v) => v.error ? text(v.error) : text(`ae_render_queue [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`),
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'list').toLowerCase()
      try {
        if (action === 'start_aerender') {
          let projectPath = typeof args?.projectPath === 'string' && args.projectPath.trim() !== ''
            ? args.projectPath.trim()
            : ''
          if (!projectPath) {
            const pInfo = await domain('projectOp', { action: 'info' }, exec)
            projectPath = String(pInfo?.file ?? '')
            if (!projectPath) {
              return {
                action,
                data: null,
                cliEscalation: { hint: '当前工程未保存，先执行 ae_project(action="save", path="...") 再运行 aerender -mp' },
                error: 'aerender 需要先将工程保存为 .aep 文件（请传 projectPath 或先 ae_project(action="save")）。',
              }
            }
          }
          if (args?.reuse !== true && bridge.isAlive?.()) {
            // Standalone aerender avoids single-instance contention when daemon is stopped first.
            await bridge.stop()
          }
          const res = await bridge.runAerender({
            projectPath,
            compName: args?.comp,
            outputPath: args?.output,
            rsTemplate: args?.rsTemplate,
            omTemplate: args?.omTemplate,
            startFrame: args?.startFrame,
            endFrame: args?.endFrame,
            multiprocess: args?.multiprocess !== false,
            reuse: args?.reuse === true,
            signal: exec?.signal,
          })
          return {
            action,
            data: res,
            cliEscalation: {
              hint: '若需要将导出的 MOV/PNG 序列压制成高兼容 H.264/H.265 MP4 或 GIF 并用 ffprobe 校验，调用 ae_toolchain(action="ffmpeg_export")',
            },
            error: '',
          }
        }
        const data = await domain('rqOp', args, exec)
        return { action, data, cliEscalation: null, error: '' }
      } catch (error) {
        return { action, data: null, cliEscalation: null, error: formatError(error) }
      }
    },
  }))
}
