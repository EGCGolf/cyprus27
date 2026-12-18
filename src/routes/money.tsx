import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { Empty, PageTitle, Panel, PlayerAvatar, Segmented, StatTile } from "@/components/tour/bits";
import { useMe, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { fmtMoney, type MoneyKind } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";
import { useState } from "react";

export const Route = createFileRoute("/money")({
  head: () => pageHead("Money", "Who has paid, who owes what and who is owed winnings: fees, fines, auction stakes and prize money."),
  component: Money,
});

const SIGN: Record<MoneyKind, 1 | -1> = { due: -1, paid: 1, won: 1, paidOut: -1 };
const LABEL: Record<MoneyKind, string> = { due: "Owed", paid: "Paid in", won: "Won", paidOut: "Paid out" };

function Money() {
  const tour = useTour();
  const me = useMe();
  const { money, currency } = tour;
  const [show, setShow] = useState<"all" | "owes" | "owed">("all");
  const f = (n: number) => fmtMoney(n, currency);
  const rows = money.players
    .filter((m) => (show === "owes" ? m.balance < 0 : show === "owed" ? m.balance > 0 : true))
    .sort((a, b) => a.balance - b.balance || a.player.name.localeCompare(b.player.name));
  const mine = me ? money.of(me) : null;
  return (
    <div className="space-y-4">
      <PageTitle kicker="The kitty" title="Money">
        Fees, fines and auction stakes on one side; payments and winnings on the other. The organiser holds the kitty and settles up at the end.
      </PageTitle>
      {mine ? (
        <div className="rounded-xl bg-broadcast p-4 text-navy-foreground shadow-panel">
          <p className="font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/70">{mine.player.name}</p>
          <p className="tabular font-display text-5xl font-bold leading-none">{f(Math.abs(mine.balance))}</p>
          <p className="mt-1 text-sm text-navy-foreground/80">{mine.balance < 0 ? "still to pay" : mine.balance > 0 ? "coming back to you" : "All square"}</p>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="In the kitty" value={f(money.held)} sub="Paid in, less paid out" tone="navy" />
        <StatTile label="Still to collect" value={f(money.toCollect)} sub="From players who owe" />
        <StatTile label="Still to pay out" value={f(money.toPayOut)} sub="To players in credit" />
        <StatTile label="Winnings so far" value={f(money.won)} sub="Prizes and auction" tone="gold" />
      </div>
      <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "Everyone" }, { value: "owes", label: "Owes" }, { value: "owed", label: "Is owed" }]} />
      {rows.length === 0 ? <Empty>{show === "owes" ? "Nobody owes anything." : show === "owed" ? "Nobody is owed anything." : "No players yet."}</Empty> : null}
      {rows.length ? (
        <Panel flush>
          <ul className="divide-y" data-testid="money-list">
            {rows.map((m) => (
              <li key={m.player.name} className={cn(me === m.player.name && "bg-accent")}>
                <details className="group">
                  <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                    <PlayerAvatar name={m.player.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{m.player.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">Owed {f(m.due)} · paid {f(m.paid)}{m.won ? ` · won ${f(m.won)}` : ""}</span>
                    </span>
                    <span className="text-right">
                      <span className={cn("tabular block font-display text-xl font-bold leading-none", m.balance < 0 ? "text-down" : m.balance > 0 ? "text-up" : "text-muted-foreground")}>{f(Math.abs(m.balance))}</span>
                      <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">{m.balance < 0 ? "owes" : m.balance > 0 ? "is owed" : "square"}</span>
                    </span>
                    <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  {m.lines.length ? (
                    <ul className="space-y-1 border-t bg-secondary/40 px-4 py-2 text-sm">
                      {m.lines.map((l, i) => (
                        <li key={`${l.item}-${i}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                          <span className="min-w-0 truncate"><span className="text-muted-foreground">{LABEL[l.kind]} · </span>{l.item}</span>
                          <span className={cn("tabular font-medium", SIGN[l.kind] < 0 ? "text-down" : "text-up")}>{SIGN[l.kind] < 0 ? "−" : "+"}{f(l.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="border-t bg-secondary/40 px-4 py-2 text-sm text-muted-foreground">Nothing recorded yet.</p>
                  )}
                </details>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      <p className="text-xs text-muted-foreground">Daily prizes are added once every card for the round is in; the overall and team prizes once the tour is finished. Players level on a position share the prize money.</p>
    </div>
  );
}
