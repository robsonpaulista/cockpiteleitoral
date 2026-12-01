import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { HomeExperience } from '@/components/home/home-experience'

export const metadata: Metadata = {
  title: 'Início',
}

export default async function AppHomePage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/app')

  return <HomeExperience userId={user.id} email={user.email} />
}
