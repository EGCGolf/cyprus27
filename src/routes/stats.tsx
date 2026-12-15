import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Empty, PageTitle, Panel, PlayerLink, StatTile, TeamTag } from "@/components/tour/bits";
import { useHydrated, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtPoints } from "@/lib/tour-compute";

export const Route = createFileRoute("/stats")({
  head: () => pageHead("Statistics", "Player and team statistics with charts: averages, best rounds, match win percentage and daily trends."),
  component: Stats,
});

function Stats() {
  const tour = useTour();
  const hydrated = useHydrated();
  const [highgate, lodge] = tour.teamStats;
  const played = tour.leaderboard.filter((r) => r.played > 0);
  if (!highgate || !lodge || played.length === 0) {
    return (
      <div className="space-y-4">
        <PageTitle kicker="Numbers" title="Statistics" />
        <Empty>Statistics appear after the first round.</Empty>
      </div>
    );
  }
  const trend = tour.playedRounds.map((round) => ({
    round: `R${round}`,
    Highgate: Number((highgate.byRound.find((b) => b.round === round)?.avg ?? 0).toFixed(1)),
    Lodge: Number((lodge.byRound.find((b) => b.round === round)?.avg ?? 0).toFixed(1)),
  }));
  const totals = played.map((r) => ({ name: r.player.name.split(" ").slice(-1)[0] ?? r.player.name, points: r.points, team: r.player.team }));
  const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);

  return (
    <div className="space-y-4">
      <PageTitle kicker="Numbers" title="Statistics" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Highgate average" value={highgate.avgPoints?.toFixed(1) ?? "–"} sub="Points per round" />
        <StatTile label="Lodge average" value={lodge.avgPoints?.toFixed(1) ?? "–"} sub="Points per round" />
        <StatTile label="Highgate match win %" value={pct(highgate.matchWinPct)} sub={`${highgate.wins}–${highgate.halves}–${highgate.losses}`} />
        <StatTile label="Lodge match win %" value={pct(lodge.matchWinPct)} sub={`${lodge.wins}–${lodge.halves}–${lodge.losses}`} />
      </div>

      <Panel title="Team average by round">
        <div className="h-56">
          {hydrated ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="round" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} domain={["dataMin - 3", "dataMax + 3"]} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Highgate" stroke="var(--fairway)" strokeWidth={3} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="Lodge" stroke="var(--lodge)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </Panel>

      <Panel title="Total points by player">
        <div className="h-64">
          {hydrated ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={totals} margin={{ top: 8, right: 4, left: -24, bottom: 36 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={10} angle={-60} textAnchor="end" interval={0} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="points" radius={[4, 4, 0, 0]} fill="var(--sea)" />
              </BarChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        {[highgate, lodge].map((t) => (
          <Panel key={t.team} title={`${t.team} · strongest contributors`}>
            <ol className="space-y-2">
              {t.top.map((r) => (
                <li key={r.player.name} className="flex items-center justify-between gap-3 text-sm">
                  <PlayerLink name={r.player.name} />
                  <span className="tabular shrink-0 text-muted-foreground">
                    {r.points} pts · {fmtPoints(tour.cupRecord(r.player.name).points) || "0"} cup
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        ))}
      </div>

      <Panel title="Player statistics" flush>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy text-left text-navy-foreground">
              <tr>
                {["Player", "Avg pts", "Avg pos", "Best", "Worst", "Total", "Cup pts"].map((h, i) => (
                  <th key={h} scope="col" className={`px-3 py-2 font-display text-xs font-semibold uppercase tracking-widest ${i ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {played.map((r) => {
                const s = tour.playerStats(r.player.name);
                if (!s) return null;
                return (
                  <tr key={r.player.name}>
                    <td className="max-w-0 px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <PlayerLink name={r.player.name} />
                        <TeamTag team={r.player.team} className="hidden sm:inline-flex" />
                      </div>
                    </td>
                    <td className="tabular px-3 text-right">{s.avgPoints?.toFixed(1) ?? "–"}</td>
                    <td className="tabular px-3 text-right">{s.avgPos?.toFixed(1) ?? "–"}</td>
                    <td className="tabular px-3 text-right">{s.best?.points ?? "–"}</td>
                    <td className="tabular px-3 text-right">{s.worst?.points ?? "–"}</td>
                    <td className="tabular px-3 text-right font-semibold">{r.points}</td>
                    <td className="tabular px-3 text-right">{fmtPoints(s.cup.points) || "0"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
