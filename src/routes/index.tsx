import { createFileRoute, Link } from "@tanstack/react-router";
import { Bus, Megaphone, Trophy } from "lucide-react";
import hero from "@/assets/hero.jpg.asset.json";
import { CupScore, Empty, Panel, PlayerAvatar, PlayerLink, TeamTag } from "@/components/tour/bits";
import { cyprusClock, useNow, useTour, zonedTime } from "@/components/tour/tour-context";
import { Weather } from "@/components/tour/weather";
import { pageHead } from "@/lib/head";
import { NAV } from "@/lib/nav";
import { fmtDate } from "@/lib/tour-compute";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => pageHead("Home", "Countdown, team score, leader, tee times, transport, weather and news for the Cyprus 2027 golf trip."),
  component: Index,
});

function Countdown() {
  const tour = useTour();
  const now = useNow(1000);
  const [date = "", time = ""] = tour.departure.split(/[ T]/);
  const departure = zonedTime(date, time, "Europe/London");
  if (!now || !departure) {
    return <p className="font-display text-2xl font-semibold uppercase">Departs {fmtDate(date, "long")}</p>;
  }
  const diff = departure.getTime() - now.getTime();
  if (diff <= 0) {
    const today = cyprusClock(now).date;
    if (tour.returnDate && today > tour.returnDate) return <p className="font-display text-3xl font-bold uppercase">Tour complete</p>;
    const day = Math.floor((now.getTime() - departure.getTime()) / 86_400_000) + 1;
    return <p className="font-display text-3xl font-bold uppercase">Day {day} of the tour</p>;
  }
  const units = [
    { label: "Days", value: Math.floor(diff / 86_400_000) },
    { label: "Hrs", value: Math.floor(diff / 3_600_000) % 24 },
    { label: "Min", value: Math.floor(diff / 60_000) % 60 },
    { label: "Sec", value: Math.floor(diff / 1000) % 60 },
  ];
  return (
    <div>
      <p className="mb-1.5 font-display text-sm font-semibold uppercase tracking-widest text-navy-foreground/80">Countdown to departure</p>
      <div className="flex gap-2" role="timer" aria-label="Countdown to departure">
        {units.map((u) => (
          <div key={u.label} className="min-w-14 rounded-lg bg-navy/70 px-2 py-1.5 text-center backdrop-blur-sm">
            <p className="tabular font-display text-3xl font-bold leading-none">{String(u.value).padStart(2, "0")}</p>
            <p className="font-display text-[11px] font-semibold uppercase tracking-widest text-navy-foreground/70">{u.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function NextTransport() {
  const { transport } = useTour();
  const now = useNow();
  if (!now) return <p className="text-sm text-muted-foreground">Checking the schedule…</p>;
  const clock = cyprusClock(now);
  const next = transport.find((t) => `${t.date} ${t.time}` >= `${clock.date} ${clock.time}`);
  if (!next) return <Empty>No more departures scheduled.</Empty>;
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-lg bg-navy px-3 py-2 text-center text-navy-foreground">
        <p className="tabular font-display text-2xl font-bold leading-none">{next.time || "TBC"}</p>
        <p className="mt-0.5 text-[11px] uppercase tracking-wide text-navy-foreground/70">{fmtDate(next.date)}</p>
      </div>
      <div className="min-w-0">
        <p className="font-semibold">{next.title}</p>
        <p className="text-sm text-muted-foreground">{next.pickup}</p>
        {next.details ? <p className="text-sm text-muted-foreground">{next.details}</p> : null}
      </div>
    </div>
  );
}

function Index() {
  const tour = useTour();
  const now = useNow();
  const today = now ? cyprusClock(now).date : "";
  const leader = tour.leaderboard.find((r) => r.pos === 1);
  const todayCourse = tour.courses.find((c) => c.date === today);
  const nextCourse =
    todayCourse ??
    tour.courses.find((c) => !tour.playedRounds.includes(c.round) && tour.pairings.some((p) => p.round === c.round)) ??
    tour.courses.find((c) => !tour.playedRounds.includes(c.round));
  const groups = nextCourse ? tour.pairings.filter((p) => p.round === nextCourse.round) : [];
  const photos = tour.photos.slice(-6).reverse();

  return (
    <div className="space-y-4">
      <section className="relative -mx-4 -mt-5 overflow-hidden text-navy-foreground sm:mx-0 sm:mt-0 sm:rounded-2xl">
        <img src={hero.url} alt="A golf green above the sea in Cyprus at sunset" width={1792} height={1008} fetchPriority="high" className="h-72 w-full object-cover sm:h-96" />
        <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/55 to-navy/10" />
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
          <p className="font-display text-sm font-semibold uppercase tracking-widest text-highgate">{tour.tagline}</p>
          <h1 className="mb-3 font-display text-5xl font-bold uppercase leading-none sm:text-7xl">{tour.tourName}</h1>
          <Countdown />
        </div>
      </section>

      <Link to="/ryder-cup" className="block" aria-label="Team score, open the Ryder Cup page">
        <CupScore compact />
      </Link>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Individual leader" action={<Link to="/leaderboard" className="font-medium text-fairway">Full leaderboard</Link>}>
          {leader ? (
            <div className="flex items-center gap-3">
              <PlayerAvatar name={leader.player.name} size="lg" />
              <div className="min-w-0 flex-1">
                <PlayerLink name={leader.player.name} avatar={false} className="font-display text-2xl font-bold uppercase" />
                <div className="mt-1 flex items-center gap-2">
                  <TeamTag team={leader.player.team} />
                  <span className="text-sm text-muted-foreground">after {leader.played} round{leader.played === 1 ? "" : "s"}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="tabular font-display text-5xl font-bold leading-none text-fairway">{leader.points}</p>
                <p className="font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">points</p>
              </div>
            </div>
          ) : (
            <Empty>No scores yet. The leaderboard starts with Round 1.</Empty>
          )}
        </Panel>

        <Panel
          title={todayCourse ? "Today's tee times" : nextCourse ? `Next up · Round ${nextCourse.round}` : "Tee times"}
          action={<Link to="/pairings" className="font-medium text-fairway">All pairings</Link>}
        >
          {nextCourse ? (
            <p className="mb-2 text-sm text-muted-foreground">
              {nextCourse.course} · {fmtDate(nextCourse.date)} · first tee {nextCourse.firstTee || "TBC"}
            </p>
          ) : null}
          {groups.length ? (
            <ul className="divide-y">
              {groups.slice(0, 5).map((g) => (
                <li key={`${g.round}-${g.group}-${g.teeTime}`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-1.5">
                  <span className="tabular font-display text-lg font-bold">{g.teeTime}</span>
                  <span className="truncate text-sm leading-7">{g.players.join(" · ")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Pairings are confirmed the evening before each round.</Empty>
          )}
        </Panel>

        <Panel title="Next departure" action={<Bus className="size-4 text-muted-foreground" />}>
          <NextTransport />
        </Panel>

        <Panel title="Weather">
          <Weather />
        </Panel>
      </div>

      <Panel title="Latest photos" action={<Link to="/media" className="font-medium text-fairway">Gallery</Link>}>
        {photos.length ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {photos.map((p) => (
              <Link key={p.url} to="/media" className="aspect-square overflow-hidden rounded-lg bg-muted">
                <img src={p.url} alt={p.caption || "Trip photo"} loading="lazy" className="size-full object-cover" />
              </Link>
            ))}
          </div>
        ) : (
          <Empty>No photos yet. They'll appear here as soon as the first one is added.</Empty>
        )}
      </Panel>

      <Panel title="Announcements" action={<Megaphone className="size-4 text-muted-foreground" />}>
        {tour.announcements.length ? (
          <ul className="space-y-3">
            {tour.announcements.slice(0, 4).map((a) => (
              <li key={`${a.date}-${a.title}`} className="border-l-4 border-fairway pl-3">
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm text-muted-foreground">{a.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{fmtDate(a.date)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>No announcements.</Empty>
        )}
      </Panel>

      <nav aria-label="All sections" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {NAV.filter((n) => n.to !== "/").map((item) => (
          <Link key={item.to} to={item.to} className="flex flex-col items-center gap-1.5 rounded-xl border bg-card px-2 py-3 text-center text-xs font-medium shadow-panel hover:bg-accent">
            <item.icon className="size-5 text-fairway" />
            {item.label}
          </Link>
        ))}
      </nav>

      <p className="flex items-center justify-center gap-1.5 pt-2 text-xs text-muted-foreground">
        <Trophy className="size-3.5" /> Scores update automatically every minute
      </p>
    </div>
  );
}
