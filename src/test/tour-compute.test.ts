import { describe, expect, it } from "vitest";
import { emptyRaw } from "@/lib/sheet-schema";
import { buildTour, mediaUrl } from "@/lib/tour-compute";

function base() {
  const raw = emptyRaw();
  raw.Settings = [["final_round", "4"]];
  raw.Players = [
    ["Ann", "Highgate", "10", "", "", ""],
    ["Bob", "Highgate", "12", "", "", ""],
    ["Cat", "Lodge", "8", "", "", ""],
    ["Dan", "Lodge", "20", "", "", ""],
  ];
  raw.Courses = [1, 2, 3, 4].map((r) => [String(r), `2027-04-1${4 + r}`, `Course ${r}`]);
  return raw;
}

describe("Ryder Cup points", () => {
  it("counts a win as 1 and a halved match as a half each", () => {
    const raw = base();
    raw.RyderCup = [
      ["1", "1", "Fourball", "Ann, Bob", "Cat, Dan", "Highgate", "2&1"],
      ["2", "1", "Fourball", "Ann, Bob", "Cat, Dan", "Halved", ""],
    ];
    const { cup } = buildTour(raw);
    expect(cup.highgate).toBe(1.5);
    expect(cup.lodge).toBe(0.5);
  });

  it("doubles the points of final-day matches automatically", () => {
    const raw = base();
    raw.RyderCup = [
      ["3", "1", "Singles", "Ann", "Cat", "Highgate", ""],
      ["4", "1", "Singles", "Ann", "Cat", "Lodge", ""],
      ["4", "2", "Singles", "Bob", "Dan", "Halved", ""],
      ["4", "3", "Singles", "Bob", "Cat", "", ""],
    ];
    const tour = buildTour(raw);
    expect(tour.cup.highgate).toBe(1 + 1);
    expect(tour.cup.lodge).toBe(2 + 1);
    expect(tour.cup.remaining).toBe(2);
    expect(tour.cupRecord("Cat").points).toBe(2);
  });
});

describe("Longest drive", () => {
  it("only counts drives that finish in the fairway", () => {
    const raw = base();
    raw.LongDrive = [
      ["1", "9", "Ann", "301", "no"],
      ["1", "9", "Cat", "287", "yes"],
    ];
    const tour = buildTour(raw);
    expect(tour.driveWinners[0]?.player).toBe("Cat");
    expect(tour.longestDrive?.yards).toBe(287);
  });
});

describe("Auction", () => {
  it("splits the price and the winnings evenly between joint bidders", () => {
    const raw = base();
    raw.Auction = [
      ["1", "Ann", "60", "Bob, Cat, Dan", "150"],
      ["1", "Cat", "40", "Bob", "0"],
    ];
    const { auction } = buildTour(raw);
    const bob = auction.owners.find((o) => o.name === "Bob");
    const cat = auction.owners.find((o) => o.name === "Cat");
    expect(cat?.spent).toBe(20);
    expect(cat?.won).toBe(50);
    expect(cat?.profit).toBe(30);
    expect(bob?.profit).toBe(30 - 40);
    expect(auction.bestLot?.player).toBe("Ann");
    expect(auction.worstLot?.player).toBe("Cat");
  });
});

describe("Individual leaderboard", () => {
  it("ranks by total Stableford points, shares tied positions and tracks movement", () => {
    const raw = base();
    raw.Scores = [
      ["1", "Ann", "", "", "30", "85", ""],
      ["1", "Bob", "", "", "36", "90", ""],
      ["1", "Cat", "", "", "34", "80", ""],
      ["2", "Ann", "", "", "40", "80", ""],
      ["2", "Bob", "", "", "30", "95", ""],
      ["2", "Cat", "", "", "36", "82", ""],
    ];
    const { leaderboard } = buildTour(raw);
    const row = (name: string) => leaderboard.find((r) => r.player.name === name);
    expect(row("Ann")?.points).toBe(70);
    expect(row("Ann")?.pos).toBe(1);
    expect(row("Cat")?.pos).toBe(1);
    expect(row("Bob")?.pos).toBe(3);
    expect(row("Ann")?.move).toBe(2);
    expect(row("Bob")?.move).toBe(-2);
    expect(row("Ann")?.rounds[1]?.net).toBe(75);
    expect(row("Dan")?.pos).toBeNull();
  });
});

describe("Daily singles", () => {
  it("splits level scores on countback and pays the daily prizes by position", () => {
    const raw = base();
    raw.Scores = [
      ["1", "Ann", "20", "16", "", "", ""],
      ["1", "Bob", "17", "19", "", "", ""],
      ["1", "Cat", "15", "15", "", "", ""],
    ];
    raw.Prizes = [
      ["Daily singles", "1st", "25"],
      ["Daily singles", "2nd", "20"],
    ];
    const tour = buildTour(raw);
    const row = (name: string) => tour.leaderboard.find((r) => r.player.name === name);
    expect(row("Ann")?.rounds[1]?.points).toBe(36);
    expect(row("Bob")?.rounds[1]?.pos).toBe(1);
    expect(row("Ann")?.rounds[1]?.pos).toBe(2);
    expect(tour.prizeFor("Daily singles", 1)).toBe(25);
    expect(tour.prizeFor("Daily singles", 2)).toBe(20);
    expect(tour.nineWinners(1, "front9")?.names).toEqual(["Ann"]);
    expect(tour.nineWinners(1, "back9")?.names).toEqual(["Bob"]);
  });
});

