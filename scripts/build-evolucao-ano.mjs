#!/usr/bin/env node
/**
 * Agrega votacao_secao_{ano}_PI.csv → .cache/evolucao-{ano}-pi.json
 *
 * Uso:
 *   node scripts/build-evolucao-ano.mjs 2022
 *   node scripts/build-evolucao-ano.mjs 2024
 *   node scripts/build-evolucao-ano.mjs all
 */
import fs from 'fs'
import path from 'path'
import readline from 'readline'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

/** CD_CARGO TSE → rótulo. */
const CARGOS = {
  6: 'Deputado Federal',
  7: 'Deputado Estadual',
  11: 'Prefeito',
  13: 'Vereador',
}

function splitCsvLine(line) {
  const out = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
        continue
      }
      if (ch === '"') {
        inQ = false
        continue
      }
      cur += ch
    } else {
      if (ch === '"') {
        inQ = true
        continue
      }
      if (ch === ';') {
        out.push(cur)
        cur = ''
        continue
      }
      cur += ch
    }
  }
  out.push(cur)
  return out
}

function normalizeNome(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function resolveSrc(ano) {
  const envKey = `VOTACAO_SECAO_${ano}_PATH`
  const fromEnv = process.env[envKey]?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(root, fromEnv)
  }
  return path.resolve(root, '..', 'copilot 2026', `votacao_secao_${ano}_PI.csv`)
}

async function buildAno(ano) {
  const SRC = resolveSrc(ano)
  const OUT = path.resolve(root, '.cache', `evolucao-${ano}-pi.json`)
  if (!fs.existsSync(SRC)) {
    throw new Error(`Arquivo não encontrado: ${SRC}`)
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true })

  const t0 = Date.now()
  const cand = new Map()
  const rl = readline.createInterface({
    input: fs.createReadStream(SRC, { encoding: 'latin1' }),
    crlfDelay: Infinity,
  })
  let n = 0
  for await (const line of rl) {
    n++
    if (n === 1 || !line) continue
    const p = splitCsvLine(line)
    const cargo = CARGOS[p[17]]
    if (!cargo) continue
    const numero = String(p[19] || '').trim()
    const urna = String(p[20] || '').trim()
    const votos = Number(p[21])
    const sq = String(p[23] || '').trim()
    const munCod = String(p[13] || '').trim()
    const munNome = String(p[14] || '').trim()
    if (!Number.isFinite(votos) || votos <= 0) continue
    if (!sq || sq === '-1' || sq.length < 8) continue
    if (!numero || ['95', '96', '97'].includes(numero)) continue
    const key = `${cargo}|${sq}`
    let c = cand.get(key)
    if (!c) {
      c = { cargo, numero, urna, sq, total: 0, municipios: new Map() }
      cand.set(key, c)
    }
    c.total += votos
    const mk = normalizeNome(munNome)
    if (!mk) continue
    const m = c.municipios.get(mk) ?? { codigo: munCod, nome: munNome, votos: 0 }
    m.votos += votos
    c.municipios.set(mk, m)
  }

  const candidatos = [...cand.values()]
    .map((c) => ({
      cargo: c.cargo,
      numero: c.numero,
      urna: c.urna,
      sq: c.sq,
      totalVotos: c.total,
      municipios: [...c.municipios.values()]
        .sort((a, b) => b.votos - a.votos)
        .map((m) => ({ codigo: m.codigo, nome: m.nome, votos: m.votos })),
    }))
    .sort((a, b) => b.totalVotos - a.totalVotos)

  const payload = {
    meta: {
      ano: Number(ano),
      uf: 'PI',
      fonte: `TSE · votacao_secao_${ano}_PI.csv`,
      geradoEm: new Date().toISOString(),
      linhasLidas: n - 1,
      candidatos: candidatos.length,
    },
    candidatos,
  }
  fs.writeFileSync(OUT, JSON.stringify(payload))
  return {
    ano,
    out: OUT,
    candidatos: candidatos.length,
    mb: +(fs.statSync(OUT).size / 1024 / 1024).toFixed(2),
    ms: Date.now() - t0,
  }
}

const arg = (process.argv[2] || 'all').trim()
const anos = arg === 'all' ? ['2022', '2024'] : [arg]

for (const ano of anos) {
  if (ano !== '2022' && ano !== '2024') {
    console.error(`Ano inválido: ${ano} (use 2022, 2024 ou all)`)
    process.exit(1)
  }
  const r = await buildAno(ano)
  console.log(JSON.stringify(r, null, 2))
}
