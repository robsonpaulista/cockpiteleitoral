import type { Metadata } from 'next'
import { EvolucaoPanel } from '@/components/evolucao-panel'

export const metadata: Metadata = {
  title: 'Evolução',
}

type Props = {
  searchParams: { cargo?: string; numero?: string }
}

export default function EvolucaoPage({ searchParams }: Props) {
  return (
    <EvolucaoPanel
      initialCargo={searchParams.cargo?.trim() || ''}
      initialNumero={searchParams.numero?.trim() || ''}
    />
  )
}
