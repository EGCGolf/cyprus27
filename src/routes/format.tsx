import { createFileRoute } from "@tanstack/react-router";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate, fmtMoney } from "@/lib/tour-compute";

export const Route = createFileRoute("/format")({
  head: () => pageHead("Format & prizes", "How each day is played, how team points are scored and the prize money for every competition."),
  component: Format,
});

function Format() {
  const tour = useTour();
  const competitions = [...new Set(tour.prizes.map((p) => p.competition))];
  return (
    <div className="space-y-4">
      <PageTitle kicker="How it works" title="Format & prizes">
        Every player hands in a Stableford card each day. Pairs matches are decided on each pairing's Stableford score; the final day is 10 v 10 singles.
      </PageTitle>
      <Panel title="The four rounds" flush>
        <ul className="divide-y">
          {tour.courses.map((c) => (
            <li key={c.round} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-navy font-display text-xl font-bold text-navy-foreground">{c.round}</span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.course}</p>
                <p className="text-sm text-muted-foreground">{c.teamFormat}</p>
                <p className="text-xs text-muted-foreground">
                  {c.round === tour.finalRound ? "Win 2 points, draw 1" : "Win 1 point, draw ½"}
                </p>
              </div>
              <div className="text-right">
                <p className="tabular font-display text-xl font-bold">{c.firstTee || "TBC"}</p>
                <p className="text-xs text-muted-foreground">{fmtDate(c.date)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      {competitions.length === 0 ? <Empty>Prize money will appear here.</Empty> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {competitions.map((competition) => (
          <Panel key={competition} title={competition}>
            <dl className="divide-y">
              {tour.prizes
                .filter((p) => p.competition === competition)
                .map((p) => (
                  <div key={p.place} className="flex items-center justify-between py-1.5 text-sm">
                    <dt>{p.place}</dt>
                    <dd className="tabular font-display text-lg font-bold">{fmtMoney(p.amount, tour.currency)}</dd>
                  </div>
                ))}
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}
