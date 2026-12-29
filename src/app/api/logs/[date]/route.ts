import { getLogDetail } from "@/db/queries";
import { isDateKey } from "@/lib/dates";
import { getCurrentUser } from "@/lib/session";

/** One completed workout, for the ones too old to be sent with the home screen. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ date: string }> },
) {
  const user = await getCurrentUser();
  if (!user?.id) return Response.json({ error: "Not signed in" }, { status: 401 });

  const { date } = await params;
  const log = isDateKey(date) ? await getLogDetail(user.id, date) : null;
  if (!log) return Response.json({ error: "Not found" }, { status: 404 });

  return Response.json(log, { headers: { "Cache-Control": "private, no-store" } });
}
