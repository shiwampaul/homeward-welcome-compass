/** Converts an amount with a rate, rounded to two decimals. */
export function convertAmount(amount: number, rate: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(rate)) return 0;
  return Math.round(amount * rate * 100) / 100;
}

export type RatesResult =
  | { ok: true; base: string; rates: Record<string, number>; updatedAt: string }
  | { ok: false; error: string };
