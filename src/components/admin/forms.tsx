import { useServerFn } from "@tanstack/react-start";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Empty, Panel, Segmented } from "@/components/tour/bits";
import { cyprusClock, useTour } from "@/components/tour/tour-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TABS, TAB_NAMES, type TabName } from "@/lib/sheet-schema";
import { addPhoto } from "@/lib/tour.functions";
import { fmtMoney, key, num } from "@/lib/tour-compute";
import { cn } from "@/lib/utils";
import type { AdminWrites } from "./use-admin";

const today = () => cyprusClock(new Date()).date;
const selectClass = "h-10 w-full rounded-md border border-input bg-card px-2 text-base";

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function PlayerSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const { players } = useTour();
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
      <option value="">Choose player…</option>
      {players.map((p) => (
        <option key={p.name} value={p.name}>{p.name}</option>
      ))}
    </select>
  );
}

function RoundPicker({ round, setRound }: { round: number; setRound: (r: number) => void }) {
  const { rounds } = useTour();
  return <Segmented label="Round" value={round} onChange={setRound} options={rounds.map((r) => ({ value: r, label: `Round ${r}` }))} />;
}

function useDefaultRound() {
  const tour = useTour();
  return useState(tour.rounds.find((r) => !tour.playedRounds.includes(r)) ?? tour.rounds.at(-1) ?? 1);
}

// ---- Scores: one screen for all 20 cards ----------------------------------
export function ScoresForm({ admin }: { admin: AdminWrites }) {
  const tour = useTour();
  const [round, setRound] = useDefaultRound();
  const [cards, setCards] = useState<Record<string, { front9: string; back9: string; gross: string }>>({});
  useEffect(() => {
    const next: typeof cards = {};
    for (const row of tour.raw.Scores) {
      if (num(row[0]) === round && row[1]) next[key(row[1])] = { front9: row[2] ?? "", back9: row[3] ?? "", gross: row[5] ?? "" };
    }
    setCards(next);
  }, [round, tour.raw.Scores]);
  const set = (name: string, field: "front9" | "back9" | "gross", value: string) =>
    setCards((c) => ({ ...c, [key(name)]: { front9: "", back9: "", gross: "", ...c[key(name)], [field]: value.replace(/[^\d]/g, "") } }));
  const save = () => {
    const others = tour.raw.Scores.filter((row) => num(row[0]) !== round);
    const mine = tour.players.flatMap((p) => {
      const c = cards[key(p.name)];
      if (!c || (c.front9 === "" && c.back9 === "")) return [];
      const total = (num(c.front9) ?? 0) + (num(c.back9) ?? 0);
      return [[round, p.name, c.front9, c.back9, total, c.gross, ""]];
    });
    return admin.replaceTab("Scores", [...others, ...mine], `Round ${round} scores saved`);
  };
  return (
    <Panel title="Enter scores">
      <RoundPicker round={round} setRound={setRound} />
      <p className="my-2 text-sm text-muted-foreground">Stableford points for the front and back nine. The total, positions and countback work themselves out.</p>
      <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_3rem] items-center gap-x-2 gap-y-1.5 text-sm">
        <span className="text-xs text-muted-foreground">Player</span>
        <span className="text-center text-xs text-muted-foreground">Front 9</span>
        <span className="text-center text-xs text-muted-foreground">Back 9</span>
        <span className="text-right text-xs text-muted-foreground">Total</span>
        {tour.players.map((p) => {
          const c = cards[key(p.name)];
          const total = c && (c.front9 !== "" || c.back9 !== "") ? (num(c.front9) ?? 0) + (num(c.back9) ?? 0) : null;
          return (
            <div key={p.name} className="contents">
              <span className={cn("truncate border-l-4 pl-2", p.team === "Highgate" ? "border-highgate" : "border-lodge")}>{p.name}</span>
              <Input inputMode="numeric" aria-label={`${p.name} front 9`} value={c?.front9 ?? ""} onChange={(e) => set(p.name, "front9", e.target.value)} className="h-10 px-1 text-center" />
              <Input inputMode="numeric" aria-label={`${p.name} back 9`} value={c?.back9 ?? ""} onChange={(e) => set(p.name, "back9", e.target.value)} className="h-10 px-1 text-center" />
              <span className="tabular text-right font-display text-lg font-bold">{total ?? "–"}</span>
            </div>
          );
        })}
      </div>
      <Button onClick={save} disabled={admin.busy} className="mt-4 h-11 w-full">Save Round {round} scores</Button>
    </Panel>
  );
}

