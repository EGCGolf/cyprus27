// Trip photos live in one private Google Drive folder; the site reads them through this module.
export const PHOTO_FOLDER_ID = "1D4ShNPuqbPbp8ZlonGptyTi3u7cRpoCH";
const GATEWAY = "https://connector-gateway.lovable.dev/google_drive";

function authHeaders(): Record<string, string> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const driveKey = process.env["GOOGLE_DRIVE_API_KEY"];
  if (!lovableKey || !driveKey) throw new Error("Google Drive connection is not configured");
  return { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": driveKey };
}

async function fail(response: Response): Promise<never> {
  const body = await response.text();
  console.error(`Google Drive request failed [${response.status}]: ${body}`);
  throw new Error(`Google Drive request failed [${response.status}]: ${body}`);
}

/** Saves a JPEG into the photo folder and returns its Drive file id. */
export async function uploadPhoto(name: string, bytes: Uint8Array): Promise<string> {
  const boundary = `tour-${Date.now().toString(36)}`;
  const encoder = new TextEncoder();
  const metadata = JSON.stringify({ name, parents: [PHOTO_FOLDER_ID], mimeType: "image/jpeg" });
  const head = encoder.encode(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: image/jpeg\r\n\r\n`,
  );
  const tail = encoder.encode(`\r\n--${boundary}--`);
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0);
  body.set(bytes, head.length);
  body.set(tail, head.length + bytes.length);
  const response = await fetch(`${GATEWAY}/upload/drive/v3/files?uploadType=multipart&fields=id`, {
    method: "POST",
    headers: { ...authHeaders(), "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!response.ok) await fail(response);
  const json = (await response.json()) as { id?: string };
  if (!json.id) throw new Error("Google Drive did not return a file id");
  return json.id;
}

/** Streams a photo, but only if it is an image in the tour's photo folder or one the sheet itself points at. */
export async function fetchPhoto(fileId: string, usedInSheet: () => Promise<boolean>): Promise<Response | null> {
  const meta = await fetch(`${GATEWAY}/drive/v3/files/${fileId}?fields=parents,mimeType,trashed`, { headers: authHeaders() });
  if (meta.status === 404) return null;
  if (!meta.ok) await fail(meta);
  const info = (await meta.json()) as { parents?: string[]; mimeType?: string; trashed?: boolean };
  if (info.trashed || !info.mimeType?.startsWith("image/")) return null;
  if (!info.parents?.includes(PHOTO_FOLDER_ID) && !(await usedInSheet())) return null;
  const media = await fetch(`${GATEWAY}/drive/v3/files/${fileId}?alt=media`, { headers: authHeaders() });
  if (!media.ok) await fail(media);
  return new Response(media.body, {
    headers: { "Content-Type": info.mimeType, "Cache-Control": "public, max-age=604800" },
  });
}
