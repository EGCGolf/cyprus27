import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownUp } from "lucide-react";
import { useState } from "react";
import { Empty, Move, PageTitle, Panel, PlayerLink, Segmented, TeamTag } from "@/components/tour/bits";
import { ShareButton } from "@/components/tour/share-button";
import { useMe, useTour } from "@/components/tour/tour-context";
import { boardCard, boardText } from "@/lib/share-texts";
import { pageHead } from "@/lib/head";
import { fmtMoney, fmtPos } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

type Search = { view?: string; team?: string };

export const Route = createFileRoute("/leaderboard")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const view = search["view"];
    const team = search["team"];
    return {
      ...(typeof view === "string" || typeof view === "number" ? { view: String(view) } : {}),
      ...(typeof team === "string" ? { team } : {}),
    };
  },
  head: () => pageHead("Leaderboard", "Individual Stableford leaderboard: overall and round-by-round positions, points and movement."),
  component: Leaderboard,
});

type SortKey = "pos" | "points" | "gross" | "net" | "name";

function Leaderboard() {
  const tour = useTour();
  const me = useMe();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [sort, setSort] = useState<SortKey>("pos");

  const round = tour.rounds.find((r) => String(r) === search.view) ?? null;
  const team = search.team === "Highgate" || search.team === "Lodge" ? search.team : "all";

  const rows = tour.leaderboard
    .map((row) => {
      if (round === null) return { row, pos: row.pos, points: row.points, gross: row.gross, net: row.net, move: row.move, front9: null, back9: null };
      const s = row.rounds[round];
      if (!s) return null;
      const before = tour.playedRounds.filter((r) => r < round).at(-1);
      const prev = before !== undefined ? row.rounds[before] : undefined;
      return { row, pos: s.pos, points: s.points, gross: s.gross, net: s.net, move: prev ? prev.pos - s.pos : null, front9: s.front9, back9: s.back9 };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null && r.pos !== null);
  const tied = (pos: number | null) => rows.filter((r) => r.pos === pos).length > 1;
  const shown = rows
    .filter((r) => team === "all" || r.row.player.team === team)
    .sort((a, b) => {
      if (sort === "name") return a.row.player.name.localeCompare(b.row.player.name);
      if (sort === "points") return b.points - a.points;
      if (sort === "gross") return (a.gross ?? 999) - (b.gross ?? 999);
      if (sort === "net") return (a.net ?? 999) - (b.net ?? 999);
      return (a.pos ?? 999) - (b.pos ?? 999);
    });
  const hasGross = rows.some((r) => r.gross !== null);
  const hasNet = rows.some((r) => r.net !== null);
  const hasNines = round !== null && rows.some((r) => r.front9 !== null);
  const complete = round !== null || tour.playedRounds.includes(tour.finalRound);
  const prize = (pos: number | null) => (pos === null || !complete ? null : tour.prizeFor(round === null ? "Overall singles" : "Daily singles", pos));
  const hasPrize = rows.some((r) => prize(r.pos) !== null);
  const front = round !== null ? tour.nineWinners(round, "front9") : null;
  const back = round !== null ? tour.nineWinners(round, "back9") : null;

  const Head = ({ k, label, className }: { k: SortKey; label: string; className?: string }) => (
    <th scope="col" className={cn("px-2 py-2 font-display text-xs font-semibold uppercase tracking-widest", className)} aria-sort={sort === k ? "ascending" : "none"}>
      <button type="button" onClick={() => setSort(k)} className={cn("inline-flex items-center gap-1", sort === k && "text-highgate")}>
        {label}
        <ArrowDownUp className="size-3 opacity-60" />
      </button>
    </th>
  );

  return (
    <div className="space-y-4">
      <PageTitle kicker="Individual competition" title="Leaderboard">
        Combined Stableford points over four days. Level daily scores are split on countback.
      </PageTitle>
      <Segmented
        label="Round"
        value={round === null ? "overall" : String(round)}
        onChange={(view) => void navigate({ to: ".", search: (prev) => ({ ...prev, view }), replace: true })}
        options={[{ value: "overall", label: "Overall" }, ...tour.rounds.map((r) => ({ value: String(r), label: `R${r}` }))]}
      />
      <Segmented
        label="Team"
        value={team}
        onChange={(next) => void navigate({ to: ".", search: (prev) => ({ ...prev, team: next }), replace: true })}
        options={[{ value: "all", label: "All players" }, { value: "Highgate", label: "Highgate" }, { value: "Lodge", label: "Lodge" }]}
      />

      {rows.length > 0 ? <ShareButton card={() => boardCard(tour, round)} text={() => boardText(tour, round)} className="h-11 w-full sm:w-auto" /> : null}

      {shown.length === 0 ? (
        <Empty>{round === null ? "No scores yet." : `No scores yet for Round ${round}.`}</Empty>
      ) : (
        <Panel flush>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="leaderboard">
              <thead className="bg-navy text-left text-navy-foreground">
                <tr>
                  <Head k="pos" label="Pos" className="w-12 pl-3" />
                  <th scope="col" className="w-7 px-0 py-2"><span className="sr-only">Movement</span></th>
                  <Head k="name" label="Player" />
                  {round === null
                    ? tour.playedRounds.map((r) => (
                        <th key={r} scope="col" className="hidden px-2 py-2 text-right font-display text-xs font-semibold uppercase tracking-widest sm:table-cell">R{r}</th>
                      ))
                    : null}
                  {hasNines ? <th scope="col" className="hidden px-2 py-2 text-right sm:table-cell font-display text-xs font-semibold uppercase tracking-widest">F9</th> : null}
                  {hasNines ? <th scope="col" className="hidden px-2 py-2 text-right sm:table-cell font-display text-xs font-semibold uppercase tracking-widest">B9</th> : null}
                  {hasGross ? <Head k="gross" label="Gross" className="text-right" /> : null}
                  {hasNet ? <Head k="net" label="Net" className="text-right" /> : null}
                  <Head k="points" label="Pts" className="pr-3 text-right" />
                  {hasPrize ? <th scope="col" className="px-2 py-2 pr-3 text-right font-display text-xs font-semibold uppercase tracking-widest">Prize</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map(({ row, pos, points, gross, net, move, front9, back9 }) => (
                  <tr key={row.player.name} className={cn("relative", me === row.player.name && "bg-accent")}>
                    <td className="tabular py-2.5 pl-3 pr-2 font-display text-xl font-bold">
                      <span className={cn("absolute inset-y-0 left-0 w-1", row.player.team === "Highgate" ? "bg-highgate" : "bg-lodge")} />
                      {fmtPos(pos, tied(pos))}
                    </td>
                    <td className="px-0"><Move n={move} /></td>
                    <td className="w-full max-w-0 px-2 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <PlayerLink name={row.player.name} />
                        <TeamTag team={row.player.team} className="hidden sm:inline-flex" />
                      </div>
                    </td>
                    {round === null
                      ? tour.playedRounds.map((r) => (
                          <td key={r} className="tabular hidden px-2 text-right text-muted-foreground sm:table-cell">{row.rounds[r]?.points ?? "–"}</td>
                        ))
                      : null}
                    {hasNines ? <td className="tabular hidden px-2 text-right text-muted-foreground sm:table-cell">{front9 ?? "–"}</td> : null}
                    {hasNines ? <td className="tabular hidden px-2 text-right text-muted-foreground sm:table-cell">{back9 ?? "–"}</td> : null}
                    {hasGross ? <td className="tabular px-2 text-right">{gross ?? "–"}</td> : null}
                    {hasNet ? <td className="tabular px-2 text-right">{net ?? "–"}</td> : null}
                    <td className="tabular px-2 pr-3 text-right font-display text-2xl font-bold text-fairway">{points}</td>
                    {hasPrize ? (
                      <td className="tabular px-2 pr-3 text-right text-sm font-semibold text-gold-foreground">
                        {prize(pos) !== null ? <span className="rounded bg-gold px-1.5 py-0.5">{fmtMoney(prize(pos) ?? 0, tour.currency)}</span> : null}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {front || back ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {front ? <Panel title="Front 9 winner"><p className="font-semibold">{front.names.join(", ")}</p><p className="text-sm text-muted-foreground">{front.points} points</p></Panel> : null}
          {back ? <Panel title="Back 9 winner"><p className="font-semibold">{back.names.join(", ")}</p><p className="text-sm text-muted-foreground">{back.points} points</p></Panel> : null}
        </div>
      ) : null}
    </div>
  );
}
