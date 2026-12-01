/**
 * Classificação estatística Fisher-Jenks (Natural Breaks) sobre valores positivos inteiros.
 *
 * Opera sobre valores distintos ponderados por frequência, garantindo que:
 * - Municípios com a mesma quantidade de votos sempre pertencem à mesma classe.
 * - O número de classes reduz automaticamente quando há poucos valores distintos.
 * - Intervalos de legenda são contínuos (sem sobreposição e sem lacunas entre inteiros).
 */

export interface JenksClass {
  index: number
  min: number
  max: number
  color: string
  label: string
}

export interface JenksClassification {
  classes: JenksClass[]
  zeroColor: string
  classify: (votos: number | null | undefined) => {
    kind: 'nodata' | 'zero' | 'class'
    classIndex: number
    color: string
  }
}

export const MAP_COLOR_ZERO = '#E5E7EB'

const PALETTES_BY_COUNT: Record<number, readonly string[]> = {
  1: ['#DFA600'],
  2: ['#F6C945', '#A37100'],
  3: ['#FDE388', '#DFA600', '#A37100'],
  4: ['#FDE388', '#F6C945', '#DFA600', '#A37100'],
}

const PT_BR_INT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

function formatRangeLabel(min: number, max: number): string {
  if (min >= max) return PT_BR_INT.format(min)
  return `${PT_BR_INT.format(min)} – ${PT_BR_INT.format(max)}`
}

interface WeightedValue {
  value: number
  count: number
}

/**
 * Calcula quebras ótimas (Fisher-Jenks) minimizando a soma das variâncias intra-classe
 * sobre valores distintos ponderados.
 */
function computeOptimalUpperIndices(items: WeightedValue[], k: number): number[] {
  const n = items.length
  if (k <= 1 || n <= 1) return [n - 1]
  if (k >= n) return items.map((_, i) => i)

  // Somas prefixadas ponderadas para calcular SSE(i..j) em O(1)
  const prefCount = new Float64Array(n + 1)
  const prefSum = new Float64Array(n + 1)
  const prefSq = new Float64Array(n + 1)

  for (let i = 0; i < n; i++) {
    const { value, count } = items[i]
    prefCount[i + 1] = prefCount[i] + count
    prefSum[i + 1] = prefSum[i] + value * count
    prefSq[i + 1] = prefSq[i] + value * value * count
  }

  function sse(start: number, end: number): number {
    const cnt = prefCount[end + 1] - prefCount[start]
    if (cnt <= 0) return 0
    const sum = prefSum[end + 1] - prefSum[start]
    const sq = prefSq[end + 1] - prefSq[start]
    return Math.max(0, sq - (sum * sum) / cnt)
  }

  // dp[c][i] = menor SSE particionando 0..i em c+1 classes
  const dp: Float64Array[] = Array.from({ length: k }, () =>
    new Float64Array(n).fill(Infinity),
  )
  const split: Int32Array[] = Array.from({ length: k }, () => new Int32Array(n).fill(0))

  for (let i = 0; i < n; i++) {
    dp[0][i] = sse(0, i)
    split[0][i] = 0
  }

  for (let c = 1; c < k; c++) {
    for (let i = c; i < n; i++) {
      let bestCost = Infinity
      let bestStart = c
      for (let s = c; s <= i; s++) {
        const cost = dp[c - 1][s - 1] + sse(s, i)
        if (cost < bestCost) {
          bestCost = cost
          bestStart = s
        }
      }
      dp[c][i] = bestCost
      split[c][i] = bestStart
    }
  }

  // Backtracking dos índices superiores de cada classe
  const upperIndices = new Array<number>(k)
  let end = n - 1
  for (let c = k - 1; c >= 0; c--) {
    upperIndices[c] = end
    end = split[c][end] - 1
  }
  return upperIndices
}

export function buildJenksClassification(
  values: ReadonlyArray<number | null | undefined>,
  maxClasses = 4,
): JenksClassification {
  const freqMap = new Map<number, number>()
  for (const v of values) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) continue
    const inteiro = Math.round(v)
    freqMap.set(inteiro, (freqMap.get(inteiro) ?? 0) + 1)
  }

  const distinct: WeightedValue[] = Array.from(freqMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([value, count]) => ({ value, count }))

  if (distinct.length === 0) {
    return {
      classes: [],
      zeroColor: MAP_COLOR_ZERO,
      classify: (votos) => {
        if (votos == null || !Number.isFinite(votos)) {
          return { kind: 'nodata', classIndex: -1, color: 'url(#cx-map-nodata)' }
        }
        return { kind: 'zero', classIndex: -1, color: MAP_COLOR_ZERO }
      },
    }
  }

  const numClasses = Math.max(1, Math.min(maxClasses, 4, distinct.length))
  const upperIndices = computeOptimalUpperIndices(distinct, numClasses)
  const palette = PALETTES_BY_COUNT[numClasses] ?? PALETTES_BY_COUNT[4]

  const classes: JenksClass[] = []
  let prevUpperValue = 0

  for (let c = 0; c < numClasses; c++) {
    const upperValue = distinct[upperIndices[c]].value
    const min = c === 0 ? distinct[0].value : Math.min(upperValue, prevUpperValue + 1)
    const max = upperValue
    classes.push({
      index: c,
      min,
      max,
      color: palette[c],
      label: formatRangeLabel(min, max),
    })
    prevUpperValue = max
  }

  return {
    classes,
    zeroColor: MAP_COLOR_ZERO,
    classify: (votos) => {
      if (votos == null || !Number.isFinite(votos)) {
        return { kind: 'nodata', classIndex: -1, color: 'url(#cx-map-nodata)' }
      }
      if (votos <= 0) {
        return { kind: 'zero', classIndex: -1, color: MAP_COLOR_ZERO }
      }
      const rounded = Math.round(votos)
      for (let i = 0; i < classes.length; i++) {
        if (rounded <= classes[i].max || i === classes.length - 1) {
          return { kind: 'class', classIndex: i, color: classes[i].color }
        }
      }
      return { kind: 'zero', classIndex: -1, color: MAP_COLOR_ZERO }
    },
  }
}
