import { SPREADSHEET_ID, TABS, TAB_NAMES, emptyRaw, type RawTour, type TabName } from "./sheet-schema";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const BASE = `${GATEWAY_URL}/spreadsheets/${SPREADSHEET_ID}`;

function authHeaders(): Record<string, string> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured");
  return {
    Authorization: `Bearer ${lovableKey}`,
    "X-Connection-Api-Key": sheetsKey,
    "Content-Type": "application/json",
  };
}

async function call(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`${BASE}${path}`, { ...init, headers: authHeaders() });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Google Sheets request failed [${response.status}]: ${body}`);
    throw new Error(`Google Sheets request failed [${response.status}]: ${body}`);
  }
  return response.json();
}

function lastColumn(tab: TabName): string {
  // Every tab has fewer than 27 columns.
  return String.fromCharCode(64 + TABS[tab].length);
}

/** One request for every tab (data rows only, header row skipped). */
export async function readAllTabs(): Promise<RawTour> {
  const query = TAB_NAMES.map((tab) => `ranges=${tab}!A2:${lastColumn(tab)}`).join("&");
  const json = (await call(`/values:batchGet?${query}`)) as {
    valueRanges?: { values?: unknown[][] }[];
  };
  const raw = emptyRaw();
  TAB_NAMES.forEach((tab, index) => {
    const rows = json.valueRanges?.[index]?.values ?? [];
    raw[tab] = rows.map((row) => row.map((cell) => String(cell ?? "")));
  });
  return raw;
}

function pad(tab: TabName, rows: string[][]): string[][] {
  const width = TABS[tab].length;
  return rows.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ""));
}

/** Replaces every data row of a tab. RAW input keeps dates and times exactly as typed. */
export async function writeTab(tab: TabName, rows: string[][]): Promise<void> {
  const col = lastColumn(tab);
  await call(`/values/${tab}!A2:${col}:clear`, { method: "POST", body: "{}" });
  if (rows.length === 0) return;
  await call(`/values/${tab}!A2:${col}${rows.length + 1}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({ values: pad(tab, rows) }),
  });
}

export async function appendToTab(tab: TabName, rows: string[][]): Promise<void> {
  if (rows.length === 0) return;
  await call(
    `/values/${tab}!A1:${lastColumn(tab)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: "POST", body: JSON.stringify({ values: pad(tab, rows) }) },
  );
}

export function passcodeMatches(candidate: string): boolean {
  const expected = process.env["ADMIN_PASSCODE"];
  if (!expected || candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ candidate.charCodeAt(i);
  return diff === 0;
}

export function passcodeConfigured(): boolean {
  return Boolean(process.env["ADMIN_PASSCODE"]);
}

/** True when a Drive file id is used as a picture somewhere in the sheet (player photo, course image, gallery). */
export async function sheetUsesFile(fileId: string): Promise<boolean> {
  const json = (await call("/values:batchGet?ranges=Players!E2:E&ranges=Courses!J2:J&ranges=Photos!C2:C")) as {
    valueRanges?: { values?: unknown[][] }[];
  };
  return (json.valueRanges ?? []).some((range) => (range.values ?? []).some((row) => String(row[0] ?? "").includes(fileId)));
}
