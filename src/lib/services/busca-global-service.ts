import type { ResultadoSecao2026Payload } from '@/lib/resultado-secao-2026'

export type SearchResultCategory = 'candidato' | 'cidade' | 'cargo' | 'partido'

export interface GlobalSearchItem {
  id: string
  category: SearchResultCategory
  title: string
  subtitle: string
  href: string
  moduleKey: 'resultados' | 'cidade'
  sq?: string
  cargo?: string
  numero?: string
  partido?: string
}

export interface GlobalSearchGroupedResult {
  candidatos: GlobalSearchItem[]
  cidades: GlobalSearchItem[]
  partidos: GlobalSearchItem[]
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
  partidos: Array<{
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
    const partidosCount = new Map<string, number>()

    if (res2026.ok) {
      const payload = (await res2026.json()) as ResultadoSecao2026Payload
      for (const c of payload.candidatos ?? []) {
        const cargoFormatado = formatCargoLabel(c.cargo)
        const cargoKey = normalizeSearchText(c.cargo)
        if (cargoKey && !cargosMap.has(cargoKey)) {
          cargosMap.set(cargoKey, cargoFormatado)
        }
        const partidoSigla = c.partido?.trim().toUpperCase()
        if (partidoSigla) {
          partidosCount.set(partidoSigla, (partidosCount.get(partidoSigla) ?? 0) + 1)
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
          sq: c.sq,
          cargo: c.cargo,
          numero: c.numero,
          partido: c.partido,
        }

        candidatosEntries.push({
          item,
          searchable: normalizeSearchText(`${c.nome} ${c.partido} ${c.numero} ${c.cargo}`),
        })
      }
    }

    const cidadesEntries: SearchIndex['cidades'] = []
    if (resCidades.ok) {
      const data = (await resCidades.json()) as {
        municipios?: Array<string | { nome: string; codigo: string }>
      }
      for (const rawMun of data.municipios ?? []) {
        const municipio = typeof rawMun === 'string' ? rawMun : rawMun.nome
        if (!municipio) continue
        const item: GlobalSearchItem = {
          id: `cid:${normalizeSearchText(municipio)}`,
          category: 'cidade',
          title: municipio,
          subtitle: 'Município · PI',
          href: `/app/cidade?municipio=${encodeURIComponent(municipio)}`,
          moduleKey: 'cidade',
        }
        cidadesEntries.push({
          item,
          searchable: normalizeSearchText(municipio),
        })
      }
    }

    const partidosEntries: SearchIndex['partidos'] = Array.from(partidosCount.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
      .map(([sigla, count]) => ({
        item: {
          id: `partido:${sigla}`,
          category: 'partido',
          title: sigla,
          subtitle: `${count} ${count === 1 ? 'candidatura' : 'candidaturas'} em 2026 · Ver no Painel por cidade`,
          href: '/app/cidade',
          moduleKey: 'cidade',
          partido: sigla,
        },
        searchable: normalizeSearchText(`${sigla} partido`),
      }))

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
      partidos: partidosEntries,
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
    return { candidatos: [], cidades: [], partidos: [], cargos: [], total: 0 }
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

  const partidos = index.partidos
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
    partidos,
    cargos,
    total: candidatos.length + cidades.length + partidos.length + cargos.length,
  }
}

export async function resolveCandidatosSqById(): Promise<Record<string, string>> {
  const index = await loadSearchIndex()
  const map: Record<string, string> = {}
  for (const entry of index.candidatos) {
    if (entry.item.sq) {
      map[entry.item.id] = entry.item.sq
    }
  }
  return map
}

export function clearGlobalSearchCache(): void {
  cachedIndex = null
  inflightPromise = null
}
