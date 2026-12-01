'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getPlan, type PlanId } from '@/lib/plans'

type Mode = 'login' | 'cadastro'

type Props = {
  mode: Mode
  plano?: string | null
  ciclo?: string | null
  nextPath?: string | null
}

const inputClass =
  'h-11 w-full rounded-xl border border-graphite/12 bg-[#f8f8f9] px-3.5 text-sm text-graphite outline-none transition placeholder:text-ck-muted/70 focus:border-yellow focus:bg-white'

export function AuthForm({ mode, plano, ciclo, nextPath }: Props) {
  const router = useRouter()
  const plan = getPlan(plano)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [aceite, setAceite] = useState(false)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    setInfo(null)

    if (mode === 'cadastro' && !aceite) {
      setErro('Aceite os termos e a política de privacidade para continuar.')
      return
    }
    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    setLoading(true)
    const supabase = createClient()

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
        router.replace(nextPath || '/app/resultados')
        router.refresh()
        return
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: {
          data: {
            full_name: nome.trim(),
            plan_id: (plan?.id as PlanId | undefined) ?? null,
            billing_cycle: ciclo === 'anual' ? 'anual' : 'mensal',
          },
        },
      })
      if (error) throw error

      if (data.session) {
        const qs = new URLSearchParams()
        if (plan?.id) qs.set('plano', plan.id)
        if (ciclo) qs.set('ciclo', ciclo)
        router.replace(`/pagamento?${qs.toString()}`)
        router.refresh()
        return
      }

      setInfo('Conta criada. Verifique seu e-mail para confirmar o cadastro e depois faça login.')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Não foi possível autenticar.'
      if (/already registered|already been registered|User already registered/i.test(message)) {
        setErro('Este e-mail já possui conta. Faça login ou recupere a senha.')
      } else {
        setErro(message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {plan ? (
        <div className="rounded-xl border border-yellow/40 bg-yellow-soft/70 px-4 py-3 text-[13px] text-graphite">
          Plano selecionado: <strong>{plan.nome}</strong>
          {ciclo ? ` · ciclo ${ciclo}` : ''}
        </div>
      ) : null}

      {mode === 'cadastro' ? (
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-semibold text-graphite">Nome completo</span>
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className={inputClass}
            autoComplete="name"
          />
        </label>
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-graphite">E-mail</span>
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          autoComplete="email"
          placeholder="seu@email.com"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-graphite">Senha</span>
        <input
          required
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className={inputClass}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          minLength={6}
          placeholder="Mínimo 6 caracteres"
        />
      </label>

      {mode === 'cadastro' ? (
        <label className="flex items-start gap-2.5 text-[13px] text-ck-muted">
          <input
            type="checkbox"
            checked={aceite}
            onChange={(e) => setAceite(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-ck-border accent-yellow"
          />
          <span>
            Li e aceito os termos de uso e a política de privacidade (documentos finais em
            publicação).
          </span>
        </label>
      ) : null}

      {erro ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
          {erro}
        </p>
      ) : null}
      {info ? (
        <p className="rounded-xl border border-ck-border bg-[#f8f8f9] px-3 py-2 text-[13px] text-graphite">
          {info}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 w-full items-center justify-center rounded-full bg-yellow text-sm font-bold text-graphite transition hover:bg-yellow-hot disabled:opacity-60"
      >
        {loading ? 'Aguarde…' : mode === 'login' ? 'Entrar no COCKPIT' : 'Criar conta'}
      </button>

      <p className="pt-1 text-center text-[13px] text-ck-muted">
        {mode === 'login' ? (
          <>
            Não tem conta?{' '}
            <Link href="/planos" className="font-semibold text-graphite hover:underline">
              Ver planos
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{' '}
            <Link href="/login" className="font-semibold text-graphite hover:underline">
              Entrar
            </Link>
          </>
        )}
      </p>
    </form>
  )
}
