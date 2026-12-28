#!/usr/bin/env node
/**
 * DSH Plugin Specification & Schema Conformance Gate (`npm run check:spec`).
 *
 * Verifies:
 *   1. `cordis.yml` matches `cordis.patch.yml` (id, name, inject, config keys & defaults).
 *   2. `locale/zh.json` <-> `locale/zh-CN.yml` and `locale/en.json` <-> `locale/en-US.yml` parity,
 *      covering `meta`, every `config` key, and every registered tool.
 *   3. Relative image links in `docs/DETAIL.md` & `docs/DETAIL.zh.md` exist inside package root.
 *   4. `package.json` & `docs/index.json` match DSH 0.2.x / 0.3.x / 0.4.x manifest contract (`engines.dsh` admitting `0.3.0-rc.5` & `0.4.0-rc.1`, zero runtime `dependencies`,
 *      `dsh.manifestVersion`, `dsh.bundle.patch`, `exports`, `bin`, `icon`, `keywords`).
 *   5. Every registered tool definition satisfies `@deepseek-ai/dsh-tools@0.4.0-rc.1` schema/output/timeout/presentCall rules & `systemPrompt` uses `interpolate: false`.
 *   6. `SKILL.md` frontmatter matches `^[a-z0-9]+(?:-[a-z0-9]+)*$` skill naming contract.
 */

import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const failures = []

function fail(msg) {
  failures.push(msg)
}

function readPatchConfig(file) {
  const full = join(ROOT, file)
  if (!existsSync(full)) {
    fail(`${file} 缺失`)
    return { id: null, name: null, config: {} }
  }
  const text = readFileSync(full, 'utf8')
  const idMatch = text.match(/^\s*-\s*id:\s*['"]?([^'"\n#]+)['"]?/m)
  const nameMatch = text.match(/^\s*name:\s*['"]?([^'"\n#]+)['"]?\s*$/m)
  const configBlock = text.split(/^\s*config:\s*$/m)[1] ?? ''

  const config = {}
  for (const rawLine of configBlock.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    if (/^[a-zA-Z]/.test(line) && line.includes(':')) {
      const index = line.indexOf(':')
      const key = line.slice(0, index).trim()
      let value = line.slice(index + 1).trim().replace(/\s+#.*$/, '')
      if (value === 'true') value = true
      else if (value === 'false') value = false
      else if (/^-?\d+$/.test(value)) value = Number(value)
      else if (/^'.*'$/.test(value) || /^".*"$/.test(value)) value = value.slice(1, -1)
      config[key] = value
    }
  }
  return {
    id: idMatch ? idMatch[1].trim() : null,
    name: nameMatch ? nameMatch[1].trim() : null,
    config,
  }
}

function flattenJson(value, prefix = '') {
  const out = {}
  for (const [key, entry] of Object.entries(value ?? {})) {
    const path = prefix ? `${prefix}.${key}` : key
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      Object.assign(out, flattenJson(entry, path))
    } else {
      out[path] = String(entry)
    }
  }
  return out
}

function flattenYaml(text) {
  const out = {}
  const stack = []
  let folding = null

  const flushFolding = () => {
    if (folding) {
      out[folding.path] = folding.parts.join(' ').replace(/\s+/g, ' ').trim()
      folding = null
    }
  }

  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue
    const indent = rawLine.match(/^\s*/)[0].length
    const line = rawLine.trim()
    if (folding && indent > folding.indent && !/^[A-Za-z_][\w-]*:\s/.test(line)) {
      folding.parts.push(line)
      continue
    }
    flushFolding()

    if (line.startsWith('- ')) continue
    const index = line.indexOf(':')
    if (index < 0) continue

    const key = line.slice(0, index).trim()
    const value = line.slice(index + 1).trim()
    const depth = Math.floor(indent / 2)

    stack.length = depth
    stack[depth] = key

    if (value === '' || value === '|') continue
    if (value === '>-' || value === '>' || value === '|-') {
      folding = { path: stack.slice(0, depth + 1).join('.'), parts: [], indent }
      continue
    }
    out[stack.slice(0, depth + 1).join('.')] = value.replace(/^['"]|['"]$/g, '')
  }
  flushFolding()
  return out
}

/* ------------------------------------------- 1. cordis.yml vs patch.yml --- */

const patch = readPatchConfig('cordis.patch.yml')
const manifest = readPatchConfig('cordis.yml')

if (patch.id !== manifest.id) fail(`cordis id 不一致: patch=${patch.id} manifest=${manifest.id}`)
if (patch.name !== manifest.name) fail(`cordis name 不一致: patch=${patch.name} manifest=${manifest.name}`)
if (patch.name !== 'dsh-aftereffects') fail(`插件 name 必须为 dsh-aftereffects，实际=${patch.name}`)

const patchKeys = Object.keys(patch.config).sort()
const manifestKeys = Object.keys(manifest.config).sort()
if (patchKeys.join(',') !== manifestKeys.join(',')) {
  fail(`cordis config 键不一致: patch=[${patchKeys.join(',')}] vs manifest=[${manifestKeys.join(',')}]`)
} else {
  for (const key of patchKeys) {
    if (String(patch.config[key]) !== String(manifest.config[key])) {
      fail(`cordis config.${key} 默认值不一致: ${patch.config[key]} vs ${manifest.config[key]}`)
    }
  }
}

/* ------------------------------------------- 2. package.json manifest ---- */

function parseSemver(ver) {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(String(ver).trim())
  if (!m) return null
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    pre: m[4] ? m[4].split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [],
  }
}

