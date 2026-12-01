import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { ComparativosPanel } from '@/components/comparativos-panel'

export const metadata: Metadata = {
  title: 'Comparativo entre candidatos',
}

export default async function ComparativosPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return <ComparativosPanel userId={user?.id ?? null} />
}
