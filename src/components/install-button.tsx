import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    // Kept by the small script in the page head, which hears the browser's offer before the page is ready.
    __homewardInstall?: InstallPrompt | null;
  }
}

/** Installs Homeward like any other app; where the browser has no install offer, explains how. */
export function InstallButton({ className, label = "Install app" }: { className?: string; label?: string }) {
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    const onInstalled = () => setInstalled(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  if (installed) return null;

  return (
    <>
      <Button
        type="button"
        className={cn("bg-accent text-accent-foreground hover:bg-accent/90", className)}
        onClick={() => {
          const offer = window.__homewardInstall;
          if (!offer) {
            setHelpOpen(true);
            return;
          }
          void offer.prompt().then(() => {
            window.__homewardInstall = null;
          });
        }}
      >
        <Download className="size-4" aria-hidden="true" />
        {label}
      </Button>
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Install Homeward</DialogTitle>
            <DialogDescription>
              Your browser installs apps from its own menu. It takes a few seconds.
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-3 text-sm leading-relaxed">
            <li>
              <span className="font-medium">iPhone or iPad (Safari): </span>
              tap the Share button, then “Add to Home Screen”.
            </li>
            <li>
              <span className="font-medium">Android (Chrome): </span>
              open the ⋮ menu, then “Install app” or “Add to Home screen”.
            </li>
            <li>
              <span className="font-medium">Computer (Chrome or Edge): </span>
              click the install icon at the right of the address bar.
            </li>
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
