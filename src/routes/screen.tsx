import { createFileRoute, Link } from "@tanstack/react-router";
import { Maximize, Pause, Play, SkipForward, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { boardRows } from "@/lib/share-texts";
import { fmtCm, fmtMoney, fmtPoints, type Tour } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/screen")({
  head: () => pageHead("Big screen", "A full-screen scoreboard for a TV or laptop: team score, leaderboard, match results and competitions."),
  component: Screen,
});

const SECONDS = 12;
const pts = (n: number) => fmtPoints(n) || "0";

function Board({ tour, round }: { tour: Tour; round: number | null }) {
  const rows = boardRows(tour, round, 20);
  if (rows.length === 0) return <p className="text-[2.4vw] text-navy-foreground/70">No scores yet.</p>;
  const half = Math.ceil(rows.length / 2);
  return (
    <div className="grid h-full grid-cols-2 gap-x-[3vw]">
      {[rows.slice(0, half), rows.slice(half)].map((column, c) => (
        <ol key={c} className="flex flex-col justify-start gap-[0.6vh]">
          {column.map((r) => (
            <li key={r.name} className="grid grid-cols-[4vw_minmax(0,1fr)_auto] items-center gap-[1vw] rounded-[0.6vw] bg-navy-foreground/8 px-[1vw] py-[0.7vh]">
              <span className="tabular font-display text-[2.4vw] font-bold leading-none">{r.label}</span>
              <span className={cn("truncate border-l-[0.5vw] pl-[1vw] font-display text-[2.4vw] font-semibold uppercase leading-tight", r.team === "Highgate" ? "border-highgate" : "border-lodge-silver")}>{r.name}</span>
              <span className="tabular font-display text-[2.8vw] font-bold leading-none text-highgate">{r.points}</span>
            </li>
          ))}
        </ol>
      ))}
    </div>
  );
}

