// taskStatusChecker.ts
import { supabase } from "@/lib/supabase/supabase";
import {
  getTaskStatusFromData,
  type StatusThresholds,
  type TaskStatus,
} from "./taskstatus-core";

// The rules live in taskstatus-core; re-exported so existing imports still work.
export * from "./taskstatus-core";

/**
 * Get task status by task ID
 * @param taskId - The ID of the task to check
 * @param customThresholds - Optional custom thresholds
 * @returns The current status of the task
 */
export async function getTaskStatus(
  taskId: string,
  customThresholds?: StatusThresholds
): Promise<TaskStatus | null> {
  try {
    // Query the task from the database
    const { data: task, error } = await supabase
      .from("tasks")
      .select("id, last_completed, frequency, forced_marked_incomplete, forced_completion_status")
      .eq("id", taskId)
      .single();

    if (error) {
      console.error("Error fetching task:", error);
      return null;
    }

    if (!task) {
      console.error("Task not found");
      return null;
    }

    return getTaskStatusFromData(task, customThresholds);
  } catch (error) {
    console.error("Error in getTaskStatus:", error);
    return null;
  }
}

/**
 * Get status for multiple tasks at once
 * @param taskIds - Array of task IDs
 * @param customThresholds - Optional custom thresholds
 * @returns Map of task IDs to their statuses
 */
export async function getMultipleTaskStatuses(
  taskIds: string[],
  customThresholds?: StatusThresholds
): Promise<Map<string, TaskStatus>> {
  const statusMap = new Map<string, TaskStatus>();

  try {
    const { data: tasks, error } = await supabase
      .from("tasks")
      .select("id, last_completed, frequency, forced_marked_incomplete, forced_completion_status")
      .in("id", taskIds);

    if (error) {
      console.error("Error fetching tasks:", error);
      return statusMap;
    }

    if (!tasks) {
      return statusMap;
    }

    tasks.forEach((task) => {
      const status = getTaskStatusFromData(task, customThresholds);
      statusMap.set(task.id, status);
    });

    return statusMap;
  } catch (error) {
    console.error("Error in getMultipleTaskStatuses:", error);
    return statusMap;
  }
}
