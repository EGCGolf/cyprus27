import { createFileRoute, Link } from "@tanstack/react-router";
import { Gavel } from "lucide-react";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/rules")({
  head: () => pageHead("Rules", "Tour rules: scoring, the team match, side competitions, the auction, fines and money."),
  component: Rules,
});

function Rules() {
  const { rules, tourJudge } = useTour();
  const sections = [...new Set(rules.map((r) => r.section))];
  return (
    <div className="space-y-4">
      <PageTitle kicker="How we play" title="Tour rules">
        The rules everyone has signed up to. Day formats and prize money are on the{" "}
        <Link to="/format" className="font-medium text-fairway underline-offset-4 hover:underline">format page</Link>.
      </PageTitle>
      <div className="flex items-center gap-3 rounded-xl bg-broadcast p-4 text-navy-foreground shadow-panel">
        <Gavel className="size-8 shrink-0 text-gold" />
        <div className="min-w-0">
          <p className="font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/70">Tour Judge</p>
          <p className="truncate font-display text-2xl font-bold uppercase">{tourJudge || "To be named"}</p>
          <p className="text-sm text-navy-foreground/80">Settles every dispute. The judge's decision is final.</p>
        </div>
      </div>
      {rules.length === 0 ? <Empty>The rules will appear here.</Empty> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Panel key={section} title={section}>
            <ol className="space-y-2.5">
              {rules
                .filter((r) => r.section === section)
                .map((r, i) => (
                  <li key={r.rule} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-sm">
                    <span className="tabular flex size-6 items-center justify-center rounded-full bg-secondary font-display text-sm font-bold">{i + 1}</span>
                    <span>{r.rule}</span>
                  </li>
                ))}
            </ol>
          </Panel>
        ))}
      </div>
    </div>
  );
}
