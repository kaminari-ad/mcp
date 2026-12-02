/**
 * Tool: `create_campaign` — create a campaign with scheduled scans.
 *
 * Wraps `POST /api/v1/campaigns`. **A campaign is a recurring template;**
 * actual scans are queued by the scheduler each run. Cost is per-run,
 * not per-create.
 */

import { z } from "zod";

import type { CampaignResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import { adFormatsField } from "../_shared/ad-formats-field.js";
import { alertRoutingInputError } from "../_shared/alert-routing-input.js";
import { checkPublisherPageField } from "../_shared/check-publisher-page-field.js";
import { ignoreFirstNDomainsField } from "../_shared/ignore-first-n-domains-field.js";
import { maxDiscoveredAdsField } from "../_shared/max-discovered-ads-field.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";
import { campaignConfigFields, pickCampaignConfigBody } from "./_campaign-config-fields.js";
import { campaignNotificationsField, notificationsBody } from "./_campaign-notifications-input.js";
import { campaignReferrerField } from "./_campaign-referrer-input.js";

const CreateCampaignInputShape = {
  name: z.string().min(1).max(200).describe("Display name (1-200 chars)."),
  campaign_type: z
    .enum(["url", "ad_tag", "vast", "ad_discovery"])
    .describe(
      "`url`, `ad_tag`, `vast`, or `ad_discovery` — must match the target field below. " +
        "`ad_discovery` is a publisher-page scan: set `url`; each run detects the page's " +
        "ad blocks and opens a child scan per detected ad."
    ),
  url: z.url().optional().describe("Target URL (required if campaign_type=url or ad_discovery)."),
  ad_tag: z
    .string()
    .optional()
    .describe(
      "Ad-tag HTML/JS or an http(s) URL of a page with the rendered creative " +
        "(required if campaign_type=ad_tag)."
    ),
  vast_tag: z
    .string()
    .optional()
    .describe(
      "VAST video ad tag: an http(s) URL of a VAST endpoint OR raw VAST XML " +
        "(required if campaign_type=vast)."
    ),
  referrer: campaignReferrerField,
  ignore_first_n_domains: ignoreFirstNDomainsField,
  max_discovered_ads: maxDiscoveredAdsField,
  ad_formats: adFormatsField,
  check_publisher_page: checkPublisherPageField,
  country_codes: z
    .array(z.string().length(2))
    .min(1)
    .describe("ISO 3166-1 alpha-2 codes — one scan per country per run."),
  group_id: z.guid().optional().describe("Parent group UUID; defaults to the org's default group."),
  ...campaignConfigFields,
  labels: z
    .record(z.string(), z.string())
    .optional()
    .describe("Arbitrary metadata applied to every queued scan."),
  policy_set_id: z
    .union([z.guid(), z.null()])
    .optional()
    .describe(
      "Policy set to evaluate every scan against. Omit to bind the organization's default (if any). Pass null for no policy set and no policy alerts."
    ),
  schedule_enabled: z
    .boolean()
    .optional()
    .describe("If true, the scheduler runs immediately. Default: false (manual run)."),
  notifications: campaignNotificationsField,
} as const;
type CreateCampaignInputShape = typeof CreateCampaignInputShape;

export type CreateCampaignOutput = CampaignResponse;

export const createCampaignTool: Tool<CreateCampaignInputShape, CreateCampaignOutput> = {
  name: "create_campaign",
  description:
    "Create a recurring scan campaign (template). The schedule produces N scans per run where N = number of countries times number of device profiles times `repeat_count`. Scans cost credits when they run, not when the campaign is created, so a high `repeat_count` multiplies the bill on every run. The returned campaign echoes `repeat_count`, `repeat_mode`, and `retry_max_attempts`, so read it back to confirm what the campaign will do.",
  annotations: {
    title: "Create Campaign",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
  },
  inputSchema: z.object(CreateCampaignInputShape),
  handler: async (input, ctx): Promise<Result<CreateCampaignOutput, ToolError>> => {
    const invalid = input.notifications && alertRoutingInputError(input.notifications);
    if (invalid) return err(invalid);
    const body = {
      name: input.name,
      campaign_type: input.campaign_type,
      country_codes: input.country_codes,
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
      ...(input.group_id !== undefined ? { group_id: input.group_id } : {}),
      ...(input.labels !== undefined ? { labels: input.labels } : {}),
      ...(input.policy_set_id !== undefined ? { policy_set_id: input.policy_set_id } : {}),
      ...(input.schedule_enabled !== undefined ? { schedule_enabled: input.schedule_enabled } : {}),
      ...(input.notifications !== undefined
        ? { notifications: notificationsBody(input.notifications) }
        : {}),
      ...pickCampaignConfigBody(input),
    };
    const result = await ctx.api.createCampaign(body);
    if (result.isErr()) return err(mapApiError(result.error));
    return ok(result.value);
  },
};
