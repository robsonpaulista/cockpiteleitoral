'use client'

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ArrowRight, Crosshair, Layers, MapPin, Trophy, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { GeoGeometry, GeoPosition, MalhaMunicipiosPiPayload } from '@/lib/geo-malha-pi'
import { normalizeMunicipioKey } from '@/lib/painel-cidade'
import { formatarPct2026, formatarVotos2026 } from '@/lib/resultado-secao-2026'
import { fetchMalhaMunicipiosPi } from '@/lib/services/malha-municipios-pi'
import { formatarNomeTerritorio } from '@/lib/resultados-format'
import { buildJenksClassification, MAP_COLOR_ZERO } from '@/lib/jenks-breaks'
import { Button, Card, ErrorState, Skeleton } from '@/components/ui'

export type MunicipioCobertura = {
  codigo: string
  nome: string
  votos: number
  pctTotal?: number
  secoes?: number
  secoesComVoto?: number
  /** Quando explicitamente verdadeiro, indica ausência de dados na base (diferente de 0 votos). */
  semDados?: boolean
}

type Props = {
  municipios: MunicipioCobertura[]
  totalVotosCandidato?: number
  /** Quando true, municípios da malha ausentes em `municipios` são tratados como "sem dados" (hachura); caso contrário, como 0 votos. */
  tratarAusentesComoSemDados?: boolean
  onSelecionarMunicipio?: (codigo: string) => void
  className?: string
}

const VIEW_W = 340
const VIEW_H = 380
const PAD = 10
const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 0.65

type BBox = { minLon: number; maxLon: number; minLat: number; maxLat: number }

function walkPositions(geom: GeoGeometry, fn: (p: GeoPosition) => void) {
  if (geom.type === 'Polygon') {
    for (const ring of geom.coordinates) for (const p of ring) fn(p)
    return
  }
  for (const poly of geom.coordinates) {
    for (const ring of poly) for (const p of ring) fn(p)
  }
}

function bboxFromMalha(malha: MalhaMunicipiosPiPayload): BBox {
  let minLon = Infinity
  let maxLon = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity
  const features = Array.isArray(malha.features) ? malha.features : []
  for (const f of features) {
    walkPositions(f.geometry, ([lon, lat]) => {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    })
  }
  return { minLon, maxLon, minLat, maxLat }
}

function projectFactory(bbox: BBox) {
  const w = bbox.maxLon - bbox.minLon || 1
  const h = bbox.maxLat - bbox.minLat || 1
  const innerW = VIEW_W - PAD * 2
  const innerH = VIEW_H - PAD * 2
  const scale = Math.min(innerW / w, innerH / h)
  const usedW = w * scale
  const usedH = h * scale
  const ox = PAD + (innerW - usedW) / 2
  const oy = PAD + (innerH - usedH) / 2
  return (lon: number, lat: number): [number, number] => {
    const x = ox + (lon - bbox.minLon) * scale
    const y = oy + (bbox.maxLat - lat) * scale
    return [x, y]
  }
}

function ringToPath(ring: GeoPosition[], project: (lon: number, lat: number) => [number, number]) {
  if (ring.length === 0) return ''
  const parts: string[] = []
  ring.forEach(([lon, lat], i) => {
    const [x, y] = project(lon, lat)
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
  })
  parts.push('Z')
  return parts.join(' ')
}

function geometryToPath(
  geom: GeoGeometry,
  project: (lon: number, lat: number) => [number, number],
): string {
  if (geom.type === 'Polygon') {
    return geom.coordinates.map((ring) => ringToPath(ring, project)).join(' ')
  }
  return geom.coordinates
    .flatMap((poly) => poly.map((ring) => ringToPath(ring, project)))
    .join(' ')
}

interface MapFeatureItem {
  key: string
  nome: string
  path: string
  votos: number | null
  pctTotal: number
  secoes: number | null
  secoesComVoto: number | null
  ranking: number | null
  codigoTse: string | null
  semDados: boolean
}

