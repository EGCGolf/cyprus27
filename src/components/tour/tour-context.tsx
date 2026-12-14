import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { Tour } from "@/lib/tour-compute";

export const TourContext = createContext<Tour | null>(null);

export function useTour(): Tour {
  const tour = useContext(TourContext);
  if (!tour) throw new Error("useTour must be used inside the tour provider");
  return tour;
}

// ---- "Who am I" selection, remembered on the phone ------------------------
const ME_KEY = "cyprus-golf-tour.me";
const listeners = new Set<() => void>();
function readMe(): string | null {
  try {
    return window.localStorage.getItem(ME_KEY);
  } catch {
    return null;
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
let memoryMe: string | null = null;
export function setMe(name: string | null) {
  memoryMe = name;
  try {
    if (name) window.localStorage.setItem(ME_KEY, name);
    else window.localStorage.removeItem(ME_KEY);
  } catch {
    // Storage can be blocked inside an embedded page; the choice then lasts for this visit.
  }
  listeners.forEach((l) => l());
}
/** The selected player's name; null on the server and until a name is chosen. */
export function useMe(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => readMe() ?? memoryMe,
    () => null,
  );
}

/** Current time, null until the page is running in the browser (avoids server/browser mismatch). */
export function useNow(intervalMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Date (2027-04-15) and time (11:21) in Cyprus for a moment in time. */
export function cyprusClock(now: Date): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Nicosia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** The moment a wall-clock date and time happens in a given time zone. */
export function zonedTime(date: string, time: string, timeZone: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const t = /^(\d{1,2}):(\d{2})/.exec(time || "00:00");
  if (!d || !t) return null;
  const guess = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2]));
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(guess));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const shown = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
  return new Date(guess - (shown - guess));
}

/** True once the page is running in the browser. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
