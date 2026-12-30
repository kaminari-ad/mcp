/**
 * Tool: `mute_alert` — dismiss an alert and stop future alerts for
 * its creative-tag pair (KAMIAD-231).
 */

import { z } from "zod";

import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const MuteAlertInputShape = {
  alert_id: z.guid().describe("Alert UUID."),
} as const;
type MuteAlertInputShape = typeof MuteAlertInputShape;

export interface MuteAlertOutput {
  readonly muted: true;
}

export const muteAlertTool: Tool<MuteAlertInputShape, MuteAlertOutput> = {
  name: "mute_alert",
  description:
    "Mute the creative-tag pair behind an alert: dismisses the alert (a terminal one keeps its status) and stops the next scan of the same creative for the same tag from alerting. Other tags and creatives keep alerting. A scan whose creative cannot be identified, or one still being checked (its tag set is not final yet — mute after it completes), answers 422; a foreign alert answers 404. There is deliberately no public unmute — removal is cabinet-only.",
  annotations: {
    title: "Mute Alert",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(MuteAlertInputShape),
  handler: async (input, ctx): Promise<Result<MuteAlertOutput, ToolError>> => {
    const result = await ctx.api.muteAlert(input.alert_id);
    if (result.isErr()) return err(mapApiError(result.error));
    return ok({ muted: true });
  },
};
