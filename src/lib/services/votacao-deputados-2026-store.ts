import fs from 'fs/promises'
import path from 'path'

export type CandidatoDeputado2026 = {
  sq: string
  numero: string
  cargo: string
  urna: string
  nome: string
  partido: string
  situacao: string
}

export type VotacaoDeputados2026Payload = {
  candidatos: CandidatoDeputado2026[]
  municipios: Array<{ codigo: string; nome: string }>
  /** `[índice do município, índice do candidato, votos nominais]` */
  votos: Array<[number, number, number]>
}

const DEFAULT_RELATIVE = path.join('..', 'copilot 2026', 'data', 'votacao-deputados-2026-municipio.json')

function resolveDataPath(): string {
  const fromEnv = process.env.VOTACAO_DEPUTADOS_2026_PATH?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), DEFAULT_RELATIVE)
}

let cache: { mtimeMs: number; payload: VotacaoDeputados2026Payload } | null = null

export async function carregarVotacaoDeputados2026(): Promise<VotacaoDeputados2026Payload> {
  const dataPath = resolveDataPath()
  const { mtimeMs } = await fs.stat(dataPath)
  if (cache && cache.mtimeMs === mtimeMs) return cache.payload
  const payload = JSON.parse(await fs.readFile(dataPath, 'utf8')) as VotacaoDeputados2026Payload
  cache = { mtimeMs, payload }
  return payload
}

export function caminhoVotacaoDeputados2026(): string {
  return resolveDataPath()
}