let malhaCache: MalhaMunicipiosPiPayload | null = null

export function MapaCoberturaMunicipios({
  municipios,
  totalVotosCandidato,
  tratarAusentesComoSemDados = false,
  onSelecionarMunicipio,
  className = '',
}: Props) {
  const [malha, setMalha] = useState<MalhaMunicipiosPiPayload | null>(malhaCache)
  const [erro, setErro] = useState<string | null>(null)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  // Controles de zoom e deslocamento (pan)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const dragRef = useRef<{
    active: boolean
    moved: boolean
    startX: number
    startY: number
    originX: number
    originY: number
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 })

  useEffect(() => {
    if (malhaCache && Array.isArray(malhaCache.features) && malhaCache.features.length > 0) {
      setMalha(malhaCache)
      return
    }
    malhaCache = null
    let alive = true
    fetchMalhaMunicipiosPi()
      .then((payload) => {
        if (!Array.isArray(payload.features) || payload.features.length === 0) {
          throw new Error('Malha territorial indisponível no momento.')
        }
        malhaCache = payload
        if (alive) {
          setErro(null)
          setMalha(payload)
        }
      })
      .catch((e: unknown) => {
        malhaCache = null
        if (alive) {
          setMalha(null)
          setErro(e instanceof Error ? e.message : 'Falha ao carregar mapa eleitoral.')
        }
      })
    return () => {
      alive = false
    }
  }, [])

  // Fecha o bottom sheet ao pressionar Escape
  useEffect(() => {
    if (!selectedKey) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setSelectedKey(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [selectedKey])

  // Limpa seleção quando o conjunto de municípios muda (ex.: troca de candidato)
  useEffect(() => {
    setSelectedKey(null)
  }, [municipios])

  const totalVotos = useMemo(() => {
    if (typeof totalVotosCandidato === 'number') return totalVotosCandidato
    return municipios.reduce((acc, m) => acc + (m.votos > 0 ? m.votos : 0), 0)
  }, [municipios, totalVotosCandidato])

  // Ranking municipal apenas entre municípios com votos > 0
  const rankingPorNome = useMemo(() => {
    const ordenados = [...municipios]
      .filter((m) => !m.semDados && m.votos > 0)
      .sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome, 'pt-BR'))
    const rankMap = new Map<string, number>()
    ordenados.forEach((m, index) => {
      rankMap.set(normalizeMunicipioKey(m.nome), index + 1)
    })
    return { rankMap, totalComVoto: ordenados.length }
  }, [municipios])

  const porNome = useMemo(() => {
    const map = new Map<string, MunicipioCobertura>()
    for (const m of municipios) {
      map.set(normalizeMunicipioKey(m.nome), m)
    }
    return map
  }, [municipios])

  // Classificação dinâmica Fisher-Jenks memorizada sobre os valores positivos válidos
  const classification = useMemo(() => {
    const valoresPositivos = municipios
      .filter((m) => !m.semDados && m.votos > 0)
      .map((m) => m.votos)
    return buildJenksClassification(valoresPositivos, 4)
  }, [municipios])

  const features: MapFeatureItem[] = useMemo(() => {
    if (!malha || !Array.isArray(malha.features) || malha.features.length === 0) return []
    const bbox = bboxFromMalha(malha)
    const project = projectFactory(bbox)
    const baseVazia = municipios.length === 0

    return malha.features.map((f) => {
      const nome = f.properties.nm_mun
      const normKey = normalizeMunicipioKey(nome)
      const hit = porNome.get(normKey)

      const semDados = Boolean(
        hit?.semDados || (tratarAusentesComoSemDados && !hit) || (baseVazia && tratarAusentesComoSemDados),
      )
      const votos = semDados ? null : (hit?.votos ?? 0)
      const pctTotal =
        votos && totalVotos > 0
          ? (hit?.pctTotal ?? (votos / totalVotos) * 100)
          : 0

      return {
        key: f.properties.codarea || nome,
        nome,
        path: geometryToPath(f.geometry, project),
        votos,
        pctTotal,
        secoes: hit?.secoes ?? null,
        secoesComVoto: hit?.secoesComVoto ?? null,
        ranking: votos && votos > 0 ? (rankingPorNome.rankMap.get(normKey) ?? null) : null,
        codigoTse: hit?.codigo ?? null,
        semDados,
      }
    })
  }, [malha, municipios.length, porNome, rankingPorNome.rankMap, totalVotos, tratarAusentesComoSemDados])

  const hasSemDados = useMemo(() => features.some((f) => f.semDados), [features])
  const selectedFeature = useMemo(
    () => (selectedKey ? features.find((f) => f.key === selectedKey) ?? null : null),
    [features, selectedKey],
  )

  // Limites seguros de pan conforme o zoom atual
  function clampPan(nextX: number, nextY: number, currentZoom: number) {
    if (currentZoom <= 1) return { x: 0, y: 0 }
    const maxOffsetX = ((currentZoom - 1) * VIEW_W) / (2 * currentZoom)
    const maxOffsetY = ((currentZoom - 1) * VIEW_H) / (2 * currentZoom)
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    }
  }

  function handleZoomIn() {
    setZoom((prev) => {
      const next = Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2)))
      setPan((p) => clampPan(p.x, p.y, next))
      return next
    })
  }

  function handleZoomOut() {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)))
      setPan((p) => clampPan(p.x, p.y, next))
      return next
    })
  }

  function handleResetView() {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  function handlePointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (zoom <= 1) return
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    }
  }

  function handlePointerMove(e: ReactPointerEvent<SVGSVGElement>) {
    if (!dragRef.current.active || zoom <= 1) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true
    }
    const factor = 1 / zoom
    setPan(clampPan(dragRef.current.originX + dx * factor, dragRef.current.originY + dy * factor, zoom))
  }

  function handlePointerUp() {
    dragRef.current.active = false
  }

  const viewBox = useMemo(() => {
    const w = VIEW_W / zoom
    const h = VIEW_H / zoom
    const x = (VIEW_W - w) / 2 - pan.x
    const y = (VIEW_H - h) / 2 - pan.y
    return `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`
  }, [pan.x, pan.y, zoom])

  if (erro) {
    return (
      <ErrorState
        compact
        message={erro}
        className={className}
      />
    )
  }

  return (
    <div className={['space-y-4', className].filter(Boolean).join(' ')}>
      {/* Protagonista: Mapa interativo */}
      <Card padding="none" className="relative overflow-hidden bg-[#F8F9FA]">
        {/* Controles discretos de zoom e centralização */}
        <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Aproximar mapa"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-mist bg-pure/95 text-carbon shadow-cx-subtle backdrop-blur-sm transition-colors duration-cx-press hover:bg-pure disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <ZoomIn className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Afastar mapa"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-mist bg-pure/95 text-carbon shadow-cx-subtle backdrop-blur-sm transition-colors duration-cx-press hover:bg-pure disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <ZoomOut className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            disabled={zoom <= MIN_ZOOM && pan.x === 0 && pan.y === 0}
            aria-label="Restaurar enquadramento original do mapa"
            title="Centralizar mapa"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] border border-mist bg-pure/95 text-carbon shadow-cx-subtle backdrop-blur-sm transition-colors duration-cx-press hover:bg-pure disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <Crosshair className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        {/* Área do SVG */}
        <div className="relative px-2 py-3 sm:px-4 sm:py-4">
          {!malha ? (
            <div className="flex h-[340px] flex-col items-center justify-center gap-3 sm:h-[400px]">
              <Skeleton rounded="lg" className="h-[260px] w-[220px]" />
              <p className="font-ui text-[13px] text-cx-slate">Carregando malha territorial…</p>
            </div>
          ) : (
            <svg
              viewBox={viewBox}
              role="img"
              aria-label="Mapa eleitoral interativo por município"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={[
                'mx-auto block h-[360px] w-full select-none sm:h-[430px] lg:h-[480px]',
                zoom > 1 ? 'cursor-grab touch-none active:cursor-grabbing' : '',
              ].join(' ')}
            >
              <defs>
                {/* Hachura discreta para ausência de dados (diferente de 0 votos) */}
                <pattern
                  id="cx-map-nodata"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="#F3F4F6" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#CBD5E1" strokeWidth="1.4" />
                </pattern>
              </defs>

              {features.map((f) => {
                const result = classification.classify(f.votos)
                const isSelected = selectedKey === f.key
                const isHovered = hoveredKey === f.key
                const baseStroke = result.kind === 'class' ? '#FFFFFF' : '#D5D8DC'
                const strokeColor = isSelected
                  ? '#18191B'
                  : isHovered
                    ? '#18191B'
                    : baseStroke
                const strokeWidth = isSelected
                  ? 1.5 / Math.sqrt(zoom)
                  : isHovered
                    ? 1.0 / Math.sqrt(zoom)
                    : 0.45 / Math.sqrt(zoom)

                return (
                  <path
                    key={f.key}
                    d={f.path}
                    fill={result.color}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeLinejoin="round"
                    className="cursor-pointer transition-[fill,stroke] duration-200 ease-cx-out motion-reduce:transition-none"
                    onMouseEnter={() => setHoveredKey(f.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    onClick={() => {
                      if (dragRef.current.moved) {
                        dragRef.current.moved = false
                        return
                      }
                      setSelectedKey(f.key)
                    }}
                  >
                    <title>
                      {formatarNomeTerritorio(f.nome)}
                      {f.semDados
                        ? ' · sem dados'
                        : f.votos && f.votos > 0
                          ? ` · ${formatarVotos2026(f.votos)} votos`
                          : ' · sem votos'}
                    </title>
                  </path>
                )
              })}

              {/* Renderiza novamente o contorno do município selecionado no topo para destaque nítido */}
              {selectedFeature ? (
                <path
                  d={selectedFeature.path}
                  fill="none"
                  stroke="#18191B"
                  strokeWidth={1.75 / Math.sqrt(zoom)}
                  strokeLinejoin="round"
                  className="pointer-events-none"
                />
              ) : null}
            </svg>
          )}
        </div>

        {/* Legenda dinâmica integrada ao próprio card do mapa */}
        <div className="space-y-2.5 border-t border-mist/80 bg-pure px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[14px] font-bold tracking-[-0.015em] text-carbon">
              Intensidade de votação
            </h3>
            <span className="font-ui text-[11.5px] text-cx-slate">
              Toque em um município
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
            {classification.classes.map((cls) => (
              <span
                key={cls.index}
                className="inline-flex min-w-0 items-center gap-2 font-ui text-[12.5px] text-carbon cx-tabular"
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-[4px] ring-1 ring-black/10"
                  style={{ backgroundColor: cls.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{cls.label}</span>
              </span>
            ))}

            <span className="inline-flex min-w-0 items-center gap-2 font-ui text-[12.5px] text-cx-slate">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-[4px] ring-1 ring-black/10"
                style={{ backgroundColor: MAP_COLOR_ZERO }}
                aria-hidden="true"
              />
              <span className="truncate">Sem votos (0)</span>
            </span>

            {hasSemDados ? (
              <span className="inline-flex min-w-0 items-center gap-2 font-ui text-[12.5px] text-cx-slate">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-[4px] ring-1 ring-black/10"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(45deg, #F3F4F6, #F3F4F6 2px, #CBD5E1 2px, #CBD5E1 3.5px)',
                  }}
                  aria-hidden="true"
                />
                <span className="truncate">Sem dados</span>
              </span>
            ) : null}
          </div>

          <p className="font-ui text-[11.5px] leading-[1.45] text-cx-slate">
            Escala ajustada à votação do candidato selecionado. As intensidades refletem a distribuição relativa desta consulta.
          </p>
        </div>
      </Card>

      {/* Bottom Sheet compacto de detalhes do município selecionado */}
      {selectedFeature ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="map-municipio-sheet-title"
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 sm:px-4"
          style={{
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          <div className="cx-enter w-full max-w-[520px] rounded-[20px] border border-mist bg-pure p-5 shadow-[0_-8px_36px_rgba(24,25,27,0.22)]">
            {/* Handle mobile */}
            <div className="mb-3 flex justify-center sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-mist" />
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-text">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h4
                    id="map-municipio-sheet-title"
                    className="truncate font-display text-[19px] font-bold tracking-[-0.02em] text-carbon"
                  >
                    {formatarNomeTerritorio(selectedFeature.nome)}
                  </h4>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedKey(null)}
                aria-label="Fechar detalhes do município"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cx-slate transition-colors duration-cx-press hover:bg-cloud hover:text-carbon focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {selectedFeature.semDados ? (
              <p className="mt-3 font-ui text-[14px] text-cx-slate">
                Não há dados disponíveis para este município na base consultada.
              </p>
            ) : selectedFeature.votos === 0 || selectedFeature.votos == null ? (
              <p className="mt-3 font-ui text-[14px] text-cx-slate">
                O candidato não registrou votos neste município.
              </p>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-[14px] bg-cloud/85 p-3.5 sm:grid-cols-3">
                  <div>
                    <p className="font-ui text-[11.5px] text-cx-slate">Votos no município</p>
                    <p className="mt-0.5 font-display text-[20px] font-bold text-carbon cx-tabular">
                      {formatarVotos2026(selectedFeature.votos)}
                    </p>
                  </div>

                  <div>
                    <p className="font-ui text-[11.5px] text-cx-slate">Do total do candidato</p>
                    <p className="mt-0.5 font-display text-[20px] font-bold text-gold-text cx-tabular">
                      {formatarPct2026(selectedFeature.pctTotal)}
                    </p>
                  </div>

                  {selectedFeature.ranking != null ? (
                    <div className="col-span-2 flex items-center justify-between gap-2 border-t border-mist/80 pt-2.5 sm:col-span-1 sm:block sm:border-t-0 sm:pt-0">
                      <p className="inline-flex items-center gap-1 font-ui text-[11.5px] text-cx-slate">
                        <Trophy className="h-3.5 w-3.5 text-gold-text" aria-hidden="true" />
                        Ranking municipal
                      </p>
                      <p className="font-display text-[16px] font-bold text-carbon cx-tabular sm:mt-0.5 sm:text-[18px]">
                        {selectedFeature.ranking}º
                        <span className="font-ui text-[12px] font-normal text-cx-slate">
                          {' '}
                          de {rankingPorNome.totalComVoto}
                        </span>
                      </p>
                    </div>
                  ) : null}
                </div>

                {selectedFeature.secoesComVoto != null ? (
                  <p className="mt-3 inline-flex items-center gap-1.5 font-ui text-[13px] text-cx-slate cx-tabular">
                    <Layers className="h-4 w-4 text-cx-slate" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold text-carbon">
                        {formatarVotos2026(selectedFeature.secoesComVoto)}
                      </strong>
                      {selectedFeature.secoes != null
                        ? ` de ${formatarVotos2026(selectedFeature.secoes)}`
                        : ''}{' '}
                      seções com votos
                    </span>
                  </p>
                ) : null}

                {selectedFeature.codigoTse && onSelecionarMunicipio ? (
                  <div className="mt-4">
                    <Button
                      variant="primary"
                      size="md"
                      fullWidth
                      rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                      onClick={() => {
                        const cod = selectedFeature.codigoTse
                        setSelectedKey(null)
                        if (cod) onSelecionarMunicipio(cod)
                      }}
                    >
                      Ver resultados do município
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
