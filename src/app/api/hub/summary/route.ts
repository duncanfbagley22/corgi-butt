// The card corgi-butt shows on Personal Hub. This app decides what is sent.
import { createClient } from "@supabase/supabase-js";
import {
  getDetailedTaskStatus,
  type TaskData,
} from "@/utils/taskstatus-core";

const TIME_ZONE = "America/New_York";

type HubTask = TaskData & { name: string };

function reply(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return reply({ error: "Unauthorized" }, 401);

  // Acts as the caller, so row-level security applies to every read.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user) return reply({ error: "Unauthorized" }, 401);

  // Safe to read only because getUser has just verified this token.
  const claims = JSON.parse(
    Buffer.from(token.split(".")[1], "base64url").toString()
  );
  if (claims.aal !== "aal2") return reply({ error: "Code required" }, 403);

  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, name, last_completed, frequency, forced_marked_incomplete, forced_completion_status"
    )
    .or(`assignee.is.null,assignee.eq.${user.id}`);
  if (error) {
    console.error("Hub summary failed:", error);
    return reply({ error: "Could not read tasks" }, 500);
  }

  const needsAttention = (data as HubTask[])
    .map((task) => ({
      name: task.name,
      ...getDetailedTaskStatus(task, undefined, TIME_ZONE),
    }))
    .filter((task) => task.status === "overdue" || task.status === "due")
    // Overdue first, then furthest past schedule. Manually flagged tasks lead.
    .sort(
      (a, b) =>
        Number(b.status === "overdue") - Number(a.status === "overdue") ||
        (b.percentageElapsed ?? Number.MAX_SAFE_INTEGER) -
          (a.percentageElapsed ?? Number.MAX_SAFE_INTEGER)
    );

  const overdue = needsAttention.filter((t) => t.status === "overdue").length;
  const due = needsAttention.length - overdue;
  const counts = [overdue && `${overdue} overdue`, due && `${due} due`]
    .filter(Boolean)
    .join(", ");

  return reply({
    headline: counts || "All caught up",
    items: needsAttention.slice(0, 3).map((task) => task.name),
    status: needsAttention.length ? "attention" : "ok",
    lastUpdated: new Date().toISOString(),
  });
}
