/**
 * Formats an amount in Nepali rupees, e.g. 1750 -> "Rs 1,750", 150000 -> "Rs 1,50,000".
 * Uses Nepali/South Asian digit grouping. Paisa are shown only when non-zero
 * (1750.5 -> "Rs 1,750.50"). Done by hand so it works the same on Hermes,
 * whose Intl support varies between builds.
 */
export const formatNpr = (amount: number | null | undefined): string => {
  const value = Number(amount ?? 0);
  if (!Number.isFinite(value)) return 'Rs 0';
  const negative = value < 0;
  const paisa = Math.round(Math.abs(value) * 100);
  const rupees = Math.floor(paisa / 100);
  const rest = paisa % 100;

  const digits = String(rupees);
  let grouped = digits;
  if (digits.length > 3) {
    const last3 = digits.slice(-3);
    const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${head},${last3}`;
  }
  const decimals = rest ? `.${String(rest).padStart(2, '0')}` : '';
  return `${negative ? '-' : ''}Rs ${grouped}${decimals}`;
};
