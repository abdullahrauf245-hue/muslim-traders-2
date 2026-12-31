/** Minutes after midnight that the office opens and closes, Sunday first. */
const WEEK: ([number, number] | null)[] = [
  null,
  [450, 1170],
  [450, 1170],
  [450, 1170],
  [450, 1170],
  [420, 1020],
  [450, 1170],
];

/** Whether the office is open, by the clock in Chakwal (UTC+5, no daylight saving). */
export function openNow(now: Date) {
  const local = new Date(now.getTime() + 5 * 3_600_000);
  const today = WEEK[local.getUTCDay()];
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  return !!today && minute >= today[0] && minute < today[1];
}
