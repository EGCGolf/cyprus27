// Tab names and column headers of the tour spreadsheet. The sheet is the only data store;
// row 1 of every tab holds these headers, data starts in row 2.
export const SPREADSHEET_ID = "1GYLn7dluDMHT6rBtZuF8osJXQDdvY9aMQkgmduSL6no";
export const SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;

export const TABS = {
  Settings: ["key", "value"],
  Announcements: ["date", "title", "message"],
  Players: ["name", "team", "handicap", "room", "photo_url", "role"],
  Courses: ["round", "date", "course", "location", "par", "yardage", "tees", "first_tee", "team_format", "image_url", "map_url", "notes"],
  Scores: ["round", "player", "front9", "back9", "points", "gross", "net"],
  RyderCup: ["round", "match", "format", "highgate", "lodge", "winner", "score"],
  Pairings: ["round", "tee_time", "group", "players"],
  Flights: ["player", "direction", "flight", "airline", "from", "to", "date", "departs", "arrives", "seat", "gate", "booking_ref"],
  Prizes: ["competition", "place", "amount"],
  Hotel: ["section", "label", "value"],
  Transport: ["date", "time", "title", "pickup", "details"],
  Auction: ["round", "player", "price", "bidders", "payout"],
  Fines: ["date", "round", "player", "reason", "amount"],
  LongDrive: ["round", "hole", "player", "yards", "in_fairway"],
  NearestPin: ["round", "hole", "player", "distance_cm"],
  Photos: ["date", "gallery", "url", "caption", "uploaded_by"],
  Highlights: ["date", "round", "title", "story", "tag"],
  Awards: ["award", "winner", "reason"],
  Itinerary: ["date", "time", "title", "location", "details"],
  Rules: ["section", "rule"],
  Checklist: ["category", "item", "notes"],
  Money: ["date", "player", "type", "item", "amount"],
} as const;

export type TabName = keyof typeof TABS;
export const TAB_NAMES = Object.keys(TABS) as TabName[];
export type RawTour = Record<TabName, string[][]>;
export type Row<T extends TabName> = Record<(typeof TABS)[T][number], string>;

export function isTabName(value: string): value is TabName {
  return Object.prototype.hasOwnProperty.call(TABS, value);
}

export function emptyRaw(): RawTour {
  const raw = {} as RawTour;
  for (const tab of TAB_NAMES) raw[tab] = [];
  return raw;
}
