#!/usr/bin/env node
/**
 * dsh-ae / dsh-aftereffects / cli-anything-aftereffects
 *
 * Agent-Native CLI & Stateful Interactive REPL for Adobe After Effects.
 * Supports `--json`, `--dry-run`, `--project <path.aep>`, `--work-dir <dir>`,
 * `preview-bundle/v1`, data-driven `batch` pipelines, FFmpeg/FFprobe
 * escalation, and direct invocation of any of the 24 DSH plugin tools.
 */

import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'
import { AeReplSkin, splitReplArgs } from '../lib/cli-repl.js'
import { discoverToolchain, probeMedia, transcodeWithFfmpeg } from '../lib/toolchain.js'
import { templateCatalog } from '../lib/templates.js'
import { diffPreviewBundles, latestPreviewBundle, listPreviewBundles, writePreviewBundle } from '../lib/preview-bundle.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const PKG = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

const COMMAND_HELP = {
  'status [start|stop]': 'Inspect AE installation/daemon status or start/stop headless AE',
  'toolchain discover': 'Discover installed aerender, ffmpeg, ffprobe, blender, inkscape, cli-anything-*',
  'toolchain probe <file>': 'Inspect video/audio/image streams via ffprobe (or zero-dep PNG/WAV fallback)',
  'toolchain ffmpeg --in <p> --out <p>': 'Transcode MOV/PNG sequence to mp4_h264 / mp4_h265 / webm_vp9 / gif',
  'project <action> [opts]': 'info | open | save | reset | import_media | list_items | set_color | collect_report',
  'comp <action> [opts]': 'create | update | duplicate | delete | guides | markers | precompose',
  'layer <action> [opts]': 'add | update | reorder | duplicate | delete | masks | styles | materials | list',
  'fonts list [--query q]': 'Search installed system & variable fonts (with designAxesData)',
  'template list|build': 'List 13 built-in 2D/3D templates or build a template composition',
  'compose --scene <file|json>': 'Build a full composition from declarative scene JSON',
  'render --comp <c> --out <p>': 'Render composition via AE or still frame (--still-at sec)',
  'batch --template <t> --data <f>': 'Data-driven CSV/JSON batch rendering (--dry-run supported)',
  'preview capture|latest|list|diff': 'Publish and diff CLI-Anything preview-bundle/v1 snapshots',
  'rq list|templates|aerender': 'Inspect Render Queue or run aerender -mp multi-frame rendering',
  'checkpoint create|list|restore': 'Manage Four-Gate verified .aep project checkpoints',
  'tools [name]': 'List all 24 registered DSH tools or print a tool JSON Schema',
  'call <toolName> --args <json>': 'Invoke any registered ae_* tool directly',
}

/** Extract global flags (`--json`, `--dry-run`, `--project`, `--work-dir`) anywhere in argv. */
export function parseArgv(argv) {
  const positionals = []
  const flags = {
    json: false,
    dryRun: false,
    help: false,
    version: false,
    project: '',
    workDir: '',
    executable: '',
  }
  const kv = {}

  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]
    if (tok === '--json') { flags.json = true; continue }
    if (tok === '--dry-run') { flags.dryRun = true; continue }
    if (tok === '--help' || tok === '-h') { flags.help = true; continue }
    if (tok === '--version' || tok === '-V') { flags.version = true; continue }
    if (tok === '--') {
      flags.passthrough = argv.slice(i + 1)
      break
    }
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=')
      if (eq >= 0) {
        const key = tok.slice(2, eq)
        const val = tok.slice(eq + 1)
        kv[key] = val
        if (key === 'project') flags.project = val
        if (key === 'work-dir') flags.workDir = val
        if (key === 'executable') flags.executable = val
      } else {
        const key = tok.slice(2)
        const next = argv[i + 1]
        if (next !== undefined && !next.startsWith('--')) {
          kv[key] = next
          if (key === 'project') flags.project = next
          if (key === 'work-dir') flags.workDir = next
          if (key === 'executable') flags.executable = next
          i++
        } else {
          kv[key] = true
        }
      }
      continue
    }
    positionals.push(tok)
  }
  return { flags, kv, positionals }
}

