import { createFileRoute, Link } from "@tanstack/react-router";
import { PlayerDashboard } from "@/components/tour/player-dashboard";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/players/$name")({
  head: ({ params }) => pageHead(params.name, `Scores, ranking, competitions and travel for ${params.name} on the Cyprus Golf Tour.`),
  component: PlayerPage,
});

function PlayerPage() {
  const { name } = Route.useParams();
  return (
    <div>
      <Link to="/leaderboard" className="mb-3 inline-block text-sm font-medium text-fairway">← Leaderboard</Link>
      <PlayerDashboard name={name} />
    </div>
  );
}
