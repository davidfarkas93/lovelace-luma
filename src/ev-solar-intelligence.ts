/** Convert timestamp sensors to positions on the same local calendar day. */
export function solarDayWindow(start: number, end: number, now: number, timeZone?: string) {
  if (![start, end, now].every(Number.isFinite) || end <= start) return null;
  let clock: Intl.DateTimeFormat;
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  };
  try { clock = new Intl.DateTimeFormat("en-CA", { ...options, timeZone }); }
  catch { clock = new Intl.DateTimeFormat("en-CA", options); }
  const position = (date: number) => {
    const parts = Object.fromEntries(clock.formatToParts(date).map(part => [part.type, part.value]));
    return { day: `${parts.year}-${parts.month}-${parts.day}`, minute: Number(parts.hour) * 60 + Number(parts.minute) };
  };
  const first = position(start), last = position(end), current = position(now);
  if (first.day !== current.day || last.day !== first.day || last.minute <= first.minute) return null;
  const six = 6 * 60, twentyOne = 21 * 60, step = 3 * 60;
  const axisStart = Math.min(six, Math.floor(first.minute / step) * step);
  const axisEnd = Math.max(twentyOne, Math.ceil(last.minute / step) * step);
  const percent = (minute: number) => (minute - axisStart) / (axisEnd - axisStart) * 100;
  const ticks = Array.from({ length: (axisEnd - axisStart) / step + 1 }, (_, index) => (axisStart + index * step) / 60);
  return {
    left: percent(first.minute),
    width: percent(last.minute) - percent(first.minute),
    now: current.minute > axisStart && current.minute < axisEnd ? percent(current.minute) : null,
    ticks,
    ended: now >= end,
  };
}
