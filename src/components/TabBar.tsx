"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const TABS = [
  ["/", "Home"],
  ["/history", "History"],
  ["/plan", "Plan"],
] as const;

/** Preloaded tabs expire after 5 minutes; refresh sooner than that on return. */
const STALE_AFTER_MS = 60_000;

/** Reload tab data when the app is reopened after being in the background. */
function useRefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    let hiddenAt: number | null = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
      } else if (hiddenAt !== null) {
        if (Date.now() - hiddenAt > STALE_AFTER_MS) router.refresh();
        hiddenAt = null;
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
}

export function TabBar() {
  const path = usePathname();
  // Highlight the tapped tab right away, until the navigation lands.
  const [tapped, setTapped] = useState<string | null>(null);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setTapped(null);
  }
  useRefreshOnReturn();

  const current = tapped ?? path;
  const activeIdx = TABS.findIndex(([href]) =>
    href === "/" ? current === "/" : current.startsWith(href),
  );

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-5 pt-3.5"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom), 22px)",
        background:
          "linear-gradient(to top, rgba(20,19,18,.92) 42%, rgba(20,19,18,0))",
      }}
    >
      <div
        className="pointer-events-auto relative flex w-full items-center gap-0.5 rounded-full p-[5px]"
        style={{
          background: "rgba(44,42,39,.72)",
          backdropFilter: "blur(22px) saturate(180%)",
          WebkitBackdropFilter: "blur(22px) saturate(180%)",
          boxShadow:
            "0 0 0 .5px var(--color-hair), 0 8px 24px -8px rgba(0,0,0,.6), 0 2px 6px -2px rgba(0,0,0,.4)",
        }}
      >
        {activeIdx >= 0 && (
          <div
            data-tab-thumb
            className="absolute bottom-[5px] left-[5px] top-[5px] rounded-full bg-thumb transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none"
            style={{
              // A third of the bar, less its padding (2 × 5px) and gaps (2 × 2px).
              width: "calc((100% - 14px) / 3)",
              transform: `translateX(calc(${activeIdx} * (100% + 2px)))`,
              boxShadow: "0 0 0 .5px var(--color-line), 0 2px 6px -1px rgba(0,0,0,.4)",
            }}
          />
        )}
        {TABS.map(([href, label], i) => {
          const on = i === activeIdx;
          const prevOn = i - 1 === activeIdx;
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              onNavigate={() => setTapped(href)}
              aria-current={on ? "page" : undefined}
              className="relative flex h-11 flex-1 items-center justify-center rounded-full"
            >
              <div
                className="absolute bottom-3 left-0 top-3 w-px transition-colors duration-300 ease-in"
                style={{
                  background: i > 0 && !on && !prevOn ? "var(--color-hair)" : "transparent",
                }}
              />
              <span
                className="text-[15px] font-semibold tracking-tight transition-colors duration-200"
                style={{ color: on ? "var(--color-ink)" : "var(--color-muted)" }}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
