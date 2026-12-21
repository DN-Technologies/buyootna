const DAY_MS = 24 * 60 * 60 * 1000;
// Kuwait has no DST: its day starts at a fixed UTC+3 midnight (as the API's)
const KUWAIT_OFFSET_MS = 3 * 60 * 60 * 1000;

export function startOfKuwaitDay(now: Date): Date {
  const local = now.getTime() + KUWAIT_OFFSET_MS;
  return new Date(local - (local % DAY_MS) - KUWAIT_OFFSET_MS);
}
