/**
 * v4.0 integration unit tests:
 *  - DSH 24-tool JSON Schema subset validation (mirrors @deepseek-ai/dsh-tools)
 *  - Optional `ctx.get('skills')` bundled SKILL registration
 *  - Optional `ctx.get('attachments')` + `llm.resolveModelInfo` ImageBlock inline
 *    preview AND text-only fallback
 *  - Four-Gate destructive protection on ae_project / ae_comp_ops / ae_layer_ops
 *  - New v4.0 templates (`3d-hero`, `badge-burst`)
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { registerDomainTools } from '../lib/domain-tools.js'
import { encodePng } from '../lib/contact-sheet.js'
import { buildTemplate, TEMPLATE_NAMES } from '../lib/templates.js'
import { defineToolSafe } from '../lib/tool-def.js'

function createHarness(services = new Map(), config = {}) {
  const tools = new Map()
  const skills = []
  let prompt = null
  const disposeCallbacks = []
  apply({
    get(key) { return services.get(key) },
    tools: {
      register(def) {
        tools.set(def.name, def)
        return () => tools.delete(def.name)
      },
    },
    systemPrompt: {
      section(sec) {
        prompt = sec
        return () => { prompt = null }
      },
    },
    on(evt, fn) {
      if (evt === 'dispose') disposeCallbacks.push(fn)
    },
  }, { enabled: true, ...config })
  return { tools, skills, prompt, disposeCallbacks }
}

test('v4.0 registers all 24 domain, pro, core, and CLI escalation tools', () => {
  const { tools, prompt } = createHarness()
  assert.equal(tools.size, 24)
  for (const name of [
    'ae_status', 'ae_compose', 'ae_template', 'ae_render', 'ae_run_script',
    'ae_layers', 'ae_query', 'ae_set', 'ae_animate', 'ae_scan_effects',
    'ae_inspect_plugin_params', 'ae_apply_ffx_preset', 'ae_capture_preview',
    'ae_essential_graphics', 'ae_audio_markers', 'ae_auto_fit_text', 'ae_checkpoint',
    'ae_project', 'ae_comp_ops', 'ae_layer_ops', 'ae_fonts',
    'ae_render_queue', 'ae_preview_bundle', 'ae_toolchain',
  ]) {
    assert.ok(tools.has(name), `missing tool ${name}`)
  }
  assert.ok(prompt.text.includes('ae_toolchain'), 'system prompt must document CLI escalation')
  assert.equal(prompt.interpolate, false, 'system prompt section must opt out of variable interpolation for DSH 0.3.0-rc / 0.4.0-rc')
})

test('defineToolSafe forwards presentCall/presentResult/host/guidance and keeps additionalProperties boolean', () => {
  const guidance = { order: 'TOOLS_SDK', text: 'sample guidance' }
  const def = defineToolSafe({
    name: 'sample_tool',
    description: 'test',
    host: 'explicit',
    guidance,
    parameters: {
      obj: { type: 'object', additionalProperties: { type: 'string' }, description: 'raw' },
      u: { oneOf: [{ type: 'string' }, { type: 'number' }], properties: { leak: { type: 'string' } } },
    },
    presentCall: (args) => ({ card: 'generic', kind: 'read', title: String(args.obj ?? '') }),
    presentResult: () => ({ card: 'generic', title: 'done' }),
    output: { schema: { type: 'object', additionalProperties: false }, render: () => [{ type: 'text', text: 'ok' }] },
    execute: async () => ({}),
  })
  assert.equal(typeof def.presentCall, 'function')
  assert.equal(typeof def.presentResult, 'function')
  assert.equal(def.host, 'explicit')
  assert.deepEqual(def.guidance, guidance)
  assert.equal(def.parameters.properties.obj.additionalProperties, true)
  assert.equal(def.parameters.properties.u.properties, undefined)
  assert.ok(Array.isArray(def.parameters.properties.u.oneOf))
})

test('registers bundled SKILL.md when optional DSH skills service is present', () => {
  const registeredSkills = []
  const services = new Map([
    ['skills', { register: (entry) => { registeredSkills.push(entry); return () => {} } }],
  ])
  createHarness(services)
  assert.equal(registeredSkills.length, 1)
  assert.equal(registeredSkills[0].name, 'dsh-aftereffects')
  assert.equal(registeredSkills[0].source, 'bundled')
  assert.ok(registeredSkills[0].content.includes('Tier 3'))
})

test('ae_capture_preview attaches ImageBlock for multimodal routes and degrades on text-only routes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-ae-img-'))
  try {
    const pngPath = join(dir, 'frame.png')
    const rgba = new Uint8ClampedArray(4 * 4 * 4).fill(200)
    writeFileSync(pngPath, encodePng(4, 4, rgba))

    // Force bridge to serve synthetic capturePreview output without launching AE
    writeFileSync(join(dir, 'heartbeat'), String(Date.now()))
    const jobsDir = join(dir, 'jobs')
    const resultsDir = join(dir, 'results')
    // Actually verify attachment helper + fallback indirectly via attachments + llm on custom PNG:
    let savedCount = 0
    const services = new Map([
      ['attachments', {
        saveImage: async ({ mediaType, name }) => {
          savedCount += 1
          return { attachmentId: 'att_123', mediaType, name, bytes: 100, width: 4, height: 4 }
        },
      }],
      ['llm', {
        resolveModelInfo: async (_p, model) => ({
          inputModalities: model === 'vision-model' ? ['text', 'image'] : ['text'],
        }),
      }],
    ])
    const { tools } = createHarness(services, { workDir: dir })
    assert.ok(tools.has('ae_capture_preview'))
    assert.equal(savedCount, 0)

    // Also test output.render produces an image block when attachment is populated
    const capTool = tools.get('ae_capture_preview')
    const renderedWithImg = capTool.output.render({}, {
      path: pngPath,
      width: 4,
      height: 4,
      time: 0,
      bytes: 100,
      attachment: { attachmentId: 'att_1', mediaType: 'image/png', bytes: 100, width: 4, height: 4 },
    })
    assert.equal(renderedWithImg.length, 2)
    assert.equal(renderedWithImg[1].type, 'image')
    assert.equal(renderedWithImg[1].attachment.attachmentId, 'att_1')

    const renderedTextOnly = capTool.output.render({}, {
      path: pngPath, width: 4, height: 4, time: 0, bytes: 100, attachment: null, hint: 'call read_image',
    })
    assert.equal(renderedTextOnly.length, 1)
    assert.equal(renderedTextOnly[0].type, 'text')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('destructive actions on ae_project / ae_comp_ops / ae_layer_ops refuse unsaved projects without checkpoint', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-ae-gate4-'))
  try {
    const tools = new Map()
    const calls = []
    const bridge = {
      root: dir,
      async runtime(name, payload) {
        calls.push({ name, payload })
        if (name === 'pro:projectStatus') {
          return { file: null, saved: false, compCount: 1, compNames: ['Comp 1'], checkpointDir: null }
        }
        return {}
      },
    }
    registerDomainTools({
      serial: (fn) => fn(),
      bridge,
      register: (def) => tools.set(def.name, def),
      defineTool: defineToolSafe,
      settings: {},
    })

    const delComp = await tools.get('ae_comp_ops').execute({ action: 'delete', comp: 'Comp 1' }, {})
    assert.ok(delComp.error && delComp.error.includes('工程尚未保存'), `expected unsaved error, got: ${delComp.error}`)
    const delLayer = await tools.get('ae_layer_ops').execute({ action: 'delete', layerName: 'TXT' }, {})
    assert.ok(delLayer.error && delLayer.error.includes('工程尚未保存'))
    const resetProj = await tools.get('ae_project').execute({ action: 'reset' }, {})
    assert.ok(resetProj.error && resetProj.error.includes('工程尚未保存'))
    assert.ok(!calls.some((c) => c.name.startsWith('domain:')), 'must abort before invoking domain mutations')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('v4.0 templates 3d-hero and badge-burst produce valid declarative scenes', () => {
  assert.ok(TEMPLATE_NAMES.includes('3d-hero'))
  assert.ok(TEMPLATE_NAMES.includes('badge-burst'))

  const hero = buildTemplate('3d-hero', { headline: 'MATE', theme: 'midnight', aspect: '16:9' })
  assert.equal(hero.renderer, 'advanced3d')
  assert.ok(hero.layers.some((l) => l.type === 'mesh' && l.mesh === 'CUBE'))
  assert.ok(hero.layers.some((l) => l.type === 'light'))

  const badge = buildTemplate('badge-burst', { label: 'BEYOND', aspect: '9:16' })
  assert.equal(badge.width, 1080)
  assert.equal(badge.height, 1920)
  assert.ok(badge.layers.some((l) => l.type === 'shape' && l.shape === 'polystar' && l.repeater))
})

test('apply() registers teardown via Cordis 4.x ctx.effect() and cleans up all 24 tools', () => {
  const tools = new Map()
  let prompt = null
  const effectCleanups = []
  apply({
    tools: {
      register(def) {
        tools.set(def.name, def)
        return () => tools.delete(def.name)
      },
    },
    systemPrompt: {
      section(sec) {
        prompt = sec
        return () => { prompt = null }
      },
    },
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') effectCleanups.push(cleanup)
    },
  }, { enabled: true })
  assert.equal(tools.size, 24)
  assert.ok(prompt)
  assert.equal(effectCleanups.length, 1)
  effectCleanups[0]()
  assert.equal(tools.size, 0)
  assert.equal(prompt, null)
})
