/**
 * dsh-aftereffects — CLI-Anything Escalation & Cross-CLI Toolchain Orchestrator
 *
 * Implements the "MCP/Tool-First -> Seamless CLI Escalation" third tier:
 *   1. Discover all installed multimedia & CLI-Anything tools (`aerender`,
 *      `ffmpeg`, `ffprobe`, `magick`, `blender`, `inkscape`, `sox`, `cli-hub`,
 *      `cli-anything-*`, and `dsh-ae` / `cli-anything-aftereffects`).
 *   2. Probe media streams via `ffprobe` (or zero-dep PNG/WAV header fallback).
 *   3. Transcode AE lossless/PNG masters into modern H.264/H.265 MP4, ProRes,
 *      WebM, or high-quality palettegen GIF via `ffmpeg` + auto-verify.
 *   4. Drive CSV/JSON data-driven `batch_render` template expansion & output.
 *   5. Safely invoke allowlisted `cli-anything-*` / creative CLIs via direct
 *      argument-array `execFile` (no arbitrary shell injection) to build external
 *      3D `.glb`, `.svg`, or audio assets before importing back into AE.
 *
 * @module dsh-aftereffects/toolchain
 */

import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { locateAerender, PACKAGE_ROOT } from './bridge.js'
import { decodePng } from './contact-sheet.js'
import { analyzeWav } from './wav.js'
import { buildTemplate } from './templates.js'
import { writePreviewBundle } from './preview-bundle.js'

const execFileAsync = promisify(execFile)
const text = (value) => [{ type: 'text', text: String(value) }]

const KNOWN_CLI_TOOLS = [
  'ffmpeg',
  'ffprobe',
  'magick',
  'blender',
  'inkscape',
  'sox',
  'python',
  'cli-hub',
]

const ALLOWED_DIRECT_TOOLS = new Set([
  'ffmpeg',
  'ffprobe',
  'aerender',
  'magick',
  'blender',
  'inkscape',
  'sox',
  'cli-hub',
  'dsh-ae',
  'dsh-aftereffects',
  'cli-anything-aftereffects',
])

function isAllowedToolName(name) {
  const lower = String(name ?? '').toLowerCase()
  return ALLOWED_DIRECT_TOOLS.has(lower) || /^cli-anything-[a-z0-9-]+$/i.test(lower)
}

function searchDirectories() {
  const dirs = []
  const pathEnv = process.env.PATH || process.env.Path || ''
  for (const part of pathEnv.split(process.platform === 'win32' ? ';' : ':')) {
    if (part && part.trim()) dirs.push(part.trim())
  }
  if (process.platform === 'win32') {
    dirs.push('C:\\CommandLine')
    const home = homedir()
    const pyRoots = [
      join(home, 'AppData', 'Roaming', 'Python'),
      join(home, 'AppData', 'Local', 'Programs', 'Python'),
      'C:\\Program Files\\Blender Foundation',
      'C:\\Program Files\\Inkscape\\bin',
      'C:\\Program Files\\ImageMagick-7.1.1-Q16-HDRI',
    ]
    for (const root of pyRoots) {
      if (!existsSync(root)) continue
      dirs.push(root)
      try {
        for (const sub of readdirSync(root, { withFileTypes: true })) {
          if (sub.isDirectory()) {
            dirs.push(join(root, sub.name))
            const scripts = join(root, sub.name, 'Scripts')
            if (existsSync(scripts)) dirs.push(scripts)
          }
        }
      } catch {}
    }
  } else {
    dirs.push('/usr/local/bin', '/opt/homebrew/bin', join(homedir(), '.local', 'bin'))
  }
  return [...new Set(dirs)]
}

function resolveBinaryInDirs(name, dirs) {
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : ['']
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = join(dir, `${name}${ext}`)
      try {
        if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
      } catch {}
    }
  }
  return null
}

/**
 * Zero-side-effect scan of installed creative / media / CLI-Anything executables.
 */
