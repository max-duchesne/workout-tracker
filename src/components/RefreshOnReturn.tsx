"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Preloaded screens expire after 5 minutes; refresh sooner than that on return. */
const STALE_AFTER_MS = 60_000;

/** Reload the data when the app is reopened after being in the background. */
export function RefreshOnReturn() {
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
  return null;
}
