import fs from 'fs/promises'
import path from 'path'

export type IdentidadeCandidato2026 = {
  sq: string
  numero: string
  cargo: string
  /** Nome de urna (DivulgaCand / TSE). */
  urna: string
  /** Nome civil / completo do registro. */
  nome: string
}

type PayloadDeputados = {
  candidatos: IdentidadeCandidato2026[]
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

function chave(cargo: string, numero: string): string {
  return `${cargo.trim().toLowerCase()}|${numero.trim()}`
}

let cache: {
  mtimeMs: number
  porChave: Map<string, IdentidadeCandidato2026>
  porSq: Map<string, IdentidadeCandidato2026>
} | null = null

async function carregar(): Promise<NonNullable<typeof cache>> {
  const dataPath = resolveDataPath()
  const { mtimeMs } = await fs.stat(dataPath)
  if (cache && cache.mtimeMs === mtimeMs) return cache
  const payload = JSON.parse(await fs.readFile(dataPath, 'utf8')) as PayloadDeputados
  const porChave = new Map<string, IdentidadeCandidato2026>()
  const porSq = new Map<string, IdentidadeCandidato2026>()
  for (const c of payload.candidatos ?? []) {
    if (!c?.sq || !c.numero || !c.cargo) continue
    const item: IdentidadeCandidato2026 = {
      sq: c.sq,
      numero: c.numero,
      cargo: c.cargo,
      urna: String(c.urna ?? '').trim(),
      nome: String(c.nome ?? '').trim(),
    }
    porChave.set(chave(c.cargo, c.numero), item)
    porSq.set(c.sq, item)
  }
  cache = { mtimeMs, porChave, porSq }
  return cache
}

/** Identidade TSE 2026 (urna + nome civil) por sequencial ou cargo+número. */
export async function identidadeCandidato2026(opts: {
  sq?: string | null
  cargo?: string
  numero?: string
}): Promise<IdentidadeCandidato2026 | null> {
  try {
    const maps = await carregar()
    if (opts.sq && maps.porSq.has(opts.sq)) return maps.porSq.get(opts.sq) ?? null
    if (opts.cargo && opts.numero) {
      return maps.porChave.get(chave(opts.cargo, opts.numero)) ?? null
    }
    return null
  } catch {
    return null
  }
}
