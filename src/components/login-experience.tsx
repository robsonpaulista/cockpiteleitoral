'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button, ErrorState, Input, PasswordInput } from '@/components/ui'

interface LoginExperienceProps {
  nextPath?: string
}

interface NetworkNode {
  id: string
  x: number
  y: number
  r: number
  opacity: number
  focal?: boolean
}

interface ParticleWave {
  d: string
  strokeWidth: number
  dashArray: string
  dashOffset: number
  opacity: number
}

const NETWORK_NODES: ReadonlyArray<NetworkNode> = [
  { id: 'n1', x: 76, y: 122, r: 3.1, opacity: 0.9 },
  { id: 'n2', x: 132, y: 60, r: 3.1, opacity: 0.92 },
  { id: 'n3', x: 176, y: 78, r: 2.4, opacity: 0.85 },
  { id: 'n4', x: 198, y: 138, r: 3.0, opacity: 0.9 },
  { id: 'n5', x: 244, y: 88, r: 5.4, opacity: 1, focal: true },
  { id: 'n6', x: 298, y: 30, r: 3.6, opacity: 0.95 },
  { id: 'n7', x: 310, y: 112, r: 3.2, opacity: 0.92 },
  { id: 'n8', x: 344, y: 60, r: 2.3, opacity: 0.82 },
  { id: 'n9', x: 386, y: 46, r: 3.1, opacity: 0.92 },
]

const NETWORK_EDGES: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 0.28],
  [0, 3, 0.26],
  [1, 2, 0.42],
  [1, 4, 0.22],
  [2, 4, 0.48],
  [3, 4, 0.44],
  [4, 5, 0.45],
  [4, 6, 0.46],
  [4, 7, 0.36],
  [5, 6, 0.24],
  [5, 7, 0.34],
  [5, 8, 0.22],
  [6, 7, 0.4],
  [7, 8, 0.38],
]

/**
 * Constrói uma malha topográfica de 20 ondas pontilhadas fluidas (SSR-safe),
 * criando profundidade 3D de partículas em Gold sem dependências externas.
 */
function buildParticleWaves(): ReadonlyArray<ParticleWave> {
  const waves: ParticleWave[] = []
  const total = 20

  for (let i = 0; i < total; i++) {
    const u = i / (total - 1) // 0..1
    const y0 = 152 - u * 44
    const y1 = 104 + Math.sin(u * Math.PI) * 28 - u * 26
    const y2 = 160 - Math.cos(u * Math.PI * 0.85) * 18 - u * 42
    const y3 = 96 + Math.sin(u * Math.PI * 1.15) * 26 - u * 54
    const y4 = 128 - u * 62
    const y5 = 84 - u * 56

    const d = `M -16 ${y0.toFixed(1)} C 62 ${y1.toFixed(1)}, 128 ${y2.toFixed(1)}, 210 ${y3.toFixed(1)} C 286 ${y4.toFixed(1)}, 348 ${y5.toFixed(1)}, 456 ${(y5 - 12).toFixed(1)}`

    // Destaca a crista central das ondas para dar volume topográfico
    const crest = Math.sin(u * Math.PI)
    const opacity = Number((0.12 + crest * 0.46).toFixed(3))
    const strokeWidth = Number((0.95 + crest * 0.75).toFixed(2))
    const gap = Number((3.4 + (i % 4) * 0.9).toFixed(1))
    const dashOffset = Number(((i * 2.7) % 11).toFixed(1))

    waves.push({
      d,
      strokeWidth,
      dashArray: `0.9 ${gap}`,
      dashOffset,
      opacity,
    })
  }

  return waves
}

const PARTICLE_WAVES = buildParticleWaves()

