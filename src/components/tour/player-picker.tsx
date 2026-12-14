import { cn } from "@/lib/utils";
import { PlayerAvatar, TeamTag } from "./bits";
import { setMe, useMe, useTour } from "./tour-context";

/** "Who are you?" — a tap list of every player; the phone remembers the choice. */
export function PlayerPicker({ title = "Who are you?" }: { title?: string }) {
  const { players } = useTour();
  const me = useMe();
  return (
    <div className="rounded-xl border bg-card p-4 shadow-panel">
      <h2 className="font-display text-2xl font-bold uppercase">{title}</h2>
      <p className="mb-3 text-sm text-muted-foreground">Tap your name. This phone will remember it.</p>
      {(["Highgate", "Lodge"] as const).map((team) => (
        <div key={team} className="mb-3 last:mb-0">
          <TeamTag team={team} className="mb-2" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {players
              .filter((p) => p.team === team)
              .map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setMe(p.name)}
                  aria-pressed={me === p.name}
                  className={cn(
                    "flex min-w-0 items-center gap-2 rounded-lg border px-2 py-2 text-left text-sm font-medium hover:bg-accent",
                    me === p.name && "border-fairway bg-accent",
                  )}
                >
                  <PlayerAvatar name={p.name} size="sm" />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Small bar showing the chosen player with a way to switch. */
export function MeBar() {
  const me = useMe();
  if (!me) return null;
  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-secondary px-3 py-2 text-sm">
      <span className="flex min-w-0 items-center gap-2">
        <PlayerAvatar name={me} size="sm" />
        <span className="truncate">
          Showing <strong>{me}</strong>
        </span>
      </span>
      <button type="button" onClick={() => setMe(null)} className="shrink-0 font-medium text-fairway underline-offset-4 hover:underline">
        Change player
      </button>
    </div>
  );
}