export function discoverToolchain(settings = {}) {
  const dirs = searchDirectories()
  const tools = {}

  const aerender = locateAerender(settings?.executable)
  if (aerender) tools.aerender = aerender

  const selfBin = join(PACKAGE_ROOT, 'bin', 'dsh-ae.mjs')
  if (existsSync(selfBin)) {
    tools['dsh-ae'] = selfBin
    tools['cli-anything-aftereffects'] = selfBin
  }

  for (const name of KNOWN_CLI_TOOLS) {
    if (name === 'ffmpeg' && settings?.ffmpegPath && existsSync(settings.ffmpegPath)) {
      tools.ffmpeg = settings.ffmpegPath
      continue
    }
    if (name === 'ffprobe' && settings?.ffprobePath && existsSync(settings.ffprobePath)) {
      tools.ffprobe = settings.ffprobePath
      continue
    }
    const found = resolveBinaryInDirs(name, dirs)
    if (found) tools[name] = found
  }

  // Fallback: locate ffprobe next to explicit/detected ffmpeg
  if (!tools.ffprobe && tools.ffmpeg) {
    const sibling = join(dirname(tools.ffmpeg), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe')
    if (existsSync(sibling)) tools.ffprobe = sibling
  }

  // Dynamically scan installed `cli-anything-*` packages on PATH & Scripts dirs
  const cliAnythingPackages = []
  for (const dir of dirs) {
    let entries = []
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { continue }
    for (const entry of entries) {
      if (!entry.isFile()) continue
      if (!/^cli-anything-[a-z0-9-]+(\.(exe|cmd|bat))?$/i.test(entry.name)) continue
      const base = entry.name.replace(/\.(exe|cmd|bat)$/i, '').toLowerCase()
      const full = join(dir, entry.name)
      if (!tools[base]) {
        tools[base] = full
        cliAnythingPackages.push({ name: base, path: full })
      }
    }
  }

  return {
    platform: process.platform,
    tools,
    cliAnythingCount: cliAnythingPackages.length,
    cliAnythingPackages,
    mcpToCliEscalationMatrix: [
      {
        limitation: 'AE 27 Render Queue lacks direct modern H.264/H.265 MP4, WebM, or palettegen GIF output',
        escalateTo: 'ae_toolchain(action="ffmpeg_export") / dsh-ae pipeline',
        available: Boolean(tools.ffmpeg),
      },
      {
        limitation: 'Verify codec/fps/pixel-format/duration/audio streams instead of trusting AE exit code',
        escalateTo: 'ae_toolchain(action="probe_media")',
        available: Boolean(tools.ffprobe),
      },
      {
        limitation: 'Generate 3D .glb / vector .svg / clean WAV audio outside AE before importing',
        escalateTo: 'ae_toolchain(action="cli_anything_exec")',
        available: cliAnythingPackages.length > 0 || Boolean(tools.blender || tools.inkscape || tools.magick || tools.sox),
      },
      {
        limitation: 'Batch render 10..500 data-driven comp variants without burning LLM turns',
        escalateTo: 'ae_toolchain(action="batch_render") / cli-anything-aftereffects batch',
        available: true,
      },
      {
        limitation: '-noui native applyPreset() crash risk',
        escalateTo: 'ae_preview_bundle(action="save_recipe" | "apply_recipe")',
        available: true,
      },
    ],
  }
}

/**
 * Execute an allowlisted binary cleanly via `execFile` (no arbitrary shell).
 */
export async function execAllowlistedBinary(binPath, args = [], { cwd, timeoutMs = 180_000, signal } = {}) {
  const safeArgs = Array.isArray(args) ? args.map((a) => String(a)) : []
  const ext = extname(binPath).toLowerCase()
  const useNode = ext === '.mjs' || ext === '.js'
  const cmd = useNode ? process.execPath : binPath
  const finalArgs = useNode ? [binPath, ...safeArgs] : safeArgs

  const startedAt = Date.now()
  const { stdout, stderr } = await execFileAsync(cmd, finalArgs, {
    cwd: cwd || process.cwd(),
    timeout: timeoutMs,
    signal,
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
  })
  return {
    ok: true,
    executable: binPath,
    args: safeArgs,
    ms: Date.now() - startedAt,
    stdout: String(stdout ?? ''),
    stderr: String(stderr ?? ''),
  }
}

/**
 * Inspect media streams via `ffprobe`, falling back to zero-dep PNG/WAV readers.
 */
export async function probeMedia(filePath, settings = {}, signal = undefined) {
  const abs = resolve(String(filePath ?? ''))
  if (!existsSync(abs)) {
    return { exists: false, path: abs, method: 'none', error: `file not found: ${abs}` }
  }
  const bytes = statSync(abs).size
  const chain = discoverToolchain(settings)
  if (chain.tools.ffprobe) {
    try {
      const res = await execAllowlistedBinary(
        chain.tools.ffprobe,
        ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', abs],
        { timeoutMs: 30_000, signal },
      )
      const parsed = JSON.parse(res.stdout || '{}')
      const streams = (parsed.streams ?? []).map((s) => ({
        index: s.index,
        type: s.codec_type,
        codec: s.codec_name,
        width: s.width ?? undefined,
        height: s.height ?? undefined,
        pixFmt: s.pix_fmt ?? undefined,
        fps: s.avg_frame_rate || s.r_frame_rate || undefined,
        sampleRate: s.sample_rate ? Number(s.sample_rate) : undefined,
        channels: s.channels ?? undefined,
        duration: s.duration ? Number(s.duration) : undefined,
      }))
      return {
        exists: true,
        path: abs,
        bytes,
        method: 'ffprobe',
        format: parsed.format?.format_name ?? '',
        duration: parsed.format?.duration ? Number(parsed.format.duration) : 0,
        bitRate: parsed.format?.bit_rate ? Number(parsed.format.bit_rate) : 0,
        streams,
      }
    } catch (error) {
      return { exists: true, path: abs, bytes, method: 'ffprobe', error: error.message, streams: [] }
    }
  }

  // Zero-dependency fallback for PNG & WAV when ffprobe is not installed.
  const ext = extname(abs).toLowerCase()
  const buf = readFileSync(abs)
  if (ext === '.png') {
    const img = decodePng(buf)
    return {
      exists: true, path: abs, bytes, method: 'node-png',
      format: 'png', duration: 0,
      streams: [{ index: 0, type: 'video', codec: 'png', width: img.width, height: img.height }],
    }
  }
  if (ext === '.wav') {
    const wav = analyzeWav(buf)
    return {
      exists: true, path: abs, bytes, method: 'node-wav',
      format: 'wav', duration: wav.duration,
      streams: [{ index: 0, type: 'audio', codec: 'pcm', sampleRate: wav.sampleRate, channels: wav.channels, duration: wav.duration }],
    }
  }
  return {
    exists: true, path: abs, bytes, method: 'stat-only',
    format: ext.replace(/^\./, ''), duration: 0, streams: [],
    note: 'Install ffprobe for deep container/codec stream introspection.',
  }
}

/**
 * Transcode AE renders / PNG sequences into modern MP4 (H.264/H.265), ProRes,
 * WebM, or palettegen GIF using `ffmpeg`, then verify via `probeMedia`.
 */
export async function transcodeWithFfmpeg({
  input,
  output,
  preset = 'mp4_h264',
  fps,
  scale,
  crf,
  loop = 0,
  audioInput,
  extraArgs = [],
  timeoutMs = 600_000,
  signal,
  settings = {},
}) {
  const chain = discoverToolchain(settings)
  if (!chain.tools.ffmpeg) {
    const err = new Error('ffmpeg was not found; set ffmpegPath in config or install ffmpeg on PATH.')
    err.code = 'FFMPEG_NOT_FOUND'
    throw err
  }
  const inPath = String(input ?? '').trim()
  const outPath = resolve(String(output ?? '').trim())
  if (!inPath || !output) throw new Error('transcodeWithFfmpeg requires input and output')
  mkdirSync(dirname(outPath), { recursive: true })

  const args = ['-y']
  if (fps && /%\d*d/i.test(inPath)) {
    args.push('-framerate', String(fps))
  }
  args.push('-i', inPath)
  if (audioInput) args.push('-i', resolve(String(audioInput)))

  const p = String(preset).toLowerCase()
  const vfParts = []
  if (scale) vfParts.push(`scale=${scale}`)

  if (p === 'mp4_h265' || p === 'hevc') {
    if (vfParts.length > 0) args.push('-vf', vfParts.join(','))
    args.push('-c:v', 'libx265', '-crf', String(crf ?? 20), '-pix_fmt', 'yuv420p', '-tag:v', 'hvc1')
  } else if (p === 'prores') {
    if (vfParts.length > 0) args.push('-vf', vfParts.join(','))
    args.push('-c:v', 'prores_ks', '-profile:v', '3', '-pix_fmt', 'yuva444p10le')
  } else if (p === 'webm' || p === 'webm_vp9') {
    if (vfParts.length > 0) args.push('-vf', vfParts.join(','))
    args.push('-c:v', 'libvpx-vp9', '-crf', String(crf ?? 28), '-b:v', '0', '-pix_fmt', 'yuv420p')
  } else if (p === 'gif') {
    const gifFps = fps ? `fps=${fps},` : 'fps=15,'
    const sc = scale ? `scale=${scale}:flags=lanczos,` : ''
    args.push('-filter_complex', `${gifFps}${sc}split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`, '-loop', String(loop))
  } else {
    // mp4_h264 default
    if (vfParts.length > 0) args.push('-vf', vfParts.join(','))
    args.push('-c:v', 'libx264', '-crf', String(crf ?? 18), '-pix_fmt', 'yuv420p', '-movflags', '+faststart')
  }

  if (audioInput) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest')
  if (Array.isArray(extraArgs)) {
    for (const a of extraArgs) args.push(String(a))
  }
  args.push(outPath)

  const execRes = await execAllowlistedBinary(chain.tools.ffmpeg, args, { timeoutMs, signal })
  const verification = await probeMedia(outPath, settings, signal)

  return {
    ok: verification.exists && verification.bytes > 0,
    preset: p,
    input: inPath,
    output: outPath,
    ms: execRes.ms,
    verification,
  }
}

/** Minimal RFC-4180 CSV parser (zero external deps). */
export function parseCsvRows(csvText) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  const src = String(csvText ?? '').replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field.trim())
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(field.trim())
      if (row.some((c) => c !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  row.push(field.trim())
  if (row.some((c) => c !== '')) rows.push(row)
  if (rows.length < 2) return []
  const headers = rows[0]
  return rows.slice(1).map((cols) => {
    const obj = {}
    headers.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? ''
    })
    return obj
  })
}

