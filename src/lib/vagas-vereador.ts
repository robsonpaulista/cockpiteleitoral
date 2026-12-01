/**
 * Quantidade de vereadores (CF/88 art. 29, III) a partir da população.
 * Faixas oficiais usadas nas eleições municipais.
 */
export function vagasVereadorPorPopulacao(populacao: number): number {
  const p = Math.max(0, Math.floor(populacao))
  if (p <= 15_000) return 9
  if (p <= 30_000) return 11
  if (p <= 50_000) return 13
  if (p <= 80_000) return 15
  if (p <= 120_000) return 17
  if (p <= 160_000) return 19
  if (p <= 300_000) return 21
  if (p <= 450_000) return 23
  if (p <= 600_000) return 25
  if (p <= 750_000) return 27
  if (p <= 900_000) return 29
  if (p <= 1_050_000) return 31
  if (p <= 1_200_000) return 33
  if (p <= 1_350_000) return 35
  if (p <= 1_500_000) return 37
  if (p <= 1_800_000) return 39
  if (p <= 2_400_000) return 41
  if (p <= 3_000_000) return 43
  if (p <= 4_000_000) return 45
  if (p <= 5_000_000) return 47
  if (p <= 6_000_000) return 49
  if (p <= 7_000_000) return 51
  if (p <= 8_000_000) return 53
  return 55
}
