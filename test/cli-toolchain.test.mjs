/**
 * CLI-Anything (`bin/dsh-ae.mjs`), `ae_toolchain`, and `preview-bundle/v1` tests.
 * Exercises real subprocess CLI invocations, pixel diff, CSV/JSON batch
 * expansion, and strict binary allowlist safety checks.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodePng } from '../lib/contact-sheet.js'
import { diffPreviewBundles, listPreviewBundles, latestPreviewBundle, writePreviewBundle } from '../lib/preview-bundle.js'
import { discoverToolchain, parseCsvRows, runCliAnything, substituteTokens, runBatchRender } from '../lib/toolchain.js'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const CLI = join(ROOT, 'bin', 'dsh-ae.mjs')
const PKG = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

function runCli(args) {
  const out = execFileSync(process.execPath, [CLI, ...args], {
    cwd: tmpdir(), // Must work from any working directory
    encoding: 'utf8',
  })
  return JSON.parse(out)
}

test('CLI subprocess works from arbitrary cwd with --json and --dry-run', () => {
  const ver = runCli(['--version', '--json'])
  assert.equal(ver.name, 'dsh-aftereffects')
  assert.equal(ver.version, PKG.version)

  const toolsList = runCli(['tools', '--json'])
  assert.equal(toolsList.count, 24)

  const tpls = runCli(['template', 'list', '--json'])
  assert.ok(tpls.templates.length >= 13)

  const chain = runCli(['toolchain', 'discover', '--json'])
  assert.equal(chain.action, 'discover')
  assert.ok(chain.data.tools['dsh-ae'])
  assert.ok(Array.isArray(chain.data.mcpToCliEscalationMatrix))
})

test('CLI batch --dry-run expands CSV datasets cleanly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-ae-batch-'))
  try {
    const csv = join(dir, 'rows.csv')
    writeFileSync(csv, 'slug,headline\nclipA,First\nclipB,Second\n')
    const out = runCli(['batch', '--template', 'title', '--data', csv, '--out', join(dir, 'out'), '--dry-run', '--json'])
    assert.equal(out.action, 'batch_render')
    assert.equal(out.data.dryRun, true)
    assert.equal(out.data.total, 2)
    assert.equal(out.data.results[0].slug, 'clipA')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('preview-bundle/v1 creates manifest, session, trajectory and computes pixel diff', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-ae-pv-'))
  try {
    const makeFrame = (path, r, g, b) => {
      const buf = new Uint8ClampedArray(8 * 8 * 4)
      for (let i = 0; i < buf.length; i += 4) {
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255
      }
      writeFileSync(path, encodePng(8, 8, buf))
    }
    const f1 = join(dir, 'f1.png')
    const f2 = join(dir, 'f2.png')
    makeFrame(f1, 20, 40, 80)
    makeFrame(f2, 220, 40, 80)

    const b1 = writePreviewBundle({ workDir: dir, target: 'CompA', command: 'step 1', heroPath: f1, galleryPaths: [f1, f2] })
    const b2 = writePreviewBundle({ workDir: dir, target: 'CompA', command: 'step 2', heroPath: f2 })

    assert.ok(existsSync(b1._manifest_path))
    assert.ok(existsSync(b2.trajectory_path))
    const latest = latestPreviewBundle(dir)
    assert.equal(latest.found, true)
    assert.equal(latest.session.currentBundleId, b2.bundleId)
    assert.equal(listPreviewBundles(dir).count, 2)

    const diff = diffPreviewBundles(b1._bundle_dir, b2._bundle_dir, join(dir, 'diff.png'))
    assert.equal(diff.identical, false)
    assert.ok(diff.mae > 60)
    assert.equal(diff.maxDelta, 200)
    assert.ok(existsSync(diff.diffImage))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('toolchain security: allowlist rejects arbitrary executables like cmd/powershell', async () => {
  await assert.rejects(
    () => runCliAnything({ tool: 'powershell', args: ['-c', 'echo pwned'] }),
    (err) => err.code === 'CLI_TOOL_NOT_ALLOWED',
  )
  await assert.rejects(
    () => runCliAnything({ tool: 'cmd.exe', args: ['/c', 'dir'] }),
    (err) => err.code === 'CLI_TOOL_NOT_ALLOWED',
  )
  const selfRes = await runCliAnything({ tool: 'dsh-ae', args: ['--version', '--json'] })
  assert.equal(selfRes.json.version, PKG.version)
})

test('CSV parser, token substitution, and dryRun batch helper handle edge cases', async () => {
  const rows = parseCsvRows('name,quote\n"Alice","Hello, ""AE"""\nBob,World\n')
  assert.equal(rows.length, 2)
  assert.equal(rows[1].quote, 'World')
  const tpl = substituteTokens({ text: 'Hi {{name}}', nested: ['{{quote}}'] }, rows[0])
  assert.equal(tpl.text, 'Hi Alice')
  assert.equal(tpl.nested[0], 'Hello, "AE"')

  const chain = discoverToolchain()
  assert.ok(chain.tools['dsh-ae'])
  const batchRes = await runBatchRender({ template: '3d-hero', dataset: rows, dryRun: true })
  assert.equal(batchRes.total, 2)
})
