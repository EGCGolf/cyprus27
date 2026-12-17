import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import type { TabName } from "@/lib/sheet-schema";
import { TOUR_QUERY_KEY } from "@/lib/tour-queries";
import { appendTabRows, saveTabRows } from "@/lib/tour.functions";

const KEY = "cyprus-golf-tour.organiser";
export function storedPasscode(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
export function storePasscode(value: string) {
  try {
    if (value) window.localStorage.setItem(KEY, value);
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the passcode then lasts for this visit only.
  }
}

type Cell = string | number;
const toStrings = (rows: Cell[][]) => rows.map((row) => row.map((c) => String(c)));

/** Write helpers for the organiser area; every save refreshes the whole site. */
export function useAdminWrites(passcode: string) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveTabRows);
  const append = useServerFn(appendTabRows);
  const [busy, setBusy] = useState(false);

  const run = useCallback(
    async (label: string, action: () => Promise<{ ok: boolean; error: string }>) => {
      setBusy(true);
      try {
        const result = await action();
        if (!result.ok) {
          toast.error(result.error);
          return false;
        }
        await queryClient.invalidateQueries({ queryKey: TOUR_QUERY_KEY });
        toast.success(label);
        return true;
      } catch {
        toast.error("Could not save. Check your signal and try again.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [queryClient],
  );

  return {
    busy,
    run,
    replaceTab: (tab: TabName, rows: Cell[][], label: string) => run(label, () => save({ data: { passcode, tab, rows: toStrings(rows) } })),
    addRows: (tab: TabName, rows: Cell[][], label: string) => run(label, () => append({ data: { passcode, tab, rows: toStrings(rows) } })),
  };
}
export type AdminWrites = ReturnType<typeof useAdminWrites>;
