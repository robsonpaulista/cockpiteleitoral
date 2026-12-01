import fs from 'fs/promises'
import path from 'path'
import { normalizeMunicipioKey } from '@/lib/painel-cidade'

type DemografiaLinha = {
  municipio?: string
  populacao_censo_2022?: number
  populacao_estimada_ultimo_ano?: number
}

const DEFAULT_RELATIVE = path.join(
  '..',
  'copilot 2026',
  'data',
  'demografia-municipios-piaui.json',
)

function resolveDataPath(): string {
  const fromEnv = process.env.DEMOGRAFIA_MUNICIPIOS_PATH?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), DEFAULT_RELATIVE)
}

let cache: { mtimeMs: number; porNome: Map<string, number> } | null = null

/**
 * População por município (chave normalizada).
 * Preferência: censo 2022 (base das vagas 2024) → estimativa.
 */
export async function mapaPopulacaoMunicipios(): Promise<Map<string, number>> {
  const dataPath = resolveDataPath()
  try {
    const { mtimeMs } = await fs.stat(dataPath)
    if (cache && cache.mtimeMs === mtimeMs) return cache.porNome
    const bruto = JSON.parse(await fs.readFile(dataPath, 'utf8')) as DemografiaLinha[]
    const porNome = new Map<string, number>()
    for (const row of bruto) {
      const key = normalizeMunicipioKey(row.municipio || '')
      if (!key) continue
      const pop = row.populacao_censo_2022 || row.populacao_estimada_ultimo_ano || 0
      if (pop > 0) porNome.set(key, pop)
    }
    cache = { mtimeMs, porNome }
    return porNome
  } catch {
    return cache?.porNome ?? new Map()
  }
}

export async function populacaoMunicipio(nome: string): Promise<number | null> {
  const map = await mapaPopulacaoMunicipios()
  return map.get(normalizeMunicipioKey(nome)) ?? null
}
