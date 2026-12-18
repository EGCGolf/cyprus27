import { Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { canSharePictures, renderCard, whatsappLink, type ShareCard } from "@/lib/share-card";

/** Sends a result to WhatsApp: as a picture where the phone allows it, otherwise as a text message. */
export function ShareButton({ card, text, label = "Share to WhatsApp", className }: { card: () => ShareCard; text: () => string; label?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const share = async () => {
    const message = `${text()}\n${window.location.origin}${window.location.pathname}`;
    if (!canSharePictures()) {
      window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
      return;
    }
    setBusy(true);
    try {
      const blob = await renderCard(card());
      await navigator.share({ files: [new File([blob], "cyprus-golf-tour.png", { type: "image/png" })], text: message });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Could not share the picture. Sending it as a message instead.");
      window.open(whatsappLink(message), "_blank", "noopener,noreferrer");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button type="button" variant="outline" onClick={share} disabled={busy} className={className}>
      <Share2 /> {busy ? "Preparing…" : label}
    </Button>
  );
}
