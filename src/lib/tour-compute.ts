// Pure calculations: turns the raw spreadsheet rows into everything the pages show.
import { TABS, type RawTour, type Row, type TabName } from "./sheet-schema";

export type Team = "Highgate" | "Lodge";
export type MatchWinner = Team | "Halved" | "";

export const num = (value: string | undefined): number | null => {
  if (value === undefined) return null;
  const cleaned = value.replace(/[£€$,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};

/** Accepts 2027-04-14 or 14/04/2027 (day first) and returns 2027-04-14, or "". */
export function isoDate(value: string): string {
  const v = value.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v);
  if (iso) return `${iso[1]}-${(iso[2] ?? "").padStart(2, "0")}-${(iso[3] ?? "").padStart(2, "0")}`;
  const uk = /^(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})/.exec(v);
  if (uk) {
    const year = (uk[3] ?? "").length === 2 ? `20${uk[3]}` : (uk[3] ?? "");
    return `${year}-${(uk[2] ?? "").padStart(2, "0")}-${(uk[1] ?? "").padStart(2, "0")}`;
  }
  return "";
}

/** "8:10", "08:10:00" -> "08:10" */
export function hhmm(value: string): string {
  const m = /(\d{1,2})[:.](\d{2})/.exec(value);
  return m ? `${(m[1] ?? "").padStart(2, "0")}:${m[2]}` : "";
}

/** Turns a pasted Google Drive link into an address the site can show; other links pass through. */
export function mediaUrl(url: string): string {
  const m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([A-Za-z0-9_-]{10,})/.exec(url);
  return m ? `/api/photos/${m[1]}` : url.trim();
}

export const key = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
export const splitNames = (value: string): string[] =>
  value
    .split(/,|&|\/|\+|\band\b/i)
    .map((s) => s.trim())
    .filter(Boolean);
const yes = (value: string) => /^(y|yes|true|1|✓)$/i.test(value.trim());

export function rowsOf<T extends TabName>(raw: RawTour, tab: T): Row<T>[] {
  const headers = TABS[tab] as readonly string[];
  return (raw[tab] ?? [])
    .filter((row) => row.some((cell) => cell.trim() !== ""))
    .map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => (obj[h] = (row[i] ?? "").trim()));
      return obj as Row<T>;
    });
}

export function parseTeam(value: string): Team | null {
  const v = value.trim().toLowerCase();
  if (v.startsWith("hi")) return "Highgate";
  if (v.startsWith("lo")) return "Lodge";
  return null;
}
export function parseWinner(value: string): MatchWinner {
  const v = value.trim().toLowerCase();
  if (v === "") return "";
  if (v.startsWith("ha") || v === "a/s" || v.startsWith("tie") || v.startsWith("draw")) return "Halved";
  return parseTeam(v) ?? "";
}

/** Standard competition ranking: equal values share a position (1, 2, 2, 4). */
export function rank<T>(items: T[], value: (item: T) => number): Map<T, number> {
  const sorted = [...items].sort((a, b) => value(b) - value(a));
  const positions = new Map<T, number>();
  sorted.forEach((item, i) => {
    const prev = sorted[i - 1];
    const pos = prev !== undefined && value(prev) === value(item) ? (positions.get(prev) ?? i + 1) : i + 1;
    positions.set(item, pos);
  });
  return positions;
}

