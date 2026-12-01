/** Tipos da malha municipal do Piauí (IBGE, resolução baixa). */

export type GeoPosition = [number, number]

export type GeoPolygon = {
  type: 'Polygon'
  coordinates: GeoPosition[][]
}

export type GeoMultiPolygon = {
  type: 'MultiPolygon'
  coordinates: GeoPosition[][][]
}

export type GeoGeometry = GeoPolygon | GeoMultiPolygon

export type MalhaMunicipioFeature = {
  type: 'Feature'
  geometry: GeoGeometry
  properties: {
    codarea: string
    nm_mun: string
    centroide?: GeoPosition
  }
}

export type MalhaMunicipiosPiPayload = {
  type: 'FeatureCollection'
  features: MalhaMunicipioFeature[]
}
