'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { corCandidato, corTextoSobreCandidato, nomeProprio } from '@/lib/comparativo-ui'

type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

const SIZE: Record<Size, string> = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-9 w-9 text-[11px]',
  lg: 'h-11 w-11 text-[13px]',
  xl: 'h-16 w-16 text-[16px]',
}

type Props = {
  nome: string
  sq?: string | null
  ano?: '2024' | '2026'
  /** Cor de fallback (posição na comparação) ou índice genérico. */
  corPosicao?: number
  size?: Size
  className?: string
  /** Preview ampliado (hover no desktop / toque no mobile). Imagem em tamanho real, sem scale CSS. */
  previewHover?: boolean
  /** Ponto amarelo: candidato com histórico em eleições anteriores. */
  marcadorHistorico?: boolean
}

function iniciais(nome: string): string {
  const partes = nomeProprio(nome).split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0] ?? ''}${partes[partes.length - 1]?.[0] ?? ''}`.toUpperCase()
}

type PreviewPos = { top: number; left: number; mode: 'anchor' | 'center' }

function posicionarPreview(caixa: DOMRect): PreviewPos {
  const largura = 138
  const altura = 192
  const margem = 8
  let left = caixa.right + margem
  let top = caixa.top - margem
  if (left + largura > window.innerWidth - margem) {
    left = Math.max(margem, caixa.left - largura - margem)
  }
  if (top + altura > window.innerHeight - margem) {
    top = window.innerHeight - altura - margem
  }
  if (top < margem) top = margem
  return { top, left, mode: 'anchor' }
}

function isTouchPrimary(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(hover: none), (pointer: coarse)').matches
}

export function CandidatoAvatar({
  nome,
  sq,
  ano = '2026',
  corPosicao = 0,
  size = 'sm',
  className = '',
  previewHover = true,
  marcadorHistorico = false,
}: Props) {
  const [falhou, setFalhou] = useState(false)
  const [preview, setPreview] = useState<PreviewPos | null>(null)
  const miniaturaRef = useRef<HTMLImageElement>(null)
  const sequencial = sq?.trim() ?? ''
  const temFoto = !falhou && /^\d{10,14}$/.test(sequencial)
  const src = temFoto ? `/api/candidatos-foto/${ano}/${sequencial}` : null
  const anel = marcadorHistorico ? 'ring-2 ring-yellow' : 'ring-1 ring-graphite/10'

  useEffect(() => {
    if (!preview || preview.mode !== 'center') return
    const fechar = () => setPreview(null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fechar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [preview])

  function abrirPreview(mode: 'anchor' | 'center') {
    if (!previewHover || !miniaturaRef.current) return
    if (mode === 'center') {
      setPreview({ top: 0, left: 0, mode: 'center' })
      return
    }
    setPreview(posicionarPreview(miniaturaRef.current.getBoundingClientRect()))
  }

  const marcador = marcadorHistorico ? (
    <span
      title="Participou de eleições anteriores"
      aria-hidden
      className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-yellow ring-1 ring-white"
    />
  ) : null

  if (src) {
    return (
      <span className="relative inline-flex shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={miniaturaRef}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFalhou(true)}
          onMouseEnter={() => {
            if (!previewHover || isTouchPrimary()) return
            abrirPreview('anchor')
          }}
          onMouseLeave={() => {
            if (isTouchPrimary()) return
            setPreview(null)
          }}
          onClick={(e) => {
            if (!previewHover || !isTouchPrimary()) return
            e.preventDefault()
            e.stopPropagation()
            if (preview) {
              setPreview(null)
              return
            }
            abrirPreview('center')
          }}
          className={`${SIZE[size]} shrink-0 rounded-full object-cover ${anel} ${className}`}
        />
        {marcador}
        {preview && typeof document !== 'undefined'
          ? createPortal(
              preview.mode === 'center' ? (
                <button
                  type="button"
                  aria-label="Fechar foto"
                  className="fixed inset-0 z-[200] flex items-center justify-center bg-graphite/55 p-6 backdrop-blur-[2px]"
                  onClick={() => setPreview(null)}
                >
                  <span
                    className="overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_-16px_rgba(36,38,41,0.55)] ring-1 ring-white/20"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt=""
                      className="block max-h-[70vh] w-auto max-w-[min(280px,80vw)]"
                    />
                  </span>
                </button>
              ) : (
                <span
                  className="pointer-events-none fixed z-[200] overflow-hidden rounded-xl bg-white shadow-[0_16px_40px_-12px_rgba(36,38,41,0.45)] ring-1 ring-graphite/10"
                  style={{ top: preview.top, left: preview.left }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="block h-48 w-auto max-w-none" />
                </span>
              ),
              document.body,
            )
          : null}
      </span>
    )
  }

  return (
    <span className="relative inline-flex shrink-0">
      <span
        aria-hidden
        className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${anel} ${SIZE[size]} ${className}`}
        style={{
          backgroundColor: corCandidato(corPosicao),
          color: corTextoSobreCandidato(corPosicao),
        }}
      >
        {iniciais(nome)}
      </span>
      {marcador}
    </span>
  )
}

export function urlFotoCandidato(sq: string | null | undefined, ano: '2024' | '2026' = '2026'): string | null {
  const sequencial = sq?.trim() ?? ''
  if (!/^\d{10,14}$/.test(sequencial)) return null
  return `/api/candidatos-foto/${ano}/${sequencial}`
}
