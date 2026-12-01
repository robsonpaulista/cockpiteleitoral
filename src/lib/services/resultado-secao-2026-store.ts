import fs from 'fs/promises'
import path from 'path'
import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'
import {
  chaveSqCandidato,
  mapaSituacaoCandidatos2026,
  mapaSqCandidatos2026,
  versaoMapaSqCandidatos2026,
} from '@/lib/services/candidatos-sq-store'

const DEFAULT_RELATIVE = path.join('..', 'copilot 2026', 'data', 'resultado-secao-2026.json')
/** Bump quando o shape enriquecido muda (ex.: campo sq / situacao). */
const PAYLOAD_SCHEMA = 'sq2-sit'

function resolveDataPath(): string {
  const fromEnv = process.env.RESULTADO_SECAO_2026_PATH?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), DEFAULT_RELATIVE)
}

let cache: { chave: string; payload: ResultadoSecao2026Payload } | null = null

export async function versaoResultadoSecao2026(): Promise<string> {
  const dataPath = resolveDataPath()
  const { mtimeMs, size } = await fs.stat(dataPath)
  const sqVer = await versaoMapaSqCandidatos2026()
  return `"r2026-${PAYLOAD_SCHEMA}-${Math.round(mtimeMs)}-${size}-${sqVer}"`
}

/** Lê o payload consolidado e enriquece candidatos com sequencial TSE (foto). */
export async function carregarResultadoSecao2026(): Promise<ResultadoSecao2026Payload> {
  const dataPath = resolveDataPath()
  const { mtimeMs } = await fs.stat(dataPath)
  const sqVer = await versaoMapaSqCandidatos2026()
  const chave = `${PAYLOAD_SCHEMA}:${mtimeMs}:${sqVer}`
  if (cache && cache.chave === chave) return cache.payload
  const bruto = JSON.parse(await fs.readFile(dataPath, 'utf8')) as ResultadoSecao2026Payload
  const [sqPorChave, sitPorChave] = await Promise.all([
    mapaSqCandidatos2026(),
    mapaSituacaoCandidatos2026(),
  ])
  const payload: ResultadoSecao2026Payload = {
    ...bruto,
    candidatos: bruto.candidatos.map((c) => {
      const chave = chaveSqCandidato(c.cargo, c.numero)
      return {
        ...c,
        sq: c.sq || sqPorChave.get(chave),
        situacao: c.situacao || sitPorChave.get(chave) || '',
      }
    }),
  }
  cache = { chave, payload }
  return payload
}

export function caminhoResultadoSecao2026(): string {
  return resolveDataPath()
}
