/**
 * dsh-aftereffects — CLI-Anything Preview Bundle v1 & Headless-Safe JSON Recipes
 *
 * Implements the `preview-bundle/v1` specification:
 *   - `manifest.json` (`schema: "preview-bundle/v1"`, artifacts, target, summary)
 *   - `summary.json` (dimensions, duration, metrics)
 *   - `session.json` (current live head pointing to latest bundle)
 *   - `trajectory.json` (append-only command -> bundle history)
 *   - `artifacts/hero.png`, `gallery_*.png`, `contact-sheet.png`
 * Plus pure-Node PNG pixel diff (`diffPreviewBundles`) and headless-safe
 * JSON effect/keyframe recipes (`dsh-ae-recipe/v1`) that replace native `.ffx`
 * `applyPreset()` crashes in `-noui`.
 *
 * @module dsh-aftereffects/preview-bundle
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { buildContactSheet, decodePng, encodePng } from './contact-sheet.js'

const text = (value) => [{ type: 'text', text: String(value) }]

/** Atomic JSON write to protect `session.json` / `trajectory.json`. */
function writeJsonAtomic(filePath, data) {
  mkdirSync(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  renameSync(tmp, filePath)
}

function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return fallback
  }
}

export function previewRootDir(workDir) {
  return join(workDir, 'previews')
}

export function recipesDir(workDir) {
  return join(workDir, 'recipes')
}

/**
 * Create a standard `preview-bundle/v1` bundle on disk and update `session.json`
 * + `trajectory.json`.
 */
export function writePreviewBundle({
  workDir,
  target = 'Comp',
  command = 'ae_preview_bundle',
  heroPath,
  galleryPaths = [],
  meta = {},
}) {
  const root = previewRootDir(workDir)
  const bundlesDir = join(root, 'bundles')
  mkdirSync(bundlesDir, { recursive: true })

  const ts = new Date().toISOString().replace(/[:.]/g, '-')
  const bundleId = `bundle-${ts}-${Math.random().toString(36).slice(2, 6)}`
  const bundleDir = join(bundlesDir, bundleId)
  const artifactsDir = join(bundleDir, 'artifacts')
  mkdirSync(artifactsDir, { recursive: true })

  const artifacts = []
  let heroRel = ''
  let heroDims = { width: 0, height: 0 }

  if (heroPath && existsSync(heroPath)) {
    const dest = join(artifactsDir, 'hero.png')
    copyFileSync(heroPath, dest)
    heroRel = 'artifacts/hero.png'
    try {
      const dec = decodePng(readFileSync(dest))
      heroDims = { width: dec.width, height: dec.height }
    } catch {}
    artifacts.push({ role: 'hero', path: heroRel, mediaType: 'image/png', bytes: readFileSync(dest).length })
  }

  const galleryLoaded = []
  galleryPaths.forEach((p, idx) => {
    if (!p || !existsSync(p)) return
    const name = `gallery_${String(idx).padStart(2, '0')}.png`
    const dest = join(artifactsDir, name)
    copyFileSync(p, dest)
    const buf = readFileSync(dest)
    galleryLoaded.push({ path: dest, time: idx, buffer: buf })
    artifacts.push({ role: 'gallery', path: `artifacts/${name}`, mediaType: 'image/png', bytes: buf.length })
  })

  if (galleryLoaded.length > 1) {
    try {
      const sheet = buildContactSheet(galleryLoaded)
      const sheetPath = join(artifactsDir, 'contact-sheet.png')
      writeFileSync(sheetPath, sheet.png)
      artifacts.push({
        role: 'contact-sheet',
        path: 'artifacts/contact-sheet.png',
        mediaType: 'image/png',
        width: sheet.width,
        height: sheet.height,
        bytes: sheet.png.length,
      })
    } catch {}
  }

  const createdAt = new Date().toISOString()
  const summary = {
    schema: 'preview-bundle/v1',
    bundleId,
    target,
    createdAt,
    dimensions: heroDims,
    artifactCount: artifacts.length,
    ...meta,
  }
  const manifest = {
    schema: 'preview-bundle/v1',
    bundleId,
    target,
    createdAt,
    hero: heroRel,
    artifacts,
    summary_path: 'summary.json',
  }

  const summaryPath = join(bundleDir, 'summary.json')
  const manifestPath = join(bundleDir, 'manifest.json')
  writeJsonAtomic(summaryPath, summary)
  writeJsonAtomic(manifestPath, manifest)

  // Update mutable session head + append-only trajectory
  const sessionPath = join(root, 'session.json')
  const trajectoryPath = join(root, 'trajectory.json')
  const prevTraj = readJsonSafe(trajectoryPath, { schema: 'preview-trajectory/v1', entries: [] })
  const entry = {
    seq: (prevTraj?.entries?.length ?? 0) + 1,
    timestamp: createdAt,
    command,
    target,
    bundleId,
    bundleDir,
    manifestPath,
    heroPath: heroRel ? join(bundleDir, heroRel) : '',
  }
  const entries = [...(prevTraj?.entries ?? []), entry]
  writeJsonAtomic(trajectoryPath, { schema: 'preview-trajectory/v1', entries })
  writeJsonAtomic(sessionPath, {
    schema: 'preview-session/v1',
    updatedAt: createdAt,
    currentBundleId: bundleId,
    _bundle_dir: bundleDir,
    _manifest_path: manifestPath,
    summary_path: summaryPath,
    trajectory_path: trajectoryPath,
    trajectory_summary: {
      total: entries.length,
      latest: entry,
    },
  })

  return {
    schema: 'preview-bundle/v1',
    bundleId,
    _bundle_dir: bundleDir,
    _manifest_path: manifestPath,
    summary_path: summaryPath,
    session_path: sessionPath,
    trajectory_path: trajectoryPath,
    heroPath: entry.heroPath,
    artifacts,
  }
}

