/**
 * Tool: `get_alert_logs` — one alert's delivery log and status history.
 */

import { z } from "zod";

import type { AlertLogsResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const GetAlertLogsInputShape = {
  alert_id: z.guid().describe("The alert to fetch the delivery log for."),
} as const;
type GetAlertLogsInputShape = typeof GetAlertLogsInputShape;

export type GetAlertLogsOutput = AlertLogsResponse;

export const getAlertLogsTool: Tool<GetAlertLogsInputShape, GetAlertLogsOutput> = {
  name: "get_alert_logs",
  description:
    "Fetch one alert's full delivery story: every notification attempt (`deliveries`) with its read-time status (delivered / retrying / failed), destination snapshot, attempt count; `not_sent_events` for fanouts that produced no attempts (e.g. a silenced campaign); and `status_history` with who changed the status and from where (cabinet, API, Slack, Telegram). Without the alert-notifications view permission `deliveries[].destination_name` / `destination_target` and `status_history[].destination_label` are null, and `failure_reason` is reduced to its catalogue code (free-form provider text is nulled). Delivery counters per alert also come on `list_alerts` items as `delivery`.",
  annotations: {
    title: "Get Alert Logs",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(GetAlertLogsInputShape),
  handler: async (input, ctx): Promise<Result<GetAlertLogsOutput, ToolError>> => {
    const result = await ctx.api.getAlertLogs(input.alert_id);
    if (result.isErr()) return err(mapApiError(result.error));
    return ok(result.value);
  },
};
