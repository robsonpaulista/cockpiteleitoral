import type { MalhaMunicipiosPiPayload } from '@/lib/geo-malha-pi'

function isMalhaPayload(value: unknown): value is MalhaMunicipiosPiPayload {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { type?: unknown; features?: unknown }
  return candidate.type === 'FeatureCollection' && Array.isArray(candidate.features)
}

export async function fetchMalhaMunicipiosPi(): Promise<MalhaMunicipiosPiPayload> {
  const res = await fetch('/api/geo/malha-municipios-pi', { cache: 'no-store' })
  let json: unknown
  try {
    json = await res.json()
  } catch {
    throw new Error('Falha ao carregar mapa eleitoral.')
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Sessão expirada. Entre novamente para carregar o mapa.')
    }
    const message =
      json && typeof json === 'object' && 'error' in json && typeof json.error === 'string'
        ? json.error
        : 'Erro ao carregar malha municipal'
    throw new Error(message)
  }

  if (!isMalhaPayload(json) || json.features.length === 0) {
    throw new Error('Malha territorial indisponível no momento.')
  }

  return json
}
