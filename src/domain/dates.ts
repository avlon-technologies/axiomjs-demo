import type { Day, Instant } from "./types";

const DAY = 86_400_000;

/** The local calendar day of a date. `toISOString` would give the UTC one. */
export function dayOf(date: Date): Day {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const parseDay = (day: Day) => new Date(`${day}T00:00:00`);

export const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(), date.getMinutes());

export const formatDay = (day: Day): string => parseDay(day).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });

export const formatInstant = (instant: Instant): string => new Date(instant).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });

/** "Due today", "3 days overdue", and so on. */
export function describeDue(due: Day, today: Day): string {
  const days = Math.round((parseDay(due).getTime() - parseDay(today).getTime()) / DAY);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} overdue`;
  return `Due in ${days} days`;
}

export function describeAge(instant: Instant, now: number): string {
  const minutes = Math.floor((now - Date.parse(instant)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / (60 * 24));
  return days === 1 ? "yesterday" : days < 30 ? `${days} days ago` : formatDay(dayOf(new Date(instant)));
}