/** Deeply substitute `{{key}}` tokens inside a JSON scene/options object. */
export function substituteTokens(value, vars) {
  if (typeof value === 'string') {
    const exact = /^\{\{([A-Za-z0-9_.-]+)\}\}$/.exec(value)
    if (exact && Object.hasOwn(vars, exact[1])) return vars[exact[1]]
    return value.replace(/\{\{([A-Za-z0-9_.-]+)\}\}/g, (_, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : ''))
  }
  if (Array.isArray(value)) return value.map((item) => substituteTokens(item, vars))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = substituteTokens(v, vars)
    return out
  }
  return value
}

/**
 * Load batch dataset rows from inline array or `.json` / `.csv` file.
 */
export function loadBatchDataset(dataset) {
  if (Array.isArray(dataset)) return dataset
  if (typeof dataset === 'string') {
    const p = resolve(dataset)
    if (!existsSync(p)) throw new Error(`dataset file not found: ${p}`)
    const body = readFileSync(p, 'utf8')
    if (p.toLowerCase().endsWith('.csv')) return parseCsvRows(body)
    const parsed = JSON.parse(body)
    if (!Array.isArray(parsed)) throw new Error('JSON dataset file must contain an array of objects')
    return parsed
  }
  throw new Error('dataset must be an array of objects or path to a .json/.csv file')
}

