import { requireUserId } from "@/lib/session";
import {
  getLogDetailsSince,
  getLogs,
  getNextWorkout,
  getSchedule,
  listRoutines,
} from "@/db/queries";
import { addDaysKey, formatLong } from "@/lib/dates";
import { getToday } from "@/lib/today";
import { abbrOf, routineCodes } from "@/lib/workout";
import { HomeScreen } from "@/components/screens/HomeScreen";

/** Workouts this recent open instantly; older ones load when tapped. */
const RECENT_DAYS = 60;

export default async function HomePage() {
  const userId = await requireUserId();
  const today = await getToday();
  const [next, routines, schedule, logs, recentLogs] = await Promise.all([
    getNextWorkout(userId, today),
    listRoutines(userId),
    getSchedule(userId),
    getLogs(userId),
    getLogDetailsSince(userId, addDaysKey(today, -RECENT_DAYS)),
  ]);

  // Logs keep the name they were saved with, so tag them by the routine's current name.
  const codes = routineCodes(routines.map((r) => r.name));
  const nameById = new Map(routines.map((r) => [r.id, r.name]));
  const codeOf = (routineId: string | null, name: string) =>
    codes.get((routineId && nameById.get(routineId)) || name) ?? abbrOf(name);

  return (
    <HomeScreen
      today={today}
      todayLong={formatLong(today)}
      next={next}
      routines={routines.map((r) => ({ id: r.id, name: r.name, code: codeOf(r.id, r.name) }))}
      schedule={schedule.map((s) => ({ ...s, code: codeOf(s.routineId, s.routineName) }))}
      logs={logs.map((l) => ({
        date: l.date,
        routineName: l.routineName,
        code: codeOf(l.routineId, l.routineName),
      }))}
      recentLogs={recentLogs}
    />
  );
}
