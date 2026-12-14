import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Match } from "@/lib/tour-compute";

/** One team match: Highgate side, Lodge side and the result. */
export function MatchCard({ match }: { match: Match }) {
  const side = (team: "Highgate" | "Lodge", names: string[]) => {
    const won = match.winner === team;
    return (
      <div className={cn("flex min-w-0 items-center gap-2 px-3 py-2", team === "Highgate" ? "border-l-4 border-highgate" : "border-l-4 border-lodge", won && (team === "Highgate" ? "bg-highgate/20" : "bg-lodge/10"))}>
        <p className={cn("min-w-0 flex-1 truncate text-sm", won && "font-semibold")}>{names.join(" & ") || "TBC"}</p>
        {won ? (
          <span className="flex shrink-0 items-center gap-1 font-display text-sm font-bold uppercase">
            <Check className="size-4" />+{match.value}
          </span>
        ) : match.winner === "Halved" ? (
          <span className="shrink-0 font-display text-sm font-bold">+{match.value / 2 === 0.5 ? "½" : match.value / 2}</span>
        ) : null}
      </div>
    );
  };
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between bg-secondary/60 px-3 py-1 text-xs text-muted-foreground">
        <span className="font-display font-semibold uppercase tracking-widest">Match {match.match}</span>
        <span>{match.winner === "" ? "To play" : match.winner === "Halved" ? `Drawn${match.margin ? ` · ${match.margin}` : ""}` : match.margin || "Final"}</span>
      </div>
      <div className="divide-y">
        {side("Highgate", match.highgate)}
        {side("Lodge", match.lodge)}
      </div>
    </div>
  );
}
