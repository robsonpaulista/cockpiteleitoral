import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SalvosView } from '@/components/home/salvos-view'

export const metadata: Metadata = {
  title: 'Salvos',
}

export default async function SalvosPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/app/salvos')

  return <SalvosView userId={user.id} />
}
