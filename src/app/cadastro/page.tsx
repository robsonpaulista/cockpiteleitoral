import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth-shell'
import { AuthForm } from '@/components/auth-form'

export const metadata: Metadata = {
  title: 'Criar conta',
}

type Props = {
  searchParams: { plano?: string; ciclo?: string }
}

export default function CadastroPage({ searchParams }: Props) {
  return (
    <AuthShell
      title="Criar conta"
      subtitle="Cadastre-se para começar. O pagamento Asaas entra na etapa seguinte."
    >
      <AuthForm mode="cadastro" plano={searchParams.plano} ciclo={searchParams.ciclo} />
    </AuthShell>
  )
}
