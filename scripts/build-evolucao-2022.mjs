#!/usr/bin/env node
/** Compat: redireciona para build-evolucao-ano.mjs 2022 */
import { spawnSync } from 'child_process'
import path from 'path'
import { fileURLToPath } from 'url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const r = spawnSync(process.execPath, [path.join(dir, 'build-evolucao-ano.mjs'), '2022'], {
  stdio: 'inherit',
})
process.exit(r.status ?? 1)
