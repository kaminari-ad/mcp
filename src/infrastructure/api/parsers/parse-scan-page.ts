/**
 * Parser for `GET /api/v1/scans` — paginated brief-scan envelope.
 */

import { z } from "zod";

import type {
  ApiError,
  PaginatedResponse,
  ScanBriefResponse,
} from "../../../domain/ports/api-gateway.js";
import { schemas } from "../../../shared/api/zod-schemas.js";
import type { Result } from "../../../shared/result.js";
import { parsePagedWithItemSchema } from "./parse-with-schema.js";

const ScanBriefSchema = schemas.ScanBriefResponse.pick({
  id: true,
  url: true,
  country_code: true,
  status: true,
  offer_url: true,
  screenshot_url: true,
  report_url: true,
  public_report_url: true,
  labels: true,
  elapsed_ms: true,
  campaign_id: true,
  campaign_name: true,
  is_ad_tag: true,
  is_vast: true,
  parent_scan_id: true,
  ad_discovery: true,
  slot_index: true,
  ad_kind: true,
  network: true,
  created_at: true,
  repeat_index: true,
  repeat_total: true,
  repeat_session_id: true,
  retry_attempt: true,
  retry_max_attempts: true,
  content_blocked: true,
})
  // Extended rather than picked because the generated schema is regenerated
  // off the DEPLOYED openapi.json and this field ships in the same release
  // (see `NetworkHostResponse` in the port). `.strip()` would drop it.
  .extend({ network_host: z.string().optional() })
  .strip();

export const parseScanPage = (
  raw: unknown
): Result<PaginatedResponse<ScanBriefResponse>, ApiError> =>
  parsePagedWithItemSchema(ScanBriefSchema, raw, "scans") as Result<
    PaginatedResponse<ScanBriefResponse>,
    ApiError
  >;
