import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Empty, PageTitle, PlayerLink, Segmented } from "@/components/tour/bits";
import { useMe, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtDate } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pairings")({
  head: () => pageHead("Pairings", "Daily groups and tee times for every round of the Cyprus Golf Tour."),
  component: Pairings,
});

function Pairings() {
  const tour = useTour();
  const me = useMe();
  const firstOpen = tour.rounds.find((r) => !tour.playedRounds.includes(r)) ?? tour.rounds[0] ?? 1;
  const [round, setRound] = useState(firstOpen);
  const course = tour.courses.find((c) => c.round === round);
  const groups = tour.pairings.filter((p) => p.round === round);
  return (
    <div className="space-y-4">
      <PageTitle kicker="Daily draw" title="Pairings">
        Pairings and tee times are confirmed the evening before each round.
      </PageTitle>
      <Segmented label="Round" value={round} onChange={setRound} options={tour.rounds.map((r) => ({ value: r, label: `Round ${r}` }))} />
      {course ? (
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground">{course.course}</strong> · {fmtDate(course.date, "long")} · first tee {course.firstTee || "TBC"} · {course.teamFormat}
        </p>
      ) : null}
      {groups.length === 0 ? (
        <Empty>No pairings yet for Round {round}.</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((g) => {
            const mine = me !== null && g.players.includes(me);
            return (
              <article key={`${g.group}-${g.teeTime}`} className={cn("rise-in overflow-hidden rounded-xl border bg-card shadow-panel", mine && "ring-2 ring-fairway")}>
                <div className="flex items-center justify-between bg-navy px-4 py-2 text-navy-foreground">
                  <p className="tabular font-display text-3xl font-bold leading-none">{g.teeTime || "TBC"}</p>
                  <p className="font-display text-sm font-semibold uppercase tracking-widest text-navy-foreground/70">
                    Group {g.group}
                    {mine ? " · you" : ""}
                  </p>
                </div>
                <ul className="divide-y">
                  {g.players.map((name) => {
                    const team = tour.find(name)?.team;
                    return (
                      <li key={name} className={cn("border-l-4 px-3 py-2", team === "Highgate" ? "border-highgate" : team === "Lodge" ? "border-lodge" : "border-transparent")}>
                        <PlayerLink name={name} />
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