/**
 * CLI-Anything data-driven batch pipeline: builds N parameterized comps and
 * renders stills or videos cleanly (or validates everything in `--dry-run`).
 */
export async function runBatchRender({
  template,
  templateOptions = {},
  scene,
  dataset,
  outputDir,
  format = 'png',
  stillAt,
  dryRun = false,
  serial,
  bridge,
  settings = {},
  signal,
}) {
  const rows = loadBatchDataset(dataset)
  const outRoot = resolve(String(outputDir || join(bridge?.root || process.cwd(), 'batch-out')))
  if (!dryRun) mkdirSync(outRoot, { recursive: true })

  const results = []
  for (let i = 0; i < rows.length; i++) {
    if (signal?.aborted) throw new Error('batch_render aborted by caller')
    const vars = rows[i] ?? {}
    const slug = String(vars.slug || vars.id || vars.name || `item_${String(i + 1).padStart(3, '0')}`).replace(/[^a-zA-Z0-9._-]/g, '_')
    const resolvedScene = scene
      ? substituteTokens(scene, vars)
      : buildTemplate(String(template || 'title'), substituteTokens({ ...templateOptions, ...vars }, vars))
    if (!resolvedScene.name) resolvedScene.name = `Batch_${slug}`
    else resolvedScene.name = `${resolvedScene.name}_${slug}`

    const outExt = stillAt !== undefined ? 'png' : format
    const targetFile = join(outRoot, format === 'png' && stillAt === undefined ? `${slug}_` : `${slug}.${outExt}`)

    if (dryRun) {
      results.push({ index: i, slug, comp: resolvedScene.name, plannedOutput: targetFile, dryRun: true })
      continue
    }

    const built = await serial(() => bridge.runtime('buildScene', resolvedScene, { signal }))
    const rendered = await serial(() => bridge.runtime('render', {
      comp: built.comp,
      output: stillAt !== undefined ? join(outRoot, `${slug}.png`) : targetFile,
      format,
      stillAt,
    }, { signal }))

    let bundleInfo = null
    if (stillAt !== undefined && rendered?.file?.path) {
      bundleInfo = writePreviewBundle({
        workDir: bridge.root,
        target: built.comp,
        command: `batch_render[${i}]`,
        heroPath: rendered.file.path,
        meta: { slug, vars },
      })
    }
    results.push({
      index: i,
      slug,
      comp: built.comp,
      layerCount: built.layerCount,
      render: rendered,
      bundleId: bundleInfo?.bundleId ?? null,
    })
  }

  return {
    total: rows.length,
    dryRun,
    outputDir: outRoot,
    results,
  }
}

