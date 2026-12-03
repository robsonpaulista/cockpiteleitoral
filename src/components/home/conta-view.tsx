'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ChevronRight, CreditCard, LogOut, Presentation, ShieldCheck, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { startCockpitDemo } from '@/components/demo/demo-steps'
import { clearUserActivity } from '@/lib/services/user-activity-store'
import { clearGlobalSearchCache } from '@/lib/services/busca-global-service'
import { Badge, Button, Card } from '@/components/ui'

interface ContaViewProps {
  userId: string
  email?: string | null
}

export function ContaView({ userId, email }: ContaViewProps) {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState<boolean>(false)

  async function handleLogout() {
    setSigningOut(true)
    try {
      clearUserActivity(userId)
      clearGlobalSearchCache()
      const supabase = createClient()
      await supabase.auth.signOut()
      router.replace('/login')
      router.refresh()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[640px] space-y-5">
      <header>
        <h1 className="font-display text-cx-page text-carbon sm:text-[28px]">Conta</h1>
        <p className="mt-1 font-ui text-cx-body text-cx-slate">
          Gerencie seu acesso e confira informações da sua assinatura.
        </p>
      </header>

      <Card padding="md" className="flex items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-carbon text-pure">
          <UserRound className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-ui text-cx-caption text-cx-slate">Conta autenticada</p>
          <p className="truncate font-display text-[16px] font-semibold text-carbon">
            {email || 'Assinante Cockpit'}
          </p>
        </div>
        <Badge variant="success">Ativa</Badge>
      </Card>

      <Card padding="none" className="divide-y divide-mist overflow-hidden">
        <button
          type="button"
          onClick={() => startCockpitDemo()}
          className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors duration-cx-press hover:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-text">
            <Presentation className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-ui text-[15px] font-semibold text-carbon">
              Ver apresentação do sistema
            </span>
            <span className="block font-ui text-[13px] text-cx-slate">
              Passo a passo pelas funcionalidades do Cockpit
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] text-cx-slate/70" aria-hidden="true" />
        </button>

        <Link
          href="/app/assinatura"
          className="flex min-h-[60px] items-center gap-3.5 px-4 py-3.5 transition-colors duration-cx-press hover:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cloud text-carbon">
            <CreditCard className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-ui text-[15px] font-semibold text-carbon">
              Minha assinatura
            </span>
            <span className="block font-ui text-[13px] text-cx-slate">
              Detalhes do plano e status de cobrança
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] text-cx-slate/70" aria-hidden="true" />
        </Link>

        <Link
          href="/planos"
          className="flex min-h-[60px] items-center gap-3.5 px-4 py-3.5 transition-colors duration-cx-press hover:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cloud text-carbon">
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-ui text-[15px] font-semibold text-carbon">
              Conhecer planos
            </span>
            <span className="block font-ui text-[13px] text-cx-slate">
              Comparar opções de acesso ao Cockpit
            </span>
          </span>
          <ChevronRight className="h-[18px] w-[18px] text-cx-slate/70" aria-hidden="true" />
        </Link>
      </Card>

      <div className="pt-1">
        <Button
          variant="secondary"
          fullWidth
          loading={signingOut}
          loadingLabel="Saindo…"
          leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          onClick={handleLogout}
        >
          Sair da conta
        </Button>
      </div>
    </div>
  )
}
