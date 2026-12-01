import type { Metadata } from 'next'
import { BrandIntro } from '@/components/brand-intro'
import { LoginExperience } from '@/components/login-experience'

export const metadata: Metadata = {
  title: 'Entrar',
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string }
}) {
  return (
    <>
      <BrandIntro />
      <LoginExperience nextPath={searchParams.next || '/app/resultados'} />
    </>
  )
}
