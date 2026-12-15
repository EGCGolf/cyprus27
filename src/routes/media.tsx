import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Empty, PageTitle, Segmented } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";

export const GALLERIES = ["Travel Day", "Round 1", "Round 2", "Round 3", "Round 4", "Awards Night", "Team Photos", "General Photos"] as const;

export const Route = createFileRoute("/media")({
  head: () => pageHead("Photos", "The trip photo galleries: travel day, every round, awards night and team photos."),
  component: Media,
});

function Media() {
  const { photos } = useTour();
  const [gallery, setGallery] = useState<string>("All");
  const [open, setOpen] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const shown = [...photos].reverse().filter((p) => gallery === "All" || p.gallery === gallery);
  const current = open !== null ? shown[open] : undefined;
  const step = (by: number) => setOpen((i) => (i === null || shown.length === 0 ? i : (i + by + shown.length) % shown.length));

  useEffect(() => {
    if (!playing || open === null) return;
    const id = window.setInterval(() => step(1), 4000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, open === null, shown.length]);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open === null, shown.length]);

  return (
    <div className="space-y-4">
      <PageTitle kicker="Media centre" title="Photos">The memory book of the trip.</PageTitle>
      <Segmented label="Gallery" value={gallery} onChange={setGallery} options={[{ value: "All", label: "All" }, ...GALLERIES.map((g) => ({ value: g as string, label: g }))]} />
      {shown.length === 0 ? (
        <Empty>No photos in this gallery yet.</Empty>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5">
          {shown.map((p, i) => (
            <button key={`${p.url}-${i}`} type="button" onClick={() => { setOpen(i); setPlaying(false); }} className="aspect-square overflow-hidden rounded-lg bg-muted" aria-label={p.caption || `Open photo ${i + 1}`}>
              <img src={p.url} alt={p.caption || ""} loading="lazy" className="size-full object-cover transition-transform hover:scale-105" />
            </button>
          ))}
        </div>
      )}

      {current ? (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex flex-col bg-navy text-navy-foreground">
          <div className="flex items-center justify-between gap-2 p-3">
            <p className="min-w-0 truncate text-sm">
              {(open ?? 0) + 1} / {shown.length} · {current.gallery}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={() => setPlaying((p) => !p)} className="inline-flex items-center gap-1.5 rounded-md bg-navy-foreground/10 px-3 py-1.5 text-sm font-medium">
                {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                {playing ? "Pause" : "Slideshow"}
              </button>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="rounded-md bg-navy-foreground/10 p-2">
                <X className="size-5" />
              </button>
            </div>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            <img src={current.url} alt={current.caption || "Trip photo"} className="max-h-full max-w-full object-contain" />
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-2 rounded-full bg-navy/70 p-2">
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-2 rounded-full bg-navy/70 p-2">
              <ChevronRight className="size-6" />
            </button>
          </div>
          <p className="p-3 text-center text-sm text-navy-foreground/80">
            {current.caption}
            {current.uploaded_by ? ` · ${current.uploaded_by}` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
