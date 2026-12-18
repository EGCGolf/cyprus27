import { createFileRoute } from "@tanstack/react-router";
import { Bus, CalendarDays, Flag, Plane, type LucideIcon } from "lucide-react";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { cyprusClock, useMe, useNow, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate, key, type ItineraryItem } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/itinerary")({
  head: () => pageHead("Itinerary", "The whole trip day by day: flights, coaches, tee times, dinners and evening plans."),
  component: Itinerary,
});

const ICONS: Record<ItineraryItem["kind"], LucideIcon> = { Flight: Plane, Transport: Bus, Golf: Flag, Event: CalendarDays };

function Itinerary() {
  const tour = useTour();
  const me = useMe();
  const now = useNow();
  const clock = now ? cyprusClock(now) : null;
  const next = clock ? tour.itinerary.find((e) => `${e.date} ${e.time || "99"}` >= `${clock.date} ${clock.time}`) : undefined;
  const days = [...new Set(tour.itinerary.map((e) => e.date))];
  const myTee = (date: string) => {
    const course = tour.courses.find((c) => c.date === date);
    if (!course || !me) return null;
    return tour.pairings.find((p) => p.round === course.round && p.players.some((n) => key(n) === key(me))) ?? null;
  };
  return (
    <div className="space-y-4">
      <PageTitle kicker="Day by day" title="Itinerary">Flights, coaches, golf and evenings in one place. Times are local to where you are that day.</PageTitle>
      {days.length === 0 ? <Empty>The itinerary will appear here.</Empty> : null}
      {days.map((day, i) => {
        const tee = myTee(day);
        return (
          <Panel
            key={day}
            title={fmtDate(day, "long")}
            action={<span className={cn("font-display font-semibold uppercase tracking-widest", clock?.date === day ? "text-fairway" : "text-muted-foreground")}>{clock?.date === day ? "Today" : `Day ${i + 1}`}</span>}
          >
            <ol className="space-y-1">
              {tour.itinerary
                .filter((e) => e.date === day)
                .map((e) => {
                  const Icon = ICONS[e.kind];
                  return (
                    <li key={`${e.time}-${e.title}`} className={cn("grid grid-cols-[3.75rem_auto_minmax(0,1fr)] gap-3 rounded-lg p-2", e === next && "bg-accent ring-1 ring-sea")}>
                      <p className="tabular font-display text-2xl font-bold leading-tight">{e.time || "TBC"}</p>
                      <span className={cn("mt-0.5 flex size-7 items-center justify-center rounded-full", e.kind === "Golf" ? "bg-fairway text-fairway-foreground" : "bg-secondary text-secondary-foreground")}>
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {e.title}
                          {e === next ? <span className="ml-2 rounded bg-sea px-1.5 py-0.5 font-display text-xs font-semibold uppercase text-navy-foreground">Next</span> : null}
                        </p>
                        {e.where ? <p className="text-sm text-muted-foreground">{e.where}</p> : null}
                        {e.details ? <p className="text-sm text-muted-foreground">{e.details}</p> : null}
                        {e.kind === "Golf" && tee ? (
                          <p className="mt-1 text-sm font-medium text-fairway">Your tee time: {tee.teeTime} with {tee.players.filter((n) => key(n) !== key(me ?? "")).join(", ")}</p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
            </ol>
          </Panel>
        );
      })}
    </div>
  );
}
