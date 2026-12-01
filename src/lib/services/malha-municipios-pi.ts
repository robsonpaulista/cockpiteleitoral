import type { MalhaMunicipiosPiPayload } from '@/lib/geo-malha-pi'

export async function fetchMalhaMunicipiosPi(): Promise<MalhaMunicipiosPiPayload> {
  const res = await fetch('/api/geo/malha-municipios-pi', { cache: 'force-cache' })
  const json = (await res.json()) as MalhaMunicipiosPiPayload & { error?: string }
  if (!res.ok) throw new Error(json.error || 'Erro ao carregar malha municipal')
  return json
}
