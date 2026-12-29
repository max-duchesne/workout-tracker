import "server-only";
import { cookies, headers } from "next/headers";
import { TIME_ZONE_COOKIE, todayKey, todayKeyIn } from "@/lib/dates";

/**
 * Today's calendar key where the user is. The server's own clock runs on UTC, which is
 * already tomorrow during a US evening. The phone reports its time zone in a cookie (see
 * RefreshOnReturn); until it has, use the one Vercel infers from the connection.
 */
export async function getToday(): Promise<string> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return (
    todayKeyIn(cookieStore.get(TIME_ZONE_COOKIE)?.value) ??
    todayKeyIn(headerStore.get("x-vercel-ip-timezone")) ??
    todayKey()
  );
}
