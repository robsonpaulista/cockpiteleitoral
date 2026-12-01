import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppShell } from '@/components/app-shell'
import { BrandIntro } from '@/components/brand-intro'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?next=/app')

  return (
    <>
      <BrandIntro />
      <AppShell userId={user.id} email={user.email}>
        {children}
      </AppShell>
    </>
  )
}