function compareSemver(aStr, bStr) {
  const a = parseSemver(aStr)
  const b = parseSemver(bStr)
  if (!a || !b) throw new Error(`Invalid semver comparison: ${aStr} vs ${bStr}`)
  for (const k of ['major', 'minor', 'patch']) {
    if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1
  }
  if (a.pre.length === 0 && b.pre.length === 0) return 0
  if (a.pre.length === 0) return 1
  if (b.pre.length === 0) return -1
  const len = Math.max(a.pre.length, b.pre.length)
  for (let i = 0; i < len; i++) {
    if (i >= a.pre.length) return -1
    if (i >= b.pre.length) return 1
    const x = a.pre[i]
    const y = b.pre[i]
    if (x === y) continue
    if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : 1
    if (typeof x === 'number') return -1
    if (typeof y === 'number') return 1
    return x < y ? -1 : 1
  }
  return 0
}

function satisfiesPrereleaseRange(version, range) {
  if (typeof range !== 'string' || range.trim() === '') return false
  return range.split('||').some((branch) => {
    const tokens = branch.trim().split(/\s+/).filter(Boolean)
    return tokens.length > 0 && tokens.every((tok) => {
      const m = /^(>=|<=|>|<|=)?(.+)$/.exec(tok)
      if (!m || !parseSemver(m[2])) return false
      const op = m[1] || '='
      const cmp = compareSemver(version, m[2])
      if (op === '>=') return cmp >= 0
      if (op === '<=') return cmp <= 0
      if (op === '>') return cmp > 0
      if (op === '<') return cmp < 0
      return cmp === 0
    })
  })
}

const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const marketIndex = JSON.parse(readFileSync(join(ROOT, 'docs', 'index.json'), 'utf8'))
const latestIndexEntry = marketIndex?.plugins?.[0]?.versions?.[0]
const pkgChecks = [
  ['name === dsh-aftereffects', pkg.name === 'dsh-aftereffects'],
  ['type === module', pkg.type === 'module'],
  ['zero runtime dependencies', !pkg.dependencies || Object.keys(pkg.dependencies).length === 0],
  ['engines.node present', typeof pkg.engines?.node === 'string'],
  ['engines.dsh present', typeof pkg.engines?.dsh === 'string'],
  ['engines.dsh admits 0.2.2-rc.5', satisfiesPrereleaseRange('0.2.2-rc.5', pkg.engines?.dsh)],
  ['engines.dsh admits 0.3.0-rc.1', satisfiesPrereleaseRange('0.3.0-rc.1', pkg.engines?.dsh)],
  ['engines.dsh admits 0.3.0-rc.5', satisfiesPrereleaseRange('0.3.0-rc.5', pkg.engines?.dsh)],
  ['engines.dsh admits 0.4.0-rc.1', satisfiesPrereleaseRange('0.4.0-rc.1', pkg.engines?.dsh)],
  ['engines.dsh excludes 0.5.0-rc.1', !satisfiesPrereleaseRange('0.5.0-rc.1', pkg.engines?.dsh)],
  ['docs/index.json latest version === package.json', latestIndexEntry?.version === pkg.version],
  ['docs/index.json latest engines.dsh === package.json', latestIndexEntry?.engines?.dsh === pkg.engines?.dsh],
  ['dsh.manifestVersion === 1', pkg.dsh?.manifestVersion === 1],
  ['dsh.bundle.patch === ./cordis.patch.yml', pkg.dsh?.bundle?.patch === './cordis.patch.yml'],
  ['icon === ./icon.svg', pkg.icon === './icon.svg' && existsSync(join(ROOT, 'icon.svg'))],
  ['exports["./icon"]', pkg.exports?.['./icon'] === './icon.svg'],
  ['exports["./cordis.patch.yml"]', pkg.exports?.['./cordis.patch.yml'] === './cordis.patch.yml'],
  ['exports["./cordis.yml"]', pkg.exports?.['./cordis.yml'] === './cordis.yml'],
  ['exports["./SKILL.md"]', pkg.exports?.['./SKILL.md'] === './SKILL.md'],
  ['exports["./locale/*.json"]', pkg.exports?.['./locale/*.json'] === './locale/*.json'],
  ['exports["./package.json"]', pkg.exports?.['./package.json'] === './package.json'],
  ['keywords includes dsh-plugin', Array.isArray(pkg.keywords) && pkg.keywords.includes('dsh-plugin')],
  ['bin.dsh-ae present', typeof pkg.bin?.['dsh-ae'] === 'string'],
  ['bin.cli-anything-aftereffects present', typeof pkg.bin?.['cli-anything-aftereffects'] === 'string'],
]

