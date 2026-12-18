import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { useHydrated, useMe, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/checklist")({
  head: () => pageHead("Trip checklist", "Everything to sort and pack before the trip: documents, golf kit, money and clothes."),
  component: Checklist,
});

const storageKey = (me: string | null) => `cyprus-golf-tour.checklist.${me ?? "this-phone"}`;

function Checklist() {
  const { checklist } = useTour();
  const me = useMe();
  const hydrated = useHydrated();
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey(me)) ?? "[]");
      setDone(Array.isArray(saved) ? saved.filter((v): v is string => typeof v === "string") : []);
    } catch {
      setDone([]);
    }
  }, [me]);
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((d) => d !== item) : [...done, item];
    setDone(next);
    try {
      window.localStorage.setItem(storageKey(me), JSON.stringify(next));
    } catch {
      // Storage can be blocked inside an embedded page; ticks then last for this visit.
    }
  };
  const categories = [...new Set(checklist.map((c) => c.category))];
  const ticked = checklist.filter((c) => done.includes(c.item)).length;
  const pct = checklist.length ? Math.round((ticked / checklist.length) * 100) : 0;
  return (
    <div className="space-y-4">
      <PageTitle kicker="Before you fly" title="Trip checklist">
        Tick things off as you sort them. Your ticks are saved on this phone{me ? ` for ${me}` : ""}.
      </PageTitle>
      {checklist.length === 0 ? (
        <Empty>The checklist will appear here.</Empty>
      ) : (
        <div className="rounded-xl bg-broadcast p-4 text-navy-foreground shadow-panel">
          <div className="flex items-end justify-between gap-3">
            <p className="font-display text-lg font-semibold uppercase tracking-wide">{hydrated && ticked === checklist.length ? "Ready to fly" : "Your progress"}</p>
            <p className="tabular font-display text-4xl font-bold leading-none" data-testid="checklist-progress">{ticked}/{checklist.length}</p>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-navy-foreground/15" role="progressbar" aria-label="Checklist progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="h-full bg-highgate transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((category) => (
          <Panel key={category} title={category} flush>
            <ul className="divide-y">
              {checklist
                .filter((c) => c.category === category)
                .map((c) => {
                  const checked = done.includes(c.item);
                  return (
                    <li key={c.item}>
                      <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3">
                        <input type="checkbox" checked={checked} onChange={() => toggle(c.item)} className="mt-0.5 size-5 shrink-0 accent-fairway" />
                        <span className="min-w-0">
                          <span className={cn("block font-medium", checked && "text-muted-foreground line-through")}>{c.item}</span>
                          {c.notes ? <span className="block text-sm text-muted-foreground">{c.notes}</span> : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}
