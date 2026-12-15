import { createFileRoute } from "@tanstack/react-router";
import { Siren } from "lucide-react";
import { Empty, PageTitle, Panel, PlayerLink, StatTile } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate, fmtMoney } from "@/lib/tour-compute";

export const Route = createFileRoute("/fines")({
  head: () => pageHead("Wall of Shame", "The fines board: every offence, who committed it, and the running total by player."),
  component: Fines,
});

function Fines() {
  const tour = useTour();
  const money = (n: number) => fmtMoney(n, tour.currency);
  const total = tour.fines.reduce((t, f) => t + f.amount, 0);
  const worst = tour.fineTotals[0];
  const days = [...new Set(tour.fines.map((f) => f.date))].sort().reverse();
  const max = Math.max(...tour.fineTotals.map((f) => f.total), 1);
  return (
    <div className="space-y-4">
      <PageTitle kicker="The fines board" title="Wall of Shame">
        {tour.tourJudge ? `Tour Judge: ${tour.tourJudge}. ` : ""}The Judge's decision is final. Appeals double the fine.
      </PageTitle>
      <div className="grid grid-cols-2 gap-3">
        <StatTile tone="gold" label="Kitty" value={money(total)} sub={`${tour.fines.length} offence${tour.fines.length === 1 ? "" : "s"}`} />
        <StatTile tone="navy" label="Public enemy No. 1" value={worst ? money(worst.total) : "–"} sub={worst?.player ?? "Nobody yet. Give it time."} />
      </div>
      <Panel title="Overall fines table">
        {tour.fineTotals.length === 0 ? (
          <Empty>A clean sheet. Suspicious.</Empty>
        ) : (
          <ol className="space-y-2.5">
            {tour.fineTotals.map((f, i) => (
              <li key={f.player}>
                <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 text-sm">
                  <span className="tabular font-display text-lg font-bold">{i + 1}</span>
                  <PlayerLink name={f.player} />
                  <span className="tabular font-display text-lg font-bold text-destructive">{money(f.total)}</span>
                </div>
                <div className="ml-8 mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-destructive transition-all duration-700" style={{ width: `${(f.total / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>
      {days.map((day) => (
        <Panel key={day} title={fmtDate(day, "long") || "Undated"} action={<Siren className="size-4 text-destructive" />}>
          <ul className="divide-y">
            {tour.fines
              .filter((f) => f.date === day)
              .map((f, i) => (
                <li key={`${f.player}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <div className="min-w-0">
                    <PlayerLink name={f.player} />
                    <p className="text-sm italic text-muted-foreground">"{f.reason}"</p>
                  </div>
                  <span className="tabular -rotate-3 rounded border-2 border-destructive px-2 py-0.5 font-display text-lg font-bold text-destructive">{money(f.amount)}</span>
                </li>
              ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
