import { createFileRoute } from "@tanstack/react-router";
import { CupScore, Empty, PageTitle, Panel, StatTile } from "@/components/tour/bits";
import { MatchCard } from "@/components/tour/match-card";
import { ShareButton } from "@/components/tour/share-button";
import { useTour } from "@/components/tour/tour-context";
import { cupCard, cupText, matchesCard, matchesText } from "@/lib/share-texts";
import { pageHead } from "@/lib/head";
import { fmtDate, fmtPoints } from "@/lib/tour-compute";

export const Route = createFileRoute("/ryder-cup")({
  head: () => pageHead("Ryder Cup", "Team Highgate v Team Lodge: live team score, match results, remaining matches and team statistics."),
  component: RyderCup,
});

function RyderCup() {
  const tour = useTour();
  const [highgate, lodge] = tour.teamStats;
  return (
    <div className="space-y-4">
      <PageTitle kicker="Team competition" title="Highgate v Lodge">
        A win is 1 point and a draw ½. On the final day every singles match counts double: 2 for a win, 1 for a draw.
      </PageTitle>
      <CupScore />
      {tour.matches.length > 0 ? <ShareButton card={() => cupCard(tour)} text={() => cupText(tour)} label="Share the score to WhatsApp" className="h-11 w-full sm:w-auto" /> : null}

      <Panel title="Points by day" flush>
        <table className="w-full text-sm">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">Round</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Highgate</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Lodge</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Available</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {tour.cupByRound.map((r) => {
              const course = tour.courses.find((c) => c.round === r.round);
              return (
                <tr key={r.round}>
                  <td className="px-4 py-2">
                    <span className="font-semibold">Round {r.round}</span>
                    <span className="block text-xs text-muted-foreground">{course?.teamFormat}</span>
                  </td>
                  <td className="tabular px-2 text-right font-display text-xl font-bold text-fairway">{fmtPoints(r.highgate) || "0"}</td>
                  <td className="tabular px-2 text-right font-display text-xl font-bold text-lodge">{fmtPoints(r.lodge) || "0"}</td>
                  <td className="tabular px-4 text-right text-muted-foreground">{fmtPoints(r.total) || "0"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>

      {highgate && lodge ? (
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Highgate match record" value={`${highgate.wins}–${highgate.halves}–${highgate.losses}`} sub="Won – drawn – lost" />
          <StatTile label="Lodge match record" value={`${lodge.wins}–${lodge.halves}–${lodge.losses}`} sub="Won – drawn – lost" />
        </div>
      ) : null}

      {tour.matches.length === 0 ? <Empty>Matches appear here once the pairings are set.</Empty> : null}
      {tour.rounds.map((round) => {
        const matches = tour.matches.filter((m) => m.round === round);
        if (matches.length === 0) return null;
        const course = tour.courses.find((c) => c.round === round);
        const remaining = matches.filter((m) => m.winner === "").length;
        return (
          <Panel
            key={round}
            title={`Round ${round}${round === tour.finalRound ? " · double points" : ""}`}
            action={<span className="text-muted-foreground">{remaining === 0 ? "Complete" : `${remaining} to play`}</span>}
          >
            <p className="mb-3 text-sm text-muted-foreground">
              {course?.course} · {course ? fmtDate(course.date) : ""} · {course?.teamFormat}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {matches.map((m) => (
                <MatchCard key={`${m.round}-${m.match}`} match={m} />
              ))}
            </div>
            {remaining < matches.length ? (
              <ShareButton card={() => matchesCard(tour, round)} text={() => matchesText(tour, round)} label={`Share Round ${round} results`} className="mt-3 h-10 w-full sm:w-auto" />
            ) : null}
          </Panel>
        );
      })}
    </div>
  );
}
