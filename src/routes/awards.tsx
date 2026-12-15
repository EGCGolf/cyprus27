import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { Empty, PageTitle, PlayerLink } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/awards")({
  head: () => pageHead("Awards", "The tour trophy cabinet: Player of the Trip, Best Round, Long Drive King and more."),
  component: Awards,
});

function Awards() {
  const { awards } = useTour();
  return (
    <div className="space-y-4">
      <PageTitle kicker="Trophy cabinet" title="Tour awards">Presented on awards night.</PageTitle>
      {awards.length === 0 ? <Empty>No awards set up yet.</Empty> : null}
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-broadcast p-3 sm:grid-cols-3">
        {awards.map((a) => (
          <article key={a.award} className={cn("rise-in rounded-xl border border-navy-foreground/15 bg-navy-foreground/5 p-3 text-center text-navy-foreground", !a.winner && "opacity-70")}>
            <Trophy className={cn("mx-auto size-10", a.winner ? "text-gold" : "text-navy-foreground/40")} />
            <h2 className="mt-2 font-display text-lg font-bold uppercase leading-tight">{a.award}</h2>
            <div className="mt-1 text-sm">
              {a.winner ? <PlayerLink name={a.winner} avatar={false} className="justify-center text-gold" /> : <span className="text-navy-foreground/60">To be awarded</span>}
            </div>
            {a.reason ? <p className="mt-1 text-xs text-navy-foreground/70">{a.reason}</p> : null}
          </article>
        ))}
      </div>
    </div>
  );
}