export type Player = {
  name: string;
  team: Team;
  handicap: number | null;
  room: string;
  photoUrl: string;
  role: string;
};
export type RoundScore = {
  front9: number | null;
  back9: number | null;
  gross: number | null;
  net: number | null;
  points: number;
  pos: number;
};
export type BoardRow = {
  player: Player;
  rounds: Record<number, RoundScore>;
  played: number;
  points: number;
  gross: number | null;
  net: number | null;
  pos: number | null;
  /** Positions gained overall since the previous round (positive = up). */
  move: number | null;
  /** Positions gained in the latest round's daily table against the previous day's. */
  dayMove: number | null;
};
export type Match = {
  round: number;
  match: string;
  format: string;
  highgate: string[];
  lodge: string[];
  winner: MatchWinner;
  margin: string;
  /** 2 on the final day, otherwise 1. */
  value: number;
};
export type CupRecord = { played: number; won: number; halved: number; lost: number; points: number };
export type AuctionLot = {
  round: number;
  player: string;
  price: number;
  bidders: string[];
  payout: number | null;
  profit: number | null;
};
export type Owner = { name: string; spent: number; won: number; profit: number; lots: number };
export type Fine = { date: string; round: number | null; player: string; reason: string; amount: number };
export type Drive = { round: number; hole: string; player: string; yards: number; inFairway: boolean };
export type Pin = { round: number; hole: string; player: string; cm: number };
export type Course = {
  round: number;
  date: string;
  course: string;
  location: string;
  par: number | null;
  yardage: number | null;
  tees: string;
  firstTee: string;
  teamFormat: string;
  imageUrl: string;
  mapUrl: string;
  notes: string;
};

/** Ryder Cup points per side: win = 1, halved = ½ each, doubled in the final round. */
export function cupPoints(matches: Match[]) {
  let highgate = 0;
  let lodge = 0;
  let remaining = 0;
  for (const m of matches) {
    if (m.winner === "Highgate") highgate += m.value;
    else if (m.winner === "Lodge") lodge += m.value;
    else if (m.winner === "Halved") {
      highgate += m.value / 2;
      lodge += m.value / 2;
    } else remaining += m.value;
  }
  const total = highgate + lodge + remaining;
  return { highgate, lodge, remaining, total, toWin: total / 2 + 0.5 };
}

/** Each bidder's share of a lot; price and payout are split evenly. */
export function lotShare(lot: AuctionLot) {
  const n = Math.max(lot.bidders.length, 1);
  return {
    price: lot.price / n,
    payout: lot.payout === null ? null : lot.payout / n,
    profit: lot.profit === null ? null : lot.profit / n,
  };
}

/** Longest drive of a set of entries; a drive only counts if it finished in the fairway. */
export function longestValidDrive(drives: Drive[]): Drive | null {
  return drives.filter((d) => d.inFairway).sort((a, b) => b.yards - a.yards)[0] ?? null;
}

function winsBy<T extends { player: string }>(winners: T[]) {
  const counts = new Map<string, number>();
  for (const w of winners) counts.set(w.player, (counts.get(w.player) ?? 0) + 1);
  return [...counts.entries()].map(([player, wins]) => ({ player, wins })).sort((a, b) => b.wins - a.wins);
}

