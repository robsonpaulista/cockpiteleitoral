export type DemoStepTarget = 'intro' | 'outro' | string

export interface DemoStep {
  id: string
  target: DemoStepTarget
  route: string | null
  badge: string
  title: string
  description: string
  highlights: readonly string[]
}

export const DEMO_SEEN_KEY = 'cx_demo_seen_v1'
export const DEMO_START_EVENT = 'cx-demo-start'

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    id: 'intro',
    target: 'intro',
    route: null,
    badge: 'Apresentação',
    title: 'Cockpit Eleitoral — o assessor político digital',
    description:
      'Uma experiência pensada para encontrar candidatos, municípios e leituras eleitorais sem precisar conhecer a estrutura técnica do sistema.',
    highlights: [
      'Resultados por território, comparativos, histórico e painel por cidade em um só lugar.',
      'Busca universal a partir da intenção: nome, número, cidade ou partido.',
      'Esta apresentação usa as telas reais do produto — sem dados fictícios.',
    ],
  },
  {
    id: 'home-search',
    target: 'home-search',
    route: '/app',
    badge: 'Início · Busca',
    title: 'Comece pela intenção, não pelo menu',
    description:
      'A Home é a porta de entrada. A busca leva você direto para a central de exploração com o teclado pronto para consultar.',
    highlights: [
      'Toque na busca para abrir Explorar com foco automático.',
      'Ideal quando você já sabe o nome do candidato, cidade ou partido.',
    ],
  },
  {
    id: 'home-shortcuts',
    target: 'home-shortcuts',
    route: '/app',
    badge: 'Início · Atalhos',
    title: 'Os quatro caminhos principais',
    description:
      'Resultados, Comparar, Histórico e Cidades concentram as consultas mais usadas, com acesso em um toque.',
    highlights: [
      'Resultados: votação territorial do candidato.',
      'Comparar: diferença entre candidaturas.',
      'Histórico: trajetória 2022–2026.',
      'Cidades: cenário completo do município.',
    ],
  },
  {
    id: 'explorar-search',
    target: 'explorar-search',
    route: '/app/explorar',
    badge: 'Explorar · Busca',
    title: 'Busca universal sem filtros prévios',
    description:
      'Digite e encontre candidatos, municípios e partidos. Não é necessário escolher cargo, eleição ou cidade antes de pesquisar.',
    highlights: [
      'Tolera acentos, maiúsculas e nomes incompletos.',
      'Candidatos podem ser localizados por urna, civil ou número.',
      'Os resultados se agrupam por categoria com destino contextual.',
    ],
  },
  {
    id: 'explorar-assuntos',
    target: 'explorar-assuntos',
    route: '/app/explorar',
    badge: 'Explorar · Assuntos',
    title: 'Explore por assunto quando ainda não sabe o nome',
    description:
      'A lista agrupada conecta você às funcionalidades existentes: candidatos, municípios, comparativos, histórico e partidos.',
    highlights: [
      'Cada linha abre um módulo real do Cockpit.',
      'Partidos aproveitam o Painel por cidade, onde a votação partidária já existe.',
    ],
  },
  {
    id: 'resultados',
    target: 'resultados-consulta',
    route: '/app/resultados',
    badge: 'Resultados',
    title: 'Resultados eleitorais no território',
    description:
      'Escolha o cargo e o candidato para consultar votos, presença municipal, mapa e detalhamento por bairro, local e seção.',
    highlights: [
      'A busca de candidato permanece no formulário, sem saltar para o fim da tela.',
      'Depois da seleção, o Cockpit revela a resposta e a exploração progressiva.',
    ],
  },
  {
    id: 'comparativos',
    target: 'comparativos-consulta',
    route: '/app/comparativos',
    badge: 'Comparativos',
    title: 'Compare candidaturas lado a lado',
    description:
      'Selecione dois ou mais candidatos no mesmo contexto eleitoral e leia a diferença de votação de forma objetiva.',
    highlights: [
      'Útil para reuniões rápidas e leitura competitiva.',
      'A comparação territorial mostra onde cada um performa melhor.',
    ],
  },
  {
    id: 'historico',
    target: 'historico-consulta',
    route: '/app/evolucao',
    badge: 'Histórico',
    title: 'Trajetória política ao longo das eleições',
    description:
      'Acompanhe a evolução do candidato entre 2022, 2024 e 2026, com linha do tempo e leitura por município.',
    highlights: [
      'Partido e cargo aparecem em cada disputa da trajetória.',
      'A evolução municipal destaca ganhos, perdas e estabilidade.',
    ],
  },
  {
    id: 'cidade',
    target: 'cidade-consulta',
    route: '/app/cidade',
    badge: 'Cidade',
    title: 'Painel completo por município',
    description:
      'Escolha a cidade e veja prefeitura, federais, estaduais, vereadores e votação por partido em uma única leitura.',
    highlights: [
      'Navegação por âncoras para ir direto ao recorte desejado.',
      'Histórico do candidato permanece acessível a partir das listas.',
    ],
  },
  {
    id: 'outro',
    target: 'outro',
    route: null,
    badge: 'Conclusão',
    title: 'Pronto para explorar com confiança',
    description:
      'Você já conhece os caminhos principais. Sempre que quiser rever esta apresentação, abra Conta e toque em Ver apresentação do sistema.',
    highlights: [
      'Home e Explorar continuam sendo a porta de entrada.',
      'As consultas preservam contexto e evitam retrabalho.',
      'O Cockpit cuida de onde a informação está — você só precisa saber o que procura.',
    ],
  },
]

export function markDemoSeen(): void {
  try {
    window.localStorage.setItem(DEMO_SEEN_KEY, '1')
  } catch {
    // storage indisponível
  }
}

export function hasSeenDemo(): boolean {
  try {
    return window.localStorage.getItem(DEMO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function startCockpitDemo(): void {
  window.dispatchEvent(new CustomEvent(DEMO_START_EVENT))
}
