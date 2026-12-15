import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Empty, Panel, PlayerLink, StatTile } from "@/components/tour/bits";
import { MatchCard } from "@/components/tour/match-card";
import { useTour } from "@/components/tour/tour-context";
import { courseImage } from "@/lib/course-images";
import { pageHead } from "@/lib/head";
import { fmtCm, fmtDate } from "@/lib/tour-compute";

export const Route = createFileRoute("/courses/$round")({
  head: ({ params }) => pageHead(`Round ${params.round} course`, `Course details, format, tee time and daily results for Round ${params.round}.`),
  component: CoursePage,
});

function CoursePage() {
  const { round } = Route.useParams();
  const tour = useTour();
  const course = tour.courses.find((c) => String(c.round) === round);
  if (!course) {
    return (
      <div className="space-y-3">
        <Empty>There is no Round {round}.</Empty>
        <Link to="/courses" className="text-sm font-medium text-fairway">← All courses</Link>
      </div>
    );
  }
  const top = tour.leaderboard
    .map((r) => ({ name: r.player.name, score: r.rounds[course.round] }))
    .filter((r) => r.score !== undefined)
    .sort((a, b) => (a.score?.pos ?? 99) - (b.score?.pos ?? 99))
    .slice(0, 5);
  const matches = tour.matches.filter((m) => m.round === course.round);
  const pin = tour.pinWinners.find((p) => p.round === course.round);
  const drive = tour.driveWinners.find((d) => d.round === course.round);
  return (
    <div className="space-y-4">
      <Link to="/courses" className="inline-block text-sm font-medium text-fairway">← All courses</Link>
      <section className="relative overflow-hidden rounded-2xl text-navy-foreground shadow-panel">
        <img src={courseImage(course.round, course.imageUrl)} alt="" width={1792} height={1008} fetchPriority="high" className="h-56 w-full object-cover sm:h-80" />
        <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="font-display text-sm font-semibold uppercase tracking-widest text-highgate">
            Round {course.round} · {fmtDate(course.date, "long")}
          </p>
          <h1 className="font-display text-5xl font-bold uppercase leading-none">{course.course}</h1>
          <p className="text-sm text-navy-foreground/80">{course.location}</p>
        </div>
      </section>
      {!course.imageUrl ? <p className="text-xs text-muted-foreground">Illustrative picture, not a photo of the course.</p> : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="First tee" value={course.firstTee || "TBC"} />
        <StatTile label="Par" value={course.par ?? "TBC"} />
        <StatTile label="Yardage" value={course.yardage?.toLocaleString("en-GB") ?? "TBC"} />
        <StatTile label="Tees" value={course.tees || "TBC"} />
      </div>

      <Panel title="Format">
        <p className="font-semibold">{course.teamFormat}</p>
        {course.notes ? <p className="mt-1 text-sm text-muted-foreground">{course.notes}</p> : null}
        {course.mapUrl ? (
          <a href={course.mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-fairway">
            Course map and directions <ExternalLink className="size-3.5" />
          </a>
        ) : null}
      </Panel>

      <Panel title="Daily results" action={<Link to="/leaderboard" search={{ view: String(course.round) }} className="font-medium text-fairway">Full table</Link>}>
        {top.length === 0 ? (
          <Empty>No scores yet for this round.</Empty>
        ) : (
          <ol className="divide-y">
            {top.map((r) => (
              <li key={r.name} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 py-2">
                <span className="tabular font-display text-xl font-bold">{r.score?.pos}</span>
                <PlayerLink name={r.name} />
                <span className="tabular font-display text-xl font-bold text-fairway">{r.score?.points}</span>
              </li>
            ))}
          </ol>
        )}
        {pin || drive ? (
          <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
            {pin ? `Nearest the pin (hole ${pin.hole}): ${pin.player}, ${fmtCm(pin.cm)}. ` : ""}
            {drive ? `Longest drive (hole ${drive.hole}): ${drive.player}, ${drive.yards} yards.` : ""}
          </p>
        ) : null}
      </Panel>

      {matches.length ? (
        <Panel title="Team matches">
          <div className="grid gap-2 sm:grid-cols-2">
            {matches.map((m) => (
              <MatchCard key={m.match} match={m} />
            ))}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
