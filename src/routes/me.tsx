import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/tour/bits";
import { PlayerDashboard } from "@/components/tour/player-dashboard";
import { MeBar, PlayerPicker } from "@/components/tour/player-picker";
import { useHydrated, useMe } from "@/components/tour/tour-context";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/me")({
  head: () => pageHead("My dashboard", "Pick your name to see your scores, ranking, competitions, flights and tee times."),
  component: Me,
});

function Me() {
  const me = useMe();
  const hydrated = useHydrated();
  if (!hydrated) return <PageTitle kicker="Player" title="My dashboard" />;
  if (!me) {
    return (
      <div className="space-y-4">
        <PageTitle kicker="Player" title="My dashboard">Your personal tournament dashboard. No login needed.</PageTitle>
        <PlayerPicker />
      </div>
    );
  }
  return (
    <div>
      <MeBar />
      <PlayerDashboard name={me} />
    </div>
  );
}
