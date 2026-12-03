/**
 * Tool: `set_alert_destination_status_buttons` — choose which status
 * buttons a Slack / Telegram destination shows in its alert messages.
 *
 * API returns 204 No Content. The tool surfaces `{ updated: true }`;
 * read the new state via `list_alert_destinations`.
 */

import { z } from "zod";

import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const SetAlertDestinationStatusButtonsInputShape = {
  destination_id: z.guid().describe("Destination UUID."),
  status_buttons: z
    .array(z.enum(["escalate", "resolve", "dismiss", "reopen"]))
    .max(4)
    .describe(
      "Buttons to show, any of `escalate`, `resolve`, `dismiss`, `reopen`. Replaces the whole set: an empty list sends messages without buttons. A message shows only the selected buttons that are valid for the alert's current status."
    ),
} as const;
type SetAlertDestinationStatusButtonsInputShape = typeof SetAlertDestinationStatusButtonsInputShape;

export interface SetAlertDestinationStatusButtonsOutput {
  readonly updated: true;
}

export const setAlertDestinationStatusButtonsTool: Tool<
  SetAlertDestinationStatusButtonsInputShape,
  SetAlertDestinationStatusButtonsOutput
> = {
  name: "set_alert_destination_status_buttons",
  description:
    "Replace the status buttons (escalate, resolve, dismiss, reopen) that a Slack or Telegram destination shows in its alert messages. Takes effect on the next message and on the message after the next tap; an empty list removes all buttons, and email destinations have none. The API returns no body on success; this tool reports `{ updated: true }`. Use `list_alert_destinations` to read the new `status_buttons`.",
  annotations: {
    title: "Set Destination Status Buttons",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(SetAlertDestinationStatusButtonsInputShape),
  handler: async (
    input,
    ctx
  ): Promise<Result<SetAlertDestinationStatusButtonsOutput, ToolError>> => {
    const result = await ctx.api.setAlertDestinationStatusButtons(input.destination_id, {
      status_buttons: input.status_buttons,
    });
    if (result.isErr()) return err(mapApiError(result.error));
    return ok({ updated: true });
  },
};
