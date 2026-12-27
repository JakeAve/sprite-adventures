import type { When } from "../map/draw";

/** The time of day on the device's own clock: morning from 5:00, day from 10:00, night from 19:00. */
export function timeAt(date: Date): When {
  const hour = date.getHours();
  if (hour < 5 || hour >= 19) return "night";
  return hour < 10 ? "morning" : "day";
}
