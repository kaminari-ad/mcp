/**
 * Tool: `set_alert_destination_included_severities` — choose which tag
 * severities a destination is notified about.
 *
 * API returns 204 No Content. The tool surfaces `{ updated: true }`;
 * read the new state via `list_alert_destinations`.
 */

import { z } from "zod";

import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const SetAlertDestinationIncludedSeveritiesInputShape = {
  destination_id: z.guid().describe("Destination UUID."),
  included_severities: z
    .array(z.enum(["high", "medium", "low"]))
    .min(1)
    .max(3)
    .describe(
      "Tag severities to deliver, any of `high`, `medium`, `low`. Replaces the whole set; at least one level must stay selected. Alerts from classification rules (IAB V3, AI categories, brands, custom taxonomies) carry no tag severity and are delivered regardless."
    ),
} as const;
type SetAlertDestinationIncludedSeveritiesInputShape =
  typeof SetAlertDestinationIncludedSeveritiesInputShape;

export interface SetAlertDestinationIncludedSeveritiesOutput {
  readonly updated: true;
}

export const setAlertDestinationIncludedSeveritiesTool: Tool<
  SetAlertDestinationIncludedSeveritiesInputShape,
  SetAlertDestinationIncludedSeveritiesOutput
> = {
  name: "set_alert_destination_included_severities",
  description:
    "Replace which tag severities (high, medium, low) an alert-notification destination is notified about. At least one level must stay selected; alerts from classification rules carry no tag severity and are delivered regardless. The API returns no body on success; this tool reports `{ updated: true }`. Use `list_alert_destinations` to read the new `included_severities`.",
  annotations: {
    title: "Set Destination Included Severities",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(SetAlertDestinationIncludedSeveritiesInputShape),
  handler: async (
    input,
    ctx
  ): Promise<Result<SetAlertDestinationIncludedSeveritiesOutput, ToolError>> => {
    const result = await ctx.api.setAlertDestinationIncludedSeverities(input.destination_id, {
      included_severities: input.included_severities,
    });
    if (result.isErr()) return err(mapApiError(result.error));
    return ok({ updated: true });
  },
};
