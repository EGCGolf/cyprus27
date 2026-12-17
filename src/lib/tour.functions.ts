import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { emptyRaw, isTabName, type RawTour } from "./sheet-schema";
import {
  appendToTab,
  passcodeConfigured,
  passcodeMatches,
  readAllTabs,
  writeTab,
} from "./sheets.server";
import { uploadPhoto } from "./drive.server";

export type TourPayload = { ok: boolean; raw: RawTour; error: string };

export const getTourData = createServerFn({ method: "GET" }).handler(
  async (): Promise<TourPayload> => {
    try {
      return { ok: true, raw: await readAllTabs(), error: "" };
    } catch (error) {
      console.error(error);
      return { ok: false, raw: emptyRaw(), error: "Live data is unavailable right now." };
    }
  },
);

const rowsSchema = z.array(z.array(z.string().max(4000)).max(20)).max(600);
const writeSchema = z.object({
  passcode: z.string().min(1).max(200),
  tab: z.string().refine(isTabName, "Unknown tab"),
  rows: rowsSchema,
});

export type AdminResult = { ok: boolean; error: string };

export const checkPasscode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ passcode: z.string().max(200) }).parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!passcodeConfigured()) return { ok: false, error: "No organiser passcode has been set yet." };
    if (!passcodeMatches(data.passcode)) return { ok: false, error: "Wrong passcode." };
    return { ok: true, error: "" };
  });

export const saveTabRows = createServerFn({ method: "POST" })
  .inputValidator((d) => writeSchema.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!passcodeMatches(data.passcode)) return { ok: false, error: "Wrong passcode." };
    if (!isTabName(data.tab)) return { ok: false, error: "Unknown tab." };
    try {
      await writeTab(data.tab, data.rows);
      return { ok: true, error: "" };
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The spreadsheet could not be updated. Try again." };
    }
  });

export const appendTabRows = createServerFn({ method: "POST" })
  .inputValidator((d) => writeSchema.parse(d))
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!passcodeMatches(data.passcode)) return { ok: false, error: "Wrong passcode." };
    if (!isTabName(data.tab)) return { ok: false, error: "Unknown tab." };
    try {
      await appendToTab(data.tab, data.rows);
      return { ok: true, error: "" };
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The spreadsheet could not be updated. Try again." };
    }
  });

const GALLERY_MAX = 40;

/** Organiser photo upload: the browser shrinks the picture first, then it is saved to Drive and listed in the Photos tab. */
export const addPhoto = createServerFn({ method: "POST" })
  .inputValidator((d) => {
    if (!(d instanceof FormData)) throw new Error("Expected form data");
    const file = d.get("file");
    if (!(file instanceof File)) throw new Error("No photo attached");
    if (file.size > 3_000_000) throw new Error("Photo is too large");
    const fields = z
      .object({
        passcode: z.string().min(1).max(200),
        gallery: z.string().min(1).max(GALLERY_MAX),
        caption: z.string().max(300),
        uploadedBy: z.string().max(80),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .parse({
        passcode: d.get("passcode"),
        gallery: d.get("gallery"),
        caption: d.get("caption") ?? "",
        uploadedBy: d.get("uploadedBy") ?? "",
        date: d.get("date"),
      });
    return { ...fields, file };
  })
  .handler(async ({ data }): Promise<AdminResult> => {
    if (!passcodeMatches(data.passcode)) return { ok: false, error: "Wrong passcode." };
    try {
      const bytes = new Uint8Array(await data.file.arrayBuffer());
      const id = await uploadPhoto(`${data.date} ${data.gallery} ${Date.now()}.jpg`, bytes);
      await appendToTab("Photos", [[data.date, data.gallery, `/api/photos/${id}`, data.caption, data.uploadedBy]]);
      return { ok: true, error: "" };
    } catch (error) {
      console.error(error);
      return { ok: false, error: "The photo could not be saved. Try again." };
    }
  });
