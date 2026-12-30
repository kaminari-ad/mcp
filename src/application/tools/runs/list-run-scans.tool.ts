/**
 * Tool: `list_run_scans` — paginated tile-scan list for ONE run.
 *
 * The API exposes a slim `ScanTileResponse` for this endpoint (no
 * input URL, no labels, no campaign linkage — the caller already
 * knows the run's campaign). For full scan details (input URL,
 * labels, classification, redirect chain) call `get_scan` per tile.
 */

import { z } from "zod";

import type { PaginatedResponse, ScanTileResponse } from "../../../domain/ports/api-gateway.js";
import { err, ok, type Result } from "../../../shared/result.js";
import { mapApiError } from "../../services/api-error-mapper.js";
import type { Tool } from "../_shared/tool.js";
import type { ToolError } from "../_shared/tool-result.js";

const ListRunScansInputShape = {
  run_id: z.guid().describe("Run UUID."),
  page: z.number().int().min(1).max(500).default(1).describe("1-indexed page."),
  limit: z.number().int().min(1).max(200).default(50).describe("Page size."),
} as const;
type ListRunScansInputShape = typeof ListRunScansInputShape;

export type ListRunScansOutput = PaginatedResponse<ScanTileResponse>;

export const listRunScansTool: Tool<ListRunScansInputShape, ListRunScansOutput> = {
  name: "list_run_scans",
  description:
    "List the tile-scan items produced by one run (status, country, offer URL, absolute screenshot URL, report_url + public_report_url deep-links, elapsed ms, error). Link users to a scan with the returned `report_url` (auth dashboard) or `public_report_url` (shareable) — never hand-build URLs. An empty `public_report_url` means the public report is closed; use `report_url`. `content_blocked: true` means the scan's material is closed by the content gate: the screenshot/creative/video URLs and page titles are empty by design and the artifact tools answer not-found — do not treat that as a missing capture. For full scan details (input URL, labels, classification, redirect chain) fetch a specific scan via `get_scan`.",
  annotations: {
    title: "List Run Scans",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  inputSchema: z.object(ListRunScansInputShape),
  handler: async (input, ctx): Promise<Result<ListRunScansOutput, ToolError>> => {
    const result = await ctx.api.listRunScans(input.run_id, {
      page: input.page,
      limit: input.limit,
    });
    if (result.isErr()) return err(mapApiError(result.error));
    return ok(result.value);
  },
};
