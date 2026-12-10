/**
 * dsh-aftereffects — Zero-dep ANSI ReplSkin for CLI-Anything mode
 *
 * Mirrors the unified `ReplSkin` visual language for After Effects without
 * pulling any external dependencies into the DSH plugin package.
 *
 * @module dsh-aftereffects/cli-repl
 */

import { basename } from 'node:path'

const USE_COLOR = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR

const ANSI = {
  reset: USE_COLOR ? '\x1b[0m' : '',
  bold: USE_COLOR ? '\x1b[1m' : '',
  dim: USE_COLOR ? '\x1b[2m' : '',
  cyan: USE_COLOR ? '\x1b[38;5;75m' : '',
  violet: USE_COLOR ? '\x1b[38;5;141m' : '',
  green: USE_COLOR ? '\x1b[38;5;84m' : '',
  yellow: USE_COLOR ? '\x1b[38;5;221m' : '',
  red: USE_COLOR ? '\x1b[38;5;203m' : '',
  grey: USE_COLOR ? '\x1b[38;5;244m' : '',
}

export class AeReplSkin {
  constructor(version = '4.0.0', skillPath = '') {
    this.software = 'aftereffects'
    this.version = version
    this.skillPath = skillPath
  }

  printBanner() {
    const border = `${ANSI.violet}+------------------------------------------------------------------+${ANSI.reset}`
    console.log(border)
    console.log(`${ANSI.violet}|${ANSI.reset}  ${ANSI.bold}${ANSI.cyan}cli-anything-aftereffects${ANSI.reset}  v${this.version}  ${ANSI.grey}(DSH Agent + AE 25-27 Engine)${ANSI.reset}`)
    if (this.skillPath) {
      console.log(`${ANSI.violet}|${ANSI.reset}  ${ANSI.dim}Skill: ${this.skillPath}${ANSI.reset}`)
    }
    console.log(`${ANSI.violet}|${ANSI.reset}  ${ANSI.dim}Type 'help' for commands, '--json' for machine output, 'exit' to quit${ANSI.reset}`)
    console.log(border)
  }

  promptLabel(projectPath = '', modified = false) {
    const proj = projectPath ? basename(projectPath) : 'untitled'
    const star = modified ? '*' : ''
    return `${ANSI.cyan}dsh-ae${ANSI.reset}${ANSI.grey}[${proj}${star}]${ANSI.reset}> `
  }

  success(msg) { console.log(`${ANSI.green}✓${ANSI.reset} ${msg}`) }
  error(msg) { console.error(`${ANSI.red}✗${ANSI.reset} ${msg}`) }
  warning(msg) { console.log(`${ANSI.yellow}!${ANSI.reset} ${msg}`) }
  info(msg) { console.log(`${ANSI.cyan}●${ANSI.reset} ${msg}`) }
  status(k, v) { console.log(`  ${ANSI.dim}${k}:${ANSI.reset} ${v}`) }

  help(commands) {
    console.log(`\n${ANSI.bold}Available Command Groups:${ANSI.reset}`)
    for (const [cmd, desc] of Object.entries(commands)) {
      console.log(`  ${ANSI.cyan}${cmd.padEnd(28)}${ANSI.reset} ${desc}`)
    }
    console.log('')
  }

  printGoodbye() {
    console.log(`${ANSI.dim}Session closed cleanly.${ANSI.reset}`)
  }
}

/** Simple tokenizer supporting single/double quoted arguments in the REPL. */
export function splitReplArgs(line) {
  const out = []
  let cur = ''
  let quote = null
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === quote) quote = null
      else if (ch === '\\' && quote === '"' && i + 1 < line.length) cur += line[++i]
      else cur += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (cur !== '') { out.push(cur); cur = '' }
    } else {
      cur += ch
    }
  }
  if (cur !== '') out.push(cur)
  return out
}
