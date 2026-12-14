import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Phone } from "lucide-react";
import { Empty, PageTitle, Panel } from "@/components/tour/bits";
import { useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/hotel")({
  head: () => pageHead("Hotel", "Hotel details, map, contact numbers, emergency contacts and facilities."),
  component: Hotel,
});

function Value({ value }: { value: string }) {
  if (/^https?:\/\//i.test(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-fairway">
        Open map <ExternalLink className="size-3.5" />
      </a>
    );
  }
  if (/^\+?[\d\s()-]{3,}$/.test(value)) {
    return (
      <a href={`tel:${value.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 font-medium text-fairway">
        <Phone className="size-3.5" /> {value}
      </a>
    );
  }
  return <span>{value}</span>;
}

function Hotel() {
  const { hotel } = useTour();
  const sections = [...new Set(hotel.map((h) => h.section || "Details"))];
  return (
    <div className="space-y-4">
      <PageTitle kicker="Travel" title="Hotel" />
      {hotel.length === 0 ? <Empty>Hotel details to follow.</Empty> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <Panel key={section} title={section}>
            <dl className="divide-y">
              {hotel
                .filter((h) => (h.section || "Details") === section)
                .map((h) => (
                  <div key={h.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-2 text-sm">
                    <dt className="text-muted-foreground">{h.label}</dt>
                    <dd className="text-right"><Value value={h.value} /></dd>
                  </div>
                ))}
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}
