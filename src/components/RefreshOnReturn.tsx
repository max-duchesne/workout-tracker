"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TIME_ZONE_COOKIE, todayKey } from "@/lib/dates";

/** Preloaded screens expire after 5 minutes; refresh sooner than that on return. */
const STALE_AFTER_MS = 60_000;
const ONE_YEAR_S = 31_536_000;

/** Tell the server which time zone "today" is in. Returns whether that changed. */
function reportTimeZone(): boolean {
  const entry = `${TIME_ZONE_COOKIE}=${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
  if (document.cookie.split("; ").includes(entry)) return false;
  document.cookie = `${entry}; path=/; max-age=${ONE_YEAR_S}; samesite=lax`;
  return true;
}

/** Reload the data when the app is reopened later, on a new day, or in a new time zone. */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    if (reportTimeZone()) router.refresh();

    let hidden: { at: number; day: string } | null = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hidden = { at: Date.now(), day: todayKey() };
      } else if (hidden) {
        const moved = reportTimeZone();
        const stale = Date.now() - hidden.at > STALE_AFTER_MS;
        if (moved || stale || todayKey() !== hidden.day) router.refresh();
        hidden = null;
      }
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
  return null;
}
