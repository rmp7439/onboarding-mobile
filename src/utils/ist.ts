// Display timestamps as IST on every device; retain date-only form values.
const shifted = (date: Date) => new Date(date.getTime() + 330 * 60 * 1000);
export const istDateKey = (date = new Date()): string => shifted(date).toISOString().slice(0, 10);
export const currentIstYear = (): number => Number(istDateKey().slice(0, 4));
export function formatIstDate(value: string | Date, includeTime = false): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "N/A";
  const iso = shifted(date).toISOString();
  const display = iso.slice(0, 10).split("-").reverse().join("-");
  return includeTime ? `${display} ${iso.slice(11, 16)} IST` : display;
}
export function calendarDateKey(value: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})(?:T.*)?$/.exec(value);
  return match?.[1] || "";
}
