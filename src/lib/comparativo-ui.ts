/** Cores dos candidatos na comparação — alinhadas ao COCKPIT (grafite + amarelo). */
export const CANDIDATO_CORES = ['#242629', '#F2B900', '#5C7C9A', '#B85C38'] as const

export function corCandidato(posicao: number): string {
  return CANDIDATO_CORES[posicao % CANDIDATO_CORES.length]
}

/** Cor para texto/ícones (amarelo clareado fica ilegível em fundo branco). */
export function corCandidatoTexto(posicao: number): string {
  const i = posicao % CANDIDATO_CORES.length
  if (i === 1) return '#A67C00'
  return CANDIDATO_CORES[i]
}

/** Texto legível sobre a cor do candidato (amarelo usa grafite). */
export function corTextoSobreCandidato(posicao: number): string {
  return posicao % CANDIDATO_CORES.length === 1 ? '#242629' : '#FFFFFF'
}

export function normalizarTexto(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function nomeProprio(t: string): string {
  return t.toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase())
}

export function abreviarCargo(cargo: string): string {
  return cargo.replace(/^Deputad[oa]\s+/i, 'Dep. ')
}

export function baixarCsv(nome: string, conteudo: string) {
  const blob = new Blob([`\ufeff${conteudo}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}
