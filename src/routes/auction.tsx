import { createFileRoute } from "@tanstack/react-router";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Empty, PageTitle, Panel, PlayerLink, Segmented, StatTile } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtMoney } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auction")({
  head: () => pageHead("Auction", "The player auction: who bought whom, prices, daily profit and loss and the owners' leaderboard."),
  component: Auction,
});

function Auction() {
  const tour = useTour();
  const { lots, owners, bestLot, worstLot } = tour.auction;
  const auctionRounds = [...new Set(lots.map((l) => l.round))].sort((a, b) => a - b);
  const [round, setRound] = useState(auctionRounds.at(-1) ?? 1);
  const money = (n: number) => fmtMoney(n, tour.currency);
  const signed = (n: number) => `${n > 0 ? "+" : ""}${money(n)}`;
  const tone = (n: number | null) => (n === null || n === 0 ? "text-muted-foreground" : n > 0 ? "text-up" : "text-down");
  const top = owners[0];
  const shown = lots.filter((l) => l.round === round);

  return (
    <div className="space-y-4">
      <PageTitle kicker="The market" title="Auction">
        Bid on a golfer the evening before a round. Joint bids split the price and the winnings evenly.
      </PageTitle>
      {lots.length === 0 ? <Empty>The market opens at the first auction evening.</Empty> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile tone="navy" label="Most profitable owner" value={top && top.profit > 0 ? signed(top.profit) : "–"} sub={top && top.profit > 0 ? top.name : "No results yet"} />
        <StatTile tone="gold" label="Best purchase" value={bestLot?.profit != null ? signed(bestLot.profit) : "–"} sub={bestLot ? `${bestLot.player} for ${money(bestLot.price)} · R${bestLot.round}` : ""} />
        <StatTile label="Worst purchase" value={worstLot?.profit != null ? signed(worstLot.profit) : "–"} sub={worstLot ? `${worstLot.player} for ${money(worstLot.price)} · R${worstLot.round}` : ""} />
      </div>

      <Panel title="Owners' leaderboard" flush>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-navy text-left text-navy-foreground">
              <tr>
                {["#", "Owner", "Spent", "Won", "Profit / loss"].map((h, i) => (
                  <th key={h} scope="col" className={cn("px-3 py-2 font-display text-xs font-semibold uppercase tracking-widest", i > 1 && "text-right")}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {owners.map((o, i) => (
                <tr key={o.name}>
                  <td className="tabular px-3 py-2 font-display text-lg font-bold">{i + 1}</td>
                  <td className="max-w-0 px-3"><PlayerLink name={o.name} /></td>
                  <td className="tabular px-3 text-right text-muted-foreground">{money(o.spent)}</td>
                  <td className="tabular px-3 text-right text-muted-foreground">{money(o.won)}</td>
                  <td className={cn("tabular px-3 text-right font-display text-lg font-bold", tone(o.profit))}>
                    <span className="inline-flex items-center gap-1">
                      {o.profit > 0 ? <TrendingUp className="size-4" /> : o.profit < 0 ? <TrendingDown className="size-4" /> : null}
                      {signed(o.profit)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {auctionRounds.length ? (
        <>
          <Segmented label="Round" value={round} onChange={setRound} options={auctionRounds.map((r) => ({ value: r, label: `Round ${r}` }))} />
          <Panel title={`Round ${round} results`}>
            <ul className="divide-y">
              {shown.map((l) => (
                <li key={`${l.round}-${l.player}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <div className="min-w-0">
                    <PlayerLink name={l.player} />
                    <p className="truncate text-xs text-muted-foreground">
                      Bought for {money(l.price)} by {l.bidders.join(", ") || "unknown"}
                      {l.bidders.length > 1 ? ` (${money(l.price / l.bidders.length)} each)` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn("tabular font-display text-xl font-bold", tone(l.profit))}>{l.profit === null ? "Pending" : signed(l.profit)}</p>
                    {l.payout ? <p className="text-xs text-muted-foreground">Paid out {money(l.payout)}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ) : null}
    </div>
  );
}
