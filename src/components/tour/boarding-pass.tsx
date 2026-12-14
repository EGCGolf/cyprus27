import { Plane } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { fmtDate, type Tour } from "@/lib/tour-compute";

const AIRPORTS: Record<string, string> = { BHX: "Birmingham", PFO: "Paphos", LGW: "London Gatwick", MAN: "Manchester", LCA: "Larnaca" };

type Flight = Tour["flights"][number];

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="font-display text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="truncate font-display text-xl font-bold leading-tight">{value || "TBC"}</p>
    </div>
  );
}

/** A look-alike mobile boarding pass built from the Flights tab. */
export function BoardingPass({ flight }: { flight: Flight }) {
  const surname = flight.player.split(" ").slice(-1)[0] ?? flight.player;
  const first = flight.player.split(" ").slice(0, -1).join(" ");
  const code = `M1${surname.toUpperCase()}/${first.toUpperCase()} ${flight.bookingRef || "TBC"} ${flight.from}${flight.to}${flight.flight} ${flight.date} ${flight.seat || "---"}`;
  return (
    <article className="rise-in overflow-hidden rounded-2xl border bg-card shadow-panel" aria-label={`${flight.direction} boarding pass`}>
      <div className="flex items-center justify-between bg-broadcast px-4 py-3 text-navy-foreground">
        <p className="font-display text-lg font-bold uppercase tracking-wide">{flight.airline || "Flight"}</p>
        <p className="font-display text-sm font-semibold uppercase tracking-widest text-navy-foreground/70">{flight.direction} · boarding pass</p>
      </div>
      <div className="px-4 pt-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <p className="font-display text-5xl font-bold leading-none">{flight.from}</p>
            <p className="text-sm text-muted-foreground">{AIRPORTS[flight.from] ?? ""}</p>
          </div>
          <div className="flex flex-col items-center text-sea">
            <Plane className="size-6" />
            <span className="font-display text-sm font-semibold">{flight.flight}</span>
          </div>
          <div className="text-right">
            <p className="font-display text-5xl font-bold leading-none">{flight.to}</p>
            <p className="text-sm text-muted-foreground">{AIRPORTS[flight.to] ?? ""}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Field label="Passenger" value={flight.player} />
          <Field label="Date" value={fmtDate(flight.date)} />
          <Field label="Flight" value={flight.flight} />
          <Field label="Departs" value={flight.departs} />
          <Field label="Arrives" value={flight.arrives} />
          <Field label="Gate" value={flight.gate} />
          <Field label="Seat" value={flight.seat} />
          <Field label="Booking ref" value={flight.bookingRef} />
        </div>
      </div>
      <div className="relative mt-4 border-t-2 border-dashed px-4 py-4">
        <span className="absolute -left-3 -top-3 size-6 rounded-full bg-background" />
        <span className="absolute -right-3 -top-3 size-6 rounded-full bg-background" />
        <div className="flex items-center gap-4">
          <QRCodeSVG value={code} size={112} level="M" className="shrink-0 rounded bg-card" />
          <p className="text-xs text-muted-foreground">
            For quick reference on the trip. This is not a travel document: your real boarding pass comes from {flight.airline || "the airline"}.
          </p>
        </div>
      </div>
    </article>
  );
}
