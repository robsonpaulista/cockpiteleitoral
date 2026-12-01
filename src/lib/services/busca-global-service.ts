import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'

export type SearchResultCategory = 'candidato' | 'cidade' | 'cargo'

export interface GlobalSearchItem {
  id: string
  category: SearchResultCategory
  title: string
  subtitle: string
  href: string
  moduleKey: 'resultados' | 'cidade'
}

export interface GlobalSearchGroupedResult {
  candidatos: GlobalSearchItem[]
  cidades: GlobalSearchItem[]
  cargos: GlobalSearchItem[]
  total: number
}

interface SearchIndex {
  candidatos: Array<{
    item: GlobalSearchItem
    searchable: string
  }>
  cidades: Array<{
    item: GlobalSearchItem
    searchable: string
  }>
  cargos: Array<{
    item: GlobalSearchItem
    searchable: string
  }>
}

let cachedIndex: SearchIndex | null = null
let inflightPromise: Promise<SearchIndex> | null = null

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function formatCargoLabel(cargo: string): string {
  return cargo
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

async function loadSearchIndex(): Promise<SearchIndex> {
  if (cachedIndex) return cachedIndex
  if (inflightPromise) return inflightPromise

  inflightPromise = (async () => {
    const [res2026, resCidades] = await Promise.all([
      fetch('/api/resultados/2026', { cache: 'no-store' }),
      fetch('/api/painel-cidade', { cache: 'no-store' }),
    ])

    if (!res2026.ok && !resCidades.ok) {
      throw new Error('Não foi possível consultar a base eleitoral no momento.')
    }

    const candidatosEntries: SearchIndex['candidatos'] = []
    const cargosMap = new Map<string, string>()

    if (res2026.ok) {
      const payload = (await res2026.json()) as ResultadoSecao2026Payload
      for (const c of payload.candidatos ?? []) {
        const cargoFormatado = formatCargoLabel(c.cargo)
        const cargoKey = normalizeSearchText(c.cargo)
        if (cargoKey && !cargosMap.has(cargoKey)) {
          cargosMap.set(cargoKey, cargoFormatado)
        }

        const subtitleParts = [c.partido, cargoFormatado, c.numero ? `Nº ${c.numero}` : ''].filter(
          Boolean,
        )
        const item: GlobalSearchItem = {
          id: `cand:${c.cargo}:${c.numero}`,
          category: 'candidato',
          title: c.nome,
          subtitle: subtitleParts.join(' · '),
          href: `/app/resultados?candidato=${encodeURIComponent(c.nome)}&cargo=${encodeURIComponent(c.cargo)}`,
          moduleKey: 'resultados',
        }

        candidatosEntries.push({
          item,
          searchable: normalizeSearchText(`${c.nome} ${c.partido} ${c.numero} ${c.cargo}`),
        })
      }
    }

    const cidadesEntries: SearchIndex['cidades'] = []
    if (resCidades.ok) {
      const data = (await resCidades.json()) as { municipios?: string[] }
      for (const municipio of data.municipios ?? []) {
        const item: GlobalSearchItem = {
          id: `cid:${normalizeSearchText(municipio)}`,
          category: 'cidade',
          title: municipio,
          subtitle: 'Painel político · Todos os cargos',
          href: `/app/cidade?municipio=${encodeURIComponent(municipio)}`,
          moduleKey: 'cidade',
        }
        cidadesEntries.push({
          item,
          searchable: normalizeSearchText(municipio),
        })
      }
    }

    const cargosEntries: SearchIndex['cargos'] = Array.from(cargosMap.entries()).map(
      ([cargoKey, label]) => ({
        item: {
          id: `cargo:${cargoKey}`,
          category: 'cargo',
          title: label,
          subtitle: 'Resultados eleitorais · Cenário 2026',
          href: `/app/resultados?cargo=${encodeURIComponent(label)}`,
          moduleKey: 'resultados',
        },
        searchable: cargoKey,
      }),
    )

    const built: SearchIndex = {
      candidatos: candidatosEntries,
      cidades: cidadesEntries,
      cargos: cargosEntries,
    }

    cachedIndex = built
    return built
  })()

  try {
    return await inflightPromise
  } finally {
    inflightPromise = null
  }
}

export async function searchGlobalElectoralData(
  rawQuery: string,
  limitPerGroup = 4,
): Promise<GlobalSearchGroupedResult> {
  const query = normalizeSearchText(rawQuery)
  if (!query) {
    return { candidatos: [], cidades: [], cargos: [], total: 0 }
  }

  const index = await loadSearchIndex()
  const tokens = query.split(/\s+/).filter(Boolean)

  const matches = (searchable: string): boolean =>
    tokens.every((token) => searchable.includes(token))

  const candidatos = index.candidatos
    .filter((entry) => matches(entry.searchable))
    .slice(0, limitPerGroup)
    .map((entry) => entry.item)

  const cidades = index.cidades
    .filter((entry) => matches(entry.searchable))
    .slice(0, limitPerGroup)
    .map((entry) => entry.item)

  const cargos = index.cargos
    .filter((entry) => matches(entry.searchable))
    .slice(0, limitPerGroup)
    .map((entry) => entry.item)

  return {
    candidatos,
    cidades,
    cargos,
    total: candidatos.length + cidades.length + cargos.length,
  }
}

export function clearGlobalSearchCache(): void {
  cachedIndex = null
  inflightPromise = null
}
