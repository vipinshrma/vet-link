/** Age is stored in years; animals under one year are shown in months. */
export const formatAge = (years: number): string => {
  if (years < 1) {
    const months = Math.round(years * 12);
    if (months < 1) return 'Under 1 month';
    return `${months} ${months === 1 ? 'month' : 'months'}`;
  }
  return `${years} ${years === 1 ? 'year' : 'years'}`;
};
