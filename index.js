/**
 * dsh-aftereffects — Host half
 *
 * Registers four tools that drive Adobe After Effects through the bridge in
 * `lib/bridge.js`:
 *
 *   ae_status      — is After Effects installed, running, and what can it do
 *   ae_compose     — build a composition from a declarative scene spec
 *   ae_template    — build one from a built-in template
 *   ae_render      — render to MP4 / PNG / QuickTime, or a single still
 *
 * Every tool funnels into the same ExtendScript runtime, so anything the
 * runtime exposes is reachable from a `scene` document.
 *
 * @module dsh-aftereffects
 */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AeBridge, locate, locateAerender } from './lib/bridge.js'
import { ASPECT_NAMES, TEMPLATE_NAMES, THEME_NAMES, buildTemplate, templateCatalog } from './lib/templates.js'
import { assertEs3 } from './lib/es3-guard.js'
import { registerProTools } from './lib/pro-tools.js'
import { registerDomainTools } from './lib/domain-tools.js'
import { registerPreviewBundleTool } from './lib/preview-bundle.js'
import { registerToolchainTool, probeMedia } from './lib/toolchain.js'
import { defineToolSafe } from './lib/tool-def.js'
import { guardSceneBuild, guardScript } from './lib/gate.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const SKILL_PATH = resolve(HERE, 'SKILL.md')

/** Identity shown in the plugin inventory. */
export const name = 'dsh-aftereffects'

/** Services this plugin needs; without them it stays inactive. */
export const inject = ['tools', 'systemPrompt']

const SECTION_ORDER = 205

/**
 * Tool definition builder.
 *
 * `@deepseek-ai/dsh-tools` does not resolve from a bundled plugin, so its
 * `defineTool` degrades to identity and the author DSL (`type: 'json'`,
 * per-property `required: true`) leaks to the gateway, which only understands
 * standard JSON Schema — that produced a 400 on every request. `defineToolSafe`
 * compiles the DSL here instead, with no host import at all.
 */
const defineTool = defineToolSafe

/* -------------------------------------------------------------------------- */
/* helpers                                                                    */
/* -------------------------------------------------------------------------- */

const text = (value) => [{ type: 'text', text: String(value) }]

function formatError(error) {
  const lines = [`After Effects 调用失败：${error.message}`]
  if (error.code) lines.push(`code: ${error.code}`)
  if (error.detail) lines.push(`detail: ${error.detail}`)
  if (typeof error.line === 'number' && error.line > 0) lines.push(`extendscript line: ${error.line}`)
  return lines.join('\n')
}

/** Compact one-line summary of a build result. */
function summarizeScene(result) {
  const lines = [
    `合成 **${result.comp}** ${result.width}x${result.height} · ${result.duration}s @ ${result.frameRate}fps · ${result.layerCount} 层`,
  ]
  const failed = (result.layers ?? []).filter((l) => l.error)
  for (const layer of failed) lines.push(`  ✗ ${layer.spec ?? '?'} — ${layer.error}`)
  if (failed.length === 0) {
    const names = (result.layers ?? []).map((l) => l.name).filter(Boolean)
    if (names.length > 0) {
      lines.push(`  层：${names.slice(0, 12).join('、')}${names.length > 12 ? ` …共 ${names.length} 层` : ''}`)
    }
  }
  return lines.join('\n')
}

function summarizeRender(result) {
  if (result.still === true) {
    return `静帧已导出：${result.file.path}（${Math.round(result.file.size / 1024)} KB，t=${result.time}s）`
  }
  const head = `渲染完成：${result.comp} → ${result.format.toUpperCase()}`
  if (result.file) {
    return `${head}\n文件：${result.file.path}\n大小：${Math.round(result.file.size / 1024)} KB\n耗时：${(result.ms / 1000).toFixed(1)}s`
  }
  return `${head}\n帧序列：${result.dir}（${result.frames} 帧）\n耗时：${(result.ms / 1000).toFixed(1)}s`
}

const EMPTY_SCENE = {
  comp: '', id: 0, width: 0, height: 0, duration: 0, frameRate: 0, layerCount: 0, layers: [], saved: '',
}

/**
 * 建片前的统一门禁说明。
 *
 * 抽成一行调用，是因为 `ae_compose` 和 `ae_template` 最终都走
 * `bridge.runtime('buildScene', scene)` —— 那条路径默认会删掉同名合成。
 * 门禁只接在其中一个工具上，另一个就是现成的绕过通道。
 *
 * @returns {Promise<{ok:true, gate:string}|{ok:false, error:string}>}
 */
