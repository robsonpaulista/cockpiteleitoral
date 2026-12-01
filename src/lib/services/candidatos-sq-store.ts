import fs from 'fs/promises'
import path from 'path'

type CandidatoMeta = {
  sq: string
  numero: string
  cargo: string
  situacao?: string
}

type PayloadDeputados = {
  candidatos: CandidatoMeta[]
}

const DEFAULT_RELATIVE = path.join(
  '..',
  'copilot 2026',
  'data',
  'votacao-deputados-2026-municipio.json',
)

function resolveDataPath(): string {
  const fromEnv = process.env.VOTACAO_DEPUTADOS_2026_PATH?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), DEFAULT_RELATIVE)
}

type CacheMeta = {
  mtimeMs: number
  sq: Map<string, string>
  situacao: Map<string, string>
}

let cache: CacheMeta | null = null

function chave(cargo: string, numero: string): string {
  return `${cargo.trim().toLowerCase()}|${numero.trim()}`
}

async function carregarMapas(): Promise<CacheMeta> {
  const dataPath = resolveDataPath()
  try {
    const { mtimeMs } = await fs.stat(dataPath)
    if (cache && cache.mtimeMs === mtimeMs) return cache
    const payload = JSON.parse(await fs.readFile(dataPath, 'utf8')) as PayloadDeputados
    const sq = new Map<string, string>()
    const situacao = new Map<string, string>()
    for (const c of payload.candidatos ?? []) {
      if (!c?.numero || !c.cargo) continue
      const k = chave(c.cargo, c.numero)
      if (c.sq) sq.set(k, c.sq)
      const sit = String(c.situacao || '').trim()
      if (sit && !sit.startsWith('#')) situacao.set(k, sit)
    }
    cache = { mtimeMs, sq, situacao }
    return cache
  } catch {
    return cache ?? { mtimeMs: 0, sq: new Map(), situacao: new Map() }
  }
}

/** Mapa `cargo|numero` → sequencial TSE, para fotos do DivulgaCand. */
export async function mapaSqCandidatos2026(): Promise<Map<string, string>> {
  return (await carregarMapas()).sq
}

/** Mapa `cargo|numero` → DS_SIT_TOT_TURNO (eleito / suplente / não eleito). */
export async function mapaSituacaoCandidatos2026(): Promise<Map<string, string>> {
  return (await carregarMapas()).situacao
}

export function chaveSqCandidato(cargo: string, numero: string): string {
  return chave(cargo, numero)
}

/** Versão do mapa SQ (mtime+size) para invalidar ETag do payload enriquecido. */
export async function versaoMapaSqCandidatos2026(): Promise<string> {
  const dataPath = resolveDataPath()
  try {
    const { mtimeMs, size } = await fs.stat(dataPath)
    return `${Math.round(mtimeMs)}-${size}`
  } catch {
    return '0'
  }
}
