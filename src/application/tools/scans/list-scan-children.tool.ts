/**
 * Tool: `list_scan_children` — discovered-ad child scans of a publisher scan.
 *
 * Wraps `GET /api/v1/scans/{scan_id}/children`. Returns the child scans a
 * publisher ad-discovery scan (`ad_discovery=true`) spawned — one per
 * detected ad block. Each child brief carries `ad_kind` (banner|pop),
 * `network` (the network's name), `network_host` (its domain), and
 * `slot_index`.
 */

import { z } from "zod";

import type { PaginatedResponse, ScanBriefResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const ListScanChildrenInputShape = {
  scan_id: z
    .guid()
    .describe("The publisher scan's UUID (an ad-discovery scan created with ad_discovery=true)."),
  page: z.number().int().min(1).max(500).default(1).describe("1-indexed page number."),
  limit: z.number().int().min(1).max(200).default(50).describe("Page size (1-200). Default 50."),
} as const;
type ListScanChildrenInputShape = typeof ListScanChildrenInputShape;

export type ListScanChildrenOutput = PaginatedResponse<ScanBriefResponse>;

export const listScanChildrenTool: Tool<ListScanChildrenInputShape, ListScanChildrenOutput> = {
  name: "list_scan_children",
  description:
    "List the discovered-ad child scans of a publisher ad-discovery scan — one per detected ad block on the page. Each child brief carries ad_kind (banner|pop), slot_index, and the ad's attribution split in two: network is the ad network's NAME and is empty when the ad server is unrecognised, network_host is the domain observed — so read network first and fall back to network_host. Both are empty when the ad came from infrastructure that is not an ad network (tag manager, analytics) or from the publisher's own creative CDN; a pop carries a network but no host, because pop networks rotate their serving domains. The repeat / retry fields are present but never meaningful here: a child is always its own group of one (`repeat_index` 0, `repeat_total` 1, `repeat_session_id` null) and is never re-crawled, because repeats and retries apply to the publisher scan — repeating an ad-discovery scan gives you several parents, each with its own children. Returns a paginated envelope with screenshot + report deep-links; link users with those, never hand-build URLs. An empty public deep-link means that child's public report is closed; use the auth report deep-link instead. `content_blocked: true` means the scan's material is closed by the content gate: the screenshot/creative/video URLs and page titles are empty by design and the artifact tools answer not-found — do not treat that as a missing capture.",
  annotations: {
    title: "List Scan Children",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(ListScanChildrenInputShape),
  handler: async (input, ctx): Promise<Result<ListScanChildrenOutput, ToolError>> => {
    const result = await ctx.api.listScanChildren(input.scan_id, {
      page: input.page,
      limit: input.limit,
    });
    if (result.isErr()) return err(mapApiError(result.error));
    return ok(result.value);
  },
};