async function gateSceneBuild(bridge, serial, scene) {
  try {
    const guarded = await guardSceneBuild({
      bridge,
      serial,
      compName: typeof scene?.name === 'string' ? scene.name : '',
      resetProject: scene?.resetProject === true,
      replace: scene?.replace !== false,
    })
    if (!guarded.gated) return { ok: true, gate: '' }
    return { ok: true, gate: `${guarded.reason}：${guarded.checkpoint}` }
  } catch (error) {
    return { ok: false, error: error.message }
  }
}

/* -------------------------------------------------------------------------- */
/* plugin                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} [config]
 */
export function apply(ctx, config) {
  const settings = config ?? {}
  if (settings.enabled === false) return

  const bridge = new AeBridge({
    executable: settings.executable,
    workDir: settings.workDir,
    launchTimeoutMs: settings.launchTimeoutMs,
    jobTimeoutMs: settings.jobTimeoutMs,
    keepAliveMs: settings.keepAliveMs,
  })

  /** Serialise every AE call: After Effects is single-threaded. */
  let queue = Promise.resolve()
  const serial = (task) => {
    const run = queue.then(task, task)
    queue = run.then(() => undefined, () => undefined)
    return run
  }

  const disposers = []
  const register = (definition) => {
    if (typeof ctx.tools?.register !== 'function') return
    disposers.push(ctx.tools.register(defineTool(definition)))
  }

  // Register bundled SKILL.md into DSH skill catalog when optional `skills` service exists.
  const skillsSvc = typeof ctx.get === 'function' ? ctx.get('skills') : undefined
  if (skillsSvc && typeof skillsSvc.register === 'function' && existsSync(SKILL_PATH)) {
    try {
      const rawSkill = readFileSync(SKILL_PATH, 'utf8')
      const body = rawSkill.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
      const disposeSkill = skillsSvc.register({
        name: 'dsh-aftereffects',
        description: 'Drive After Effects 25-27 via 24 MCP-first tools with seamless CLI-Anything escalation (ParametricMesh 3D, Variable Fonts, TrackMatte, aerender MFR, FFmpeg/FFprobe, preview-bundle/v1).',
        whenToUse: 'Use whenever creating, editing, inspecting, previewing, or rendering Adobe After Effects compositions, templates, or batch motion pipelines.',
        source: 'bundled',
        content: body,
        path: SKILL_PATH,
        resourceBase: { kind: 'directory', path: HERE },
        invocation: { modelInvocable: true, userInvocable: true },
      })
      if (typeof disposeSkill === 'function') disposers.push(disposeSkill)
    } catch {
      /* optional skill registry unavailable in unit harness */
    }
  }

  /* ------------------------------------------------------------ ae_status */

  register({
    name: 'ae_status',
    description: [
      '检查 Adobe After Effects 是否可用，并列出它能做什么（含 3D 渲染器、工作色彩空间、输出模块模板与 CLI-Anything 状态）。',
      '返回：安装路径、是否已启动无界面实例、AE 版本、可用渲染器/输出模板、内置模板与主题列表。',
      '在调用 ae_compose / ae_template / ae_render 之前用它确认环境；也可用来在出错后诊断。',
      'action="start" 会主动启动无界面 After Effects（首次启动约 10-20 秒）。',
    ].join('\n'),
    timeoutMs: 180_000,
    isConcurrencySafe: (args) => !args?.action || args.action === 'status',
    presentCall: (args) => ({ card: 'generic', kind: 'read', title: `AE 环境检查 (${args?.action ?? 'status'})` }),
    parameters: {
      action: {
        type: 'string',
        description: 'status（默认，只读检查）/ start（启动 AE）/ stop（关闭 AE 实例）',
        enum: ['status', 'start', 'stop'],
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          installed: { type: 'boolean' },
          executable: { type: 'string' },
          aerender: { type: 'string' },
          running: { type: 'boolean' },
          state: { type: 'string' },
          version: { type: 'string' },
          locale: { type: 'string' },
          bitsPerChannel: { type: 'number' },
          workingSpace: { type: 'string' },
          renderers: {},
          workDir: { type: 'string' },
          templates: {},
          rsTemplates: {},
          builtinTemplates: {},
          themes: {},
          aspects: {},
          error: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.error) return text(`After Effects 状态检查失败：${value.error}`)
        const lines = [value.installed ? `✅ 已安装：${value.executable}` : '❌ 未找到 After Effects']
        if (value.aerender) lines.push(`aerender：${value.aerender}`)
        lines.push(value.running ? `▶ 无界面实例运行中（${value.state}）` : `⏹ 未运行（${value.state}）`)
        if (value.version) {
          lines.push(`AE ${value.version} · ${value.locale} · ${value.bitsPerChannel ?? 8}bpc${value.workingSpace ? ` · ${value.workingSpace}` : ''}`)
        }
        if (Array.isArray(value.renderers) && value.renderers.length > 0) {
          lines.push(`3D 渲染器：${value.renderers.join(' / ')}`)
        }
        lines.push(`工作目录：${value.workDir}`)
        if (Array.isArray(value.builtinTemplates) && value.builtinTemplates.length > 0) {
          lines.push('', '内置模板：')
          for (const t of value.builtinTemplates) lines.push(`  • ${t.name} — ${t.summary}`)
        }
        if (Array.isArray(value.themes)) lines.push('', `主题：${value.themes.join(' / ')}`)
        if (Array.isArray(value.aspects)) lines.push(`画幅：${value.aspects.join(' / ')}`)
        if (Array.isArray(value.templates) && value.templates.length > 0) {
          lines.push('', `AE 输出模板（${value.templates.length}）：${value.templates.slice(0, 8).join(' / ')}…`)
        }
        return text(lines.join('\n'))
      },
    },
    async execute(args, exec) {
      const action = (args?.action ?? 'status').trim().toLowerCase()
      const executable = locate(settings.executable)
      const base = {
        installed: executable !== null,
        executable: executable ?? '',
        aerender: locateAerender(settings.executable) ?? '',
        workDir: bridge.root,
        builtinTemplates: templateCatalog(),
        themes: THEME_NAMES,
        aspects: ASPECT_NAMES,
        bitsPerChannel: 8,
        workingSpace: '',
        renderers: [],
        rsTemplates: [],
      }

      if (action === 'stop') {
        await bridge.stop()
        return { ...base, running: false, state: '已停止', templates: [] }
      }

      if (executable === null) {
        return { ...base, running: false, state: '未安装', error: '', templates: [] }
      }

      if (action === 'start') {
        try {
          await bridge.ensure()
        } catch (error) {
          return { ...base, running: false, state: '启动失败', error: formatError(error), templates: [] }
        }
      }

      if (!bridge.isAlive()) {
        return { ...base, running: false, state: '未运行', templates: [] }
      }

      try {
        const env = await serial(() => bridge.runtime('environment', {}, exec?.signal ? { signal: exec.signal } : undefined))
        return {
          ...base,
          running: true,
          state: '运行中',
          version: String(env.version ?? ''),
          locale: String(env.locale ?? ''),
          bitsPerChannel: Number(env.bitsPerChannel ?? 8),
          workingSpace: String(env.workingSpace ?? ''),
          renderers: Array.isArray(env.renderers) ? env.renderers : [],
          rsTemplates: Array.isArray(env.rsTemplates) ? env.rsTemplates : [],
          templates: Array.isArray(env.templates) ? env.templates : [],
        }
      } catch (error) {
        return { ...base, running: false, state: '无响应', error: formatError(error), templates: [] }
      }
    },
  })

  /* ----------------------------------------------------------- ae_compose */

  register({
    name: 'ae_compose',
    description: [
      '在 After Effects 里按声明式场景文档创建一个完整合成（composition），支持 AE 25–27 全能力：',
      'scene 是一份 JSON：{ name, width, height, fps, duration, background, renderer("classic"|"advanced3d"|"calder"|"ernst"), motionBlur, shutterAngle, guides, bitsPerChannel, workingSpace, camera, layers: [...] }。',
      '层类型：text（支持 boxText [w,h]、characterRanges、paragraphRanges、variableAxes 可变字体轴、charReveal、typewriter）、shape（rect/ellipse/polystar/path、gradientFill/Stroke、dashPattern、repeater、trim start/end/offset、roundCorners、wigglePaths）、solid、null、adjustment、footage（图片/视频/音频/序列/SVG/.glb/.obj）、precomp、mesh（ParametricMesh 3D: CUBE/SPHERE/PLANE/TORUS/CONE/CYLINDER + bevel + PBR material）、light（PARALLEL/SPOT/POINT/AMBIENT/ENVIRONMENT IBL）、camera。',
      '通用层特性：threeD、xRotation/yRotation/zRotation/orientation、parent、trackMatte（alpha/luma/inverted）、masks（贝塞尔遮罩/羽化/扩展）、layerStyles、guideLayer、timeRemap、55+ effects（如 glow/lumetri/ocio/fractalnoise/turbulentdisplace/keylight/setmatte 等）及 animate。',
      '默认会**替换同名合成**（并经过四闸门备份校验）；要保留旧合成可换 name 或设 scene.replace: false。',
    ].join('\n'),
    timeoutMs: 600_000,
    presentCall: (args) => ({
      card: 'generic',
      kind: 'edit',
      title: `合成构建：${args?.scene?.name || 'Comp'} (${Array.isArray(args?.scene?.layers) ? args.scene.layers.length : 0} 层)`,
      ...(args?.save ? { locations: [{ path: String(args.save) }] } : {}),
    }),
    parameters: {
      scene: {
        type: 'json',
        required: true,
        description: '场景文档。至少给 layers；name/width/height/fps/duration 有默认值（Comp / 1920 / 1080 / 30 / 8）。',
      },
      save: {
        type: 'string',
        description: '可选。合成建好后把项目另存到这个 .aep 绝对路径。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          comp: { type: 'string' },
          id: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          duration: { type: 'number' },
          frameRate: { type: 'number' },
          layerCount: { type: 'number' },
          layers: {},
          saved: { type: 'string' },
          gate: { type: 'string' },
          error: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.error) return text(value.error)
        const lines = [summarizeScene(value)]
        if (value.saved) lines.push(`项目已保存：${value.saved}`)
        if (value.gate) lines.push(value.gate)
        return text(lines.join('\n'))
      },
    },
    async execute(args) {
      const scene = args?.scene
      if (scene === null || typeof scene !== 'object' || Array.isArray(scene)) {
        return { ...EMPTY_SCENE, error: 'scene 必须是对象' }
      }

      // ── 程序级门禁 ────────────────────────────────────────────────
      // 两条真实破坏性路径都在这里拦，而不是靠模型自觉：
      //   1. resetProject 清空整个工程
      //   2. 同名合成替换（buildScene 默认行为，会删掉旧合成）
      // 两者都要求**当前状态**的已验证备份，旧的备份不算。
      const gated = await gateSceneBuild(bridge, serial, scene)
      if (!gated.ok) return { ...EMPTY_SCENE, error: gated.error }
      const gateNote = gated.gate

      try {
        const built = await serial(() => bridge.runtime('buildScene', scene))
        let saved = ''
        if (typeof args.save === 'string' && args.save.trim() !== '') {
          const info = await serial(() => bridge.runtime('saveProject', { path: args.save.trim() }))
          saved = info.path
        }
        return {
          comp: String(built.comp ?? ''),
          id: Number(built.id ?? 0),
          width: Number(built.width ?? 0),
          height: Number(built.height ?? 0),
          duration: Number(built.duration ?? 0),
          frameRate: Number(built.frameRate ?? 0),
          layerCount: Number(built.layerCount ?? 0),
          layers: built.layers ?? [],
          saved,
          gate: gateNote,
          error: '',
        }
      } catch (error) {
        return { ...EMPTY_SCENE, error: formatError(error) }
      }
    },
  })

  /* ---------------------------------------------------------- ae_template */

  register({
    name: 'ae_template',
    description: [
      '用内置动效模板一键生成合成，不用手写场景文档。',
      `可用模板：${TEMPLATE_NAMES.join('、')}。`,
      '参数按模板不同：title 用 headline/subhead；lower-third 用 name/role；cta 用 label；logo-reveal 用 brand/tagline；countdown 用 from/step；stat 用 value/label；quote 用 quote/author；kinetic 用 words；end-card 用 headline/handle；particles/gradient 是背景板。',
      '通用参数：theme（midnight/sunset/mint/paper/mono）、aspect（16:9/9:16/1:1/4:5/4:3/21:9）、duration、fps、colors（覆盖主题色，如 { accent: "#ff0055" }）、compName。',
      '传 template="list" 只列模板不建合成。',
      '想改细节就改用 ae_compose 直接写场景文档——模板只是它的预设。',
    ].join('\n'),
    timeoutMs: 600_000,
    parameters: {
      template: {
        type: 'string',
        required: true,
        description: `模板名，或 "list"。可选：${TEMPLATE_NAMES.join(', ')}`,
      },
      options: {
        type: 'json',
        description: '模板参数对象，见工具说明。省略则全部用默认值。',
      },
      save: {
        type: 'string',
        description: '可选。建好后把项目另存到这个 .aep 绝对路径。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          template: { type: 'string' },
          catalog: {},
          comp: { type: 'string' },
          id: { type: 'number' },
          width: { type: 'number' },
          height: { type: 'number' },
          duration: { type: 'number' },
          frameRate: { type: 'number' },
          layerCount: { type: 'number' },
          layers: {},
          saved: { type: 'string' },
          gate: { type: 'string' },
          error: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.error) return text(value.error)
        if (Array.isArray(value.catalog) && value.catalog.length > 0) {
          const lines = [`内置模板 ${value.catalog.length} 个：`, '']
          for (const item of value.catalog) {
            lines.push(`**${item.name}** — ${item.summary}`)
            lines.push(`  参数：${item.params.join('、')}`)
          }
          return text(lines.join('\n'))
        }
        const lines = [summarizeScene(value)]
        if (value.saved) lines.push(`项目已保存：${value.saved}`)
        if (value.gate) lines.push(value.gate)
        return text(lines.join('\n'))
      },
    },
    async execute(args) {
      const templateName = String(args?.template ?? '').trim()
      if (templateName === 'list') {
        return { template: 'list', catalog: templateCatalog(), ...EMPTY_SCENE, gate: '', error: '' }
      }
      let scene
      try {
        scene = buildTemplate(templateName, args?.options ?? {})
      } catch (error) {
        return { template: templateName, catalog: [], ...EMPTY_SCENE, gate: '', error: formatError(error) }
      }

      // 与 ae_compose 同一条路径：模板建片同样会删掉同名合成，不能成为绕过门禁的通道。
      const gated = await gateSceneBuild(bridge, serial, scene)
      if (!gated.ok) {
        return { template: templateName, catalog: [], ...EMPTY_SCENE, gate: '', error: gated.error }
      }

      try {
        const built = await serial(() => bridge.runtime('buildScene', scene))
        let saved = ''
        if (typeof args.save === 'string' && args.save.trim() !== '') {
          const info = await serial(() => bridge.runtime('saveProject', { path: args.save.trim() }))
          saved = info.path
        }
        return {
          template: templateName,
          catalog: [],
          comp: String(built.comp ?? ''),
          id: Number(built.id ?? 0),
          width: Number(built.width ?? 0),
          height: Number(built.height ?? 0),
          duration: Number(built.duration ?? 0),
          frameRate: Number(built.frameRate ?? 0),
          layerCount: Number(built.layerCount ?? 0),
          layers: built.layers ?? [],
          saved,
          gate: gated.gate,
          error: '',
        }
      } catch (error) {
        return { template: templateName, catalog: [], ...EMPTY_SCENE, gate: '', error: formatError(error) }
      }
    },
  })

  /* ------------------------------------------------------------ ae_render */

  register({
    name: 'ae_render',
    description: [
      '把 After Effects 里的合成渲染成视频或图片。',
      'format=mp4 出 H.264 视频；png 出 PNG 序列；mov 出 QuickTime；还有 avi/tif/psd。',
      '给 stillAt 时只导出一张静帧 PNG，不走渲染队列——用来快速预览某一帧。',
      'comp 省略则用项目里最新的合成。渲染是同步等待的，大合成请留足时间。',
    ].join('\n'),
    timeoutMs: 1_800_000,
    parameters: {
      comp: {
        type: 'string',
        description: '合成名或合成 id。省略则用最新的合成。',
      },
      output: {
        type: 'string',
        required: true,
        description: '输出文件的绝对路径。png 序列给目录下的文件名（不带帧号），实际会生成 <name>_00000.png 之类。',
      },
      format: {
        type: 'string',
        description: '输出格式。默认 mp4。',
        enum: ['mp4', 'png', 'mov', 'avi', 'tif', 'psd'],
      },
      stillAt: {
        type: 'number',
        description: '可选。给一个时间（秒），只导出这一帧 PNG，不渲染整条。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          comp: { type: 'string' },
          format: { type: 'string' },
          template: { type: 'string' },
          status: { type: 'number' },
          done: { type: 'boolean' },
          ms: { type: 'number' },
          still: { type: 'boolean' },
          time: { type: 'number' },
          dir: { type: 'string' },
          frames: { type: 'number' },
          first: { type: 'string' },
          file: {},
          verification: {},
          cliEscalation: {},
          error: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.error) return text(value.error)
        const lines = [summarizeRender({
          comp: value.comp,
          format: value.format,
          still: value.still === true,
          time: value.time ?? 0,
          ms: value.ms ?? 0,
          file: value.file,
          dir: value.dir,
          frames: value.frames ?? 0,
        })]
        if (value.template) lines.push(`输出模板：${value.template}`)
        if (value.frames > 0 && value.first) lines.push(`首帧：${value.first}`)
        if (value.verification?.streams?.length > 0) {
          const v = value.verification.streams[0]
          lines.push(`媒体校验 (${value.verification.method})：${v.codec ?? ''} ${v.width ?? ''}x${v.height ?? ''} ${value.verification.duration ?? 0}s`)
        }
        if (value.cliEscalation?.hint) lines.push(`CLI 接力提示：${value.cliEscalation.hint}`)
        return text(lines.join('\n'))
      },
    },
    async execute(args, exec) {
      const output = String(args?.output ?? '').trim()
      if (output === '') {
        return {
          comp: '', format: '', template: '', status: 0, done: false, ms: 0,
          still: false, time: 0, dir: '', frames: 0, first: '', file: null,
          verification: null, cliEscalation: null, error: 'output 必填',
        }
      }
      try {
        const result = await serial(() => bridge.runtime('render', {
          comp: args?.comp,
          output,
          format: args?.format ?? 'mp4',
          stillAt: args?.stillAt,
          timeout: 1_500_000,
        }, { timeoutMs: 1_700_000, signal: exec?.signal }))
        const targetPath = result.file?.path || result.first || ''
        const verification = targetPath ? await probeMedia(targetPath, settings, exec?.signal) : null
        const cliEscalation = String(args?.format ?? 'mp4').toLowerCase() === 'mp4'
          ? {
            hint: '若需指定 H.264/H.265 CRF 画质、双 Pass GIF 调色板或附加音轨压制，建议先出 mov/png 再切 ae_toolchain(action="ffmpeg_export")',
          }
          : null
        return {
          comp: String(result.comp ?? ''),
          format: String(result.format ?? ''),
          template: String(result.template ?? ''),
          status: Number(result.status ?? 0),
          done: result.done === true,
          ms: Number(result.ms ?? 0),
          still: result.still === true,
          time: Number(result.time ?? 0),
          dir: String(result.dir ?? ''),
          frames: Number(result.frames ?? 0),
          first: String(result.first ?? ''),
          file: result.file ?? null,
          verification,
          cliEscalation,
          error: '',
        }
      } catch (error) {
        return {
          comp: '', format: '', template: '', status: 0, done: false, ms: 0,
          still: false, time: 0, dir: '', frames: 0, first: '', file: null,
          verification: null,
          cliEscalation: { hint: 'AE 内置渲染失败时，可先 ae_project(save) 后切 ae_render_queue(start_aerender) + ae_toolchain(ffmpeg_export) 完成 CLI 出片' },
          error: formatError(error),
        }
      }
    },
  })

  /* ----------------------------------------------------- ae_run_script */

  register({
    name: 'ae_run_script',
    description: [
      '在 After Effects 里执行任意 ExtendScript，是其余工具的逃生舱。',
      '**发送前会做 ES3 语法预检**：检测到 const / let / 箭头函数 / 模板字符串 / class / for-of / async 等 ES2015+ 语法时，直接在 DSH 侧拦截并指出行号列号——AE 不会执行任何代码，也不会有弹窗。',
      '**写操作会先做工程备份**：脚本里出现 setValue / remove / addProperty / expression= / 各种属性赋值等写模式时，执行前会创建并校验 Checkpoint；无法备份时直接拒绝执行，不会裸跑。',
      '**纯读取脚本不会被打断**：没有写模式时按只读放行（也可以显式传 readOnly: true），未保存的工程里读版本号、列图层都能正常执行。',
      '执行时自动包在 undo 组里，出错返回精确的 e.message、e.line 与出错那一行源码。',
      'payload 会成为脚本里的 payload 变量，用来传参数。返回值必须是可 JSON 序列化的值。',
    ].join('\n'),
    timeoutMs: 600_000,
    parameters: {
      code: { type: 'string', required: true, description: '要执行的 ExtendScript 源码（纯 ES3）。' },
      payload: { type: 'json', description: '传给脚本的 payload 变量。' },
      label: { type: 'string', description: 'undo 组标签，默认 DSH_AE。' },
      readOnly: {
        type: 'boolean',
        description: '声明这段脚本只读。只有确实不修改工程时才设 true；含写模式的脚本即使声明只读也会被备份保护。',
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ok: { type: 'boolean' },
          value: {},
          error: { type: 'string' },
          line: { type: 'number' },
          context: { type: 'string' },
          violations: {},
          gate: { type: 'string' },
        },
      },
      render: (_args, value) => {
        if (value.ok) {
          const pretty = value.value === null || value.value === undefined
            ? '(无返回值)'
            : JSON.stringify(value.value, null, 2)
          const gated = value.gate ? `\n（执行前已备份：${value.gate}）` : ''
          return text(`执行成功：\n${pretty}${gated}`)
        }
        const lines = [value.error]
        if (typeof value.line === 'number' && value.line > 0) lines.push(`AE 报错行：${value.line}`)
        if (value.context) lines.push(`出错代码：${value.context}`)
        return text(lines.join('\n'))
      },
    },
    async execute(args) {
      const code = String(args?.code ?? '')
      if (code.trim() === '') {
        return { ok: false, value: null, error: 'code 不能为空', line: -1, context: '', violations: [], gate: '' }
      }
      // Pre-flight: stop ES2015+ before After Effects ever parses it.
      try {
        assertEs3(code, 'ae_run_script code')
      } catch (error) {
        return {
          ok: false, value: null, error: error.message, line: -1, context: '',
          violations: error.violations ?? [], gate: '',
        }
      }

      // ── 程序级门禁 ────────────────────────────────────────────────
      // 这是唯一能执行任意 ExtendScript 的入口，不能成为绕过保护的通道。
      // 规则分两种，混在一起会让保护变成噪音：
      //   - 检测到写模式 → 必须先备份；备份不成则拒绝执行。
      //   - 没检测到写模式 → 它毁不掉任何东西，放行（并说明按只读处理）。
      let gateNote = ''
      try {
        const guarded = await guardScript({
          code,
          readOnly: args?.readOnly === true,
          bridge,
          serial,
        })
        if (guarded.blocked) {
          return {
            ok: false, value: null,
            error: `这段脚本含写操作，但无法建立可信备份，已拒绝执行。\n${guarded.reason}`,
            line: -1, context: '', violations: [], gate: '',
          }
        }
        if (guarded.gated && guarded.checkpoint) gateNote = guarded.checkpoint
      } catch (error) {
        return {
          ok: false, value: null,
          error: `安全检查未通过，脚本未执行：${error.message}`,
          line: -1, context: '', violations: [], gate: '',
        }
      }

      try {
        const value = await serial(() => bridge.runtime('pro:runGuarded', {
          code,
          payload: args?.payload,
          label: args?.label,
        }))
        return { ok: true, value: value ?? null, error: '', line: -1, context: '', violations: [], gate: gateNote }
      } catch (error) {
        return {
          ok: false, value: null, error: formatError(error),
          line: typeof error.line === 'number' ? error.line : -1,
          context: typeof error.context === 'string' ? error.context : '',
          violations: [], gate: gateNote,
        }
      }
    },
  })

  /* -------------------------------------------------------- pro & domain tools */

  registerProTools({
    ctx,
    settings,
    serial,
    bridge,
    register,
    defineTool,
  })

  registerDomainTools({
    settings,
    serial,
    bridge,
    register,
    defineTool,
  })

  registerPreviewBundleTool({
    ctx,
    settings,
    serial,
    bridge,
    register,
    defineTool,
  })

  registerToolchainTool({
    settings,
    serial,
    bridge,
    register,
    defineTool,
  })

  /* ----------------------------------------------------------- prompt note */

  if (typeof ctx.systemPrompt?.section === 'function') {
    disposers.push(ctx.systemPrompt.section({
      name: 'dsh-aftereffects',
      order: SECTION_ORDER,
      interpolate: false,
      text: [
        '本机已装 **dsh-aftereffects v4.0.2**（24 个工具 + CLI-Anything 双擎路由）：用 `ae_*` 驱动 Adobe After Effects 25–27 全量能力。',
        '',
        '### 三层路由策略（优先 MCP/结构化工具，遇天花板直切 CLI）',
        '1. **Fast Path（优先使用 23 个结构化工具）**：',
        '   - 环境与项目：`ae_status`、`ae_project`（导入视频/SVG/.glb/.obj、重链、8/16/32bpc 工作色彩空间）、`ae_fonts`（搜索 `app.fonts.allFonts` & Variable Font 轴）',
        '   - 造场景与精调：`ae_template` / `ae_compose`（3D ParametricMesh、Environment IBL 光照、BoxText/CharacterRange/VariableAxes、Masks/TrackMatte、55+ Effects、Guides）、`ae_comp_ops`、`ae_layer_ops`、`ae_layers`、`ae_query`、`ae_set`、`ae_animate`',
        '   - 第三方插件穿透：`ae_scan_effects` → `ae_inspect_plugin_params`',
        '   - 交付与保护：`ae_auto_fit_text`、`ae_essential_graphics`（支持 Protected Regions 与 Master Properties）、`ae_audio_markers`、`ae_checkpoint`、`ae_render_queue`（含 `aerender -mp` 多帧渲染）',
        '2. **DOM 逃生舱**：需要极冷门原生 ExtendScript 属性或自定义循环时，用 `ae_run_script`（发送前强校验 ES3 + 写门禁）。',
        '3. **CLI-Anything 破局切档（遇到原生/MCP 边界立即切换）**：',
        '   - 用 **`ae_toolchain`** 或终端 CLI **`dsh-ae` / `cli-anything-aftereffects`**：',
        '     • 现代化 MP4(H.264/H.265)/WebM/调色板 GIF 压制 + `ffprobe` 流媒体实证：`ae_toolchain(action="ffmpeg_export" | "probe_media")`；',
        '     • JSON/CSV 数据驱动百条模板批量出片：`ae_toolchain(action="batch_render")`；',
        '     • 需要外部 3D(.glb)/SVG/修图/降噪工具前置生成资产：`ae_toolchain(action="discover")` 后用 `cli_anything_exec` 调用已装 `cli-anything-*` / `cli-hub` / Blender / Inkscape / SoX；',
        '     • 无头崩溃预设替代与像素级回归对比：`ae_preview_bundle`（`preview-bundle/v1` + `save_recipe`/`apply_recipe` + `diff`）。',
        '',
        '### 硬约束',
        '1. **ES3 only**：传给 `ae_run_script` 或表达式的代码禁 const / let / 箭头 / 模板字符串 / class / for-of。',
        '2. **`CUSTOM_VALUE` 禁写**：第三方插件黑盒参数 `ae_set` 会明确拒绝，改用周围可读参数。',
        '3. **视觉看图规则**：`ae_capture_preview` 若返回 `imageInContext: true`（原生 `ImageBlock`）则图像已入上下文；若 `imageInContext: false` 须再调 `read_image` 才算完成视觉自检。',
        '4. **无头 `-noui` 禁用区**：`applyPreset()`（`.ffx`）与 `exportAsMotionGraphicsTemplate()`（`.mogrt`）在无界面 AE 27 下必崩溃并由 `capabilities()` 拦截；预设请改用 `ae_preview_bundle(save_recipe/apply_recipe)`，导出 `.mogrt` 请在绑好控制器后于交互式 AE 界面导出。',
      ].join('\n'),
    }))
  }

  /* ------------------------------------------------------------- lifecycle */

  let cleanedUp = false
  const cleanup = () => {
    if (cleanedUp) return
    cleanedUp = true
    for (const dispose of disposers.splice(0)) {
      try {
        dispose()
      } catch {
        /* already gone */
      }
    }
    void bridge.stop().catch(() => {})
  }

  // Cordis 4.x runs cleanup from ctx.effect(); keep ctx.on('dispose') for minimal mocks.
  if (typeof ctx.effect === 'function') {
    ctx.effect(() => cleanup)
  } else {
    ctx.on?.('dispose', cleanup)
  }
}
