import { DateTime } from "luxon";
import { APP_TIMEZONE } from "@/lib/config";

export type Period = "today" | "week" | "month";

export function normalizePeriod(value: string | undefined): Period {
  return value === "today" || value === "week" ? value : "month";
}

export function periodRange(period: Period, tz = APP_TIMEZONE) {
  const now = DateTime.now().setZone(tz);
  const start =
    period === "today" ? now.startOf("day")
    : period === "week" ? now.startOf("week")
    : now.startOf("month");
  const end =
    period === "today" ? start.plus({ days: 1 })
    : period === "week" ? start.plus({ weeks: 1 })
    : start.plus({ months: 1 });

  return {
    start: start.toUTC().toJSDate(),
    end: end.toUTC().toJSDate(),
    startLocal: start,
    endLocal: end,
    tz,
  };
}

export function previousRange(period: Period, tz = APP_TIMEZONE) {
  const current = periodRange(period, tz);
  const shift =
    period === "today" ? { days: 1 } : period === "week" ? { weeks: 1 } : { months: 1 };
  return {
    start: current.startLocal.minus(shift).toUTC().toJSDate(),
    end: current.start,
  };
}

export function periodLabel(period: Period, tz = APP_TIMEZONE): string {
  const now = DateTime.now().setZone(tz);
  if (period === "today") return now.toFormat("d LLLL");
  if (period === "week") {
    const start = now.startOf("week");
    return `${start.toFormat("d LLL")} – ${start.plus({ days: 6 }).toFormat("d LLL")}`;
  }
  return now.toFormat("LLLL yyyy");
}

export function formatDay(date: Date, tz = APP_TIMEZONE): string {
  const d = DateTime.fromJSDate(date).setZone(tz);
  const today = DateTime.now().setZone(tz);
  if (d.hasSame(today, "day")) return `Today · ${d.toFormat("h:mm a")}`;
  if (d.hasSame(today.minus({ days: 1 }), "day")) return `Yesterday · ${d.toFormat("h:mm a")}`;
  return d.toFormat("d LLL · h:mm a");
}

export function formatShortDay(date: Date, tz = APP_TIMEZONE): string {
  return DateTime.fromJSDate(date).setZone(tz).toFormat("d LLL");
}

export function toLocalInputValue(date: Date, tz = APP_TIMEZONE): string {
  return DateTime.fromJSDate(date).setZone(tz).toFormat("yyyy-LL-dd'T'HH:mm");
}

export function parseLocalInput(value: string, tz = APP_TIMEZONE): Date | null {
  const dt = DateTime.fromISO(value, { zone: tz });
  return dt.isValid ? dt.toUTC().toJSDate() : null;
}

export function dayKey(date: Date, tz = APP_TIMEZONE): string {
  return DateTime.fromJSDate(date).setZone(tz).toFormat("yyyy-LL-dd");
}

export function greeting(tz = APP_TIMEZONE): string {
  const hour = DateTime.now().setZone(tz).hour;
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
