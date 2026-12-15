import { createFileRoute, Link } from "@tanstack/react-router";
import { PageTitle } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { courseImage } from "@/lib/course-images";
import { pageHead } from "@/lib/head";
import { fmtDate } from "@/lib/tour-compute";

export const Route = createFileRoute("/courses/")({
  head: () => pageHead("Courses", "The four courses of the Cyprus Golf Tour: Aphrodite Hills, Secret Valley, Minthis Hills and Elea."),
  component: Courses,
});

function Courses() {
  const { courses } = useTour();
  return (
    <div className="space-y-4">
      <PageTitle kicker="Four rounds" title="Courses" />
      <div className="grid gap-4 sm:grid-cols-2">
        {courses.map((c, i) => (
          <Link key={c.round} to="/courses/$round" params={{ round: String(c.round) }} className="group relative overflow-hidden rounded-2xl text-navy-foreground shadow-panel">
            <img src={courseImage(c.round, c.imageUrl)} alt="" width={1792} height={1008} loading={i === 0 ? "eager" : "lazy"} className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <p className="font-display text-sm font-semibold uppercase tracking-widest text-highgate">
                Round {c.round} · {fmtDate(c.date)}
              </p>
              <h2 className="font-display text-3xl font-bold uppercase leading-none">{c.course}</h2>
              <p className="text-sm text-navy-foreground/80">First tee {c.firstTee || "TBC"}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
