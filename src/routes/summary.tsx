import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { CupScore, Empty, PageTitle, Panel, PlayerAvatar, PlayerLink, StatTile, TeamTag } from "@/components/tour/bits";
import { ShareButton } from "@/components/tour/share-button";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { boardCard, boardText, cupText } from "@/lib/share-texts";
import { fmtCm, fmtMoney, fmtPoints, fmtPos } from "@/lib/tour-compute";

export const Route = createFileRoute("/summary")({
  head: () => pageHead("Tour summary", "The story of the tour: final team score, champion, round winners, records, money, awards and best photos."),
  component: Summary,
});

function Summary() {
  const tour = useTour();
  const { summary, currency } = tour;
  const ranked = tour.leaderboard.filter((r) => r.pos !== null);
  const started = ranked.length > 0 || tour.matches.some((m) => m.winner !== "");
  if (!started) {
    return (
      <div className="space-y-4">
        <PageTitle kicker="The story of the tour" title="Tour summary" />
        <Empty>The summary builds itself as the tour is played. Come back after Round 1.</Empty>
      </div>
    );
  }
  const tied = (pos: number | null) => ranked.filter((r) => r.pos === pos).length > 1;
  const podium = ranked.filter((r) => (r.pos ?? 99) <= 3);
  const fine = tour.fineTotals[0];
  const owner = tour.auction.owners.find((o) => o.profit > 0);
  const awarded = tour.awards.filter((a) => a.winner);
  const photos = tour.photos.slice(-9).reverse();
  const records = [
    summary.bestRound ? { label: "Best round", value: `${summary.bestRound.value} pts`, sub: `${summary.bestRound.name} · Round ${summary.bestRound.round}` } : null,
    summary.bestFront9 ? { label: "Best front 9", value: `${summary.bestFront9.value} pts`, sub: `${summary.bestFront9.name} · Round ${summary.bestFront9.round}` } : null,
    summary.bestBack9 ? { label: "Best back 9", value: `${summary.bestBack9.value} pts`, sub: `${summary.bestBack9.name} · Round ${summary.bestBack9.round}` } : null,
    tour.longestDrive ? { label: "Longest drive", value: `${tour.longestDrive.yards} yds`, sub: `${tour.longestDrive.player} · Round ${tour.longestDrive.round}` } : null,
    tour.closestPin ? { label: "Closest to the pin", value: fmtCm(tour.closestPin.cm), sub: `${tour.closestPin.player} · Round ${tour.closestPin.round}` } : null,
    summary.cupTop ? { label: "Top team scorer", value: `${fmtPoints(summary.cupTop.record.points) || "0"} pts`, sub: `${summary.cupTop.name} · ${summary.cupTop.record.won}–${summary.cupTop.record.halved}–${summary.cupTop.record.lost}` } : null,
    summary.topEarner ? { label: "Biggest winner", value: fmtMoney(summary.topEarner.won, currency), sub: summary.topEarner.player.name } : null,
    owner ? { label: "Auction champion", value: fmtMoney(owner.profit, currency), sub: `${owner.name} · profit` } : null,
    fine ? { label: "Biggest fine magnet", value: fmtMoney(fine.total, currency), sub: `${fine.player} · ${fine.count} fine${fine.count === 1 ? "" : "s"}` } : null,
  ].filter((r): r is NonNullable<typeof r> => r !== null);

  return (
    <div className="space-y-4">
      <PageTitle kicker="The story of the tour" title="Tour summary">
        {summary.complete ? "Final results, records and the best of the week." : "The tour is still being played, so this is the story so far."}
      </PageTitle>

      <CupScore />
      <p className="text-center font-display text-2xl font-bold uppercase" data-testid="summary-verdict">
        {summary.cupWinner ? `Team ${summary.cupWinner} win the cup` : summary.cupDecided ? "The cup is shared" : "The cup is still to be decided"}
      </p>

      <Panel title={summary.scoringComplete ? "Individual champion" : "Individual leaders so far"} action={<Link to="/leaderboard" className="font-medium text-fairway">Full leaderboard</Link>}>
        {podium.length ? (
          <ol className="space-y-3">
            {podium.map((r) => (
              <li key={r.player.name} className="grid grid-cols-[2.5rem_auto_minmax(0,1fr)_auto] items-center gap-3">
                <span className="tabular font-display text-3xl font-bold">{fmtPos(r.pos, tied(r.pos))}</span>
                <PlayerAvatar name={r.player.name} />
                <div className="min-w-0">
                  <PlayerLink name={r.player.name} avatar={false} className="font-display text-xl font-bold uppercase" />
                  <TeamTag team={r.player.team} className="mt-0.5" />
                </div>
                <span className="tabular flex items-center gap-1.5 font-display text-3xl font-bold text-fairway">
                  {r.pos === 1 && summary.scoringComplete ? <Trophy className="size-6 text-gold" aria-label="Champion" /> : null}
                  {r.points}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>No scores yet.</Empty>
        )}
        {summary.woodenSpoon.length ? (
          <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Wooden spoon: {summary.woodenSpoon.map((r) => r.player.name).join(", ")} ({summary.woodenSpoon[0]?.points} points)</p>
        ) : null}
      </Panel>

      {summary.roundWinners.length ? (
        <Panel title="Round winners" flush>
          <ul className="divide-y">
            {summary.roundWinners.map((w) => (
              <li key={w.round} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-navy font-display text-lg font-bold text-navy-foreground">{w.round}</span>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{w.names.join(", ")}</p>
                  <p className="truncate text-sm text-muted-foreground">{w.course}</p>
                </div>
                <span className="tabular font-display text-2xl font-bold text-fairway">{w.points}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {records.length ? (
        <section aria-label="Records">
          <h2 className="mb-2 font-display text-lg font-semibold uppercase tracking-wide">Records of the week</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {records.map((r) => (
              <StatTile key={r.label} label={r.label} value={r.value} sub={r.sub} />
            ))}
          </div>
        </section>
      ) : null}

      {awarded.length ? (
        <Panel title="Awards" action={<Link to="/awards" className="font-medium text-fairway">Trophy cabinet</Link>}>
          <ul className="grid gap-2 sm:grid-cols-2">
            {awarded.map((a) => (
              <li key={a.award} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 text-sm">
                <Trophy className="mt-0.5 size-4 text-gold" aria-hidden="true" />
                <span><strong>{a.award}:</strong> {a.winner}{a.reason ? <span className="text-muted-foreground"> · {a.reason}</span> : null}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {tour.highlights.length ? (
        <Panel title="Stories of the week" action={<Link to="/highlights" className="font-medium text-fairway">All highlights</Link>}>
          <ul className="space-y-3">
            {tour.highlights.slice(0, 4).map((h) => (
              <li key={`${h.date}-${h.title}`} className="border-l-4 border-fairway pl-3">
                <p className="font-semibold">{h.title}</p>
                <p className="line-clamp-3 text-sm text-muted-foreground">{h.story}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {photos.length ? (
        <Panel title="Best photos" action={<Link to="/media" className="font-medium text-fairway">Gallery</Link>}>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <Link key={p.url} to="/media" className="aspect-square overflow-hidden rounded-lg bg-muted">
                <img src={p.url} alt={p.caption || "Trip photo"} loading="lazy" className="size-full object-cover" />
              </Link>
            ))}
          </div>
        </Panel>
      ) : null}

      <ShareButton
        card={() => ({ ...boardCard(tour, null), title: summary.complete ? "Final results" : "Results so far", score: { highgate: fmtPoints(tour.cup.highgate) || "0", lodge: fmtPoints(tour.cup.lodge) || "0" } })}
        text={() => `${cupText(tour)}\n${boardText(tour, null)}`}
        label="Share the summary to WhatsApp"
        className="h-11 w-full"
      />
    </div>
  );
}