function TerritorialNetworkGraphic() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative -mx-5 -mt-4 -mb-2 w-[calc(100%+2.5rem)] overflow-hidden sm:-mx-8 sm:w-[calc(100%+4rem)] lg:mx-0 lg:mt-0 lg:mb-2 lg:w-full [@media(max-height:700px)]:-mt-3 [@media(max-height:700px)]:-mb-2"
    >
      <svg
        viewBox="0 0 440 164"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="block h-[134px] w-full sm:h-[158px] lg:h-[188px] [@media(max-height:700px)]:h-[104px]"
      >
        <defs>
          {/* Máscara suave nas 4 bordas para fusão total com o Carbon */}
          <linearGradient id="cx-mask-x" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="14%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="86%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
          </linearGradient>

          <linearGradient id="cx-mask-y" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="16%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="84%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <mask id="cx-edge-fade">
            <rect width="440" height="164" fill="url(#cx-mask-x)" />
            <rect width="440" height="164" fill="url(#cx-mask-y)" style={{ mixBlendMode: 'multiply' }} />
          </mask>

          {/* Gradiente luminoso das ondas de partículas */}
          <linearGradient id="cx-wave-gold" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F2B900" stopOpacity="0.35" />
            <stop offset="28%" stopColor="#F2B900" stopOpacity="0.88" />
            <stop offset="56%" stopColor="#FFE175" stopOpacity="1" />
            <stop offset="82%" stopColor="#F2B900" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F2B900" stopOpacity="0.3" />
          </linearGradient>

          {/* Halo ambiental dourado quente */}
          <radialGradient id="cx-ambient-glow" cx="56%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#F2B900" stopOpacity="0.2" />
            <stop offset="48%" stopColor="#F2B900" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#18191B" stopOpacity="0" />
          </radialGradient>

          {/* Halo intenso do nó focal */}
          <radialGradient id="cx-focal-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0B3" stopOpacity="0.95" />
            <stop offset="26%" stopColor="#F2B900" stopOpacity="0.48" />
            <stop offset="62%" stopColor="#F2B900" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#F2B900" stopOpacity="0" />
          </radialGradient>

          {/* Halo dos nós secundários */}
          <radialGradient id="cx-node-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE68C" stopOpacity="0.7" />
            <stop offset="45%" stopColor="#F2B900" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#F2B900" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g mask="url(#cx-edge-fade)">
          {/* Campo luminoso difuso de fundo */}
          <rect x="0" y="0" width="440" height="164" fill="url(#cx-ambient-glow)" />

          {/* Malha fluida de partículas em ondas topográficas */}
          {PARTICLE_WAVES.map((wave, idx) => (
            <path
              key={idx}
              d={wave.d}
              stroke="url(#cx-wave-gold)"
              strokeWidth={wave.strokeWidth}
              strokeLinecap="round"
              strokeDasharray={wave.dashArray}
              strokeDashoffset={wave.dashOffset}
              strokeOpacity={wave.opacity}
            />
          ))}

          {/* Segunda camada fina de ondas secundárias para profundidade cruzada */}
          <path
            d="M -10 132 C 88 94, 166 142, 256 96 C 324 62, 386 92, 452 68"
            stroke="#F2B900"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeDasharray="0.8 5.2"
            strokeOpacity="0.55"
          />
          <path
            d="M -10 140 C 92 102, 170 150, 260 104 C 328 70, 390 100, 452 76"
            stroke="#F2B900"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="0.8 4.4"
            strokeDashoffset="2.2"
            strokeOpacity="0.42"
          />
          <path
            d="M -10 148 C 96 110, 174 156, 264 112 C 332 78, 394 108, 452 84"
            stroke="#F2B900"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeDasharray="0.7 4.8"
            strokeDashoffset="1.1"
            strokeOpacity="0.3"
          />

          {/* Conexões finas da rede de inteligência */}
          {NETWORK_EDGES.map(([fromIdx, toIdx, opacity]) => {
            const from = NETWORK_NODES[fromIdx]
            const to = NETWORK_NODES[toIdx]
            return (
              <line
                key={`${from.id}-${to.id}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#F2B900"
                strokeOpacity={opacity}
                strokeWidth="0.95"
              />
            )
          })}

          {/* Anéis concêntricos e glow do nó focal principal */}
          <circle cx="244" cy="88" r="46" fill="url(#cx-focal-glow)" />
          <circle
            cx="244"
            cy="88"
            r="32"
            stroke="#F2B900"
            strokeOpacity="0.2"
            strokeWidth="0.8"
          />
          <circle
            cx="244"
            cy="88"
            r="21"
            stroke="#F2B900"
            strokeOpacity="0.42"
            strokeWidth="0.95"
          />
          <circle
            cx="244"
            cy="88"
            r="12"
            stroke="#FFE58F"
            strokeOpacity="0.62"
            strokeWidth="0.9"
          />

          {/* Pontos luminosos da rede com diferentes intensidades */}
          {NETWORK_NODES.map((node) => (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={node.focal ? 16 : node.r * 3.8}
                fill="url(#cx-node-glow)"
                fillOpacity={node.focal ? 0.95 : 0.72}
              />
              <circle
                cx={node.x}
                cy={node.y}
                r={node.r}
                fill={node.focal ? '#FFF0B3' : '#F2B900'}
                fillOpacity={node.opacity}
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  )
}

function BrandHeaderMark() {
  return (
    <Link
      href="/"
      aria-label="Cockpit Eleitoral — voltar à página inicial"
      className="group inline-flex min-h-[48px] items-center gap-3.5 rounded-cx-input pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-carbon"
    >
      <span className="inline-flex h-[26px] items-end gap-[4px]" aria-hidden="true">
        <span className="h-[12px] w-[5px] rounded-[2px] bg-gold transition-transform duration-cx-micro ease-cx-out group-hover:scale-y-110" />
        <span className="h-[19px] w-[5px] rounded-[2px] bg-gold transition-transform duration-cx-micro ease-cx-out group-hover:scale-y-105" />
        <span className="h-[26px] w-[5px] rounded-[2px] bg-gold" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-bold uppercase tracking-[0.06em] text-pure">
          Cockpit
        </span>
        <span className="mt-1 font-ui text-[10.5px] font-medium uppercase tracking-[0.26em] text-cx-dark-muted">
          Eleitoral
        </span>
      </span>
    </Link>
  )
}

export function LoginExperience({ nextPath = '/app/resultados' }: LoginExperienceProps) {
  const router = useRouter()
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Informe seu e-mail para continuar.')
      return
    }

    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (signInError) {
        setError('E-mail ou senha incorretos. Tente novamente.')
        setLoading(false)
        return
      }

      router.replace(nextPath || '/app/resultados')
      router.refresh()
    } catch {
      setError('Não foi possível conectar agora. Tente novamente em instantes.')
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-carbon text-pure">
      {/* Variação tonal muito discreta sobre o Carbon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(65% 40% at 54% 8%, rgba(242, 185, 0, 0.04) 0%, rgba(34, 36, 39, 0.2) 48%, rgba(24, 25, 27, 0) 80%)',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-[1040px] flex-col px-5 cx-safe-pt cx-safe-pb sm:px-8 lg:px-10">
        {/* Marca */}
        <header className="relative z-20 flex items-center">
          <BrandHeaderMark />
        </header>

        {/* Conteúdo principal: próximo da marca no mobile; centralizado em 2 colunas no desktop */}
        <main className="mt-1 pb-4 sm:mt-2 lg:my-auto lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-16 lg:py-12">
          {/* Assinatura gráfica full-bleed + Bloco editorial */}
          <section className="cx-enter w-full lg:max-w-[480px]">
            <TerritorialNetworkGraphic />

            <div className="mt-2 sm:mt-3 [@media(max-height:700px)]:mt-1.5">
              <p className="font-ui text-[11.5px] font-semibold uppercase tracking-[0.14em] text-gold">
                Inteligência eleitoral
              </p>

              <h1 className="mt-1.5 font-display text-[30px] font-bold leading-[1.12] tracking-[-0.03em] text-pure sm:text-[36px] lg:text-[42px] [@media(max-height:700px)]:text-[28px]">
                Uma nova forma de compreender{' '}
                <span className="block text-gold">a política.</span>
              </h1>

              <p className="mt-2.5 max-w-[38ch] font-ui text-cx-body text-cx-dark-muted [@media(max-height:700px)]:mt-2">
                Informações eleitorais com clareza, precisão e simplicidade.
              </p>
            </div>
          </section>

          {/* Formulário integrado */}
          <section
            aria-label="Acesso ao Cockpit"
            className="cx-enter cx-enter-delay-1 mt-5 w-full max-w-[400px] sm:mt-6 lg:mt-0 lg:justify-self-end [@media(max-height:700px)]:mt-4"
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4">
              <Input
                label="E-mail"
                name="email"
                type="email"
                tone="dark"
                required
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="Seu e-mail"
                leftSlot={<Mail className="h-[18px] w-[18px]" aria-hidden="true" />}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError(null)
                }}
                disabled={loading}
              />

              <PasswordInput
                label="Senha"
                name="password"
                tone="dark"
                required
                minLength={6}
                autoComplete="current-password"
                placeholder="Sua senha"
                leftSlot={<Lock className="h-[18px] w-[18px]" aria-hidden="true" />}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError(null)
                }}
                disabled={loading}
              />

              {error ? (
                <ErrorState compact tone="dark" message={error} />
              ) : null}

              <div className="pt-1.5">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  tone="dark"
                  fullWidth
                  loading={loading}
                  loadingLabel="Entrando…"
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Entrar no Cockpit
                </Button>
              </div>
            </form>

            {/* Link para planos preservando a rota existente */}
            <p className="mt-4 text-center font-ui text-[14px] text-cx-dark-muted lg:text-left">
              Ainda não tem acesso?{' '}
              <Link
                href="/planos"
                className="inline-flex min-h-[36px] items-center font-semibold text-gold transition-colors duration-cx-micro hover:text-gold-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-carbon"
              >
                Ver planos
              </Link>
            </p>
          </section>
        </main>

        {/* Rodapé discreto no fluxo natural (nunca fixo) */}
        <footer className="mt-auto flex items-center justify-center gap-3 pt-4 text-cx-dark-muted/70 lg:justify-start">
          <span aria-hidden="true" className="h-px flex-1 max-w-[56px] bg-white/[0.08] lg:hidden" />
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
            <span className="font-ui text-cx-caption">Acesso autenticado</span>
          </span>
          <span aria-hidden="true" className="h-px flex-1 max-w-[56px] bg-white/[0.08] lg:hidden" />
        </footer>
      </div>
    </div>
  )
}
