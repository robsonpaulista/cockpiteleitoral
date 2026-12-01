import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ContaView } from '@/components/home/conta-view'

export const metadata: Metadata = {
  title: 'Conta',
}

export default async function ContaPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/app/conta')

  return <ContaView userId={user.id} email={user.email} />
}
