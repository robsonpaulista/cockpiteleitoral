import fs from 'fs'
import path from 'path'
import readline from 'readline'

export type AnoConsultaCand = 2022 | 2024 | 2026

const cache = new Map<AnoConsultaCand, Map<string, string>>()

function resolveCsvPath(ano: AnoConsultaCand): string {
  const envKey = `CONSULTA_CAND_${ano}_PATH`
  const fromEnv = process.env[envKey]?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), '..', 'copilot 2026', `consulta_cand_${ano}_PI.csv`)
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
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

function limparSit(raw: string): string {
  const s = String(raw || '').trim()
  if (!s || s.startsWith('#')) return ''
  return s
}

/** Mapa SQ_CANDIDATO → DS_SIT_TOT_TURNO (consulta_cand TSE). */
export async function mapaSituacaoConsultaCand(
  ano: AnoConsultaCand,
): Promise<Map<string, string>> {
  const hit = cache.get(ano)
  if (hit) return hit

  const csvPath = resolveCsvPath(ano)
  const out = new Map<string, string>()

  if (!fs.existsSync(csvPath)) {
    cache.set(ano, out)
    return out
  }

  const rl = readline.createInterface({
    input: fs.createReadStream(csvPath, { encoding: 'latin1' }),
    crlfDelay: Infinity,
  })

  let iSq = -1
  let iSit = -1
  let header = true

  for await (const line of rl) {
    if (!line) continue
    const cols = splitCsvLine(line)
    if (header) {
      header = false
      iSq = cols.findIndex((c) => c.replace(/"/g, '') === 'SQ_CANDIDATO')
      iSit = cols.findIndex((c) => c.replace(/"/g, '') === 'DS_SIT_TOT_TURNO')
      if (iSq < 0 || iSit < 0) break
      continue
    }
    const sq = String(cols[iSq] || '').trim()
    if (!sq || sq === '-1') continue
    const sit = limparSit(cols[iSit] || '')
    if (!sit) continue
    out.set(sq, sit)
  }

  cache.set(ano, out)
  return out
}

export function situacaoPorSq(
  mapa: Map<string, string>,
  sq: string | null | undefined,
): string {
  if (!sq) return ''
  return mapa.get(sq) || ''
}
