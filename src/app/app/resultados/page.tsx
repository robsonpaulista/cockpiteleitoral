import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ResultadosPanel } from '@/components/resultados-panel'

export const metadata: Metadata = {
  title: 'Resultados eleitorais',
}

export default async function ResultadosPage({
  searchParams,
}: {
  searchParams: { cargo?: string; candidato?: string }
}) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <ResultadosPanel
      userId={user?.id ?? null}
      initialCargo={searchParams.cargo}
      initialCandidato={searchParams.candidato}
    />
  )
}
