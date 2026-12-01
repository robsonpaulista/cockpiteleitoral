import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ExplorarView } from '@/components/home/explorar-view'

export const metadata: Metadata = {
  title: 'Explorar',
}

export default async function ExplorarPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/app/explorar')

  return <ExplorarView userId={user.id} />
}
