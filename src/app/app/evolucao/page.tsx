import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { EvolucaoPanel } from '@/components/evolucao-panel'

export const metadata: Metadata = {
  title: 'Histórico político',
}

type Props = {
  searchParams: { cargo?: string; numero?: string }
}

export default async function EvolucaoPage({ searchParams }: Props) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <EvolucaoPanel
      userId={user?.id ?? null}
      initialCargo={searchParams.cargo?.trim() || ''}
      initialNumero={searchParams.numero?.trim() || ''}
    />
  )
}