// ---- Matches: tap the winner ----------------------------------------------
export function MatchesForm({ admin }: { admin: AdminWrites }) {
  const tour = useTour();
  const [round, setRound] = useDefaultRound();
  const rows = tour.raw.RyderCup.map((row, index) => ({ row, index })).filter(({ row }) => num(row[0]) === round);
  const setWinner = (index: number, winner: string) => {
    const next = tour.raw.RyderCup.map((row, i) => {
      if (i !== index) return row;
      const copy = Array.from({ length: 7 }, (_, c) => row[c] ?? "");
      copy[5] = copy[5] === winner ? "" : winner;
      return copy;
    });
    return admin.replaceTab("RyderCup", next, "Match result saved");
  };
  return (
    <Panel title="Match results">
      <RoundPicker round={round} setRound={setRound} />
      <p className="my-2 text-sm text-muted-foreground">
        Tap the winner. Tap again to clear. {round === tour.finalRound ? "Final day: each win is worth 2 points." : "Each win is worth 1 point."}
      </p>
      {rows.length === 0 ? <Empty>No matches set for Round {round}. Add them in "Edit any tab" → RyderCup.</Empty> : null}
      <div className="space-y-2">
        {rows.map(({ row, index }) => (
          <div key={index} className="rounded-lg border p-2">
            <p className="mb-1.5 text-sm">
              <strong>Match {row[1]}</strong> · {row[3]} <span className="text-muted-foreground">v</span> {row[4]}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(["Highgate", "Halved", "Lodge"] as const).map((w) => (
                <Button key={w} type="button" variant={row[5] === w ? "default" : "outline"} aria-pressed={row[5] === w} disabled={admin.busy} onClick={() => setWinner(index, w)} className="h-11">
                  {w === "Halved" ? "Draw" : w}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ---- Quick add forms ------------------------------------------------------
const OFFENCES = ["Too drunk", "Not on time", "Looks scruffy"];

export function FineForm({ admin }: { admin: AdminWrites }) {
  const [player, setPlayer] = useState("");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("5");
  const [round, setRound] = useDefaultRound();
  const submit = async () => {
    const ok = await admin.addRows("Fines", [[today(), round, player, reason, amount]], `Fine recorded for ${player}`);
    if (ok) {
      setPlayer("");
      setReason("");
    }
  };
  return (
    <Panel title="Record a fine">
      <div className="space-y-3">
        <RoundPicker round={round} setRound={setRound} />
        <Field label="Player"><PlayerSelect label="Fined player" value={player} onChange={setPlayer} /></Field>
        <div className="flex flex-wrap gap-1.5">
          {OFFENCES.map((o) => (
            <Button key={o} type="button" size="sm" variant={reason === o ? "default" : "outline"} onClick={() => setReason(o)}>{o}</Button>
          ))}
        </div>
        <Field label="Offence"><Input aria-label="Offence" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Or type a custom offence" className="h-10" /></Field>
        <Field label="Amount"><Input aria-label="Fine amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10" /></Field>
        <Button onClick={submit} disabled={admin.busy || !player || !reason || num(amount) === null} className="h-11 w-full">Record fine</Button>
      </div>
    </Panel>
  );
}

export function CompetitionForm({ admin }: { admin: AdminWrites }) {
  const [kind, setKind] = useState<"pin" | "drive">("pin");
  const [round, setRound] = useDefaultRound();
  const [player, setPlayer] = useState("");
  const [hole, setHole] = useState("");
  const [distance, setDistance] = useState("");
  const [fairway, setFairway] = useState(true);
  const submit = async () => {
    const ok =
      kind === "pin"
        ? await admin.addRows("NearestPin", [[round, hole, player, distance]], "Nearest the pin recorded")
        : await admin.addRows("LongDrive", [[round, hole, player, distance, fairway ? "yes" : "no"]], "Drive recorded");
    if (ok) {
      setPlayer("");
      setDistance("");
    }
  };
  return (
    <Panel title="Nearest the pin / longest drive">
      <div className="space-y-3">
        <Segmented label="Competition" value={kind} onChange={setKind} options={[{ value: "pin", label: "Nearest the pin" }, { value: "drive", label: "Longest drive" }]} />
        <RoundPicker round={round} setRound={setRound} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hole"><Input aria-label="Hole" inputMode="numeric" value={hole} onChange={(e) => setHole(e.target.value)} className="h-10" /></Field>
          <Field label={kind === "pin" ? "Distance (cm)" : "Distance (yards)"}><Input aria-label="Distance" inputMode="numeric" value={distance} onChange={(e) => setDistance(e.target.value)} className="h-10" /></Field>
        </div>
        <Field label="Player"><PlayerSelect label="Competition player" value={player} onChange={setPlayer} /></Field>
        {kind === "drive" ? (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={fairway} onChange={(e) => setFairway(e.target.checked)} className="size-5" />
            Finished in the fairway (otherwise it doesn't count)
          </label>
        ) : null}
        <Button onClick={submit} disabled={admin.busy || !player || !hole || num(distance) === null} className="h-11 w-full">Save</Button>
      </div>
    </Panel>
  );
}

export function AuctionForm({ admin }: { admin: AdminWrites }) {
  const tour = useTour();
  const [round, setRound] = useDefaultRound();
  const [player, setPlayer] = useState("");
  const [price, setPrice] = useState("");
  const [bidders, setBidders] = useState<string[]>([]);
  const toggle = (name: string) => setBidders((b) => (b.includes(name) ? b.filter((n) => n !== name) : b.length < 3 ? [...b, name] : b));
  const lots = tour.raw.Auction.map((row, index) => ({ row, index })).filter(({ row }) => num(row[0]) === round);
  const [payouts, setPayouts] = useState<Record<number, string>>({});
  const add = async () => {
    const ok = await admin.addRows("Auction", [[round, player, price, bidders.join(", "), ""]], `${player} sold`);
    if (ok) {
      setPlayer("");
      setPrice("");
      setBidders([]);
    }
  };
  const savePayouts = () =>
    admin.replaceTab(
      "Auction",
      tour.raw.Auction.map((row, i) => {
        const copy = Array.from({ length: 5 }, (_, c) => row[c] ?? "");
        if (num(row[0]) === round) copy[4] = payouts[i] ?? (copy[4] || "0");
        return copy;
      }),
      `Round ${round} payouts saved`,
    );
  return (
    <Panel title="Auction">
      <div className="space-y-3">
        <RoundPicker round={round} setRound={setRound} />
        <Field label="Golfer sold"><PlayerSelect label="Golfer sold" value={player} onChange={setPlayer} /></Field>
        <Field label="Price"><Input aria-label="Price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className="h-10" /></Field>
        <Field label={`Bidder${bidders.length > 1 ? "s" : ""} (up to 3 for a joint bid; price and winnings split evenly)`}>
          <div className="flex flex-wrap gap-1.5">
            {tour.players.map((p) => (
              <Button key={p.name} type="button" size="sm" variant={bidders.includes(p.name) ? "default" : "outline"} aria-pressed={bidders.includes(p.name)} onClick={() => toggle(p.name)}>
                {p.name}
              </Button>
            ))}
          </div>
        </Field>
        <Button onClick={add} disabled={admin.busy || !player || bidders.length === 0 || num(price) === null} className="h-11 w-full">Add purchase</Button>
        {lots.length ? (
          <div className="border-t pt-3">
            <p className="mb-2 text-sm font-semibold">Round {round} payouts</p>
            <p className="mb-2 text-xs text-muted-foreground">Enter what each golfer paid out. Blank counts as nothing.</p>
            <div className="space-y-1.5">
              {lots.map(({ row, index }) => (
                <div key={index} className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2 text-sm">
                  <span className="truncate">{row[1]} <span className="text-muted-foreground">({row[2]}, {row[3]})</span></span>
                  <Input aria-label={`Payout for ${row[1]}`} inputMode="decimal" value={payouts[index] ?? row[4] ?? ""} onChange={(e) => setPayouts((p) => ({ ...p, [index]: e.target.value }))} className="h-10 text-right" />
                </div>
              ))}
            </div>
            <Button variant="secondary" onClick={savePayouts} disabled={admin.busy} className="mt-3 h-11 w-full">Save payouts</Button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}

// ---- Money: payments in, payouts and extra charges --------------------------
const MONEY_TYPES = [
  { value: "Paid", label: "Paid in", hint: "The player has paid you" },
  { value: "Paid out", label: "Paid out", hint: "You have paid the player" },
  { value: "Due", label: "Charge", hint: "The player owes this" },
  { value: "Won", label: "Winnings", hint: "Extra winnings owed to the player" },
] as const;

export function MoneyForm({ admin }: { admin: AdminWrites }) {
  const tour = useTour();
  const [type, setType] = useState<(typeof MONEY_TYPES)[number]["value"]>("Paid");
  const [player, setPlayer] = useState("");
  const [item, setItem] = useState("");
  const [amount, setAmount] = useState("");
  const account = player && player !== "All" ? tour.money.of(player) : null;
  const submit = async () => {
    const ok = await admin.addRows("Money", [[today(), player, type, item, amount]], `${MONEY_TYPES.find((t) => t.value === type)?.label} recorded`);
    if (ok) {
      setPlayer("");
      setItem("");
      setAmount("");
    }
  };
  return (
    <Panel title="Money">
      <div className="space-y-3">
        <Segmented label="Type" value={type} onChange={setType} options={MONEY_TYPES.map((t) => ({ value: t.value, label: t.label }))} />
        <p className="text-sm text-muted-foreground">{MONEY_TYPES.find((t) => t.value === type)?.hint}. Fines, auction stakes and prize money are added automatically.</p>
        <Field label="Player">
          <select aria-label="Money player" value={player} onChange={(e) => setPlayer(e.target.value)} className={selectClass}>
            <option value="">Choose player…</option>
            {type === "Due" ? <option value="All">Everyone</option> : null}
            {tour.players.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
        </Field>
        {account ? (
          <p className="text-sm">
            {account.balance < 0 ? `Owes ${fmtMoney(-account.balance, tour.currency)}` : account.balance > 0 ? `Is owed ${fmtMoney(account.balance, tour.currency)}` : "All square"}
            {account.balance !== 0 ? (
              <button type="button" className="ml-2 font-medium text-fairway underline-offset-4 hover:underline" onClick={() => { setType(account.balance < 0 ? "Paid" : "Paid out"); setAmount(String(Math.abs(account.balance))); }}>
                Use this amount
              </button>
            ) : null}
          </p>
        ) : null}
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
          <Field label="What for (optional)"><Input aria-label="What for" value={item} onChange={(e) => setItem(e.target.value)} placeholder="Competition fee, cash, lost balls…" className="h-10" /></Field>
          <Field label="Amount"><Input aria-label="Money amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10" /></Field>
        </div>
        <Button onClick={submit} disabled={admin.busy || !player || (num(amount) ?? 0) <= 0} className="h-11 w-full">Save</Button>
      </div>
    </Panel>
  );
}

export function HighlightForm({ admin }: { admin: AdminWrites }) {
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [tag, setTag] = useState("Key highlight");
  const [round, setRound] = useDefaultRound();
  const submit = async () => {
    const ok = await admin.addRows("Highlights", [[today(), round, title, story, tag]], "Highlight published");
    if (ok) {
      setTitle("");
      setStory("");
    }
  };
  return (
    <Panel title="Daily highlight">
      <div className="space-y-3">
        <RoundPicker round={round} setRound={setRound} />
        <Segmented label="Type" value={tag} onChange={setTag} options={["Daily write-up", "Funny story", "Best moment", "Key highlight"].map((t) => ({ value: t, label: t }))} />
        <Field label="Headline"><Input aria-label="Headline" value={title} onChange={(e) => setTitle(e.target.value)} className="h-10" /></Field>
        <Field label="Story"><Textarea aria-label="Story" value={story} onChange={(e) => setStory(e.target.value)} rows={5} /></Field>
        <Button onClick={submit} disabled={admin.busy || !title} className="h-11 w-full">Publish</Button>
      </div>
    </Panel>
  );
}

export function AnnouncementForm({ admin }: { admin: AdminWrites }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const submit = async () => {
    const ok = await admin.addRows("Announcements", [[today(), title, message]], "Announcement posted");
    if (ok) {
      setTitle("");
      setMessage("");
    }
  };
  return (
    <Panel title="Announcement">
      <div className="space-y-3">
        <Field label="Title"><Input aria-label="Announcement title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-10" /></Field>
        <Field label="Message"><Textarea aria-label="Announcement message" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} /></Field>
        <Button onClick={submit} disabled={admin.busy || !title} className="h-11 w-full">Post to home page</Button>
      </div>
    </Panel>
  );
}

// ---- Photos: shrunk on the phone, saved to Google Drive -------------------
const GALLERIES = ["Travel Day", "Round 1", "Round 2", "Round 3", "Round 4", "Awards Night", "Team Photos", "General Photos"];

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not read photo"))), "image/jpeg", 0.82));
}

export function PhotoForm({ admin, passcode }: { admin: AdminWrites; passcode: string }) {
  const upload = useServerFn(addPhoto);
  const [gallery, setGallery] = useState("General Photos");
  const [caption, setCaption] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState("");
  const submit = async () => {
    let done = 0;
    for (const file of files) {
      setProgress(`Uploading ${done + 1} of ${files.length}…`);
      const ok = await admin.run(`Photo ${done + 1} of ${files.length} added`, async () => {
        const form = new FormData();
        form.set("file", new File([await shrink(file)], "photo.jpg", { type: "image/jpeg" }));
        form.set("passcode", passcode);
        form.set("gallery", gallery);
        form.set("caption", caption);
        form.set("uploadedBy", "");
        form.set("date", today());
        return upload({ data: form });
      });
      if (!ok) break;
      done += 1;
    }
    setProgress("");
    if (done === files.length) {
      setFiles([]);
      setCaption("");
    }
  };
  return (
    <Panel title="Upload photos">
      <div className="space-y-3">
        <Field label="Gallery">
          <select aria-label="Gallery" value={gallery} onChange={(e) => setGallery(e.target.value)} className={selectClass}>
            {GALLERIES.map((g) => <option key={g}>{g}</option>)}
          </select>
        </Field>
        <Field label="Photos">
          <Input aria-label="Choose photos" type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} className="h-11 py-2" />
        </Field>
        <Field label="Caption (optional)"><Input aria-label="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} className="h-10" /></Field>
        <Button onClick={submit} disabled={admin.busy || files.length === 0} className="h-11 w-full">
          {progress || (files.length ? `Upload ${files.length} photo${files.length === 1 ? "" : "s"}` : "Upload")}
        </Button>
        <p className="text-xs text-muted-foreground">Photos are saved in your "Cyprus Golf Tour – Photos" folder in Google Drive.</p>
      </div>
    </Panel>
  );
}

// ---- Edit any tab: flights, hotel, transport, pairings, awards… ----------
export function TabEditor({ admin }: { admin: AdminWrites }) {
  const tour = useTour();
  const [tab, setTab] = useState<TabName>("Pairings");
  const headers = TABS[tab] as readonly string[];
  const [rows, setRows] = useState<string[][]>([]);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (dirty) return;
    setRows(tour.raw[tab].map((row) => headers.map((_, i) => row[i] ?? "")));
  }, [tab, tour.raw, dirty, headers]);
  const edit = (r: number, c: number, value: string) => {
    setDirty(true);
    setRows((all) => all.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? value : cell)) : row)));
  };
  const save = async () => {
    const ok = await admin.replaceTab(tab, rows.filter((row) => row.some((c) => c.trim() !== "")), `${tab} saved`);
    if (ok) setDirty(false);
  };
  return (
    <Panel title="Edit any tab">
      <div className="space-y-3">
        <select aria-label="Spreadsheet tab" value={tab} onChange={(e) => { setDirty(false); setTab(e.target.value as TabName); }} className={selectClass}>
          {TAB_NAMES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <div className="space-y-2">
          {rows.map((row, r) => (
            <details key={r} className="rounded-lg border">
              <summary className="cursor-pointer truncate px-3 py-2 text-sm">{row.filter(Boolean).slice(0, 4).join(" · ") || "New row"}</summary>
              <div className="grid gap-2 border-t p-3 sm:grid-cols-2">
                {headers.map((h, c) => (
                  <Field key={h} label={h}>
                    <Input aria-label={`${h}, row ${r + 1}`} value={row[c] ?? ""} onChange={(e) => edit(r, c, e.target.value)} className="h-10" />
                  </Field>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => { setDirty(true); setRows((all) => all.filter((_, i) => i !== r)); }} className="justify-self-start text-destructive">
                  <Trash2 /> Remove row
                </Button>
              </div>
            </details>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => { setDirty(true); setRows((all) => [...all, headers.map(() => "")]); }} className="h-11"><Plus /> Add row</Button>
          <Button onClick={save} disabled={admin.busy || !dirty} className="h-11">Save {tab}</Button>
        </div>
      </div>
    </Panel>
  );
}