/**
 * Safely invoke a discovered allowlisted CLI-Anything or creative tool.
 */
export async function runCliAnything({ tool, args = [], cwd, timeoutMs = 180_000, signal, settings = {} }) {
  if (settings?.enableCliEscalation === false) {
    const err = new Error('CLI escalation is disabled by plugin configuration (enableCliEscalation: false).')
    err.code = 'CLI_ESCALATION_DISABLED'
    throw err
  }
  const reqTool = String(tool ?? '').trim()
  if (!isAllowedToolName(reqTool)) {
    const err = new Error(
      `Tool "${reqTool}" is outside the CLI-Anything allowlist. Allowed: cli-anything-*, cli-hub, dsh-ae, ffmpeg, ffprobe, aerender, magick, blender, inkscape, sox.`,
    )
    err.code = 'CLI_TOOL_NOT_ALLOWED'
    throw err
  }
  const chain = discoverToolchain(settings)
  const resolved = chain.tools[reqTool] || chain.tools[reqTool.toLowerCase()]
  if (!resolved) {
    const err = new Error(`Allowed CLI "${reqTool}" is not installed on this machine. Run ae_toolchain(action="discover") first.`)
    err.code = 'CLI_TOOL_NOT_FOUND'
    throw err
  }
  const execRes = await execAllowlistedBinary(resolved, args, { cwd, timeoutMs, signal })
  let parsedJson = null
  try {
    if (execRes.stdout.trim().startsWith('{') || execRes.stdout.trim().startsWith('[')) {
      parsedJson = JSON.parse(execRes.stdout)
    }
  } catch {}
  return {
    ...execRes,
    tool: reqTool,
    json: parsedJson,
  }
}

