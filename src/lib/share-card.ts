// Draws a result card as a picture in the browser and hands it to the phone's share sheet (WhatsApp).
import type { Team } from "./tour-compute";

export type ShareRow = { pos?: string; name: string; value: string; team?: Team };
export type ShareCard = {
  kicker: string;
  title: string;
  score?: { highgate: string; lodge: string };
  rows: ShareRow[];
  footer: string;
};

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#000";
const DISPLAY = '"Barlow Condensed", "Barlow", sans-serif';
const W = 1080;
const PAD = 64;
const ROW = 84;

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export async function renderCard(card: ShareCard): Promise<Blob> {
  try {
    await Promise.all([document.fonts.load(`700 96px ${DISPLAY}`), document.fonts.load(`600 40px ${DISPLAY}`)]);
  } catch {
    // The picture falls back to the phone's own font.
  }
  const headH = 270;
  const scoreH = card.score ? 280 : 0;
  const rowsH = card.rows.length * ROW + (card.rows.length ? 48 : 0);
  const H = headH + scoreH + rowsH + 120;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the picture");
  const navy = token("--navy");
  const light = token("--navy-foreground");
  const highgate = token("--highgate");
  const silver = token("--lodge-silver");

  ctx.fillStyle = navy;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = highgate;
  ctx.fillRect(0, 0, W / 2, 14);
  ctx.fillStyle = silver;
  ctx.fillRect(W / 2, 0, W / 2, 14);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = highgate;
  ctx.font = `600 40px ${DISPLAY}`;
  ctx.fillText(fit(ctx, card.kicker.toUpperCase(), W - PAD * 2), PAD, 104);
  ctx.fillStyle = light;
  ctx.font = `700 104px ${DISPLAY}`;
  ctx.fillText(fit(ctx, card.title.toUpperCase(), W - PAD * 2), PAD, 210);

  let y = headH;
  if (card.score) {
    ctx.font = `600 44px ${DISPLAY}`;
    ctx.fillStyle = highgate;
    ctx.textAlign = "left";
    ctx.fillText("HIGHGATE", PAD, y + 20);
    ctx.fillStyle = silver;
    ctx.textAlign = "right";
    ctx.fillText("LODGE", W - PAD, y + 20);
    ctx.font = `700 190px ${DISPLAY}`;
    ctx.fillStyle = highgate;
    ctx.textAlign = "left";
    ctx.fillText(card.score.highgate, PAD, y + 200);
    ctx.fillStyle = silver;
    ctx.textAlign = "right";
    ctx.fillText(card.score.lodge, W - PAD, y + 200);
    ctx.textAlign = "left";
    y += scoreH;
  }

  if (card.rows.length) {
    ctx.fillStyle = token("--card");
    ctx.beginPath();
    ctx.roundRect(PAD / 2, y, W - PAD, card.rows.length * ROW + 16, 28);
    ctx.fill();
    card.rows.forEach((row, i) => {
      const top = y + 8 + i * ROW;
      const base = top + 56;
      if (row.team) {
        ctx.fillStyle = row.team === "Highgate" ? highgate : token("--lodge");
        ctx.fillRect(PAD / 2, top + 10, 10, ROW - 20);
      }
      ctx.fillStyle = token("--foreground");
      let x = PAD + 8;
      if (row.pos !== undefined) {
        ctx.font = `700 50px ${DISPLAY}`;
        ctx.fillText(row.pos, x, base);
        x += 110;
      }
      ctx.font = `700 54px ${DISPLAY}`;
      ctx.textAlign = "right";
      const valueWidth = ctx.measureText(row.value).width;
      ctx.fillStyle = token("--fairway");
      ctx.fillText(row.value, W - PAD - 8, base);
      ctx.textAlign = "left";
      ctx.fillStyle = token("--foreground");
      ctx.font = `600 46px ${DISPLAY}`;
      ctx.fillText(fit(ctx, row.name, W - PAD - 8 - valueWidth - 32 - x), x, base);
      if (i > 0) {
        ctx.fillStyle = token("--border");
        ctx.fillRect(PAD, top, W - PAD * 2, 2);
      }
    });
    y += rowsH;
  }

  ctx.fillStyle = light;
  ctx.globalAlpha = 0.7;
  ctx.font = `600 34px ${DISPLAY}`;
  ctx.fillText(fit(ctx, card.footer.toUpperCase(), W - PAD * 2), PAD, H - 50);
  ctx.globalAlpha = 1;

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not draw the picture"))), "image/png"));
}

/** True when this phone or browser can pass a picture to another app. */
export function canSharePictures(): boolean {
  try {
    return typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([""], "check.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

export const whatsappLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
