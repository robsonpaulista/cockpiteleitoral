import fs from 'fs/promises'
import path from 'path'
import type { EvolucaoAnoPayload, AnoEvolucaoHistorica } from '@/lib/evolucao-historica'

function resolveCachePath(ano: AnoEvolucaoHistorica): string {
  const envKey = `EVOLUCAO_${ano}_CACHE_PATH`
  const fromEnv = process.env[envKey]?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), '.cache', `evolucao-${ano}-pi.json`)
}

const caches = new Map<number, { mtimeMs: number; payload: EvolucaoAnoPayload }>()

export async function carregarEvolucaoAno(ano: AnoEvolucaoHistorica): Promise<EvolucaoAnoPayload> {
  const dataPath = resolveCachePath(ano)
  const { mtimeMs } = await fs.stat(dataPath)
  const hit = caches.get(ano)
  if (hit && hit.mtimeMs === mtimeMs) return hit.payload
  const payload = JSON.parse(await fs.readFile(dataPath, 'utf8')) as EvolucaoAnoPayload
  caches.set(ano, { mtimeMs, payload })
  return payload
}

export function caminhoEvolucaoAno(ano: AnoEvolucaoHistorica): string {
  return resolveCachePath(ano)
}

/** @deprecated use carregarEvolucaoAno(2022) */
export async function carregarEvolucao2022(): Promise<EvolucaoAnoPayload> {
  return carregarEvolucaoAno(2022)
}
