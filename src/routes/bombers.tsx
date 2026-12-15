import { createFileRoute } from "@tanstack/react-router";
import { Rocket } from "lucide-react";
import { Empty, PageTitle, Panel, PlayerLink, StatTile } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/bombers")({
  head: () => pageHead("Bombers", "The longest drive leaderboard. A drive only counts if the ball finishes in the fairway."),
  component: Bombers,
});

function Bombers() {
  const tour = useTour();
  const leader = tour.driveLeaders[0];
  const all = [...tour.drives].sort((a, b) => b.yards - a.yards);
  return (
    <div className="space-y-4">
      <PageTitle kicker="Longest drive" title="Bombers">A drive only counts if the ball finishes in the fairway.</PageTitle>
      <div className="grid grid-cols-2 gap-3">
        <StatTile tone="navy" label="Longest of the week" value={tour.longestDrive ? `${tour.longestDrive.yards} yds` : "–"} sub={tour.longestDrive ? `${tour.longestDrive.player} · Round ${tour.longestDrive.round}` : "No drives yet"} />
        <StatTile tone="gold" label="Most wins" value={leader ? leader.wins : "–"} sub={leader?.player ?? "No winners yet"} />
      </div>
      <Panel title="Daily winners" flush>
        <ul className="divide-y">
          {tour.rounds.map((round) => {
            const w = tour.driveWinners.find((d) => d.round === round);
            return (
              <li key={round} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                <Rocket className="size-6 text-sea" />
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                    Round {round}
                    {w ? ` · hole ${w.hole}` : ""}
                  </p>
                  {w ? <PlayerLink name={w.player} /> : <p className="text-sm text-muted-foreground">To be played</p>}
                </div>
                <p className="tabular font-display text-2xl font-bold">{w ? `${w.yards} yds` : "–"}</p>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Every drive recorded">
        {all.length === 0 ? (
          <Empty>No drives recorded yet.</Empty>
        ) : (
          <ol className="divide-y">
            {all.map((d, i) => (
              <li key={`${d.round}-${d.player}-${i}`} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2", !d.inFairway && "opacity-60")}>
                <div className="min-w-0">
                  <PlayerLink name={d.player} />
                  <p className="text-xs text-muted-foreground">
                    Round {d.round}, hole {d.hole} · {d.inFairway ? "in the fairway" : "missed the fairway, doesn't count"}
                  </p>
                </div>
                <span className={cn("tabular font-display text-xl font-bold", !d.inFairway && "line-through")}>{d.yards} yds</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