for (const [label, ok] of pkgChecks) {
  if (!ok) fail(`package.json 不满足: ${label}`)
}

/* ------------------------------- 3. Tools + strict DSH JSON Schema check -- */

const registered = []
const promptSections = []
try {
  const mod = await import(pathToFileURL(join(ROOT, 'index.js')).href)
  mod.apply({
    tools: { register: (def) => { registered.push(def); return () => {} } },
    systemPrompt: { section: (sec) => { promptSections.push(sec); return () => {} } },
    on: () => {},
  }, { enabled: true })
} catch (error) {
  fail(`加载 index.js 失败: ${error.message}`)
}
if (promptSections.length === 0 || promptSections[0]?.interpolate !== false) {
  fail('systemPrompt.section 应显式设置 interpolate: false（防止 DSH 0.3.0-rc / 0.4.0-rc 变量扫描误伤）')
}

const VALID_TYPES = new Set(['object', 'array', 'string', 'number', 'integer', 'boolean', 'null'])
const ALLOWED_KEYWORDS = new Set([
  'type', 'oneOf', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const',
  'description', 'title', 'default', 'examples',
])
const ONE_OF_SIBLINGS = new Set(['properties', 'required', 'additionalProperties', 'items', 'enum', 'const'])

function checkDshSchema(node, path, violations) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    violations.push(`${path} must be a plain object schema`)
    return
  }
  for (const key of Object.keys(node)) {
    if (!ALLOWED_KEYWORDS.has(key)) violations.push(`${path}.${key} is not allowed in DSH JSON Schema subset`)
  }
  const hasType = Object.hasOwn(node, 'type')
  const hasOneOf = Object.hasOwn(node, 'oneOf')
  if (hasType && hasOneOf) {
    violations.push(`${path} cannot declare both type and oneOf`)
    return
  }
  if (!hasType && !hasOneOf) {
    for (const s of ONE_OF_SIBLINGS) {
      if (Object.hasOwn(node, s)) violations.push(`${path}.${s} requires type or oneOf`)
    }
    return
  }
  if (hasOneOf) {
    for (const s of ONE_OF_SIBLINGS) {
      if (Object.hasOwn(node, s)) violations.push(`${path}.${s} cannot sit beside oneOf`)
    }
    if (!Array.isArray(node.oneOf) || node.oneOf.length < 2) {
      violations.push(`${path}.oneOf must have at least 2 schemas`)
    } else {
      node.oneOf.forEach((branch, i) => checkDshSchema(branch, `${path}.oneOf[${i}]`, violations))
    }
    return
  }
  if (typeof node.type !== 'string' || !VALID_TYPES.has(node.type)) {
    violations.push(`${path}.type invalid: ${JSON.stringify(node.type)}`)
    return
  }
  if (node.type === 'object') {
    if (Object.hasOwn(node, 'additionalProperties') && typeof node.additionalProperties !== 'boolean') {
      violations.push(`${path}.additionalProperties must be boolean`)
    }
    const props = node.properties ?? {}
    if (Object.hasOwn(node, 'required')) {
      if (!Array.isArray(node.required) || node.required.some((k) => typeof k !== 'string' || !Object.hasOwn(props, k))) {
        violations.push(`${path}.required must reference declared properties`)
      }
    }
    if (node.properties) {
      for (const [k, v] of Object.entries(node.properties)) {
        checkDshSchema(v, `${path}.properties.${k}`, violations)
      }
    }
  } else if (node.type === 'array' && Object.hasOwn(node, 'items')) {
    checkDshSchema(node.items, `${path}.items`, violations)
  }
}

