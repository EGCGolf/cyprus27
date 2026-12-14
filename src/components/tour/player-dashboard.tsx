import { Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { fmtDate, fmtMoney, fmtPoints, fmtPos } from "@/lib/tour-compute";
import { Empty, Panel, PlayerAvatar, StatTile, TeamTag } from "./bits";
import { useHydrated, useTour } from "./tour-context";

/** Everything about one player: scores, competitions and travel. */
export function PlayerDashboard({ name }: { name: string }) {
  const tour = useTour();
  const hydrated = useHydrated();
  const stats = tour.playerStats(name);
  if (!stats) return <Empty>We can't find {name} in the player list.</Empty>;
  const { row } = stats;
  const player = row.player;
  const tied = tour.leaderboard.filter((r) => r.pos === row.pos).length > 1;
  const outbound = stats.flights.find((f) => f.direction === "Outbound");
  const nextGroup = stats.pairings.find((p) => !tour.playedRounds.includes(p.round));
  const chart = tour.rounds.map((r) => ({ round: `R${r}`, points: row.rounds[r]?.points ?? null }));
  const money = (n: number) => fmtMoney(n, tour.currency);

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-2xl bg-broadcast p-4 text-navy-foreground shadow-panel">
        <div className="flex items-center gap-4">
          <PlayerAvatar name={player.name} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-4xl font-bold uppercase leading-none">{player.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-navy-foreground/80">
              <TeamTag team={player.team} />
              {player.role ? <span className="rounded bg-gold px-1.5 py-0.5 font-display text-xs font-semibold uppercase text-gold-foreground">{player.role}</span> : null}
              <span>Handicap {player.handicap ?? "TBC"}</span>
              <span>Room {player.room || "TBC"}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile tone="gold" label="Current ranking" value={fmtPos(row.pos, tied)} sub={`${row.points} points`} />
        <StatTile label="Stableford average" value={stats.avgPoints === null ? "–" : stats.avgPoints.toFixed(1)} sub={`${row.played} round${row.played === 1 ? "" : "s"} played`} />
        <StatTile label="Best round" value={stats.best ? stats.best.points : "–"} sub={stats.best ? `Round ${stats.best.round}` : "No rounds yet"} />
        <StatTile label="Worst round" value={stats.worst ? stats.worst.points : "–"} sub={stats.worst ? `Round ${stats.worst.round}` : "No rounds yet"} />
      </div>

      <Panel title="Points by round">
        {row.played === 0 ? (
          <Empty>No scores yet.</Empty>
        ) : (
          <>
            <div className="h-44">
              {hydrated ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ top: 18, right: 4, left: -28, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="round" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} domain={[0, 45]} />
                    <Bar dataKey="points" radius={[6, 6, 0, 0]} fill={player.team === "Highgate" ? "var(--highgate)" : "var(--lodge)"}>
                      <LabelList dataKey="points" position="top" fontSize={12} fill="var(--foreground)" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : null}
            </div>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th scope="col" className="py-1 font-medium">Round</th>
                  <th scope="col" className="py-1 text-right font-medium">Pos</th>
                  <th scope="col" className="py-1 text-right font-medium">Gross</th>
                  <th scope="col" className="py-1 text-right font-medium">Net</th>
                  <th scope="col" className="py-1 text-right font-medium">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {stats.rounds.map((r) => (
                  <tr key={r.round}>
                    <td className="py-1.5">Round {r.round}</td>
                    <td className="tabular text-right">{r.pos}</td>
                    <td className="tabular text-right">{r.gross ?? "–"}</td>
                    <td className="tabular text-right">{r.net ?? "–"}</td>
                    <td className="tabular text-right font-semibold">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Panel>

      <Panel title="Competitions">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatTile label="Ryder Cup points" value={fmtPoints(stats.cup.points) || "0"} sub={`${stats.cup.won}–${stats.cup.halved}–${stats.cup.lost} (W–D–L)`} />
          <StatTile label="Auction profit" value={money(stats.auctionProfit)} sub={`${stats.auctionLots.length} bid${stats.auctionLots.length === 1 ? "" : "s"}`} />
          <StatTile label="Fines" value={money(stats.fineTotal)} sub={`${stats.fines.length} offence${stats.fines.length === 1 ? "" : "s"}`} />
          <StatTile label="Long drive wins" value={stats.driveWins} />
          <StatTile label="Nearest the pin wins" value={stats.pinWins} />
          <StatTile label="Bought at auction" value={stats.boughtAs.length} sub={stats.boughtAs.length ? `Top price ${money(Math.max(...stats.boughtAs.map((l) => l.price)))}` : "Not yet bought"} />
        </div>
      </Panel>

      <Panel title="Travel" action={<Link to="/flights" className="font-medium text-fairway">Boarding passes</Link>}>
        <ul className="space-y-2 text-sm">
          {stats.flights.map((f) => (
            <li key={f.direction} className="flex items-center justify-between gap-3">
              <span>
                <strong>{f.direction}</strong> · {f.flight} · {f.from} → {f.to}
              </span>
              <span className="tabular shrink-0 text-muted-foreground">
                {fmtDate(f.date)} {f.departs}
              </span>
            </li>
          ))}
          {!outbound ? <li className="text-muted-foreground">Flight details to follow.</li> : null}
          <li className="flex items-center justify-between gap-3 border-t pt-2">
            <span>
              <strong>Next tee time</strong>
              {nextGroup ? ` · Round ${nextGroup.round}, group ${nextGroup.group}` : ""}
            </span>
            <span className="tabular shrink-0 text-muted-foreground">{nextGroup ? nextGroup.teeTime : "TBC"}</span>
          </li>
        </ul>
        <Link to="/transport" className="mt-3 inline-block text-sm font-medium text-fairway">Coach and transfer times</Link>
      </Panel>
    </div>
  );
}
