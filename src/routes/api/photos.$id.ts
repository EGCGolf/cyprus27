import { createFileRoute } from "@tanstack/react-router";
import { fetchPhoto } from "@/lib/drive.server";
import { sheetUsesFile } from "@/lib/sheets.server";

// Serves a picture from the organiser's Drive without sharing it publicly: only images in the
// tour photo folder, or ones the spreadsheet itself links to, are returned.
export const Route = createFileRoute("/api/photos/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!/^[A-Za-z0-9_-]{10,80}$/.test(params.id)) return new Response("Not found", { status: 404 });
        try {
          return (await fetchPhoto(params.id, () => sheetUsesFile(params.id))) ?? new Response("Not found", { status: 404 });
        } catch {
          return new Response("Photo unavailable", { status: 502 });
        }
      },
    },
  },
});