export function listPreviewBundles(workDir) {
  const root = previewRootDir(workDir)
  const trajectory = readJsonSafe(join(root, 'trajectory.json'), { entries: [] })
  const session = readJsonSafe(join(root, 'session.json'), null)
  return {
    session,
    count: trajectory.entries.length,
    bundles: trajectory.entries,
  }
}

export function latestPreviewBundle(workDir) {
  const sessionPath = join(previewRootDir(workDir), 'session.json')
  const session = readJsonSafe(sessionPath, null)
  if (!session) return { found: false, session: null, manifest: null, summary: null }
  return {
    found: true,
    session,
    manifest: readJsonSafe(session._manifest_path, null),
    summary: readJsonSafe(session.summary_path, null),
  }
}

/**
 * Resolve either a PNG file path or a preview-bundle directory to its hero PNG path.
 */
function resolveHeroImagePath(inputPath) {
  const p = resolve(String(inputPath))
  if (existsSync(join(p, 'artifacts', 'hero.png'))) return join(p, 'artifacts', 'hero.png')
  if (existsSync(join(p, 'manifest.json'))) {
    const m = readJsonSafe(join(p, 'manifest.json'), null)
    if (m?.hero && existsSync(join(p, m.hero))) return join(p, m.hero)
  }
  return p
}

/**
 * Pure-Node pixel-level visual regression comparison between two PNG frames or bundles.
 */
export function diffPreviewBundles(beforePath, afterPath, diffOutPath = null) {
  const pathA = resolveHeroImagePath(beforePath)
  const pathB = resolveHeroImagePath(afterPath)
  if (!existsSync(pathA)) throw new Error(`before image not found: ${pathA}`)
  if (!existsSync(pathB)) throw new Error(`after image not found: ${pathB}`)

  const a = decodePng(readFileSync(pathA))
  const b = decodePng(readFileSync(pathB))

  const w = Math.min(a.width, b.width)
  const h = Math.min(a.height, b.height)
  const sizeMismatch = a.width !== b.width || a.height !== b.height
  const totalPixels = w * h

  let sumAbs = 0
  let sumSq = 0
  let maxDelta = 0
  let changedPixels = 0
  const diffRgba = diffOutPath ? new Uint8ClampedArray(w * h * 4) : null

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ia = (y * a.width + x) * 4
      const ib = (y * b.width + x) * 4
      const dr = Math.abs(a.pixels[ia] - b.pixels[ib])
      const dg = Math.abs(a.pixels[ia + 1] - b.pixels[ib + 1])
      const db = Math.abs(a.pixels[ia + 2] - b.pixels[ib + 2])
      const pixMean = (dr + dg + db) / 3
      sumAbs += pixMean
      sumSq += (dr * dr + dg * dg + db * db) / 3
      const pixMax = Math.max(dr, dg, db)
      if (pixMax > maxDelta) maxDelta = pixMax
      if (pixMax > 4) changedPixels += 1

      if (diffRgba) {
        const od = (y * w + x) * 4
        if (pixMax > 4) {
          diffRgba[od] = Math.min(255, pixMax * 2)
          diffRgba[od + 1] = Math.round(b.pixels[ib + 1] * 0.25)
          diffRgba[od + 2] = Math.round(b.pixels[ib + 2] * 0.25)
          diffRgba[od + 3] = 255
        } else {
          diffRgba[od] = Math.round(b.pixels[ib] * 0.35)
          diffRgba[od + 1] = Math.round(b.pixels[ib + 1] * 0.35)
          diffRgba[od + 2] = Math.round(b.pixels[ib + 2] * 0.35)
          diffRgba[od + 3] = 255
        }
      }
    }
  }

  const mae = totalPixels > 0 ? sumAbs / totalPixels : 0
  const rmse = totalPixels > 0 ? Math.sqrt(sumSq / totalPixels) : 0
  const psnr = rmse === 0 ? 999 : 20 * Math.log10(255 / rmse)
  const changedRatio = totalPixels > 0 ? changedPixels / totalPixels : 0

  let writtenDiff = ''
  if (diffOutPath && diffRgba) {
    mkdirSync(dirname(diffOutPath), { recursive: true })
    writeFileSync(diffOutPath, encodePng(w, h, diffRgba))
    writtenDiff = diffOutPath
  }

  return {
    before: pathA,
    after: pathB,
    comparedSize: { width: w, height: h },
    sizeMismatch,
    mae: Number(mae.toFixed(4)),
    rmse: Number(rmse.toFixed(4)),
    psnr: Number(psnr.toFixed(2)),
    maxDelta,
    changedPixels,
    changedRatio: Number(changedRatio.toFixed(6)),
    identical: maxDelta === 0 && !sizeMismatch,
    diffImage: writtenDiff,
  }
}

