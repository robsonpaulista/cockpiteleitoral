'use client'

import Link from 'next/link'
import {
  ArrowLeft,
  Bookmark,
  Check,
  MapPin,
  Share2,
  SlidersHorizontal,
} from 'lucide-react'
import { CandidatoAvatar } from '@/components/candidato-avatar'
import {
  MapaCoberturaMunicipios,
  type MunicipioCobertura,
} from '@/components/mapa-cobertura-municipios'
import { Button, Card } from '@/components/ui'
import { nomeProprio } from '@/lib/comparativo-ui'
import { formatarPct2026, formatarVotos2026 } from '@/lib/resultado-secao-2026'

interface MapaEleitoralViewProps {
  candidato: {
    nome: string
    numero: string
    partido?: string
    cargo: string
    sq?: string
  }
  anoEleicao: string
  totalVotos: number
  municipiosComVoto: number
  totalMunicipios: number
  municipios: MunicipioCobertura[]
  canSave: boolean
  isSaved: boolean
  shareFeedback: boolean
  onBack: () => void
  onAlterarCandidato: () => void
  onToggleSave: () => void
  onShare: () => void
  onSelecionarMunicipio: (codigo: string) => void
}

export function MapaEleitoralView({
  candidato,
  anoEleicao,
  totalVotos,
  municipiosComVoto,
  totalMunicipios,
  municipios,
  canSave,
  isSaved,
  shareFeedback,
  onBack,
  onAlterarCandidato,
  onToggleSave,
  onShare,
  onSelecionarMunicipio,
}: MapaEleitoralViewProps) {
  const coberturaPct = totalMunicipios > 0 ? (municipiosComVoto / totalMunicipios) * 100 : 0
  const metaLinha = [
    candidato.partido,
    `Nº ${candidato.numero}`,
    nomeProprio(candidato.cargo),
    anoEleicao,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="cx-enter mx-auto w-full max-w-[1040px] space-y-4 pb-6 md:pb-2">
      {/* Header mobile padrão das novas telas */}
      <header className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar aos resultados eleitorais"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            href="/app"
            className="inline-flex min-w-0 items-center gap-2 rounded-cx-input pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <span className="inline-flex h-[20px] shrink-0 items-end gap-[3px]" aria-hidden="true">
              <span className="h-[9px] w-[4px] rounded-[1.5px] bg-gold" />
              <span className="h-[14px] w-[4px] rounded-[1.5px] bg-gold" />
              <span className="h-[20px] w-[4px] rounded-[1.5px] bg-gold" />
            </span>
            <span className="truncate font-display text-[14px] font-bold uppercase tracking-[0.03em] text-carbon">
              Cockpit Eleitoral
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {canSave ? (
            <button
              type="button"
              onClick={onToggleSave}
              aria-label={isSaved ? 'Remover dos salvos' : 'Salvar consulta'}
              aria-pressed={isSaved}
              className={[
                'inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-cx-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                isSaved ? 'bg-gold-soft text-gold-text' : 'text-carbon hover:bg-pure',
              ].join(' ')}
            >
              <Bookmark
                className="h-[19px] w-[19px]"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onShare}
            aria-label="Compartilhar consulta"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-carbon transition-colors duration-cx-press hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            {shareFeedback ? (
              <Check className="h-[19px] w-[19px] text-semantic-success" aria-hidden="true" />
            ) : (
              <Share2 className="h-[19px] w-[19px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Título + Voltar/Ações no desktop */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-1.5 hidden items-center gap-1.5 font-ui text-[13px] font-medium text-cx-slate transition-colors hover:text-carbon md:inline-flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Voltar aos resultados
          </button>
          <h1 className="font-display text-[26px] font-bold leading-[1.15] tracking-[-0.03em] text-carbon sm:text-[30px]">
            Mapa eleitoral
          </h1>
          <p className="mt-1 font-ui text-[14.5px] text-cx-slate sm:text-[15px]">
            Explore a distribuição geográfica dos votos.
          </p>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {canSave ? (
            <Button
              variant="secondary"
              onClick={onToggleSave}
              leftIcon={
                <Bookmark
                  className="h-4 w-4"
                  fill={isSaved ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              }
              className={isSaved ? 'border-gold/50 bg-gold-soft text-gold-text' : ''}
            >
              {isSaved ? 'Salvo' : 'Salvar'}
            </Button>
          ) : null}
          <Button
            variant="secondary"
            onClick={onShare}
            leftIcon={
              shareFeedback ? (
                <Check className="h-4 w-4 text-semantic-success" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )
            }
          >
            {shareFeedback ? 'Link copiado' : 'Compartilhar'}
          </Button>
        </div>
      </div>

      {/* Contexto compacto da consulta + Resumo territorial unificado */}
      <Card padding="md" className="space-y-3.5 sm:p-5">
        <div className="flex items-center gap-3">
          <CandidatoAvatar
            nome={candidato.nome}
            sq={candidato.sq}
            size="md"
            className="shrink-0 ring-1 ring-mist"
          />

          <div className="min-w-0 flex-1">
            <p className="font-display text-[16px] font-bold leading-snug text-carbon sm:text-[17px]">
              {nomeProprio(candidato.nome)}
            </p>
            <p className="mt-0.5 font-ui text-[12.5px] leading-snug text-cx-slate cx-tabular">
              {metaLinha}
            </p>
            <p className="mt-1 font-ui text-[13px] font-semibold text-carbon cx-tabular">
              {formatarVotos2026(totalVotos)}{' '}
              <span className="font-normal text-cx-slate">votos recebidos</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onAlterarCandidato}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-mist bg-cloud px-3.5 font-ui text-[13px] font-semibold text-carbon transition-colors duration-cx-press hover:border-cx-slate/35 hover:bg-pure focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Alterar
          </button>
        </div>

        {/* Resumo territorial compacto (sem 3 cards independentes) */}
        <div className="border-t border-mist/80 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 font-ui text-cx-slate">
              <MapPin className="h-4 w-4 text-gold-text" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-carbon cx-tabular">
                  {formatarVotos2026(municipiosComVoto)}
                </strong>{' '}
                de{' '}
                <strong className="font-semibold text-carbon cx-tabular">
                  {formatarVotos2026(totalMunicipios)}
                </strong>{' '}
                municípios com votos
              </span>
            </span>

            <span className="font-display text-[13.5px] font-bold text-carbon cx-tabular">
              {formatarPct2026(coberturaPct)}{' '}
              <span className="font-ui text-[12px] font-normal text-cx-slate">de cobertura</span>
            </span>
          </div>

          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cloud"
            role="img"
            aria-label={`Cobertura territorial de ${formatarPct2026(coberturaPct)}`}
          >
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-cx-ui ease-cx-out"
              style={{ width: `${Math.min(100, Math.max(0, coberturaPct))}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Mapa interativo + Legenda dinâmica + Bottom Sheet de município */}
      <MapaCoberturaMunicipios
        municipios={municipios}
        totalVotosCandidato={totalVotos}
        onSelecionarMunicipio={onSelecionarMunicipio}
      />
    </div>
  )
}
