/**
 * Turn a DB time string ("13:00:00" or "13:00") into a readable
 * 12-hour label ("1:00 PM"). Returns the input unchanged if it can't be parsed.
 */
export const formatTimeLabel = (time?: string | null): string => {
  if (!time) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
};
