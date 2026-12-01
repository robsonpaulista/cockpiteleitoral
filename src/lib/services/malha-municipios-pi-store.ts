import fs from 'fs/promises'
import path from 'path'
import type {
  GeoGeometry,
  MalhaMunicipioFeature,
  MalhaMunicipiosPiPayload,
} from '@/lib/geo-malha-pi'

type MalhaBruta = {
  type: 'FeatureCollection'
  features: Array<{
    type: 'Feature'
    geometry: GeoGeometry
    properties?: { codarea?: string | number; centroide?: [number, number] }
  }>
}

type MunicipioIbge = { id: number | string; nome: string }

function resolveGeoDir(): string {
  const fromEnv = process.env.GEO_PI_DIR?.trim()
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.resolve(process.cwd(), fromEnv)
  }
  return path.resolve(process.cwd(), '..', 'copilot 2026', 'lib', 'geo')
}

let cache: { mtimeKey: string; payload: MalhaMunicipiosPiPayload } | null = null

export async function carregarMalhaMunicipiosPi(): Promise<MalhaMunicipiosPiPayload> {
  const dir = resolveGeoDir()
  const malhaPath = path.join(dir, 'malha-municipios-pi.json')
  const ibgePath = path.join(dir, 'municipios-ibge-pi.json')

  const [malhaStat, ibgeStat] = await Promise.all([fs.stat(malhaPath), fs.stat(ibgePath)])
  const mtimeKey = `${malhaStat.mtimeMs}:${ibgeStat.mtimeMs}`
  if (cache && cache.mtimeKey === mtimeKey) return cache.payload

  const [malhaBruta, ibgeLista] = await Promise.all([
    fs.readFile(malhaPath, 'utf8').then((t) => JSON.parse(t) as MalhaBruta),
    fs.readFile(ibgePath, 'utf8').then((t) => JSON.parse(t) as MunicipioIbge[]),
  ])

  const nomes = new Map(ibgeLista.map((m) => [String(m.id), m.nome]))
  const features: MalhaMunicipioFeature[] = malhaBruta.features.map((f) => {
    const codarea = String(f.properties?.codarea ?? '')
    return {
      type: 'Feature',
      geometry: f.geometry,
      properties: {
        codarea,
        nm_mun: nomes.get(codarea) ?? '',
        centroide: f.properties?.centroide,
      },
    }
  })

  const payload: MalhaMunicipiosPiPayload = {
    type: 'FeatureCollection',
    features,
  }
  cache = { mtimeKey, payload }
  return payload
}

export async function versaoMalhaMunicipiosPi(): Promise<string> {
  const dir = resolveGeoDir()
  try {
    const [a, b] = await Promise.all([
      fs.stat(path.join(dir, 'malha-municipios-pi.json')),
      fs.stat(path.join(dir, 'municipios-ibge-pi.json')),
    ])
    return `"malha-pi-${Math.round(a.mtimeMs)}-${a.size}-${Math.round(b.mtimeMs)}-${b.size}"`
  } catch {
    return '"malha-pi-0"'
  }
}
