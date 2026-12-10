#!/usr/bin/env node
/**
 * Auto-generates `docs/TOOLS.md` and `docs/tool-schemas.json` from the live
 * 24-tool registry in `index.js`.
 *
 * Usage:
 *   node lib/docs-gen.js          # regenerate files
 *   node lib/docs-gen.js --check  # exit 1 if committed files differ
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')

export function collectToolDocs() {
  const registered = []
  apply({
    tools: { register: (def) => { registered.push(def); return () => {} } },
    systemPrompt: { section: () => () => {} },
    on: () => {},
  }, { enabled: true })

  const schemasJson = `${JSON.stringify({
    package: 'dsh-aftereffects',
    generatedFrom: 'index.js',
    count: registered.length,
    tools: registered.map((d) => ({
      name: d.name,
      description: d.description,
      parameters: d.parameters,
      outputSchema: d.output?.schema ?? {},
    })),
  }, null, 2)}\n`

  const md = [
    '# dsh-aftereffects Tool Reference (Auto-Generated)',
    '',
    `Total tools registered: **${registered.length}**`,
    '',
    '| # | Tool | Required Params | Parameters | Summary |',
    '| :---: | :--- | :--- | :--- | :--- |',
  ]

  registered.forEach((def, idx) => {
    const props = Object.keys(def.parameters?.properties ?? {})
    const req = def.parameters?.required ?? []
    const summary = String(def.description ?? '').split('\n')[0].replace(/\|/g, '\\|')
    md.push(`| ${idx + 1} | \`${def.name}\` | ${req.length > 0 ? req.map((r) => `\`${r}\``).join(', ') : '—'} | ${props.map((p) => `\`${p}\``).join(', ')} | ${summary} |`)
  })

  md.push('')
  for (const def of registered) {
    md.push(`## \`${def.name}\``, '', def.description, '')
    const props = Object.entries(def.parameters?.properties ?? {})
    const req = new Set(def.parameters?.required ?? [])
    if (props.length > 0) {
      md.push('| Param | Type | Required | Description |', '| :--- | :--- | :---: | :--- |')
      for (const [k, v] of props) {
        const typeStr = v.type ? `\`${v.type}\`` : '`json`'
        const enumHint = Array.isArray(v.enum) ? ` (${v.enum.join(' / ')})` : ''
        const desc = `${String(v.description ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')}${enumHint}`
        md.push(`| \`${k}\` | ${typeStr} | ${req.has(k) ? '✓' : ''} | ${desc} |`)
      }
      md.push('')
    }
  }

  return {
    count: registered.length,
    toolsMd: `${md.join('\n').trimEnd()}\n`,
    schemasJson,
  }
}

export function syncDocs(checkOnly = false) {
  const { count, toolsMd, schemasJson } = collectToolDocs()
  const docsDir = join(ROOT, 'docs')
  mkdirSync(docsDir, { recursive: true })
  const mdPath = join(docsDir, 'TOOLS.md')
  const jsonPath = join(docsDir, 'tool-schemas.json')

  if (checkOnly) {
    const stale = []
    if (!existsSync(mdPath) || readFileSync(mdPath, 'utf8') !== toolsMd) stale.push('docs/TOOLS.md')
    if (!existsSync(jsonPath) || readFileSync(jsonPath, 'utf8') !== schemasJson) stale.push('docs/tool-schemas.json')
    return { ok: stale.length === 0, count, stale }
  }

  writeFileSync(mdPath, toolsMd, 'utf8')
  writeFileSync(jsonPath, schemasJson, 'utf8')
  return { ok: true, count, stale: [] }
}

const isMain = process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])
if (isMain) {
  const check = process.argv.includes('--check')
  const res = syncDocs(check)
  if (!res.ok) {
    console.error(`FAIL: out-of-date generated docs: ${res.stale.join(', ')} (run npm run docs:gen)`)
    process.exit(1)
  }
  console.log(`${check ? 'CHECKED' : 'GENERATED'} docs/TOOLS.md & docs/tool-schemas.json (${res.count} tools)`)
}