export function saveRecipeFile(workDir, name, recipe) {
  const safeName = String(name || 'recipe').replace(/[^a-zA-Z0-9._-]/g, '_')
  const file = join(recipesDir(workDir), `${safeName}.json`)
  writeJsonAtomic(file, recipe)
  return file
}

export function loadRecipeFile(workDir, nameOrPath) {
  const direct = resolve(String(nameOrPath))
  if (existsSync(direct)) return readJsonSafe(direct, null)
  const safeName = String(nameOrPath).replace(/[^a-zA-Z0-9._-]/g, '_')
  const inDir = join(recipesDir(workDir), safeName.endsWith('.json') ? safeName : `${safeName}.json`)
  return readJsonSafe(inDir, null)
}

export function listRecipeFiles(workDir) {
  const dir = recipesDir(workDir)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ name: f.replace(/\.json$/, ''), path: join(dir, f) }))
}

/** Register tool #23 (`ae_preview_bundle`). */
export function registerPreviewBundleTool({ ctx, settings, serial, bridge, register, defineTool }) {
  const pro = (entry, payload, exec) =>
    serial(() => bridge.runtime(`pro:${entry}`, payload ?? {}, exec?.signal ? { signal: exec.signal } : undefined))
  const domain = (entry, payload, exec) =>
    serial(() => bridge.runtime(`domain:${entry}`, payload ?? {}, exec?.signal ? { signal: exec.signal } : undefined))

  register(defineTool({
    name: 'ae_preview_bundle',
    description: [
      'CLI-Anything 标准化 `preview-bundle/v1` 预览包管理与无头安全 JSON 特效配方引擎：',
      '• capture：抽取单帧或区间多帧固化为标准 preview-bundle/v1（manifest.json / summary.json / session.json / trajectory.json / contact-sheet.png），可与 `cli-hub previews` 无缝互通；',
      '• latest / list：查询最近预览会话 head 与轨迹历史；',
      '• diff：纯 Node 对两帧图像/预览包做像素级 MAE/RMSE/PSNR 回归对比并输出热点 Diff 图；',
      '• save_recipe / apply_recipe / list_recipes：安全提取或套用 JSON 特效参数与关键帧配方（100% 绕开 -noui 下原生 .ffx applyPreset 崩溃）。',
    ].join('\n'),
    timeoutMs: 300_000,
    presentCall(args) {
      return {
        card: 'generic',
        kind: args?.action === 'latest' || args?.action === 'list' || args?.action === 'list_recipes' ? 'read' : 'execute',
        title: `Preview Bundle / Recipe：${args?.action ?? 'latest'}`,
      }
    },
    parameters: {
      action: {
        type: 'string',
        required: true,
        enum: ['capture', 'latest', 'list', 'diff', 'save_recipe', 'apply_recipe', 'list_recipes'],
        description: '操作类型。',
      },
      comp: { type: 'string', description: '目标合成名（capture/save_recipe/apply_recipe）。' },
      compId: { type: 'number', description: '目标合成 id。' },
      layerId: { type: 'number', description: '图层 id（save_recipe/apply_recipe）。' },
      layerName: { type: 'string', description: '图层名（save_recipe/apply_recipe）。' },
      time: { type: 'number', description: 'capture 采样时间（秒）。' },
      count: { type: 'number', description: 'capture 多帧数量（>1 自动附带 contact-sheet）。' },
      longEdge: { type: 'number', description: '缩放长边像素（默认 640）。' },
      before: { type: 'string', description: 'diff 基准图 PNG 路径或 bundle 目录。' },
      after: { type: 'string', description: 'diff 新图 PNG 路径或 bundle 目录。' },
      diffOutput: { type: 'string', description: 'diff 热力差异 PNG 输出路径（可选）。' },
      recipeName: { type: 'string', description: 'save_recipe / apply_recipe 配方名称。' },
      recipe: { type: 'json', description: 'apply_recipe 直接传入的 dsh-ae-recipe/v1 JSON 对象（可选，替代 recipeName）。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { action: { type: 'string' }, data: {}, attachment: {}, error: { type: 'string' } },
      },
      render: (_args, v) => {
        if (v.error) return text(v.error)
        const msg = `ae_preview_bundle [${v.action}]：\n${JSON.stringify(v.data ?? {}, null, 2)}`
        if (v.attachment) return [{ type: 'text', text: msg }, { type: 'image', attachment: v.attachment }]
        return text(msg)
      },
    },
    async execute(args, exec) {
      const action = String(args?.action ?? 'latest').toLowerCase()
      try {
        if (action === 'latest') {
          return { action, data: latestPreviewBundle(bridge.root), attachment: null, error: '' }
        }
        if (action === 'list') {
          return { action, data: listPreviewBundles(bridge.root), attachment: null, error: '' }
        }
        if (action === 'list_recipes') {
          return { action, data: { recipes: listRecipeFiles(bridge.root) }, attachment: null, error: '' }
        }
        if (action === 'diff') {
          if (!args?.before || !args?.after) return { action, data: null, attachment: null, error: 'diff 需要 before 和 after 参数' }
          const diffOut = args?.diffOutput || join(previewRootDir(bridge.root), `diff-${Date.now()}.png`)
          const result = diffPreviewBundles(args.before, args.after, diffOut)
          return { action, data: result, attachment: null, error: '' }
        }
        if (action === 'capture') {
          const tmpDir = join(previewRootDir(bridge.root), 'staging', `s-${Date.now()}`)
          mkdirSync(tmpDir, { recursive: true })
          const longEdge = Number(args?.longEdge ?? 640)
          const count = Number(args?.count ?? 1)
          let heroFile = ''
          let gallery = []
          let compMeta = {}
          if (count > 1) {
            const seq = await pro('captureSequence', {
              comp: args?.comp, compId: args?.compId, outputDir: tmpDir, count, longEdge,
            }, exec)
            gallery = (seq.frames ?? []).map((f) => f.path)
            heroFile = gallery[Math.floor(gallery.length / 2)] || gallery[0] || ''
            compMeta = { comp: seq.comp, count: gallery.length }
          } else {
            heroFile = join(tmpDir, 'hero.png')
            const snap = await pro('capturePreview', {
              comp: args?.comp, compId: args?.compId, output: heroFile, time: args?.time ?? 0, longEdge,
            }, exec)
            compMeta = { comp: snap.comp, time: snap.time }
          }
          const bundle = writePreviewBundle({
            workDir: bridge.root,
            target: typeof compMeta.comp === 'object' ? compMeta.comp?.name : (args?.comp || 'Comp'),
            command: 'ae_preview_bundle capture',
            heroPath: heroFile,
            galleryPaths: gallery,
            meta: compMeta,
          })
          return { action, data: bundle, attachment: null, error: '' }
        }
        if (action === 'save_recipe') {
          const recipe = await domain('recipeOp', { action: 'extract', ...args }, exec)
          const file = saveRecipeFile(bridge.root, args?.recipeName || `${recipe.sourceLayer || 'layer'}-recipe`, recipe)
          return { action, data: { file, recipe }, attachment: null, error: '' }
        }
        if (action === 'apply_recipe') {
          const loaded = args?.recipe ?? (args?.recipeName ? loadRecipeFile(bridge.root, args.recipeName) : null)
          if (!loaded) return { action, data: null, attachment: null, error: '未找到指定配方（recipe 或 recipeName）' }
          const applied = await domain('recipeOp', { action: 'apply', ...args, recipe: loaded }, exec)
          return { action, data: applied, attachment: null, error: '' }
        }
        return { action, data: null, attachment: null, error: `未知 action: ${action}` }
      } catch (error) {
        return { action, data: null, attachment: null, error: error.message }
      }
    },
  }))
}