/** Collect all 24 DSH tool definitions in-process without needing a DSH host. */
export function buildToolRegistry(settings = {}) {
  const tools = new Map()
  let promptSection = null
  apply({
    tools: {
      register: (def) => {
        tools.set(def.name, def)
        return () => tools.delete(def.name)
      },
    },
    systemPrompt: {
      section: (s) => {
        promptSection = s
        return () => { promptSection = null }
      },
    },
    on: () => {},
  }, { enabled: true, ...settings })
  return { tools, promptSection }
}

function parseJsonArg(raw, fallback = {}) {
  if (raw === undefined || raw === null || raw === '') return fallback
  const s = String(raw).trim()
  if (s.startsWith('@') || (existsSync(s) && !s.startsWith('{'))) {
    const file = s.startsWith('@') ? s.slice(1) : s
    return JSON.parse(readFileSync(resolve(file), 'utf8'))
  }
  return JSON.parse(s)
}

export async function dispatchCli(argv) {
  const { flags, kv, positionals } = parseArgv(argv)
  const settings = {
    ...(flags.workDir ? { workDir: flags.workDir } : {}),
    ...(flags.executable ? { executable: flags.executable } : {}),
  }

  if (flags.version) {
    return { exitCode: 0, payload: { name: PKG.name, version: PKG.version } }
  }
  if (flags.help && positionals.length === 0) {
    return {
      exitCode: 0,
      help: true,
      payload: { name: PKG.name, version: PKG.version, commands: COMMAND_HELP },
    }
  }

  const { tools } = buildToolRegistry(settings)
  const cmd = (positionals[0] || '').toLowerCase()
  const sub = (positionals[1] || '').toLowerCase()

  const execTool = async (name, args) => {
    const def = tools.get(name)
    if (!def) throw new Error(`Unknown tool: ${name}`)
    if (flags.dryRun) {
      return { dryRun: true, tool: name, args }
    }
    if (flags.project && name !== 'ae_project' && name !== 'ae_status' && name !== 'ae_toolchain') {
      const openDef = tools.get('ae_project')
      await openDef.execute({ action: 'open', path: flags.project }, {})
    }
    return def.execute(args, {})
  }

  if (cmd === 'tools') {
    if (sub && tools.has(sub)) {
      const def = tools.get(sub)
      return {
        exitCode: 0,
        payload: {
          name: def.name,
          description: def.description,
          parameters: def.parameters,
          output: def.output.schema,
        },
      }
    }
    const list = [...tools.values()].map((t) => ({
      name: t.name,
      description: t.description.split('\n')[0],
      required: t.parameters.required ?? [],
    }))
    return { exitCode: 0, payload: { count: list.length, tools: list } }
  }

  if (cmd === 'call') {
    const targetTool = positionals[1]
    if (!targetTool) return { exitCode: 2, payload: { error: 'Usage: dsh-ae call <toolName> --args <json|@file>' } }
    const args = kv.args ? parseJsonArg(kv.args, {}) : { ...kv }
    delete args.args
    const res = await execTool(targetTool, args)
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'status') {
    const action = sub || 'status'
    const res = await execTool('ae_status', { action })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'toolchain') {
    if (sub === 'discover' || !sub) {
      return { exitCode: 0, payload: { action: 'discover', data: discoverToolchain(settings), error: '' } }
    }
    if (sub === 'probe') {
      const target = positionals[2] || kv.path || kv.input
      if (!target) return { exitCode: 2, payload: { error: 'Usage: dsh-ae toolchain probe <mediaPath>' } }
      const data = await probeMedia(target, settings)
      return { exitCode: data.exists ? 0 : 1, payload: { action: 'probe_media', data } }
    }
    if (sub === 'ffmpeg') {
      if (flags.dryRun) {
        return { exitCode: 0, payload: { dryRun: true, tool: 'ae_toolchain', action: 'ffmpeg_export', input: kv.in || kv.input, output: kv.out || kv.output, preset: kv.preset || 'mp4_h264' } }
      }
      const data = await transcodeWithFfmpeg({
        input: kv.in || kv.input,
        output: kv.out || kv.output,
        preset: kv.preset || 'mp4_h264',
        fps: kv.fps ? Number(kv.fps) : undefined,
        scale: kv.scale,
        crf: kv.crf ? Number(kv.crf) : undefined,
        audioInput: kv.audio,
        settings,
      })
      return { exitCode: data.ok ? 0 : 1, payload: { action: 'ffmpeg_export', data } }
    }
    if (sub === 'exec') {
      const tool = positionals[2] || kv.tool
      const args = flags.passthrough || (kv.args ? parseJsonArg(kv.args, []) : [])
      const res = await execTool('ae_toolchain', { action: 'cli_anything_exec', tool, args, cwd: kv.cwd })
      return { exitCode: res?.error ? 1 : 0, payload: res }
    }
  }

  if (cmd === 'template') {
    if (sub === 'list' || !sub) {
      return { exitCode: 0, payload: { templates: templateCatalog() } }
    }
    if (sub === 'build') {
      const tplName = positionals[2] || kv.template || 'title'
      const opts = kv.options ? parseJsonArg(kv.options, {}) : { ...kv }
      const res = await execTool('ae_template', { template: tplName, options: opts, save: kv.save })
      return { exitCode: res?.error ? 1 : 0, payload: res }
    }
  }

  if (cmd === 'compose') {
    const scene = kv.scene ? parseJsonArg(kv.scene, {}) : parseJsonArg(positionals[1], {})
    const res = await execTool('ae_compose', { scene, save: kv.save })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'render') {
    const res = await execTool('ae_render', {
      comp: kv.comp || positionals[1],
      output: kv.out || kv.output || positionals[2],
      format: kv.format || 'mp4',
      stillAt: kv['still-at'] !== undefined ? Number(kv['still-at']) : undefined,
    })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'batch') {
    const dataset = kv.data || kv.dataset
    if (!dataset) return { exitCode: 2, payload: { error: 'Usage: dsh-ae batch --template <t> --data <file.csv|json> --out <dir> [--dry-run]' } }
    const def = tools.get('ae_toolchain')
    const res = await def.execute({
      action: 'batch_render',
      template: kv.template || 'title',
      templateOptions: kv.options ? parseJsonArg(kv.options, {}) : {},
      scene: kv.scene ? parseJsonArg(kv.scene, null) : undefined,
      dataset,
      outputDir: kv.out || kv.output,
      format: kv.format || 'png',
      stillAt: kv['still-at'] !== undefined ? Number(kv['still-at']) : 0.5,
      dryRun: flags.dryRun,
    }, {})
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'preview') {
    const workDir = flags.workDir || (await execTool('ae_status', { action: 'status' })).workDir
    if (sub === 'recipes') {
      return { exitCode: 0, payload: { recipes: [{ name: 'quick', longEdge: 640, count: 1 }, { name: 'sequence', longEdge: 640, count: 6 }] } }
    }
    if (sub === 'latest') {
      return { exitCode: 0, payload: latestPreviewBundle(workDir) }
    }
    if (sub === 'list') {
      return { exitCode: 0, payload: listPreviewBundles(workDir) }
    }
    if (sub === 'diff') {
      const a = positionals[2] || kv.before
      const b = positionals[3] || kv.after
      if (!a || !b) return { exitCode: 2, payload: { error: 'Usage: dsh-ae preview diff <beforePngOrBundle> <afterPngOrBundle> [--out diff.png]' } }
      return { exitCode: 0, payload: diffPreviewBundles(a, b, kv.out || null) }
    }
    if (sub === 'capture') {
      const res = await execTool('ae_preview_bundle', {
        action: 'capture',
        comp: kv.comp,
        time: kv.time !== undefined ? Number(kv.time) : 0,
        count: kv.count !== undefined ? Number(kv.count) : 1,
        longEdge: kv['long-edge'] !== undefined ? Number(kv['long-edge']) : 640,
      })
      return { exitCode: res?.error ? 1 : 0, payload: res }
    }
  }

  if (cmd === 'project') {
    const action = sub || 'info'
    const res = await execTool('ae_project', { action, path: kv.path || positionals[2], ...kv })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'comp') {
    const action = sub || 'update'
    const res = await execTool('ae_comp_ops', { action, ...kv, comp: kv.comp || positionals[2] })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'layer') {
    if (sub === 'list') {
      const res = await execTool('ae_layers', { comp: kv.comp, type: kv.type, nameFilter: kv.filter })
      return { exitCode: res?.error ? 1 : 0, payload: res }
    }
    const action = sub || 'update'
    const res = await execTool('ae_layer_ops', { action, ...kv, comp: kv.comp, spec: kv.spec ? parseJsonArg(kv.spec, {}) : undefined })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'fonts') {
    const action = sub || 'list'
    const res = await execTool('ae_fonts', {
      action,
      query: kv.query || positionals[2],
      variableOnly: kv['variable-only'] === true,
      limit: kv.limit ? Number(kv.limit) : undefined,
      comp: kv.comp,
      layerName: kv.layer,
    })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'rq') {
    const map = { list: 'list', templates: 'list_templates', aerender: 'start_aerender', render: 'render_in_ae' }
    const action = map[sub] || sub || 'list'
    const res = await execTool('ae_render_queue', {
      action,
      comp: kv.comp,
      projectPath: kv.project || flags.project,
      output: kv.out || kv.output,
      rsTemplate: kv.rs,
      omTemplate: kv.om,
      multiprocess: kv.mp !== 'false',
    })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  if (cmd === 'checkpoint') {
    const action = sub || 'list'
    const res = await execTool('ae_checkpoint', { action, label: kv.label, checkpoint: kv.path || positionals[2] })
    return { exitCode: res?.error ? 1 : 0, payload: res }
  }

  return {
    exitCode: 2,
    payload: { error: `Unknown command: ${positionals.join(' ')}`, hint: 'Run dsh-ae --help' },
  }
}

async function runRepl(initialFlags) {
  const skin = new AeReplSkin(PKG.version, join(ROOT, 'SKILL.md'))
  skin.printBanner()

  const rl = createInterface({ input: process.stdin, output: process.stdout, historySize: 100 })
  let activeProject = initialFlags.project || ''

  const ask = (q) => new Promise((done) => rl.question(q, done))
  while (true) {
    let line
    try {
      line = await ask(skin.promptLabel(activeProject, false))
    } catch {
      break
    }
    const trimmed = String(line ?? '').trim()
    if (!trimmed) continue
    if (trimmed === 'exit' || trimmed === 'quit') break
    if (trimmed === 'help' || trimmed === '?') {
      skin.help(COMMAND_HELP)
      continue
    }
    const tokens = splitReplArgs(trimmed)
    try {
      const res = await dispatchCli([
        ...tokens,
        ...(activeProject ? ['--project', activeProject] : []),
        ...(initialFlags.workDir ? ['--work-dir', initialFlags.workDir] : []),
      ])
      if (res.payload?.data?.project) activeProject = res.payload.data.project
      if (res.exitCode === 0) skin.success('OK')
      else skin.error(res.payload?.error || `exit=${res.exitCode}`)
      console.log(JSON.stringify(res.payload, null, 2))
    } catch (error) {
      skin.error(error.message)
    }
  }
  rl.close()
  skin.printGoodbye()
}

export async function main(argv = process.argv.slice(2)) {
  const parsed = parseArgv(argv)
  if (parsed.positionals.length === 0 && !parsed.flags.help && !parsed.flags.version && !parsed.flags.json) {
    await runRepl(parsed.flags)
    return 0
  }
  const result = await dispatchCli(argv)
  if (parsed.flags.json || !result.help) {
    console.log(JSON.stringify(result.payload, null, 2))
  } else {
    const skin = new AeReplSkin(PKG.version, join(ROOT, 'SKILL.md'))
    skin.printBanner()
    skin.help(COMMAND_HELP)
  }
  return result.exitCode
}

const isEntry = (() => {
  try {
    if (!process.argv[1]) return false
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
  } catch {
    return false
  }
})()

if (isEntry) {
  main().then((code) => {
    process.exitCode = code
  }).catch((error) => {
    console.error(JSON.stringify({ error: error.message }))
    process.exitCode = 1
  })
}
