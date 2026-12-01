/** Número de urna (2 dígitos) → sigla TSE. */

export const NR_PARTIDO_SIGLA: Record<string, string> = {
  '10': 'REPUBLICANOS',
  '11': 'PP',
  '12': 'PDT',
  '13': 'PT',
  '14': 'PTB',
  '15': 'MDB',
  '16': 'PSTU',
  '17': 'PSL',
  '18': 'REDE',
  '19': 'PODE',
  '20': 'PODE',
  '21': 'PCB',
  '22': 'PL',
  '23': 'CIDADANIA',
  '25': 'DEM',
  '27': 'DC',
  '28': 'PRTB',
  '29': 'PCO',
  '30': 'NOVO',
  '33': 'MOBILIZA',
  '35': 'PMB',
  '36': 'AGIR',
  '40': 'PSB',
  '43': 'PV',
  '44': 'UNIÃO',
  '45': 'PSDB',
  '50': 'PSOL',
  '51': 'PATRIOTA',
  '55': 'PSD',
  '65': 'PCDOB',
  '70': 'AVANTE',
  '77': 'SOLIDARIEDADE',
  '80': 'UP',
  '90': 'PROS',
}

/** Extrai o nº do partido dos dígitos do candidato (prefeito = 2 dígitos; proporcional = 2 primeiros). */
export function numeroPartidoDeUrna(numero: string): string {
  const digitos = String(numero || '').replace(/\D/g, '')
  if (digitos.length <= 2) return digitos.padStart(2, '0')
  return digitos.slice(0, 2)
}

export function siglaPartidoDeNumero(numero: string): string {
  const nr = numeroPartidoDeUrna(numero)
  return NR_PARTIDO_SIGLA[nr] ?? (nr ? `P${nr}` : '—')
}

export function normalizarSiglaPartido(partido: string): string {
  const raw = String(partido || '')
    .trim()
    .toUpperCase()
  if (!raw) return '—'
  if (raw === 'REPUB' || raw.startsWith('REPUBLICAN')) return 'REPUBLICANOS'
  if (raw === 'PODEMOS') return 'PODE'
  if (raw === 'PC DO B' || raw === 'PCDOB') return 'PCDOB'
  return raw
}

export function partidosIguais(a: string, b: string | null | undefined): boolean {
  if (!b) return false
  return normalizarSiglaPartido(a) === normalizarSiglaPartido(b)
}
