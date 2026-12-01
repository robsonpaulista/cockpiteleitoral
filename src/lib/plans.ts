export type PlanId = 'cockpit' | 'pro'

export type Plan = {
  id: PlanId
  nome: string
  precoMensal: number
  precoAnual: number
  descricao: string
  tagline: string
  destaques: string[]
  recomendado?: boolean
}

export const PLANS: Plan[] = [
  {
    id: 'cockpit',
    nome: 'COCKPIT',
    precoMensal: 129.9,
    precoAnual: 1299,
    descricao: 'Explore todos os dados eleitorais disponíveis na plataforma.',
    tagline: 'Todos os dados. Todas as análises.',
    destaques: [
      'Resultados eleitorais',
      'Comparativos',
      'Evolução eleitoral',
      'Análises territoriais',
      'Gráficos e indicadores',
      '1 usuário · web e mobile',
    ],
  },
  {
    id: 'pro',
    nome: 'COCKPIT PRO',
    precoMensal: 149.9,
    precoAnual: 1499,
    descricao: 'Todas as análises, com relatórios prontos para baixar e imprimir.',
    tagline: 'Todos os dados. Todas as análises. Relatórios prontos para baixar e imprimir.',
    destaques: [
      'Tudo do COCKPIT',
      'Relatórios prontos em PDF',
      'Impressão dos relatórios',
      'Layout e informações predefinidos',
      'Gera a partir dos filtros da análise',
      '1 usuário · web e mobile',
    ],
    recomendado: true,
  },
]

export function getPlan(id: string | null | undefined): Plan | undefined {
  if (!id) return undefined
  return PLANS.find((p) => p.id === id)
}

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })
}
