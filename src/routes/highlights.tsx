import { createFileRoute } from "@tanstack/react-router";
import { Empty, PageTitle } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate } from "@/lib/tour-compute";

export const Route = createFileRoute("/highlights")({
  head: () => pageHead("Highlights", "The trip timeline: daily write-ups, funny stories and best moments."),
  component: Highlights,
});

function Highlights() {
  const { highlights } = useTour();
  return (
    <div className="space-y-4">
      <PageTitle kicker="Trip timeline" title="Daily highlights" />
      {highlights.length === 0 ? <Empty>The first write-up will appear here.</Empty> : null}
      <ol className="relative space-y-4 border-l-2 border-fairway/40 pl-5">
        {highlights.map((h) => (
          <li key={`${h.date}-${h.title}`} className="rise-in relative">
            <span className="absolute -left-[1.72rem] top-1.5 size-3.5 rounded-full border-2 border-background bg-fairway" />
            <article className="rounded-xl border bg-card p-4 shadow-panel">
              <p className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {fmtDate(h.date, "long")}
                {h.round ? ` · Round ${h.round}` : ""}
                {h.tag ? <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-accent-foreground">{h.tag}</span> : null}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold uppercase leading-tight">{h.title}</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{h.story}</p>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
