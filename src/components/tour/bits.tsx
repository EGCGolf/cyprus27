import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { initials, type Team } from "@/lib/tour-compute";
import { useTour } from "./tour-context";

export const teamBg = (team: Team) =>
  team === "Highgate" ? "bg-highgate text-highgate-foreground" : "bg-lodge text-lodge-foreground";
export const teamText = (team: Team) => (team === "Highgate" ? "text-fairway" : "text-lodge");

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" className="fill-navy-foreground/10" />
      <path d="M12 50c8-6 30-6 40 0" className="stroke-fairway" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M28 46V12" className="stroke-navy-foreground" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 13l20 8-20 8z" className="fill-highgate" />
    </svg>
  );
}

export function PageTitle({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-4">
      {kicker ? (
        <p className="font-display text-sm font-semibold uppercase tracking-widest text-fairway">{kicker}</p>
      ) : null}
      <h1 className="font-display text-4xl font-bold uppercase leading-none text-foreground sm:text-5xl">{title}</h1>
      {children ? <p className="mt-2 text-sm text-muted-foreground">{children}</p> : null}
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
  flush,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn("overflow-hidden rounded-xl border bg-card shadow-panel", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b bg-secondary/60 px-4 py-2.5">
          <h2 className="font-display text-lg font-semibold uppercase tracking-wide">{title}</h2>
          {action ? <div className="shrink-0 text-sm">{action}</div> : null}
        </div>
      ) : null}
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

export function TeamTag({ team, className }: { team: Team; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 font-display text-xs font-semibold uppercase tracking-wide", teamBg(team), className)}>
      {team}
    </span>
  );
}

export function PlayerAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const player = useTour().find(name);
  const dims = size === "lg" ? "size-20 text-2xl" : size === "sm" ? "size-7 text-[11px]" : "size-9 text-sm";
  const ring = player ? (player.team === "Highgate" ? "ring-highgate" : "ring-lodge-silver") : "ring-border";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold ring-2",
        dims,
        ring,
        player ? teamBg(player.team) : "bg-muted text-muted-foreground",
      )}
    >
      {player?.photoUrl ? (
        <img src={player.photoUrl} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/** A player's name linking to their dashboard, with avatar. */
export function PlayerLink({ name, avatar = true, className }: { name: string; avatar?: boolean; className?: string }) {
  const known = useTour().find(name);
  const body = (
    <>
      {avatar ? <PlayerAvatar name={name} size="sm" /> : null}
      <span className="truncate">{name}</span>
    </>
  );
  if (!known) return <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>{body}</span>;
  return (
    <Link to="/players/$name" params={{ name: known.name }} className={cn("inline-flex min-w-0 items-center gap-2 font-medium hover:underline", className)}>
      {body}
    </Link>
  );
}

export function Move({ n }: { n: number | null }) {
  if (n === null || n === 0) return <Minus className="size-3.5 text-muted-foreground" aria-label="No change" />;
  return n > 0 ? (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-up" aria-label={`Up ${n}`}>
      <ArrowUp className="size-3.5" />
      {n}
    </span>
  ) : (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-down" aria-label={`Down ${-n}`}>
      <ArrowDown className="size-3.5" />
      {-n}
    </span>
  );
}

export function StatTile({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "navy" | "gold" | "plain" }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3 shadow-panel",
        tone === "navy" ? "border-transparent bg-broadcast text-navy-foreground" : tone === "gold" ? "border-transparent bg-gold text-gold-foreground" : "bg-card",
      )}
    >
      <p className={cn("font-display text-xs font-semibold uppercase tracking-widest", tone === "navy" ? "text-navy-foreground/70" : tone === "gold" ? "text-gold-foreground/80" : "text-muted-foreground")}>{label}</p>
      <p className="tabular mt-1 font-display text-3xl font-bold leading-none">{value}</p>
      {sub ? <p className={cn("mt-1 truncate text-xs", tone === "navy" ? "text-navy-foreground/80" : tone === "gold" ? "text-gold-foreground/80" : "text-muted-foreground")}>{sub}</p> : null}
    </div>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 overflow-x-auto rounded-lg bg-secondary p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "shrink-0 grow rounded-md px-3 py-1.5 font-display text-sm font-semibold uppercase tracking-wide transition-colors",
            o.value === value ? "bg-navy text-navy-foreground shadow" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The team score banner used on the home page and the Ryder Cup page. */
export function CupScore({ compact }: { compact?: boolean }) {
  const { cup, finalRound } = useTour();
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n)}½`);
  const total = Math.max(cup.total, 1);
  return (
    <div className="overflow-hidden rounded-xl bg-broadcast text-navy-foreground shadow-panel">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-4">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold uppercase tracking-wide text-highgate">Highgate</p>
        </div>
        <p className="font-display text-xs font-semibold uppercase tracking-widest text-navy-foreground/60">Team score</p>
        <div className="min-w-0 text-right">
          <p className="truncate font-display text-lg font-semibold uppercase tracking-wide text-lodge-silver">Lodge</p>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 px-4 pb-3">
        <p className={cn("tabular font-display font-bold leading-none text-highgate", compact ? "text-6xl" : "text-7xl")} data-testid="cup-highgate">{fmt(cup.highgate)}</p>
        <p className="pb-2 font-display text-2xl text-navy-foreground/40">–</p>
        <p className={cn("tabular text-right font-display font-bold leading-none text-lodge-silver", compact ? "text-6xl" : "text-7xl")} data-testid="cup-lodge">{fmt(cup.lodge)}</p>
      </div>
      <div className="relative mx-4 h-2.5 overflow-hidden rounded-full bg-navy-foreground/15">
        <div className="absolute inset-y-0 left-0 bg-highgate transition-all duration-700" style={{ width: `${(cup.highgate / total) * 100}%` }} />
        <div className="absolute inset-y-0 right-0 bg-lodge-silver transition-all duration-700" style={{ width: `${(cup.lodge / total) * 100}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-gold" />
      </div>
      <p className="px-4 pb-3 pt-2 text-center text-xs text-navy-foreground/70">
        {fmt(cup.toWin)} to win · {fmt(cup.remaining)} points still to play · Round {finalRound} counts double
      </p>
    </div>
  );
}
