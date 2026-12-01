import { siglaSituacao } from '@/lib/painel-cidade'

export type SituacaoTom = 'eleito' | 'suplente' | 'nao-eleito'

export interface SituacaoFormatada {
  rotulo: string
  tom: SituacaoTom
}

const PREPOSICOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e'])
const ROMANOS = new Set(['ii', 'iii', 'iv', 'v', 'vi'])

/**
 * Converte nomes territoriais em caixa alta do TSE para leitura natural em português
 * (ex.: "CASTELO DO PIAUÍ" → "Castelo do Piauí", "SÃO JOÃO DA SERRA" → "São João da Serra").
 */
export function formatarNomeTerritorio(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''

  return trimmed
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) => {
      if (index > 0 && PREPOSICOES.has(word)) return word
      if (ROMANOS.has(word)) return word.toUpperCase()
      return word.replace(/(^|-)(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
    })
    .join(' ')
}

const PREFIXOS_FEMININOS = [
  'DRA',
  'DRA.',
  'DOUTORA',
  'PROFA',
  'PROFA.',
  'PROFESSORA',
  'DONA',
  'TIA',
  'IRMA',
  'IRMÃ',
  'MAE',
  'MÃE',
  'PASTORA',
  'MISSIONARIA',
  'MISSIONÁRIA',
  'ENFERMEIRA',
  'DELEGADA',
  'VEREADORA',
  'DEPUTADA',
  'SENADORA',
  'PREFEITA',
  'GOVERNADORA',
]

const NOMES_FEMININOS_SEM_A = new Set([
  'BEATRIZ',
  'RAQUEL',
  'ESTHER',
  'ESTER',
  'RUTE',
  'RUTH',
  'INES',
  'INÊS',
  'IRIS',
  'ÍRIS',
  'THAIS',
  'THAÍS',
  'LAIS',
  'LAÍS',
  'ALICE',
  'CLARICE',
  'EUNICE',
  'JANICE',
  'CLEIDE',
  'NEIDE',
  'DENISE',
  'SIMONE',
  'IVONE',
  'REJANE',
  'ELIANE',
  'ROSANE',
  'SOLANGE',
  'DANIELLE',
  'DANIELE',
  'MICHELE',
  'MICHELLE',
  'GISELE',
  'GISELLE',
  'CIBELE',
  'IZABEL',
  'ISABEL',
  'MABEL',
  'MIRIAM',
  'MIRIAN',
  'LILIAN',
  'LILIAM',
  'VIVIAN',
  'SUELEN',
  'SUZANE',
  'CAROLINE',
  'CAROL',
  'NICOLE',
  'MONIQUE',
  'ANGELIQUE',
  'JACQUELINE',
  'JAQUELINE',
  'ROSE',
  'IRENE',
  'SELENE',
  'MARLENE',
  'DARLENE',
  'ARLENE',
  'CHARLENE',
  'FRANCILENE',
  'MARCILENE',
  'LUCILENE',
  'VALDIRENE',
  'JUCILENE',
  'FRANCINETE',
  'ELIZABETE',
  'ELISABETE',
  'GORETE',
  'GORETTI',
  'MARGARETE',
  'IVONETE',
  'ODETE',
  'BERNADETE',
  'SALETE',
  'ANETE',
  'JANETE',
  'ARLETE',
  'VERONICA',
  'MONICA',
])

const EXCECOES_MASCULINAS_EM_A = new Set([
  'BATISTA',
  'EVANGELISTA',
  'COSTA',
  'SANTANA',
  'MIRANDA',
  'GARCIA',
  'MOREIRA',
  'FERREIRA',
  'PEREIRA',
  'OLIVEIRA',
  'TEIXEIRA',
  'SIQUEIRA',
  'NOGUEIRA',
  'VIANA',
  'BEZERRA',
  'CAMARA',
  'CÂMARA',
  'PESSOA',
  'GUERRA',
  'SERRA',
  'BARBOSA',
  'SILVA',
  'SOUZA',
  'SOUSA',
  'LIMA',
  'MOURA',
  'ROCHA',
  'CUNHA',
  'BRAGA',
  'FARIA',
  'MAIA',
  'MOTA',
  'PAIVA',
  'ALMEIDA',
  'FONSECA',
  'VENTURA',
  'ARRUDA',
  'CORREIA',
  'CORREA',
  'VIEIRA',
  'DUTRA',
  'MEIRA',
  'MENDONCA',
  'MENDONÇA',
  'LIRA',
  'SENA',
  'ROSA',
  'NEIVA',
  'FRAGA',
  'BORBA',
  'PARREIRA',
  'LUCA',
  'JOSHUA',
  'NICOLA',
  'ZECA',
  'LULA',
  'JOCA',
  'GIBA',
  'BIRA',
  'GUGA',
  'DUDA',
  'DEDA',
  'KAKA',
  'NECA',
  'TUTA',
  'VAVA',
  'BABA',
  'CARECA',
  'PINA',
])

function inferirFeminino(nomeCandidato: string, situacaoOficial?: string): boolean {
  const sit = (situacaoOficial ?? '').toUpperCase()
  if (sit.includes('ELEITA')) return true

  const tokens = nomeCandidato
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return false

  const primeiro = tokens[0]
  if (PREFIXOS_FEMININOS.includes(primeiro)) return true

  // Ignora prefixos masculinos explícitos
  if (
    primeiro === 'DR' ||
    primeiro === 'DR.' ||
    primeiro === 'PROF' ||
    primeiro === 'PROF.' ||
    primeiro === 'PASTOR' ||
    primeiro === 'DELEGADO' ||
    primeiro === 'CORONEL' ||
    primeiro === 'CAPITAO' ||
    primeiro === 'CAPITÃO' ||
    primeiro === 'SARGENTO' ||
    primeiro === 'SOLDADO' ||
    primeiro === 'MAJOR' ||
    primeiro === 'PADRE' ||
    primeiro === 'IRMÃO' ||
    primeiro === 'IRMAO'
  ) {
    return false
  }

  const limpo = primeiro.replace(/[^A-ZÀ-Ú]/g, '')
  if (!limpo) return false

  if (NOMES_FEMININOS_SEM_A.has(limpo)) return true
  if (EXCECOES_MASCULINAS_EM_A.has(limpo)) return false

  return (
    limpo.length >= 3 &&
    (limpo.endsWith('A') || limpo.endsWith('Á') || limpo.endsWith('Ã'))
  )
}

export function formatarSituacaoEleitoral(
  situacao: string | undefined,
  nomeCandidato: string,
): SituacaoFormatada | null {
  const s = siglaSituacao(situacao || '')
  if (s.sigla === 'S') {
    return { rotulo: 'Suplente', tom: 'suplente' }
  }
  const feminino = inferirFeminino(nomeCandidato, situacao)
  if (s.sigla === 'E') {
    return { rotulo: feminino ? 'Eleita' : 'Eleito', tom: 'eleito' }
  }
  if (s.sigla === 'N') {
    return { rotulo: feminino ? 'Não eleita' : 'Não eleito', tom: 'nao-eleito' }
  }
  return null
}
