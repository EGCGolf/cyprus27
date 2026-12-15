import { createFileRoute } from "@tanstack/react-router";
import { Crosshair } from "lucide-react";
import { Empty, PageTitle, Panel, PlayerLink, StatTile } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtCm } from "@/lib/tour-compute";

export const Route = createFileRoute("/nearest-pin")({
  head: () => pageHead("Nearest the Pin", "Daily nearest-the-pin winners, distances and the overall leaderboard."),
  component: NearestPin,
});

function NearestPin() {
  const tour = useTour();
  const leader = tour.pinLeaders[0];
  return (
    <div className="space-y-4">
      <PageTitle kicker="Competition" title="Nearest the Pin" />
      <div className="grid grid-cols-2 gap-3">
        <StatTile tone="gold" label="Most wins" value={leader ? leader.wins : "–"} sub={leader?.player ?? "No winners yet"} />
        <StatTile tone="navy" label="Closest of the week" value={tour.closestPin ? fmtCm(tour.closestPin.cm) : "–"} sub={tour.closestPin ? `${tour.closestPin.player} · Round ${tour.closestPin.round}` : "No entries yet"} />
      </div>
      <Panel title="Daily winners" flush>
        <ul className="divide-y">
          {tour.rounds.map((round) => {
            const w = tour.pinWinners.find((p) => p.round === round);
            const entries = tour.pins.filter((p) => p.round === round);
            return (
              <li key={round} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <Crosshair className="size-6 text-sea" />
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    Round {round}
                    {w ? ` · hole ${w.hole}` : ""}
                  </p>
                  {w ? <PlayerLink name={w.player} /> : <p className="text-sm text-muted-foreground">To be played</p>}
                  {entries.length > 1 ? <p className="text-xs text-muted-foreground">{entries.length} distances recorded</p> : null}
                </div>
                <p className="tabular font-display text-2xl font-bold">{w ? fmtCm(w.cm) : "–"}</p>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Leaderboard">
        {tour.pinLeaders.length === 0 ? (
          <Empty>No winners yet.</Empty>
        ) : (
          <ol className="divide-y">
            {tour.pinLeaders.map((l, i) => (
              <li key={l.player} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 py-2">
                <span className="tabular font-display text-xl font-bold">{i + 1}</span>
                <PlayerLink name={l.player} />
                <span className="tabular font-display text-xl font-bold text-fairway">{l.wins} win{l.wins === 1 ? "" : "s"}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
