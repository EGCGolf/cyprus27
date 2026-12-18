import { Link, useLocation } from "@tanstack/react-router";
import { Ellipsis, Home, ListOrdered, Swords, UserRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NAV } from "@/lib/nav";
import { Logo, PlayerAvatar } from "./bits";
import { useMe, useTour } from "./tour-context";

const TABS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/leaderboard", label: "Leaders", icon: ListOrdered },
  { to: "/ryder-cup", label: "Cup", icon: Swords },
  { to: "/me", label: "Me", icon: UserRound },
] as const;

const GROUPS = ["Tournament", "Competitions", "Travel", "Trip"] as const;

function MoreMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl uppercase">All pages</SheetTitle>
          <SheetDescription className="sr-only">Every section of the tour site</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-8">
          {GROUPS.map((group) => (
            <div key={group}>
              <p className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-muted-foreground">{group}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {NAV.filter((n) => n.group === group).map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="flex flex-col items-center gap-1.5 rounded-xl border bg-card px-2 py-3 text-center text-xs font-medium hover:bg-accent"
                    activeProps={{ className: "border-fairway bg-accent" }}
                    activeOptions={{ exact: item.to === "/" }}
                  >
                    <item.icon className="size-5 text-fairway" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function Shell({ children, banner }: { children: ReactNode; banner?: string }) {
  const tour = useTour();
  const me = useMe();
  const { pathname } = useLocation();
  // The big screen view fills the whole display, without the header or tab bar.
  if (pathname === "/screen") return <>{children}</>;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-broadcast text-navy-foreground shadow-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <Logo className="size-8 shrink-0" />
            <span className="truncate font-display text-xl font-bold uppercase tracking-wide">{tour.tourName}</span>
          </Link>
          <span className="ml-auto hidden items-center gap-1.5 rounded-full bg-navy-foreground/10 px-2.5 py-1 font-display text-xs font-semibold uppercase tracking-widest sm:inline-flex">
            <span className="live-dot size-2 rounded-full bg-highgate" />
            Live
          </span>
          <Link to="/me" className="ml-auto flex items-center gap-2 text-sm sm:ml-0" aria-label="My dashboard">
            {me ? <PlayerAvatar name={me} size="sm" /> : <UserRound className="size-5" />}
          </Link>
        </div>
        <nav aria-label="Main" className="hidden border-t border-navy-foreground/10 md:block">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-1 overflow-x-auto px-3">
            {NAV.slice(0, 8).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="shrink-0 border-b-2 border-transparent px-2.5 py-2 font-display text-sm font-semibold uppercase tracking-wide text-navy-foreground/75 hover:text-navy-foreground"
                activeProps={{ className: "border-highgate text-navy-foreground" }}
                activeOptions={{ exact: item.to === "/" }}
              >
                {item.label}
              </Link>
            ))}
            <MoreMenu>
              <button type="button" className="ml-auto shrink-0 px-2.5 py-2 font-display text-sm font-semibold uppercase tracking-wide text-navy-foreground/75 hover:text-navy-foreground">
                All pages
              </button>
            </MoreMenu>
          </div>
        </nav>
      </header>

      {banner ? (
        <p role="status" className="bg-gold px-4 py-2 text-center text-sm font-medium text-gold-foreground">{banner}</p>
      ) : null}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 md:pb-12">{children}</main>

      <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur-sm md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex flex-col items-center gap-0.5 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-[11px] font-medium text-muted-foreground"
              activeProps={{ className: "text-fairway" }}
              activeOptions={{ exact: tab.to === "/" }}
            >
              <tab.icon className="size-5" />
              {tab.label}
            </Link>
          ))}
          <MoreMenu>
            <button type="button" className="flex flex-col items-center gap-0.5 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-[11px] font-medium text-muted-foreground">
              <Ellipsis className="size-5" />
              More
            </button>
          </MoreMenu>
        </div>
      </nav>
    </div>
  );
}
