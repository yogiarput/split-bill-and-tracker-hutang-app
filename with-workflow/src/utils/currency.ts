const idrFormatter = new Intl.NumberFormat('id-ID');

/**
 * Memformat angka bulat menjadi string Rupiah tanpa desimal, mis. Rp 25.000.
 */
export function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = idrFormatter.format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Membagi bilangan bulat `total` secara merata ke `count` bagian.
 * Sisa pembagian (remainder) dibagikan +1 secara berurutan agar total tetap presisi.
 */
export function distributeAmount(total: number, count: number): number[] {
  if (count <= 0) return [];
  const safeTotal = Math.max(0, Math.round(total));
  const base = Math.floor(safeTotal / count);
  const remainder = safeTotal % count;

  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/**
 * Membagi `totalExtra` secara proporsional terhadap `weights` menggunakan metode largest remainder.
 * Jika total bobot <= 0, biaya dibagi rata agar tidak terjadi pembagian dengan nol.
 */
export function distributeProportional(totalExtra: number, weights: number[]): number[] {
  const count = weights.length;
  if (count === 0) return [];

  const safeExtra = Math.max(0, Math.round(totalExtra));
  if (safeExtra === 0) return Array(count).fill(0);

  const totalWeight = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (totalWeight <= 0) {
    return distributeAmount(safeExtra, count);
  }

  const exactShares = weights.map((w) => (safeExtra * Math.max(0, w)) / totalWeight);
  const flooredShares = exactShares.map((share) => Math.floor(share));
  let remaining = safeExtra - flooredShares.reduce((sum, val) => sum + val, 0);

  // Urutkan indeks berdasarkan sisa desimal terbesar agar pembulatan seadil mungkin
  const order = exactShares
    .map((share, index) => ({ index, frac: share - flooredShares[index] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < order.length && remaining > 0; i += 1) {
    flooredShares[order[i].index] += 1;
    remaining -= 1;
  }

  return flooredShares;
}
