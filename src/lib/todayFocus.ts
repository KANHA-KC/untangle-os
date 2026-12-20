/**
 * How Today adapts to the person: the priority count they chose in setup ("How much time do you
 * have today?") and the energy level they set on the slider.
 *
 * The small routine (finish the number of priorities that fits today) is kept separate from the
 * ambitious list (every priority written down). Finishing the routine counts as a done day.
 */

export type EnergyZone = "low" | "mid" | "high";
export type PriorityLimit = 1 | 2 | 3;

export const DEFAULT_PRIORITY_LIMIT: PriorityLimit = 3;

export const TIME_OPTIONS: { limit: PriorityLimit; label: string; hint: string }[] = [
  { limit: 1, label: "Under 1 hour", hint: "1 priority" },
  { limit: 2, label: "1 to 3 hours", hint: "2 priorities" },
  { limit: 3, label: "More than 3 hours", hint: "3 priorities" },
];

export function isPriorityLimit(v: unknown): v is PriorityLimit {
  return v === 1 || v === 2 || v === 3;
}

export function energyZoneOf(level: number): EnergyZone {
  return level <= 33 ? "low" : level <= 66 ? "mid" : "high";
}

/** Low energy shrinks the day to 1 priority; otherwise the person's own choice applies. */
export function effectivePriorityLimit(
  limit: PriorityLimit | undefined,
  zone: EnergyZone
): PriorityLimit {
  const chosen = isPriorityLimit(limit) ? limit : DEFAULT_PRIORITY_LIMIT;
  return zone === "low" ? 1 : chosen;
}

/** How many priorities must be done for the day to count as done. */
export function dailyTargetFor(priorityCount: number, effectiveLimit: PriorityLimit): number {
  return Math.max(1, Math.min(priorityCount, effectiveLimit));
}

export interface FocusCopyInput {
  priorityCount: number;
  doneCount: number;
  target: number;
  zone: EnergyZone;
}

/** The one-line nudge above the priority list. */
export function focusCopy({ priorityCount, doneCount, target, zone }: FocusCopyInput): string {
  if (priorityCount === 0) return "Add the tasks that matter most today.";
  const goalReached = doneCount >= target;
  if (goalReached) {
    if (zone === "low") return "That is enough for a low-energy day. You can stop here.";
    return target < priorityCount
      ? `Goal done: ${target} of ${priorityCount} priorities. The rest can wait.`
      : "Goal done. You did all your priorities today.";
  }
  if (zone === "low") return "Low energy today. Do only P1. That is enough.";
  if (doneCount === 0) {
    return zone === "high" ? "Good energy. Start with P1 now." : "Start with 1 small task.";
  }
  const left = target - doneCount;
  return `Good progress. ${left} more for today.`;
}

/** What the energy card says Today will do at this level. */
export function energyEffectCopy(zone: EnergyZone): string {
  if (zone === "low") return "Today shows only your next priority.";
  if (zone === "high") return "Good time for a project step too.";
  return "Today shows all your priorities.";
}