for (const def of registered) {
  const v = []
  checkDshSchema(def.parameters, `${def.name}.parameters`, v)
  if (def.parameters?.type !== 'object') v.push(`${def.name}.parameters must be object-rooted`)
  checkDshSchema(def.output?.schema, `${def.name}.output.schema`, v)
  if (typeof def.output?.render !== 'function') v.push(`${def.name}.output.render must be a function`)
  if (def.timeoutMs !== undefined && (!Number.isFinite(def.timeoutMs) || def.timeoutMs <= 0)) {
    v.push(`${def.name}.timeoutMs must be a positive finite number`)
  }
  if (def.name === 'run_code') v.push(`${def.name} cannot use reserved PTC name run_code`)
  if (typeof def.presentCall === 'function') {
    try {
      const view = def.presentCall({})
      if (view !== undefined && (!view || typeof view.card !== 'string' || typeof view.title !== 'string')) {
        v.push(`${def.name}.presentCall({}) returned malformed ToolCallView`)
      }
    } catch (error) {
      v.push(`${def.name}.presentCall({}) threw: ${error.message}`)
    }
  }
  for (const issue of v) fail(`Schema 违规: ${issue}`)
}

try {
  const { syncDocs } = await import(pathToFileURL(join(ROOT, 'lib', 'docs-gen.js')).href)
  const docCheck = syncDocs(true)
  if (!docCheck.ok) fail(`生成的工具文档未同步（执行 node lib/docs-gen.js 更新）：${docCheck.stale.join(', ')}`)
} catch (error) {
  fail(`docs-gen 校验异常: ${error.message}`)
}

/* ------------------------------------------- 4. locale json <-> yml parity -- */

const pairs = [
  ['locale/zh.json', 'locale/zh-CN.yml'],
  ['locale/en.json', 'locale/en-US.yml'],
]

const registeredNames = registered.map((d) => d.name)

for (const [jsonPath, ymlPath] of pairs) {
  const jsonObj = JSON.parse(readFileSync(join(ROOT, jsonPath), 'utf8'))
  const jsonFlat = flattenJson(jsonObj)
  const ymlFlat = flattenYaml(readFileSync(join(ROOT, ymlPath), 'utf8'))

  const missYml = Object.keys(jsonFlat).filter((k) => !(k in ymlFlat))
  if (missYml.length > 0) fail(`${ymlPath} 缺失键: ${missYml.slice(0, 6).join(', ')}`)

  const missJson = Object.keys(ymlFlat).filter((k) => !(k in jsonFlat))
  if (missJson.length > 0) fail(`${jsonPath} 缺失键: ${missJson.slice(0, 6).join(', ')}`)

  for (const cfgKey of patchKeys) {
    if (!jsonObj.config?.[cfgKey]?.label) fail(`${jsonPath} 缺少 config.${cfgKey}.label`)
  }
  for (const toolName of registeredNames) {
    if (!jsonObj.tools?.[toolName]?.title) fail(`${jsonPath} 缺少 tools.${toolName}.title`)
  }
}

/* ------------------------------------------- 5. SKILL.md & detail images ---- */

if (!existsSync(join(ROOT, 'SKILL.md'))) {
  fail('根目录缺少 SKILL.md')
} else {
  const skillText = readFileSync(join(ROOT, 'SKILL.md'), 'utf8')
  const nameMatch = skillText.match(/^---\r?\n[\s\S]*?name:\s*['"]?([a-z0-9-]+)['"]?/m)
  if (!nameMatch || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nameMatch[1])) {
    fail('SKILL.md frontmatter name 不符合 DSH kebab-case 规范')
  }
}

for (const detailRel of ['docs/DETAIL.md', 'docs/DETAIL.zh.md']) {
  const full = join(ROOT, detailRel)
  if (!existsSync(full)) {
    fail(`${detailRel} 缺失`)
    continue
  }
  const md = readFileSync(full, 'utf8')
  for (const match of md.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
    const ref = match[1].trim()
    if (/^https?:\/\//i.test(ref)) {
      fail(`${detailRel} 包含外部图片 URL (${ref})，DSH 要求相对包内路径`)
      continue
    }
    const target = resolve(dirname(full), ref)
    if (!target.startsWith(ROOT) || !existsSync(target)) {
      fail(`${detailRel} 引用的图片不存在或越界: ${ref}`)
    }
  }
}

console.log('dsh-aftereffects DSH 规范全量校验')
console.log('='.repeat(56))
console.log(`version     : ${pkg.version}`)
console.log(`tools       : ${registered.length} (${registeredNames.join(', ')})`)
console.log(`config keys : ${patchKeys.join(', ')}`)
console.log(`locales     : ${pairs.map((p) => `${p[0]} <-> ${p[1]}`).join(' | ')}`)
console.log('-'.repeat(56))

if (failures.length === 0) {
  console.log('PASS: 全部通过 DSH 插件规范与 Schema 严格子集校验')
  process.exit(0)
}
console.error(`FAIL: 发现 ${failures.length} 处规范问题：`)
for (const f of failures) console.error(`  - ${f}`)
process.exit(1)