/** Register tool #24 (`ae_toolchain`). */
export function registerToolchainTool({ settings, serial, bridge, register, defineTool }) {
  register(defineTool({
    name: 'ae_toolchain',
    description: [
      'CLI-Anything 跨软件破局与路由引擎（当原生 AE 工具或传统 MCP 到达极限时无缝接管）：',
      '• discover：零副作用探测本机 aerender、ffmpeg、ffprobe、blender、inkscape、magick、sox、cli-hub 及所有 cli-anything-* CLI；',
      '• probe_media：通过 ffprobe（或零依赖 PNG/WAV 降级）审计真实视频/音频流编码、分辨率、帧率与时长，杜绝“假成功”；',
      '• ffmpeg_export：把 AE 导出的 MOV/PNG 序列用 ffmpeg 压制成 H.264/H.265 MP4、WebM 或调色板 GIF 并自动验片；',
      '• batch_render：吃入 JSON/CSV 数据表批量参数化生成并渲染 N 条变体成片（支持 dryRun 预演）；',
      '• cli_anything_exec：安全数组调用本机已探测发现的 cli-anything-* / cli-hub / Blender / Inkscape 等 CLI 完成前置 3D/矢量/音频制作。',
    ].join('\n'),
    timeoutMs: 1_800_000,
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'discover' || args?.action === 'probe_media' ? 'read' : 'execute',
        title: `CLI-Anything 工具链 [${args?.action ?? 'discover'}]${args?.tool ? ` (${args.tool})` : ''}`,
        ...(args?.output ? { locations: [{ path: String(args.output) }] } : {}),
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['discover', 'probe_media', 'ffmpeg_export', 'batch_render', 'cli_anything_exec'],
        description: 'CLI 协同操作类型。',
      },
      path: { type: 'string', description: 'probe_media 目标文件绝对路径。' },
      input: { type: 'string', description: 'ffmpeg_export 输入路径或序列格式（如 out_%05d.png）。' },
      output: { type: 'string', description: 'ffmpeg_export 输出文件绝对路径。' },
      preset: {
        type: 'string',
        enum: ['mp4_h264', 'mp4_h265', 'prores', 'webm_vp9', 'gif'],
        description: 'ffmpeg_export 目标编码预设（默认 mp4_h264）。',
      },
      fps: { type: 'number', description: '输入序列帧率或 GIF 帧率。' },
      scale: { type: 'string', description: 'ffmpeg 缩放，如 1280:-2 或 1080:1920。' },
      crf: { type: 'number', description: '画质因子（如 H.264 默认 18）。' },
      audioInput: { type: 'string', description: '可选混入的音频路径。' },
      template: { type: 'string', description: 'batch_render 使用的内置模板名（与 scene 二选一）。' },
      templateOptions: { type: 'json', description: 'batch_render 模板基础参数。' },
      scene: { type: 'json', description: 'batch_render 带 {{token}} 占位符的通用场景文档。' },
      dataset: { type: 'json', description: 'batch_render 数据行数组，或 .json/.csv 文件路径。' },
      outputDir: { type: 'string', description: 'batch_render 输出目录。' },
      format: { type: 'string', enum: ['png', 'mov', 'avi', 'mp4'], description: 'batch_render 单项格式。' },
      stillAt: { type: 'number', description: 'batch_render 仅渲染指定时间（秒）单帧并生成 preview-bundle。' },
      dryRun: { type: 'boolean', description: 'batch_render 仅做变量展开校验，不真正打开 AE 渲染。' },
      tool: { type: 'string', description: 'cli_anything_exec 的白名单 CLI 名，如 cli-anything-blender / cli-hub / ffmpeg。' },
      args: { type: 'json', description: 'cli_anything_exec 的字符串参数数组（禁止 Shell 拼接）。' },
      cwd: { type: 'string', description: 'cli_anything_exec 工作目录。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, error: { type: 'string' } },
      },
      render: (_args, v) => v.error ? text(v.error) : text(`ae_toolchain [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`),
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'discover').toLowerCase()
      try {
        if (action === 'discover') {
          return { action, data: discoverToolchain(settings), error: '' }
        }
        if (action === 'probe_media') {
          return { action, data: await probeMedia(args?.path, settings, exec?.signal), error: '' }
        }
        if (action === 'ffmpeg_export') {
          return {
            action,
            data: await transcodeWithFfmpeg({
              input: args?.input,
              output: args?.output,
              preset: args?.preset ?? 'mp4_h264',
              fps: args?.fps,
              scale: args?.scale,
              crf: args?.crf,
              audioInput: args?.audioInput,
              signal: exec?.signal,
              settings,
            }),
            error: '',
          }
        }
        if (action === 'batch_render') {
          return {
            action,
            data: await runBatchRender({
              template: args?.template,
              templateOptions: args?.templateOptions,
              scene: args?.scene,
              dataset: args?.dataset,
              outputDir: args?.outputDir,
              format: args?.format ?? 'png',
              stillAt: args?.stillAt,
              dryRun: args?.dryRun === true,
              serial,
              bridge,
              settings,
              signal: exec?.signal,
            }),
            error: '',
          }
        }
        if (action === 'cli_anything_exec') {
          return {
            action,
            data: await runCliAnything({
              tool: args?.tool,
              args: args?.args,
              cwd: args?.cwd,
              signal: exec?.signal,
              settings,
            }),
            error: '',
          }
        }
        return { action, data: null, error: `未知 action: ${action}` }
      } catch (error) {
        return { action, data: null, error: error.message }
      }
    },
  }))
}