export function buildTour(raw: RawTour) {
  const settings: Record<string, string> = {};
  for (const row of rowsOf(raw, "Settings")) settings[row.key.toLowerCase()] = row.value;
  const setting = (name: string, fallback: string) => settings[name] || fallback;

  const players: Player[] = rowsOf(raw, "Players")
    .filter((p) => p.name)
    .map((p) => ({
      name: p.name,
      team: parseTeam(p.team) ?? "Highgate",
      handicap: num(p.handicap),
      room: p.room,
      photoUrl: mediaUrl(p.photo_url),
      role: p.role,
    }));
  const byKey = new Map(players.map((p) => [key(p.name), p]));
  const find = (name: string) => byKey.get(key(name));
  const display = (name: string) => find(name)?.name ?? name.trim();

  const courses: Course[] = rowsOf(raw, "Courses")
    .map((c) => ({
      round: num(c.round) ?? 0,
      date: isoDate(c.date),
      course: c.course,
      location: c.location,
      par: num(c.par),
      yardage: num(c.yardage),
      tees: c.tees,
      firstTee: hhmm(c.first_tee) || c.first_tee,
      teamFormat: c.team_format,
      imageUrl: mediaUrl(c.image_url),
      mapUrl: c.map_url,
      notes: c.notes,
    }))
    .filter((c) => c.round > 0)
    .sort((a, b) => a.round - b.round);
  const rounds = courses.length > 0 ? courses.map((c) => c.round) : [1, 2, 3, 4];
  const finalRound = num(setting("final_round", "")) ?? Math.max(...rounds);

  // ---- Individual scoring -------------------------------------------------
  const scoreRows = rowsOf(raw, "Scores")
    .map((s) => {
      const front9 = num(s.front9);
      const back9 = num(s.back9);
      // Total points: the points cell, or front 9 + back 9 when it is left empty.
      const points = num(s.points) ?? (front9 !== null && back9 !== null ? front9 + back9 : null);
      return { round: num(s.round) ?? 0, player: find(s.player), front9, back9, gross: num(s.gross), net: num(s.net), points };
    })
    .filter((s) => s.round > 0 && s.player !== undefined && (s.points !== null || s.gross !== null));
  const playedRounds = [...new Set(scoreRows.map((s) => s.round))].sort((a, b) => a - b);
  const latestRound = playedRounds.at(-1) ?? null;
  const previousRound = playedRounds.at(-2) ?? null;

  const perPlayer = new Map<Player, Record<number, RoundScore>>();
  for (const p of players) perPlayer.set(p, {});
  for (const round of playedRounds) {
    const entries = scoreRows.filter((s) => s.round === round);
    // Level scores are split on countback (better back 9) when every card has a back 9.
    const countback = entries.every((e) => e.back9 !== null);
    const positions = rank(entries, (e) => (e.points ?? 0) * 1000 + (countback ? (e.back9 ?? 0) : 0));
    for (const e of entries) {
      if (!e.player) continue;
      const net = e.net ?? (e.gross !== null && e.player.handicap !== null ? e.gross - e.player.handicap : null);
      const record = perPlayer.get(e.player);
      if (record) record[round] = { front9: e.front9, back9: e.back9, gross: e.gross, net, points: e.points ?? 0, pos: positions.get(e) ?? 0 };
    }
  }
  const totalUpTo = (p: Player, upTo: number | null) =>
    Object.entries(perPlayer.get(p) ?? {})
      .filter(([r]) => upTo === null || Number(r) <= upTo)
      .reduce((sum, [, s]) => sum + s.points, 0);
  const withScores = players.filter((p) => Object.keys(perPlayer.get(p) ?? {}).length > 0);
  const overallPos = rank(withScores, (p) => totalUpTo(p, null));
  const previousPlayers = withScores.filter((p) =>
    Object.keys(perPlayer.get(p) ?? {}).some((r) => previousRound !== null && Number(r) <= previousRound),
  );
  const previousPos = rank(previousPlayers, (p) => totalUpTo(p, previousRound));

  const leaderboard: BoardRow[] = players
    .map((player) => {
      const roundsPlayed = perPlayer.get(player) ?? {};
      const list = Object.values(roundsPlayed);
      const sumOrNull = (pick: (s: RoundScore) => number | null) =>
        list.length > 0 && list.every((s) => pick(s) !== null) ? list.reduce((t, s) => t + (pick(s) ?? 0), 0) : null;
      const pos = overallPos.get(player) ?? null;
      const before = previousPos.get(player);
      const today = latestRound !== null ? roundsPlayed[latestRound] : undefined;
      const yesterday = previousRound !== null ? roundsPlayed[previousRound] : undefined;
      return {
        player,
        rounds: roundsPlayed,
        played: list.length,
        points: list.reduce((t, s) => t + s.points, 0),
        gross: sumOrNull((s) => s.gross),
        net: sumOrNull((s) => s.net),
        pos,
        move: pos !== null && before !== undefined ? before - pos : null,
        dayMove: today && yesterday ? yesterday.pos - today.pos : null,
      };
    })
    .sort((a, b) => (a.pos ?? 999) - (b.pos ?? 999) || a.player.name.localeCompare(b.player.name));

  // ---- Ryder Cup ----------------------------------------------------------
  const matches: Match[] = rowsOf(raw, "RyderCup")
    .map((m) => {
      const round = num(m.round) ?? 0;
      return {
        round,
        match: m.match,
        format: m.format,
        highgate: splitNames(m.highgate).map(display),
        lodge: splitNames(m.lodge).map(display),
        winner: parseWinner(m.winner),
        margin: m.score,
        value: round === finalRound ? 2 : 1,
      };
    })
    .filter((m) => m.round > 0)
    .sort((a, b) => a.round - b.round || (num(a.match) ?? 0) - (num(b.match) ?? 0));
  const cup = cupPoints(matches);
  const cupByRound = rounds.map((round) => ({ round, ...cupPoints(matches.filter((m) => m.round === round)) }));
  const cupRecords = new Map<string, CupRecord>();
  for (const m of matches) {
    if (m.winner === "") continue;
    for (const [team, names] of [["Highgate", m.highgate], ["Lodge", m.lodge]] as const) {
      for (const name of names) {
        const rec = cupRecords.get(key(name)) ?? { played: 0, won: 0, halved: 0, lost: 0, points: 0 };
        rec.played += 1;
        if (m.winner === "Halved") {
          rec.halved += 1;
          rec.points += m.value / 2;
        } else if (m.winner === team) {
          rec.won += 1;
          rec.points += m.value;
        } else rec.lost += 1;
        cupRecords.set(key(name), rec);
      }
    }
  }
  const cupRecord = (name: string): CupRecord =>
    cupRecords.get(key(name)) ?? { played: 0, won: 0, halved: 0, lost: 0, points: 0 };

  // ---- Pairings, travel ---------------------------------------------------
  const pairings = rowsOf(raw, "Pairings")
    .map((p) => ({ round: num(p.round) ?? 0, teeTime: hhmm(p.tee_time) || p.tee_time, group: p.group, players: splitNames(p.players).map(display) }))
    .filter((p) => p.round > 0)
    .sort((a, b) => a.round - b.round || a.teeTime.localeCompare(b.teeTime));
  const flights = rowsOf(raw, "Flights").map((f) => ({
    player: display(f.player),
    direction: /^r/i.test(f.direction) ? ("Return" as const) : ("Outbound" as const),
    flight: f.flight,
    airline: f.airline,
    from: f.from,
    to: f.to,
    date: isoDate(f.date),
    departs: hhmm(f.departs) || f.departs,
    arrives: hhmm(f.arrives) || f.arrives,
    seat: f.seat,
    gate: f.gate,
    bookingRef: f.booking_ref,
  }));
  const hotel = rowsOf(raw, "Hotel");
  const transport = rowsOf(raw, "Transport")
    .map((t) => ({ date: isoDate(t.date), time: hhmm(t.time) || t.time, title: t.title, pickup: t.pickup, details: t.details }))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  // ---- Auction ------------------------------------------------------------
  const auctionRows = rowsOf(raw, "Auction").filter((a) => a.player && num(a.round) !== null);
  const settledRounds = new Set(auctionRows.filter((a) => a.payout !== "").map((a) => num(a.round)));
  const lots: AuctionLot[] = auctionRows.map((a) => {
    const round = num(a.round) ?? 0;
    const price = num(a.price) ?? 0;
    const payout = a.payout !== "" ? (num(a.payout) ?? 0) : settledRounds.has(round) ? 0 : null;
    return { round, player: display(a.player), price, bidders: splitNames(a.bidders).map(display), payout, profit: payout === null ? null : payout - price };
  });
  const ownersMap = new Map<string, Owner>();
  for (const lot of lots) {
    const share = lotShare(lot);
    for (const bidder of lot.bidders) {
      const owner = ownersMap.get(key(bidder)) ?? { name: bidder, spent: 0, won: 0, profit: 0, lots: 0 };
      owner.lots += 1;
      if (share.payout !== null && share.profit !== null) {
        owner.spent += share.price;
        owner.won += share.payout;
        owner.profit += share.profit;
      }
      ownersMap.set(key(bidder), owner);
    }
  }
  const owners = [...ownersMap.values()].sort((a, b) => b.profit - a.profit);
  const settled = lots.filter((l) => l.profit !== null);
  const byProfit = [...settled].sort((a, b) => (b.profit ?? 0) - (a.profit ?? 0));
  const auction = { lots, owners, bestLot: byProfit[0] ?? null, worstLot: byProfit.at(-1) ?? null };

  // ---- Fines --------------------------------------------------------------
  const fines: Fine[] = rowsOf(raw, "Fines")
    .filter((f) => f.player)
    .map((f) => ({ date: isoDate(f.date), round: num(f.round), player: display(f.player), reason: f.reason, amount: num(f.amount) ?? 0 }));
  const fineTotalsMap = new Map<string, { player: string; total: number; count: number }>();
  for (const f of fines) {
    const t = fineTotalsMap.get(key(f.player)) ?? { player: f.player, total: 0, count: 0 };
    t.total += f.amount;
    t.count += 1;
    fineTotalsMap.set(key(f.player), t);
  }
  const fineTotals = [...fineTotalsMap.values()].sort((a, b) => b.total - a.total);

  // ---- Longest drive / nearest the pin ------------------------------------
  const drives: Drive[] = rowsOf(raw, "LongDrive")
    .filter((d) => d.player && num(d.round) !== null)
    .map((d) => ({ round: num(d.round) ?? 0, hole: d.hole, player: display(d.player), yards: num(d.yards) ?? 0, inFairway: yes(d.in_fairway) }));
  const driveWinners = rounds.map((r) => longestValidDrive(drives.filter((d) => d.round === r))).filter((d): d is Drive => d !== null);
  const pins: Pin[] = rowsOf(raw, "NearestPin")
    .filter((p) => p.player && num(p.round) !== null)
    .map((p) => ({ round: num(p.round) ?? 0, hole: p.hole, player: display(p.player), cm: num(p.distance_cm) ?? 0 }));
  const pinWinners = rounds
    .map((r) => pins.filter((p) => p.round === r).sort((a, b) => a.cm - b.cm)[0])
    .filter((p): p is Pin => p !== undefined);

  // ---- Prize money ------------------------------------------------------
  const prizes = rowsOf(raw, "Prizes")
    .filter((p) => p.competition)
    .map((p) => ({ competition: p.competition, place: p.place, amount: num(p.amount) ?? 0 }));
  /** Prize for a finishing position, e.g. prizeFor("Daily singles", 2). */
  const prizeFor = (competition: string, pos: number): number | null =>
    prizes.find((p) => key(p.competition) === key(competition) && /^\d/.test(p.place) && parseInt(p.place, 10) === pos)?.amount ?? null;
  const nineWinners = (round: number, nine: "front9" | "back9") => {
    const entries = leaderboard
      .map((r) => ({ name: r.player.name, value: r.rounds[round]?.[nine] ?? null }))
      .filter((e): e is { name: string; value: number } => e.value !== null);
    const best = Math.max(...entries.map((e) => e.value));
    return entries.length ? { points: best, names: entries.filter((e) => e.value === best).map((e) => e.name) } : null;
  };

  // ---- Media, stories, awards --------------------------------------------
  const photos = rowsOf(raw, "Photos").filter((p) => p.url).map((p) => ({ ...p, url: mediaUrl(p.url), date: isoDate(p.date) }));
  const highlights = rowsOf(raw, "Highlights")
    .filter((h) => h.title || h.story)
    .map((h) => ({ ...h, date: isoDate(h.date) }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const awards = rowsOf(raw, "Awards").filter((a) => a.award);
  const announcements = rowsOf(raw, "Announcements")
    .filter((a) => a.title || a.message)
    .map((a) => ({ ...a, date: isoDate(a.date) }))
    .sort((a, b) => b.date.localeCompare(a.date));

  // ---- Team statistics ----------------------------------------------------
  const teamStats = (["Highgate", "Lodge"] as const).map((team) => {
    const rows = leaderboard.filter((r) => r.player.team === team);
    const all = rows.flatMap((r) => Object.values(r.rounds));
    const decided = matches.filter((m) => m.winner !== "");
    const wins = decided.filter((m) => m.winner === team).length;
    const halves = decided.filter((m) => m.winner === "Halved").length;
    return {
      team,
      players: rows.length,
      avgPoints: all.length ? all.reduce((t, s) => t + s.points, 0) / all.length : null,
      totalPoints: all.reduce((t, s) => t + s.points, 0),
      matchWinPct: decided.length ? ((wins + halves / 2) / decided.length) * 100 : null,
      wins,
      halves,
      losses: decided.length - wins - halves,
      byRound: playedRounds.map((round) => {
        const scores = rows.map((r) => r.rounds[round]).filter((s): s is RoundScore => s !== undefined);
        return { round, avg: scores.length ? scores.reduce((t, s) => t + s.points, 0) / scores.length : 0 };
      }),
      top: [...rows].sort((a, b) => b.points - a.points).slice(0, 3),
      topCup: rows.map((r) => ({ player: r.player, record: cupRecord(r.player.name) })).sort((a, b) => b.record.points - a.record.points).slice(0, 3),
    };
  });

  const playerStats = (name: string) => {
    const row = leaderboard.find((r) => key(r.player.name) === key(name));
    if (!row) return null;
    const list = Object.entries(row.rounds).map(([r, s]) => ({ round: Number(r), ...s }));
    const sortedByPoints = [...list].sort((a, b) => b.points - a.points);
    const owner = ownersMap.get(key(name));
    return {
      row,
      rounds: list,
      avgPoints: list.length ? row.points / list.length : null,
      avgPos: list.length ? list.reduce((t, s) => t + s.pos, 0) / list.length : null,
      best: sortedByPoints[0] ?? null,
      worst: sortedByPoints.at(-1) ?? null,
      cup: cupRecord(name),
      pinWins: pinWinners.filter((p) => key(p.player) === key(name)).length,
      driveWins: driveWinners.filter((d) => key(d.player) === key(name)).length,
      fineTotal: fineTotalsMap.get(key(name))?.total ?? 0,
      fines: fines.filter((f) => key(f.player) === key(name)),
      auctionProfit: owner?.profit ?? 0,
      auctionLots: lots.filter((l) => l.bidders.some((b) => key(b) === key(name))),
      boughtAs: lots.filter((l) => key(l.player) === key(name)),
      flights: flights.filter((f) => key(f.player) === key(name)),
      pairings: pairings.filter((p) => p.players.some((n) => key(n) === key(name))),
    };
  };

  return {
    raw,
    settings,
    tourName: setting("tour_name", "Cyprus Golf Tour"),
    tagline: setting("tagline", ""),
    departure: setting("departure", "2027-04-14 06:30"),
    returnDate: isoDate(setting("return_date", "2027-04-19")),
    currency: setting("currency", "£"),
    tourJudge: setting("tour_judge", ""),
    weatherPlace: setting("weather_place", "Paphos"),
    latitude: num(setting("latitude", "")) ?? 34.7754,
    longitude: num(setting("longitude", "")) ?? 32.4218,
    players,
    find,
    courses,
    rounds,
    finalRound,
    playedRounds,
    latestRound,
    leaderboard,
    matches,
    cup,
    cupByRound,
    cupRecord,
    pairings,
    flights,
    hotel,
    transport,
    auction,
    fines,
    fineTotals,
    drives,
    driveWinners,
    driveLeaders: winsBy(driveWinners),
    longestDrive: longestValidDrive(drives),
    pins,
    pinWinners,
    pinLeaders: winsBy(pinWinners),
    closestPin: [...pinWinners].sort((a, b) => a.cm - b.cm)[0] ?? null,
    prizes,
    prizeFor,
    nineWinners,
    photos,
    highlights,
    awards,
    announcements,
    teamStats,
    playerStats,
  };
}

export type Tour = ReturnType<typeof buildTour>;

// ---- Formatting helpers ---------------------------------------------------
export const fmtPoints = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n) || ""}½`);
export const fmtMoney = (n: number, currency: string) =>
  `${n < 0 ? "−" : ""}${currency}${Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const fmtCm = (cm: number) => (cm >= 100 ? `${(cm / 100).toFixed(2)} m` : `${cm} cm`);
export const fmtPos = (pos: number | null, tied: boolean) => (pos === null ? "–" : `${tied ? "T" : ""}${pos}`);
export function fmtDate(iso: string, style: "short" | "long" = "short"): string {
  if (!iso) return "";
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", style === "long" ? { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" } : { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}
export const initials = (name: string) =>
  name.split(/\s+/).map((part) => part[0] ?? "").join("").slice(0, 2).toUpperCase();
