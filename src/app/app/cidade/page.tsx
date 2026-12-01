import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { PainelCidadePanel } from '@/components/painel-cidade-panel'

export const metadata: Metadata = {
  title: 'Painel por cidade',
}

type Props = {
  searchParams: { municipio?: string }
}

export default async function CidadePage({ searchParams }: Props) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <PainelCidadePanel
      userId={user?.id ?? null}
      initialMunicipio={searchParams.municipio?.trim() || ''}
    />
  )
}
