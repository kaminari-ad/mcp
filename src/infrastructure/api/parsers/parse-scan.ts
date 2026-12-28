/**
 * Parsers for `/api/v1/scans/{id}` (single scan detail) and
 * `POST /api/v1/scans/bulk` (array of scan detail responses).
 */

import { z } from "zod";

import type { ApiError, ScanResponse } from "../../../domain/ports/api-gateway.js";
import { schemas } from "../../../shared/api/zod-schemas.js";
import type { Result } from "../../../shared/result.js";
import { parseWithSchema } from "./parse-with-schema.js";

const LandingSummarySchema = schemas.LandingResponse.pick({
  ord: true,
  final_url: true,
  page_title: true,
}).strip();

const ScanSchema = schemas.ScanResponse.pick({
  id: true,
  url: true,
  country_code: true,
  emulator_id: true,
  status: true,
  offer_url: true,
  screenshot_url: true,
  report_url: true,
  public_report_url: true,
  content_blocked: true,
  ad_tag: true,
  vast_tag: true,
  referrer: true,
  creative_kind: true,
  video: true,
  creative_screenshot_url: true,
  page_title: true,
  elapsed_ms: true,
  error: true,
  labels: true,
  campaign_id: true,
  campaign_name: true,
  parent_scan_id: true,
  ad_discovery: true,
  slot_index: true,
  ad_kind: true,
  network: true,
  created_at: true,
  completed_at: true,
  repeat_index: true,
  repeat_total: true,
  repeat_session_id: true,
  repeat_scan_ids: true,
  retry_attempt: true,
  retry_max_attempts: true,
})
  // `creative_kind` stays in the pick so a rename still breaks tsc, but
  // the generated `banner | video` enum is widened to string per the
  // port's forward-compat policy (see `ScanResponse.creative_kind`).
  .extend({ creative_kind: z.string().default("banner") })
  // Extended rather than picked because the generated schema is regenerated
  // off the DEPLOYED openapi.json and this field ships in the same release
  // (see `MaxDiscoveredAdsResponse` in the port). `.strip()` below would drop
  // it otherwise. Nullable: every scan created before the field carries null.
  .extend({ max_discovered_ads: z.number().int().nullable().optional() })
  // Same escape hatch; strings, not the enum (see `AdFormat` in the port).
  .extend({ ad_formats: z.array(z.string()).nullable().optional() })
  // Same escape hatch, same reason: the ad server's DOMAIN, split out of
  // `network` (now the network's NAME) in the release this ships with.
  .extend({ network_host: z.string().optional() })
  // Same escape hatch again. Kept on the read side so a scan created with a
  // skip can be read back: it is the only way to tell how much of a finished
  // scan's chain was excluded once the campaign behind it has been edited.
  .extend({ ignore_first_n_domains: z.number().int().optional() })
  // Same escape hatch for KAMIAD-262: generated ScanResponse predates the
  // field, and `.strip()` would drop the create/get echo otherwise.
  .extend({ check_publisher_page: z.boolean().optional() })
  .extend({ landings: z.array(LandingSummarySchema).optional() })
  .strip();

const ScanArraySchema = z.array(ScanSchema);

export const parseScan = (raw: unknown): Result<ScanResponse, ApiError> =>
  parseWithSchema(ScanSchema, raw, "scan") as Result<ScanResponse, ApiError>;

export const parseScanArray = (raw: unknown): Result<readonly ScanResponse[], ApiError> =>
  parseWithSchema(ScanArraySchema, raw, "scans") as Result<readonly ScanResponse[], ApiError>;
