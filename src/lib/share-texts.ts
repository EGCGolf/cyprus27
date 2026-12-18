// The cards and messages sent to WhatsApp, built from the tour data.
import type { ShareCard } from "./share-card";
import { fmtPoints, fmtPos, type Tour } from "./tour-compute";

const pts = (n: number) => fmtPoints(n) || "0";

export function cupCard(tour: Tour): ShareCard {
  return {
    kicker: tour.tourName,
    title: "Team score",
    score: { highgate: pts(tour.cup.highgate), lodge: pts(tour.cup.lodge) },
    rows: tour.cupByRound
      .filter((r) => r.highgate + r.lodge > 0)
      .map((r) => ({ name: `Round ${r.round}`, value: `${pts(r.highgate)} – ${pts(r.lodge)}` })),
    footer: tour.cup.remaining > 0 ? `${pts(tour.cup.remaining)} points still to play` : "Final score",
  };
}
export const cupText = (tour: Tour) =>
  `${tour.tourName} team score: Highgate ${pts(tour.cup.highgate)} – ${pts(tour.cup.lodge)} Lodge${tour.cup.remaining > 0 ? ` (${pts(tour.cup.remaining)} points still to play)` : " (final)"}`;

/** Top of the leaderboard: overall, or one round's daily table. */
export function boardRows(tour: Tour, round: number | null, limit = 10) {
  const rows = tour.leaderboard
    .map((r) => {
      const s = round === null ? null : r.rounds[round];
      return round === null ? { name: r.player.name, team: r.player.team, pos: r.pos, points: r.points } : s ? { name: r.player.name, team: r.player.team, pos: s.pos, points: s.points } : null;
    })
    .filter((r): r is NonNullable<typeof r> => r !== null && r.pos !== null)
    .sort((a, b) => (a.pos ?? 999) - (b.pos ?? 999));
  return rows.slice(0, limit).map((r) => ({ ...r, label: fmtPos(r.pos, rows.filter((o) => o.pos === r.pos).length > 1) }));
}
export function boardCard(tour: Tour, round: number | null): ShareCard {
  return {
    kicker: tour.tourName,
    title: round === null ? "Leaderboard" : `Round ${round} scores`,
    rows: boardRows(tour, round).map((r) => ({ pos: r.label, name: r.name, value: String(r.points), team: r.team })),
    footer: round === null ? `After ${tour.playedRounds.length} of ${tour.rounds.length} rounds · Stableford points` : (tour.courses.find((c) => c.round === round)?.course ?? "Stableford points"),
  };
}
export const boardText = (tour: Tour, round: number | null) =>
  [`${tour.tourName} ${round === null ? "leaderboard" : `Round ${round} scores`}`, ...boardRows(tour, round).map((r) => `${r.label}. ${r.name} ${r.points}`)].join("\n");

export function matchesCard(tour: Tour, round: number): ShareCard {
  const matches = tour.matches.filter((m) => m.round === round);
  const day = tour.cupByRound.find((r) => r.round === round);
  return {
    kicker: `${tour.tourName} · Round ${round}`,
    title: "Match results",
    ...(day ? { score: { highgate: pts(day.highgate), lodge: pts(day.lodge) } } : {}),
    rows: matches.map((m) => ({
      name: `${m.highgate.join(" & ")} v ${m.lodge.join(" & ")}`,
      value: m.winner === "" ? "–" : m.winner === "Halved" ? "Draw" : m.winner,
      ...(m.winner === "Highgate" || m.winner === "Lodge" ? { team: m.winner } : {}),
    })),
    footer: tour.courses.find((c) => c.round === round)?.course ?? "",
  };
}
export const matchesText = (tour: Tour, round: number) =>
  [
    `${tour.tourName} Round ${round} matches`,
    ...tour.matches
      .filter((m) => m.round === round)
      .map((m) => `${m.highgate.join(" & ")} v ${m.lodge.join(" & ")}: ${m.winner === "" ? "to play" : m.winner === "Halved" ? "draw" : `${m.winner} win`}`),
    cupText(tour),
  ].join("\n");
