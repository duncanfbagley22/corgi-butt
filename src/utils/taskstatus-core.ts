// Pure status rules: no database client, safe to use on the server.

// Define possible status values
export type TaskStatus =
  | "complete"
  | "soon"
  | "due"
  | "overdue"
  | "neutral";

// Define status thresholds as percentages of frequency
export interface StatusThresholds {
  complete: number; // <= this percentage
  soon: number; // <= this percentage
  due: number; // <= this percentage
  overdue: number; // <= this percentage
}

// Default thresholds (can be customized)
const DEFAULT_THRESHOLDS: StatusThresholds = {
  complete: 75,
  soon: 90,
  due: 95,
  overdue: 110,
};

export interface TaskData {
  id: string;
  last_completed: string | null;
  frequency: number;
  forced_marked_incomplete?: boolean;
  forced_completion_status?: TaskStatus | null;
}

// The calendar date of an instant in a time zone, as a local Date.
// Without a zone, uses the machine's own (the browser in the app).
function calendarDate(date: Date, timeZone?: string): Date {
  if (!timeZone) return date;
  const [year, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(date)
    .split("-")
    .map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Calculate the number of days between two dates
 */
function daysBetween(date1: Date, date2: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
  const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
  return Math.floor((utc2 - utc1) / msPerDay);
}

/**
 * Determine task status based on days elapsed and frequency
 */
export function calculateTaskStatus(
  daysSinceCompletion: number,
  frequency: number,
  thresholds: StatusThresholds = DEFAULT_THRESHOLDS
): TaskStatus {
  const effectiveThresholds =
    frequency > 60 ? { ...thresholds, complete: 85 } : thresholds;

  const percentageElapsed = (daysSinceCompletion / frequency) * 100;

  if (percentageElapsed <= effectiveThresholds.complete) return "complete";
  if (percentageElapsed <= thresholds.soon) return "soon";
  if (percentageElapsed <= thresholds.due) return "due";
  return "overdue";
}

/**
 * Get task status from task data (useful when you already have the task data)
 * @param task - The task data
 * @param customThresholds - Optional custom thresholds
 * @returns The current status of the task
 */
export function getTaskStatusFromData(
  task: TaskData,
  customThresholds?: StatusThresholds
): TaskStatus {
  const thresholds = customThresholds || DEFAULT_THRESHOLDS;

  // Check for forced incomplete status
  if (task.forced_marked_incomplete) {
    return task.forced_completion_status || "overdue";
  }

  // If never completed, return neutral
  if (!task.last_completed) {
    return "neutral";
  }

  const daysSinceCompletion = daysBetween(
    new Date(task.last_completed),
    new Date()
  );

  return calculateTaskStatus(daysSinceCompletion, task.frequency, thresholds);
}

/**
 * Get detailed status information
 */
export interface DetailedStatus {
  status: TaskStatus;
  daysSinceCompletion: number | null;
  percentageElapsed: number | null;
  daysUntilDue: number | null;
}

export function getDetailedTaskStatus(
  task: TaskData,
  customThresholds?: StatusThresholds,
  timeZone?: string
): DetailedStatus {
  const thresholds = customThresholds || DEFAULT_THRESHOLDS;

  if (task.forced_marked_incomplete) {
    return {
      status: task.forced_completion_status || "overdue",
      daysSinceCompletion: null,
      percentageElapsed: null,
      daysUntilDue: null,
    };
  }

  if (!task.last_completed) {
    return {
      status: "neutral",
      daysSinceCompletion: null,
      percentageElapsed: null,
      daysUntilDue: null,
    };
  }

  const daysSinceCompletion = daysBetween(
    calendarDate(new Date(task.last_completed), timeZone),
    calendarDate(new Date(), timeZone)
  );
  const percentageElapsed = (daysSinceCompletion / task.frequency) * 100;
  const daysUntilDue = task.frequency - daysSinceCompletion;

  return {
    status: calculateTaskStatus(daysSinceCompletion, task.frequency, thresholds),
    daysSinceCompletion,
    percentageElapsed,
    daysUntilDue,
  };
}
