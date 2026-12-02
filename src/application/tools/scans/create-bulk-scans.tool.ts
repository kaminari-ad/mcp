/**
 * Tool: `create_bulk_scans` — queue one scan per country in a single call.
 *
 * Wraps `POST /api/v1/scans/bulk`. **Costs N credits** where N is the
 * number of countries. Exactly one of `url`, `ad_tag`, or `vast_tag` is
 * required.
 */

import { z } from "zod";

import type { ScanResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import { adFormatsField } from "../_shared/ad-formats-field.js";
import { checkPublisherPageField } from "../_shared/check-publisher-page-field.js";
import { ignoreFirstNDomainsScanField } from "../_shared/ignore-first-n-domains-field.js";
import { maxDiscoveredAdsField } from "../_shared/max-discovered-ads-field.js";
import { pickRepeatRetryBody, repeatRetryFields } from "../_shared/repeat-retry-fields.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";
import {
  scanAdDiscoveryField,
  scanCampaignIdField,
  scanRunIdField,
} from "./_scan-campaign-input.js";
import { scanProxyField } from "./_scan-proxy-input.js";
import { scanReferrerField } from "./_scan-referrer-input.js";

const CreateBulkScansInputShape = {
  url: z
    .url()
    .optional()
    .describe("Direct URL. Provide exactly one of `url`, `ad_tag`, or `vast_tag`."),
  ad_tag: z
    .string()
    .optional()
    .describe(
      "Raw ad-tag HTML/JS OR an http(s) URL of a page with the creative " +
        "already rendered. Provide exactly one of `url`, `ad_tag`, or `vast_tag`."
    ),
  vast_tag: z
    .string()
    .optional()
    .describe(
      "VAST video ad tag: an http(s) URL of a VAST endpoint OR raw VAST XML. " +
        "Provide exactly one of `url`, `ad_tag`, or `vast_tag`."
    ),
  referrer: scanReferrerField,
  ignore_first_n_domains: ignoreFirstNDomainsScanField,
  country_codes: z
    .array(z.string().length(2))
    .min(1)
    .max(50)
    .describe(
      "List of ISO 3166-1 alpha-2 country codes, any case; one scan per country is created."
    ),
  emulator_id: z
    .string()
    .min(1)
    .max(100)
    .describe("Device/OS profile slug; same for every country in the batch."),
  proxy: scanProxyField,
  labels: z
    .record(z.string(), z.string())
    .optional()
    .describe("Arbitrary metadata copied onto every created scan."),
  campaign_id: scanCampaignIdField,
  run_id: scanRunIdField,
  ad_discovery: scanAdDiscoveryField,
  max_discovered_ads: maxDiscoveredAdsField,
  ad_formats: adFormatsField,
  check_publisher_page: checkPublisherPageField,
  ...repeatRetryFields,
} as const;
type CreateBulkScansInputShape = typeof CreateBulkScansInputShape;

export interface CreateBulkScansOutput {
  readonly items: readonly ScanResponse[];
  readonly total: number;
}

export const createBulkScansTool: Tool<CreateBulkScansInputShape, CreateBulkScansOutput> = {
  name: "create_bulk_scans",
  description:
    "Queue one new scan per country in a single call (e.g. test the same URL, ad-tag, or VAST video tag from US + DE + JP). Every other field applies to each country, `campaign_id` included. COSTS N CREDITS where N = number of countries times `repeat_count`. Returns one entry per country; each entry's `repeat_scan_ids` lists that country's extra repeats.",
  annotations: {
    title: "Create Bulk Scans",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
  },
  inputSchema: z.object(CreateBulkScansInputShape),
  handler: async (input, ctx): Promise<Result<CreateBulkScansOutput, ToolError>> => {
    const body = {
      country_codes: input.country_codes,
      emulator_id: input.emulator_id,
      ...(input.url !== undefined ? { url: input.url } : {}),
      ...(input.ad_tag !== undefined ? { ad_tag: input.ad_tag } : {}),
      ...(input.vast_tag !== undefined ? { vast_tag: input.vast_tag } : {}),
      ...(input.referrer !== undefined ? { referrer: input.referrer } : {}),
      ...(input.ignore_first_n_domains !== undefined
        ? { ignore_first_n_domains: input.ignore_first_n_domains }
        : {}),
      ...(input.proxy !== undefined ? { proxy: input.proxy } : {}),
      ...(input.labels !== undefined ? { labels: input.labels } : {}),
      ...(input.campaign_id !== undefined ? { campaign_id: input.campaign_id } : {}),
      ...(input.run_id !== undefined ? { run_id: input.run_id } : {}),
      ...(input.ad_discovery !== undefined ? { ad_discovery: input.ad_discovery } : {}),
      ...(input.max_discovered_ads !== undefined
        ? { max_discovered_ads: input.max_discovered_ads }
        : {}),
      ...(input.ad_formats !== undefined ? { ad_formats: input.ad_formats } : {}),
      ...(input.check_publisher_page !== undefined
        ? { check_publisher_page: input.check_publisher_page }
        : {}),
      ...pickRepeatRetryBody(input),
    };
    const result = await ctx.api.createBulkScans(body);
    if (result.isErr()) return err(mapApiError(result.error));
    return ok({ items: result.value, total: result.value.length });
  },
};
