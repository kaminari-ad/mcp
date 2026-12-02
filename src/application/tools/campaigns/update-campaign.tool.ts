/**
 * Tool: `update_campaign` — patch one campaign.
 *
 * Wraps `PATCH /api/v1/campaigns/{id}`. Only fields explicitly supplied
 * are updated. To clear `policy_set_id` or `referrer`, pass `null`.
 */

import { z } from "zod";

import type { CampaignResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import { adFormatsUpdateField } from "../_shared/ad-formats-field.js";
import { alertRoutingInputError } from "../_shared/alert-routing-input.js";
import { checkPublisherPageUpdateField } from "../_shared/check-publisher-page-field.js";
import { ignoreFirstNDomainsUpdateField } from "../_shared/ignore-first-n-domains-field.js";
import { maxDiscoveredAdsUpdateField } from "../_shared/max-discovered-ads-field.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";
import { campaignConfigFields, pickCampaignConfigBody } from "./_campaign-config-fields.js";
import { campaignNotificationsField, notificationsBody } from "./_campaign-notifications-input.js";
import { campaignReferrerUpdateField } from "./_campaign-referrer-input.js";

const UpdateCampaignInputShape = {
  campaign_id: z.guid().describe("Campaign UUID to update."),
  name: z.string().min(1).max(200).optional().describe("New display name."),
  url: z.url().optional().describe("New target URL (url-type and ad_discovery campaigns)."),
  ad_tag: z
    .string()
    .optional()
    .describe(
      "New ad-tag HTML/JS or an http(s) URL of a page with the rendered " +
        "creative (ad_tag-type campaigns)."
    ),
  vast_tag: z
    .string()
    .optional()
    .describe(
      "New VAST video ad tag: an http(s) URL of a VAST endpoint OR raw VAST " +
        "XML (vast-type campaigns)."
    ),
  referrer: campaignReferrerUpdateField,
  ignore_first_n_domains: ignoreFirstNDomainsUpdateField,
  max_discovered_ads: maxDiscoveredAdsUpdateField,
  ad_formats: adFormatsUpdateField,
  check_publisher_page: checkPublisherPageUpdateField,
  country_codes: z.array(z.string().length(2)).optional().describe("Replace the country list."),
  group_id: z.guid().optional().describe("Move the campaign to another group."),
  ...campaignConfigFields,
  labels: z.record(z.string(), z.string()).optional().describe("Replace the label map."),
  policy_set_id: z
    .guid()
    .nullable()
    .optional()
    .describe("New policy set UUID; pass null to clear."),
  schedule_enabled: z.boolean().optional().describe("Pause / resume the scheduler."),
  notifications: campaignNotificationsField,
} as const;
type UpdateCampaignInputShape = typeof UpdateCampaignInputShape;

export type UpdateCampaignOutput = CampaignResponse;

export const updateCampaignTool: Tool<UpdateCampaignInputShape, UpdateCampaignOutput> = {
  name: "update_campaign",
  description:
    "Update one or more fields of a campaign. Fields not supplied are left unchanged. `policy_set_id` accepts null to clear the binding, `referrer` accepts null to clear the publisher page scans are checked from, `max_discovered_ads` accepts null to go back to the platform ad cap, and `ad_formats` accepts null to go back to checking every ad format. `ignore_first_n_domains` is the exception: it is not nullable, so pass 0 to go back to skipping nothing. `notifications` is not merged either: when supplied it replaces the campaign's whole alert routing.",
  annotations: {
    title: "Update Campaign",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(UpdateCampaignInputShape),
  handler: async (input, ctx): Promise<Result<UpdateCampaignOutput, ToolError>> => {
    const invalid = input.notifications && alertRoutingInputError(input.notifications);
    if (invalid) return err(invalid);
    const body = {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.url !== undefined ? { url: input.url } : {}),
      ...(input.ad_tag !== undefined ? { ad_tag: input.ad_tag } : {}),
      ...(input.vast_tag !== undefined ? { vast_tag: input.vast_tag } : {}),
      ...(input.referrer !== undefined ? { referrer: input.referrer } : {}),
      ...(input.ignore_first_n_domains !== undefined
        ? { ignore_first_n_domains: input.ignore_first_n_domains }
        : {}),
      ...(input.max_discovered_ads !== undefined
        ? { max_discovered_ads: input.max_discovered_ads }
        : {}),
      ...(input.ad_formats !== undefined ? { ad_formats: input.ad_formats } : {}),
      ...(input.check_publisher_page !== undefined
        ? { check_publisher_page: input.check_publisher_page }
        : {}),
      ...(input.country_codes !== undefined ? { country_codes: input.country_codes } : {}),
      ...(input.group_id !== undefined ? { group_id: input.group_id } : {}),
      ...(input.labels !== undefined ? { labels: input.labels } : {}),
      ...(input.policy_set_id !== undefined ? { policy_set_id: input.policy_set_id } : {}),
      ...(input.schedule_enabled !== undefined ? { schedule_enabled: input.schedule_enabled } : {}),
      ...(input.notifications !== undefined
        ? { notifications: notificationsBody(input.notifications) }
        : {}),
      ...pickCampaignConfigBody(input),
    };
    const result = await ctx.api.updateCampaign(input.campaign_id, body);
    if (result.isErr()) return err(mapApiError(result.error));
    return ok(result.value);
  },
};
