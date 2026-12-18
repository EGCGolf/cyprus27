import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AnnouncementForm, AuctionForm, CompetitionForm, FineForm, HighlightForm, MatchesForm, MoneyForm, PhotoForm, ScoresForm, TabEditor } from "@/components/admin/forms";
import { storePasscode, storedPasscode, useAdminWrites } from "@/components/admin/use-admin";
import { PageTitle, Panel, Segmented } from "@/components/tour/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SPREADSHEET_URL } from "@/lib/sheet-schema";
import { checkPasscode } from "@/lib/tour.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Organiser · Cyprus Golf Tour" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Admin,
});

const SECTIONS = ["Scores", "Matches", "Competitions", "Fines", "Auction", "Money", "Media", "Everything"] as const;
type Section = (typeof SECTIONS)[number];

function Admin() {
  const check = useServerFn(checkPasscode);
  const [passcode, setPasscode] = useState("");
  const [entry, setEntry] = useState("");
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState<Section>("Scores");
  const admin = useAdminWrites(passcode);

  useEffect(() => {
    const saved = storedPasscode();
    if (!saved) {
      setChecking(false);
      return;
    }
    check({ data: { passcode: saved } })
      .then((r) => (r.ok ? setPasscode(saved) : storePasscode("")))
      .catch(() => undefined)
      .finally(() => setChecking(false));
  }, [check]);

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    try {
      const result = await check({ data: { passcode: entry } });
      if (result.ok) {
        storePasscode(entry);
        setPasscode(entry);
      } else toast.error(result.error);
    } catch {
      toast.error("Could not check the passcode. Try again.");
    } finally {
      setChecking(false);
    }
  };

  if (!passcode) {
    return (
      <div className="mx-auto max-w-sm space-y-4">
        <PageTitle kicker="Organiser only" title="Tour control" />
        <Panel>
          <form onSubmit={unlock} className="space-y-3">
            <LockKeyhole className="size-8 text-muted-foreground" />
            <label htmlFor="passcode" className="block text-sm font-medium">Organiser passcode</label>
            <Input id="passcode" type="password" autoComplete="current-password" value={entry} onChange={(e) => setEntry(e.target.value)} className="h-11" />
            <Button type="submit" disabled={checking || !entry} className="h-11 w-full">{checking ? "Checking…" : "Unlock"}</Button>
          </form>
        </Panel>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle kicker="Organiser only" title="Tour control">Every save shows on the site straight away.</PageTitle>
      <Segmented label="Section" value={section} onChange={setSection} options={SECTIONS.map((s) => ({ value: s, label: s }))} />
      {section === "Scores" ? <ScoresForm admin={admin} /> : null}
      {section === "Matches" ? <MatchesForm admin={admin} /> : null}
      {section === "Competitions" ? <CompetitionForm admin={admin} /> : null}
      {section === "Fines" ? <FineForm admin={admin} /> : null}
      {section === "Auction" ? <AuctionForm admin={admin} /> : null}
      {section === "Money" ? <MoneyForm admin={admin} /> : null}
      {section === "Media" ? (
        <>
          <PhotoForm admin={admin} passcode={passcode} />
          <HighlightForm admin={admin} />
          <AnnouncementForm admin={admin} />
        </>
      ) : null}
      {section === "Everything" ? <TabEditor admin={admin} /> : null}
      <div className="flex items-center justify-between gap-3 text-sm">
        <a href={SPREADSHEET_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-fairway">
          Open the spreadsheet <ExternalLink className="size-3.5" />
        </a>
        <button type="button" onClick={() => { storePasscode(""); setPasscode(""); setEntry(""); }} className="text-muted-foreground underline-offset-4 hover:underline">Lock</button>
      </div>
    </div>
  );
}
