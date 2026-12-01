'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  ArrowLeftRight,
  Bookmark,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  History,
  MapPin,
  Trash2,
} from 'lucide-react'
import {
  getSavedConsultations,
  removeSavedConsultation,
  subscribeUserActivity,
  type ActivityModule,
  type UserConsultationRecord,
} from '@/lib/services/user-activity-store'
import { EmptyState, IconButton } from '@/components/ui'

interface SalvosViewProps {
  userId: string
}

function ModuleIcon({ module }: { module: ActivityModule }) {
  if (module === 'comparativos') {
    return <ArrowLeftRight className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  if (module === 'evolucao') {
    return <History className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  if (module === 'cidade') {
    return <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
  }
  return <ChartNoAxesColumnIncreasing className="h-[18px] w-[18px]" aria-hidden="true" />
}

export function SalvosView({ userId }: SalvosViewProps) {
  const [saved, setSaved] = useState<UserConsultationRecord[]>([])

  useEffect(() => {
    const sync = () => setSaved(getSavedConsultations(userId))
    sync()
    return subscribeUserActivity(sync)
  }, [userId])

  return (
    <div className="mx-auto w-full max-w-[840px] space-y-5">
      <header>
        <h1 className="font-display text-cx-page text-carbon sm:text-[28px]">Salvos</h1>
        <p className="mt-1 font-ui text-cx-body text-cx-slate">
          Atalhos guardados neste dispositivo para retomar suas consultas rapidamente.
        </p>
      </header>

      {saved.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5" aria-hidden="true" />}
          title="Nenhuma consulta salva ainda"
          description="Use o ícone de marcador na busca global para guardar candidatos, cidades ou cargos importantes."
          action={
            <Link
              href="/app/explorar"
              className="inline-flex min-h-[48px] items-center justify-center rounded-cx-button bg-gold px-5 font-ui text-[15px] font-semibold text-carbon transition-colors duration-cx-press hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              Explorar consultas
            </Link>
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {saved.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-1 rounded-[16px] border border-mist/85 bg-pure pr-2 shadow-[0_1px_3px_rgba(24,25,27,0.03)]"
            >
              <Link
                href={item.href}
                className="group flex min-h-[68px] min-w-0 flex-1 items-center gap-3.5 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-text">
                  <ModuleIcon module={item.module} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[15px] font-semibold text-carbon">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block truncate font-ui text-[13px] text-cx-slate">
                    {item.context}
                  </span>
                </span>
                <ChevronRight
                  className="h-[18px] w-[18px] shrink-0 text-cx-slate/70"
                  aria-hidden="true"
                />
              </Link>

              <IconButton
                size="sm"
                variant="ghost"
                aria-label={`Remover ${item.title} dos salvos`}
                icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                onClick={() => removeSavedConsultation(userId, item.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
