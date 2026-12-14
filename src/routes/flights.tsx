import { createFileRoute } from "@tanstack/react-router";
import { BoardingPass } from "@/components/tour/boarding-pass";
import { Empty, PageTitle } from "@/components/tour/bits";
import { MeBar, PlayerPicker } from "@/components/tour/player-picker";
import { useHydrated, useMe, useTour } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";
import { key } from "@/lib/tour-compute";

export const Route = createFileRoute("/flights")({
  head: () => pageHead("Flights", "Outbound and return flight details with a boarding-pass card for every player."),
  component: Flights,
});

function Flights() {
  const tour = useTour();
  const me = useMe();
  const hydrated = useHydrated();
  const mine = me ? tour.flights.filter((f) => key(f.player) === key(me)) : [];
  return (
    <div className="space-y-4">
      <PageTitle kicker="Travel" title="Flights">Pick your name to see your outbound and return flights.</PageTitle>
      {!hydrated ? null : !me ? (
        <PlayerPicker title="Whose flights?" />
      ) : (
        <>
          <MeBar />
          {mine.length === 0 ? <Empty>No flight details yet for {me}.</Empty> : null}
          <div className="grid gap-4 md:grid-cols-2">
            {mine
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((f) => (
                <BoardingPass key={f.direction} flight={f} />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
