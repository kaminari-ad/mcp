/**
 * Tool: `set_alert_destination_message_format` — choose the layout of a
 * Slack / Telegram destination's alert messages.
 *
 * API returns 204 No Content. The tool surfaces `{ updated: true }`;
 * read the new state via `list_alert_destinations`.
 */

import { z } from "zod";

import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const SetAlertDestinationMessageFormatInputShape = {
  destination_id: z.guid().describe("Destination UUID."),
  message_format: z
    .enum(["full", "compact"])
    .describe(
      "`full` (default): header, fields, report block, labels and a button row. `compact`: one line with the severity, violation, campaign, country, report link and status; a second line only when labels are selected; Slack keeps its status buttons in the ⋯ menu, Telegram shows one button row and no link preview. Ignored by email destinations."
    ),
} as const;
type SetAlertDestinationMessageFormatInputShape = typeof SetAlertDestinationMessageFormatInputShape;

export interface SetAlertDestinationMessageFormatOutput {
  readonly updated: true;
}

export const setAlertDestinationMessageFormatTool: Tool<
  SetAlertDestinationMessageFormatInputShape,
  SetAlertDestinationMessageFormatOutput
> = {
  name: "set_alert_destination_message_format",
  description:
    "Set the message layout of a Slack or Telegram destination's alert messages: `full` (default) or `compact`. Compact is a one-line summary whose status buttons move into the Slack ⋯ menu (Telegram: one button row, no link preview). Email destinations ignore the setting. The API returns no body on success; this tool reports `{ updated: true }`. Use `list_alert_destinations` to read the new `message_format`.",
  annotations: {
    title: "Set Destination Message Format",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(SetAlertDestinationMessageFormatInputShape),
  handler: async (
    input,
    ctx
  ): Promise<Result<SetAlertDestinationMessageFormatOutput, ToolError>> => {
    const result = await ctx.api.setAlertDestinationMessageFormat(input.destination_id, {
      message_format: input.message_format,
    });
    if (result.isErr()) return err(mapApiError(result.error));
    return ok({ updated: true });
  },
};