function slidesFor(tour: Tour): { title: string; body: ReactNode }[] {
  const latest = tour.latestRound;
  const matchRound = [...tour.rounds].reverse().find((r) => tour.matches.some((m) => m.round === r && m.winner !== "")) ?? tour.rounds.find((r) => tour.matches.some((m) => m.round === r));
  const matches = matchRound === undefined ? [] : tour.matches.filter((m) => m.round === matchRound);
  const fine = tour.fineTotals[0];
  const facts = [
    tour.longestDrive ? { label: "Longest drive", value: `${tour.longestDrive.yards} yds`, sub: tour.longestDrive.player } : null,
    tour.closestPin ? { label: "Nearest the pin", value: fmtCm(tour.closestPin.cm), sub: tour.closestPin.player } : null,
    tour.summary.bestRound ? { label: "Best round", value: `${tour.summary.bestRound.value} pts`, sub: `${tour.summary.bestRound.name} · R${tour.summary.bestRound.round}` } : null,
    fine ? { label: "Biggest fine magnet", value: fmtMoney(fine.total, tour.currency), sub: fine.player } : null,
  ].filter((f): f is NonNullable<typeof f> => f !== null);
  return [
    {
      title: "Team score",
      body: (
        <div className="flex h-full flex-col justify-center">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-[2vw]">
            <div>
              <p className="font-display text-[4vw] font-semibold uppercase text-highgate">Highgate</p>
              <p className="tabular font-display text-[20vw] font-bold leading-[0.85] text-highgate" data-testid="screen-highgate">{pts(tour.cup.highgate)}</p>
            </div>
            <p className="font-display text-[6vw] text-navy-foreground/40">–</p>
            <div className="text-right">
              <p className="font-display text-[4vw] font-semibold uppercase text-lodge-silver">Lodge</p>
              <p className="tabular font-display text-[20vw] font-bold leading-[0.85] text-lodge-silver">{pts(tour.cup.lodge)}</p>
            </div>
          </div>
          <p className="mt-[4vh] text-center font-display text-[2.4vw] uppercase tracking-widest text-navy-foreground/70">
            {tour.cup.remaining > 0 ? `${pts(tour.cup.toWin)} to win · ${pts(tour.cup.remaining)} points still to play` : "Final score"}
          </p>
        </div>
      ),
    },
    { title: "Leaderboard", body: <Board tour={tour} round={null} /> },
    ...(latest !== null ? [{ title: `Round ${latest} scores`, body: <Board tour={tour} round={latest} /> }] : []),
    ...(matches.length && matchRound !== undefined
      ? [
          {
            title: `Round ${matchRound} matches`,
            body: (
              <ul className="grid h-full grid-cols-2 content-start gap-[1.2vw]">
                {matches.map((m) => (
                  <li key={m.match} className="rounded-[0.8vw] bg-navy-foreground/8 p-[1vw] font-display text-[2vw] uppercase leading-tight">
                    {(["Highgate", "Lodge"] as const).map((team) => (
                      <p key={team} className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-[1vw] border-l-[0.5vw] pl-[1vw]", team === "Highgate" ? "border-highgate" : "border-lodge-silver", m.winner === team ? "font-bold" : m.winner !== "" && m.winner !== "Halved" ? "text-navy-foreground/50" : "")}>
                        <span className="truncate">{(team === "Highgate" ? m.highgate : m.lodge).join(" & ") || "TBC"}</span>
                        <span className="text-gold">{m.winner === team ? `+${m.value}` : m.winner === "Halved" ? `+${pts(m.value / 2)}` : ""}</span>
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
    ...(facts.length
      ? [
          {
            title: "Competitions",
            body: (
              <ul className="grid h-full grid-cols-2 content-center gap-[2vw]">
                {facts.map((f) => (
                  <li key={f.label} className="rounded-[1vw] bg-navy-foreground/8 p-[2vw]">
                    <p className="font-display text-[1.8vw] font-semibold uppercase tracking-widest text-navy-foreground/70">{f.label}</p>
                    <p className="tabular font-display text-[6vw] font-bold leading-none text-gold">{f.value}</p>
                    <p className="truncate font-display text-[2.4vw] uppercase">{f.sub}</p>
                  </li>
                ))}
              </ul>
            ),
          },
        ]
      : []),
  ];
}

function Screen() {
  const tour = useTour();
  const slides = slidesFor(tour);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Decided in the browser: screens set to reduce motion stay on one view until asked.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setIndex((i) => i + 1), SECONDS * 1000);
    return () => window.clearInterval(id);
  }, [playing]);
  const current = slides[index % slides.length];
  const button = "inline-flex h-10 items-center gap-1.5 rounded-md bg-navy-foreground/10 px-3 text-sm font-medium hover:bg-navy-foreground/20";
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-broadcast text-navy-foreground">
      <header className="flex items-center gap-3 px-[2vw] py-[1.5vh]">
        <Logo className="size-10 shrink-0" />
        <p className="min-w-0 truncate font-display text-2xl font-bold uppercase tracking-wide">{tour.tourName}</p>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <button type="button" className={button} onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" className={button} onClick={() => setIndex((i) => i + 1)}>
            <SkipForward className="size-4" /> Next
          </button>
          <button type="button" className={cn(button, "hidden sm:inline-flex")} onClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)}>
            <Maximize className="size-4" /> Full screen
          </button>
          <Link to="/" className={button} aria-label="Close the big screen">
            <X className="size-4" />
          </Link>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col px-[3vw] pb-[2vh]">
        <h1 className="mb-[1.5vh] font-display text-[4vw] font-bold uppercase leading-none">{current?.title}</h1>
        <div key={index} className="rise-in min-h-0 flex-1">{current?.body}</div>
      </main>
      <footer className="flex justify-center gap-2 pb-[1.5vh]" aria-label="Views">
        {slides.map((s, i) => (
          <button key={s.title} type="button" aria-label={`Show ${s.title}`} aria-current={i === index % slides.length} onClick={() => { setIndex(i); setPlaying(false); }} className={cn("h-2 w-10 rounded-full", i === index % slides.length ? "bg-highgate" : "bg-navy-foreground/25")} />
        ))}
      </footer>
    </div>
  );
}
