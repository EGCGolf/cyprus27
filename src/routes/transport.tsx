import { createFileRoute } from "@tanstack/react-router";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { cyprusClock, useNow, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/transport")({
  head: () => pageHead("Travel & transport", "Daily itinerary: coach departures, pickup points and airport transfers."),
  component: Transport,
});

function Transport() {
  const { transport } = useTour();
  const now = useNow();
  const clock = now ? cyprusClock(now) : null;
  const next = clock ? transport.find((t) => `${t.date} ${t.time}` >= `${clock.date} ${clock.time}`) : undefined;
  const days = [...new Set(transport.map((t) => t.date))];
  return (
    <div className="space-y-4">
      <PageTitle kicker="Travel" title="Transport">Day-by-day itinerary. Times are local to where you are that day.</PageTitle>
      {transport.length === 0 ? <Empty>The itinerary will appear here.</Empty> : null}
      {days.map((day) => (
        <Panel key={day} title={fmtDate(day, "long") || "Date to be confirmed"}>
          <ol className="space-y-3">
            {transport
              .filter((t) => t.date === day)
              .map((t) => (
                <li key={`${t.time}-${t.title}`} className={cn("grid grid-cols-[4rem_minmax(0,1fr)] gap-3 rounded-lg", t === next && "bg-accent p-2 ring-1 ring-sea")}>
                  <p className="tabular font-display text-2xl font-bold leading-tight">{t.time || "TBC"}</p>
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {t.title}
                      {t === next ? <span className="ml-2 rounded bg-sea px-1.5 py-0.5 font-display text-xs font-semibold uppercase text-navy-foreground">Next</span> : null}
                    </p>
                    {t.pickup ? <p className="text-sm text-muted-foreground">Pickup: {t.pickup}</p> : null}
                    {t.details ? <p className="text-sm text-muted-foreground">{t.details}</p> : null}
                  </div>
                </li>
              ))}
          </ol>
        </Panel>
      ))}
    </div>
  );
}