describe("Fines", () => {
  it("keeps a running total per player", () => {
    const raw = base();
    raw.Fines = [
      ["2027-04-15", "1", "Dan", "Not on time", "5"],
      ["2027-04-16", "2", "Dan", "Too drunk", "£10"],
      ["2027-04-16", "2", "Ann", "Looks scruffy", "5"],
    ];
    const { fineTotals } = buildTour(raw);
    expect(fineTotals[0]).toEqual({ player: "Dan", total: 15, count: 2 });
  });
});

describe("Pictures", () => {
  it("shows a pasted Google Drive link through the site", () => {
    expect(mediaUrl("https://drive.google.com/file/d/17_e6CCoHFXy3aTodrYkyzT7cAagaOxk4/view?usp=drive_link")).toBe(
      "/api/photos/17_e6CCoHFXy3aTodrYkyzT7cAagaOxk4",
    );
    expect(mediaUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
  });
});

describe("Money tracker", () => {
  it("charges everyone a fee, adds fines and auction stakes, and takes off what has been paid", () => {
    const raw = base();
    raw.Money = [
      ["", "All", "Due", "Competition fee", "50"],
      ["2027-04-01", "Ann", "Paid", "Bank transfer", "50"],
      ["2027-04-01", "Dan", "Paid", "Cash", "30"],
    ];
    raw.Fines = [["2027-04-15", "1", "Dan", "Not on time", "5"]];
    raw.Auction = [["1", "Ann", "60", "Bob, Cat, Dan", ""]];
    const { money } = buildTour(raw);
    expect(money.of("Ann")?.balance).toBe(0);
    expect(money.of("Bob")?.balance).toBe(-70);
    expect(money.of("Dan")?.due).toBe(50 + 5 + 20);
    expect(money.of("Dan")?.balance).toBe(-45);
    expect(money.held).toBe(80);
    expect(money.toCollect).toBe(70 + 70 + 45);
  });

  it("pays the daily prizes once all cards are in, and level players share them", () => {
    const raw = base();
    raw.Scores = [
      ["1", "Ann", "", "", "36", "", ""],
      ["1", "Bob", "", "", "36", "", ""],
      ["1", "Cat", "", "", "30", "", ""],
      ["1", "Dan", "", "", "28", "", ""],
    ];
    raw.Prizes = [
      ["Daily singles", "1st", "25"],
      ["Daily singles", "2nd", "20"],
      ["Daily singles", "3rd", "15"],
    ];
    const { money } = buildTour(raw);
    expect(money.of("Ann")?.won).toBe(22.5);
    expect(money.of("Bob")?.won).toBe(22.5);
    expect(money.of("Cat")?.won).toBe(15);
    expect(money.of("Dan")?.won).toBe(0);
  });

  it("has the losing captain pay each member of the winning team", () => {
    const raw = base();
    raw.Players[2] = ["Cat", "Lodge", "8", "", "", "Captain"];
    raw.RyderCup = [["1", "1", "Fourball", "Ann, Bob", "Cat, Dan", "Highgate", ""]];
    raw.Prizes = [["Team competition", "Each winning team member", "20"]];
    const { money, summary } = buildTour(raw);
    expect(summary.cupWinner).toBe("Highgate");
    expect(money.of("Ann")?.won).toBe(20);
    expect(money.of("Bob")?.won).toBe(20);
    expect(money.of("Cat")?.due).toBe(40);
    expect(money.of("Dan")?.balance).toBe(0);
  });
});

describe("Itinerary", () => {
  it("puts flights, coaches, rounds and events for a day in time order", () => {
    const raw = base();
    raw.Courses = [["1", "2027-04-15", "Course 1", "", "", "", "", "11:21"]];
    raw.Flights = [
      ["Ann", "Outbound", "LS1271", "Jet2", "Birmingham", "Paphos", "2027-04-14", "09:30", "16:15"],
      ["Bob", "Outbound", "LS1271", "Jet2", "Birmingham", "Paphos", "2027-04-14", "09:30", "16:15"],
    ];
    raw.Transport = [["2027-04-15", "10:00", "Coach to Course 1", "Hotel lobby", ""]];
    raw.Itinerary = [["15/04/2027", "19:30", "Dinner", "Harbour", ""]];
    const { itinerary } = buildTour(raw);
    expect(itinerary.map((e) => `${e.date} ${e.time} ${e.kind}`)).toEqual([
      "2027-04-14 09:30 Flight",
      "2027-04-15 10:00 Transport",
      "2027-04-15 11:21 Golf",
      "2027-04-15 19:30 Event",
    ]);
  });
});
