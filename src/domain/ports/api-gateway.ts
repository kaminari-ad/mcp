/**
 * Port: outbound calls to the Kaminari Ad `/api/v1` surface.
 *
 * Tools depend on this interface, never on `undici`, `fetch`, or any
 * other HTTP detail. The concrete `HttpApiGateway` lives in
 * `infrastructure/api/` and is built per request with the caller's
 * `Authorization`.
 *
 * Type strategy
 * -------------
 * All DTO types are projections over the generated `openapi.ts`
 * (source of truth: api repo's `/openapi.json`). We use `Pick<>` to
 * narrow each response to the fields most useful to an agent — large
 * nested arrays (redirect chains, classifications, landings) are
 * intentionally excluded to keep tool outputs token-cheap.
 *
 * Because the projections reference `components["schemas"][X]` field
 * names, the next `npm run gen:api-types` plus `tsc` will surface any
 * API field rename / removal as a compile error.
 *
 * Every method returns `Result<Success, ApiError>`. Tools convert
 * `ApiError` to `ToolError` via the `mapApiError` application service.
 */

import type { components } from "../../shared/api/openapi.js";
import type { Result } from "../../shared/result.js";

type S = components["schemas"];

/**
 * Discriminated-union representation of all the failure modes a tool
 * needs to distinguish. Network and parse errors collapse into
 * `upstream`; the API's typed business errors map to the named
 * variants.
 */
export type ApiError =
  | { readonly kind: "unauthorized"; readonly detail: string }
  | { readonly kind: "forbidden"; readonly detail: string; readonly code?: string }
  | { readonly kind: "not-found"; readonly detail: string }
  | { readonly kind: "rate-limited"; readonly detail: string; readonly retryAfterMs?: number }
  | {
      readonly kind: "invalid-input";
      readonly detail: string;
      readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
      /**
       * Optional machine-readable code (e.g. `policies.in_use`).
       * Forward-compat: today the API rarely sets `code` on 400/422,
       * but `delete_policy_set` is a known candidate to grow one in a
       * future API release. The MCP preserves any `code` it sees so
       * agents can branch programmatically without us cutting another
       * release.
       */
      readonly code?: string;
    }
  | {
      readonly kind: "upstream";
      readonly detail: string;
      readonly status?: number;
      /** Machine-readable API code, e.g. `checking.tag_in_use_by_other_orgs` on a 409. */
      readonly code?: string;
    };

/** Generic paginated envelope (matches every `PaginatedResponse_*_`). */
export interface PaginatedResponse<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

// ── Account ────────────────────────────────────────────────────────

export type OrgResponse = Pick<
  S["OrgResponse"],
  "id" | "name" | "owner_id" | "is_active" | "created_at"
>;

export type UserResponse = Pick<
  S["UserResponse"],
  "id" | "email" | "name" | "role_id" | "role_name" | "is_active" | "created_at"
>;

export type RoleResponse = Pick<
  S["RoleResponse"],
  "id" | "name" | "scope" | "is_system" | "permissions"
>;

export type ApiKeyResponse = Pick<
  S["ApiKeyResponse"],
  "id" | "key_prefix" | "name" | "expires_at" | "created_at"
>;

export type ApiKeyCreatedResponse = Pick<
  S["ApiKeyCreatedResponse"],
  "id" | "key_prefix" | "full_key" | "name" | "expires_at" | "created_at"
>;

export type UpdateOrgRequest = Pick<S["UpdateOrgRequest"], "name">;
/** API source has `name: string` (defaulted to ""); we expose it as optional. */
export type InviteUserRequest = Pick<S["InviteUserRequest"], "email" | "role_id" | "timezone"> & {
  readonly name?: string;
};
export type UpdateUserRoleRequest = Pick<S["UpdateUserRoleRequest"], "role_id">;
export type CreateApiKeyRequest = Pick<S["CreateApiKeyRequest"], "name" | "expires_at">;

// ── Scans ──────────────────────────────────────────────────────────

export type ScanBriefResponse = Pick<
  S["ScanBriefResponse"],
  | "id"
  | "url"
  | "country_code"
  | "status"
  | "offer_url"
  | "screenshot_url"
  | "report_url"
  | "public_report_url"
  | "labels"
  | "elapsed_ms"
  | "campaign_id"
  | "campaign_name"
  | "is_ad_tag"
  | "is_vast"
  | "parent_scan_id"
  | "ad_discovery"
  | "slot_index"
  | "ad_kind"
  | "network"
  | "created_at"
  | "repeat_index"
  | "repeat_total"
  | "repeat_session_id"
  | "retry_attempt"
  | "retry_max_attempts"
  | "content_blocked"
> &
  NetworkHostResponse;

/**
 * `GET /api/v1/runs/{run_id}/scans` returns a deliberately slim
 * per-tile shape (NOT `ScanBriefResponse`). Fields are tailored for
 * the run-detail UI's tile grid — no input `url`, no labels, no
 * campaign linkage (the caller already knows the run's campaign).
 * Use `getScan(id)` to fetch the full scan details for any tile.
 */
export type ScanTileResponse = Pick<
  S["ScanTileResponse"],
  | "id"
  | "country_code"
  | "status"
  | "offer_url"
  | "screenshot_url"
  | "report_url"
  | "public_report_url"
  | "elapsed_ms"
  | "error"
  | "content_blocked"
>;

/**
 * Narrow scan view: omits heavy nested arrays (redirect_chain,
 * classification) and keeps `landings` only as `ord` + URL + title.
 * Agents that need the rest can request it through dedicated tools.
 *
 * `repeat_scan_ids` is populated only by the create endpoints (the
 * siblings that same call produced); list and detail responses leave it
 * empty.
 */
export type ScanResponse = Pick<
  S["ScanResponse"],
  | "id"
  | "url"
  | "country_code"
  | "emulator_id"
  | "status"
  | "offer_url"
  | "screenshot_url"
  | "report_url"
  | "public_report_url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "video"
  | "creative_screenshot_url"
  | "page_title"
  | "elapsed_ms"
  | "error"
  | "labels"
  | "campaign_id"
  | "campaign_name"
  | "parent_scan_id"
  | "ad_discovery"
  | "slot_index"
  | "ad_kind"
  | "network"
  | "created_at"
  | "completed_at"
  | "repeat_index"
  | "repeat_total"
  | "repeat_session_id"
  | "repeat_scan_ids"
  | "retry_attempt"
  | "retry_max_attempts"
  | "content_blocked"
> & {
  /**
   * What kind of creative the scan captured.
   *
   * API source narrows this to a specific enum (`banner` | `video`).
   * We surface it as `string` for agent ergonomics — new kinds added on
   * the API side surface without an MCP release. Same treatment as
   * `block_reason`, and for a sharper reason here: `parseWithSchema`
   * validates the whole object, so a narrow enum would turn one
   * unrecognised value into a failure of the entire `get_scan` /
   * `create_scan` / `create_bulk_scans` call.
   */
  readonly creative_kind: string;
  /**
   * The landing tabs of an ad-tag scan, slimmed to what addresses one:
   * `ord` is what `get_scan_landing_screenshot` and the `landing` surface
   * of the captured-contents tools take. Absent when the scan has none.
   */
  readonly landings?: readonly ScanLandingSummary[];
} & MaxDiscoveredAdsResponse &
  AdFormatsResponse &
  NetworkHostResponse &
  IgnoreFirstNDomains &
  CheckPublisherPageResponse;

export type ScanLandingSummary = Pick<S["LandingResponse"], "ord" | "final_url" | "page_title">;

export type ScanTagResponse = Pick<
  S["ScanTagResponse"],
  | "id"
  | "scan_id"
  | "tag_slug"
  | "detail"
  | "url"
  | "display_name"
  | "category"
  | "severity"
  | "created_at"
>;

export type RecheckResponse = Pick<S["RecheckResponse"], "queued_count">;
export type CancelPendingResponse = Pick<S["CancelPendingResponse"], "cancelled_count">;

/**
 * Proxy targeting for a scan. `proxy_type`/`region`/`city`/`isp` are
 * required-with-default in the generated `ProxyTargetRequest`; we accept
 * each key as independently optional so callers send only what they want
 * and the API fills the rest with its defaults.
 */
interface ScanProxyTarget {
  readonly proxy_type?: string | undefined;
  readonly region?: string | undefined;
  readonly city?: string | undefined;
  readonly isp?: string | undefined;
}

/**
 * `max_discovered_ads` is absent from the generated types on purpose, not by
 * oversight: `openapi.ts` / `zod-schemas.ts` are regenerated by hand off the
 * DEPLOYED `app.kaminari.ad/openapi.json`, and this field ships in the same
 * release as the tools that send it. Declaring it here lets the tools carry it
 * now; the next regen absorbs it into `S[...]` and all three intersections
 * below can go. Same escape hatch `parse-campaign.ts` uses for the
 * `repeat_mode` default.
 *
 * `port-schema-parity.test.ts` cannot see these: it pairs EXPORTED port types
 * with the response parsers' `pick(` literals, so the two request-side shapes
 * stay unguarded until the regen. The MockAgent tests in
 * `http-api-gateway.test.ts` cover the wire instead.
 */
interface MaxDiscoveredAdsRequest {
  readonly max_discovered_ads?: number;
}

/** Read side of the above. `null` on anything created before the field. */
interface MaxDiscoveredAdsResponse {
  readonly max_discovered_ads?: number | null;
}

/**
 * `network_host` is absent from the generated types for the same reason
 * `max_discovered_ads` is (see above): it ships in the same release as the API
 * that returns it, and the regen reads the DEPLOYED spec. The next regen
 * absorbs it and both intersections below can go.
 *
 * It carries the ad server's DOMAIN, while `network` became the network's
 * NAME and is empty when the domain is unmapped — so an agent identifying a
 * network reads `network` first and falls back to `network_host`. Empty on a
 * pop (its serving domains rotate) and on every scan created before the
 * split, which instead has a hostname in `network`.
 */
interface NetworkHostResponse {
  readonly network_host?: string;
}

/** Update side: `null` clears the campaign's cap back to the platform default. */
interface MaxDiscoveredAdsUpdate {
  readonly max_discovered_ads?: number | null;
}

/**
 * `ad_formats` is absent from the generated types for the same reason
 * `max_discovered_ads` is (see above), and the next regen absorbs all three
 * shapes below. The request side is the closed vocabulary the API validates;
 * the read side is widened to `string` per the port's forward-compat policy
 * (see `ScanResponse.creative_kind`). `null` means every format.
 */
type AdFormat = "banner" | "video" | "pop";

interface AdFormatsRequest {
  readonly ad_formats?: readonly AdFormat[];
}

interface AdFormatsResponse {
  readonly ad_formats?: readonly string[] | null;
}

/** Update side: `null` puts the campaign back on every format. */
interface AdFormatsUpdate {
  readonly ad_formats?: readonly AdFormat[] | null;
}

/**
 * `ignore_first_n_domains` is absent from the generated types for the same
 * reason `max_discovered_ads` is (see above): the regen reads the DEPLOYED
 * spec and this field ships in the same release as the tools that send it. The
 * next regen absorbs it and every intersection below can go.
 *
 * One shape covers request, response and update, because the field is NOT
 * nullable on any of them: `0` is both the default and the reset, so there is
 * no second spelling of "skip nothing" to model.
 */
interface IgnoreFirstNDomains {
  readonly ignore_first_n_domains?: number;
}

/**
 * `check_publisher_page` ships with KAMIAD-262 ahead of the openapi regen.
 * Create default is false; response missing means true for legacy rows.
 */
interface CheckPublisherPageRequest {
  readonly check_publisher_page?: boolean;
}

interface CheckPublisherPageResponse {
  readonly check_publisher_page?: boolean;
}

/**
 * `ad_discovery` and the repeat / retry trio are required-with-default in
 * the generated type; surfaced as optional so callers omit them and the
 * API applies its defaults.
 */
export type CreateScanRequest = Pick<
  S["CreateScanRequest"],
  | "url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "country_code"
  | "emulator_id"
  | "labels"
  | "campaign_id"
  | "run_id"
> & { readonly proxy?: ScanProxyTarget } & MaxDiscoveredAdsRequest &
  AdFormatsRequest &
  IgnoreFirstNDomains &
  CheckPublisherPageRequest &
  Partial<
    Pick<
      S["CreateScanRequest"],
      "ad_discovery" | "repeat_count" | "repeat_mode" | "retry_max_attempts"
    >
  >;

export type BulkScanRequest = Pick<
  S["BulkScanRequest"],
  | "url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "country_codes"
  | "emulator_id"
  | "labels"
  | "campaign_id"
  | "run_id"
> & { readonly proxy?: ScanProxyTarget } & MaxDiscoveredAdsRequest &
  AdFormatsRequest &
  IgnoreFirstNDomains &
  CheckPublisherPageRequest &
  Partial<
    Pick<
      S["BulkScanRequest"],
      "ad_discovery" | "repeat_count" | "repeat_mode" | "retry_max_attempts"
    >
  >;

export type RecheckRequest = Pick<S["RecheckRequest"], "scope_type" | "scope_value">;

// ── Geos / emulators ──────────────────────────────────────────────

export type GeoResponse = Pick<S["GeoResponse"], "country_code" | "name" | "region" | "tier">;

export type ProxyTargetingResponse = Pick<
  S["ProxyTargetingResponse"],
  "country_code" | "proxy_type" | "regions" | "cities" | "isps" | "refreshed_at" | "ttl_seconds"
>;

export interface ProxyTargetingQuery {
  readonly country_code: string;
  /** Catalogues differ per network, so this is not cosmetic. */
  readonly proxy_type?: "residential" | "mobile";
  /** Narrows `cities` to one region. */
  readonly region?: string;
}

export type EmulatorResponse = Pick<
  S["EmulatorResponse"],
  "id" | "display_name" | "category" | "browser"
>;

// ── Campaigns ─────────────────────────────────────────────────────

export type CampaignResponse = Pick<
  S["CampaignResponse"],
  | "id"
  | "name"
  | "campaign_type"
  | "url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "country_codes"
  | "group_id"
  | "emulator_selection"
  | "proxy_type"
  | "proxy_region"
  | "proxy_city"
  | "proxy_isp"
  | "repeat_count"
  | "repeat_mode"
  | "retry_max_attempts"
  | "labels"
  | "policy_set_id"
  | "schedule_enabled"
  | "schedule_type"
  | "schedule_weekly"
  | "schedule_interval_seconds"
  | "schedule_timezone"
  | "is_archived"
  | "created_at"
  | "last_run_at"
> &
  MaxDiscoveredAdsResponse &
  AdFormatsResponse &
  IgnoreFirstNDomains &
  CheckPublisherPageResponse;

export type CampaignGroupResponse = Pick<
  S["CampaignGroupResponse"],
  | "id"
  | "name"
  | "is_default"
  | "is_archived"
  | "schedule_paused"
  | "campaign_count"
  | "created_at"
  // Newest run across the group's campaigns; `null` when none has run.
  // Projected so the `last_run_*` filters are interpretable — without
  // it an agent can narrow by last run but not see the value.
  | "last_run_at"
>;

/**
 * Slim per-row campaign shape for selection UIs
 * (`GET /api/v1/campaigns/picker`). Intentionally omits heavy fields
 * (schedule, proxy, country_codes, labels, policy_set_id, …) so the
 * picker stays cheap for orgs with thousands of campaigns. Agents
 * that need full details should call `get_campaign(id)` after a
 * selection.
 */
export type CampaignPickerItem = Pick<
  S["CampaignPickerItem"],
  "id" | "name" | "group_id" | "is_archived"
>;

export type RunResponse = Pick<
  S["RunResponse"],
  | "id"
  | "campaign_id"
  | "label"
  | "total"
  | "completed"
  | "failed"
  | "partial"
  | "cancelled"
  | "source"
  | "created_at"
>;

/**
 * Both `run_ids` and `failures` default to empty arrays in the API
 * — they're declared optional in the spec and present only when
 * action produced runs or per-campaign failures. The schema-based
 * parser emits the keys when populated, omits them when empty.
 */
export type GroupActionResponse = Pick<
  S["GroupActionResponse"],
  "group_id" | "affected_campaigns" | "cancelled_count" | "run_ids" | "failures"
>;

export type CreateCampaignRequest = Pick<
  S["CreateCampaignRequest"],
  | "name"
  | "campaign_type"
  | "url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "country_codes"
  | "group_id"
  | "labels"
  | "policy_set_id"
  | "schedule_enabled"
  | "notifications"
> &
  MaxDiscoveredAdsRequest &
  AdFormatsRequest &
  IgnoreFirstNDomains &
  CheckPublisherPageRequest &
  // emulator_mode + proxy_* are required-with-default in the generated
  // type; surface them (and the rest of the config block) as optional so
  // callers only send what they want and the API supplies its defaults.
  Partial<
    Pick<
      S["CreateCampaignRequest"],
      | "emulator_categories"
      | "emulator_specific_ids"
      | "emulator_mode"
      | "proxy_type"
      | "proxy_region"
      | "proxy_city"
      | "proxy_isp"
      | "repeat_count"
      | "repeat_mode"
      | "retry_max_attempts"
      | "schedule_type"
      | "schedule_weekly"
      | "schedule_interval_seconds"
      | "schedule_timezone"
    >
  >;

export type UpdateCampaignRequest = Pick<
  S["UpdateCampaignRequest"],
  | "name"
  | "url"
  | "ad_tag"
  | "vast_tag"
  | "referrer"
  | "country_codes"
  | "group_id"
  | "emulator_categories"
  | "emulator_specific_ids"
  | "emulator_mode"
  | "proxy_type"
  | "proxy_region"
  | "proxy_city"
  | "proxy_isp"
  | "repeat_count"
  | "repeat_mode"
  | "retry_max_attempts"
  | "labels"
  | "policy_set_id"
  | "schedule_type"
  | "schedule_weekly"
  | "schedule_interval_seconds"
  | "schedule_enabled"
  | "schedule_timezone"
  | "notifications"
> &
  MaxDiscoveredAdsUpdate &
  AdFormatsUpdate &
  IgnoreFirstNDomains &
  CheckPublisherPageRequest;

export type CreateCampaignGroupRequest = Pick<S["CreateCampaignGroupRequest"], "name">;
export type UpdateCampaignGroupRequest = Pick<S["UpdateCampaignGroupRequest"], "name">;

// ── Tag definitions ───────────────────────────────────────────────

export type TagDefinitionResponse = Pick<
  S["TagDefinitionWithStatsResponse"],
  | "slug"
  | "category"
  | "source"
  | "display_name"
  | "description"
  | "severity"
  | "scope"
  | "organization_id"
  | "visibility"
  | "scans_count"
  | "rules_count"
  | "is_active"
>;

/**
 * Minimal info about a custom rule that produces a given tag — used
 * inside the `TagDefinitionDetailResponse` `linked_rules` array. Slim
 * by design: agents that want full rule details can call
 * `get_custom_rule(id)`. Kept narrow so the tag detail payload stays
 * token-cheap for orgs with hundreds of rules per tag.
 */
export type LinkedRule = Pick<S["LinkedRuleResponse"], "id" | "name" | "is_active">;

/**
 * Detail view for a single tag definition (`GET /api/v1/tag-definitions/{slug}`).
 *
 * The detail endpoint returns the full `TagDefinitionDetailResponse`
 * which extends the per-row `TagDefinitionWithStatsResponse` with
 * the `linked_rules` array — agents using `get_tag_definition` see
 * which custom rules currently produce this tag without having to
 * grep `list_custom_rules` by `tag_slug` themselves.
 *
 * The array MAY be absent (older API versions return the field only
 * when the tag has linked rules); both `linked_rules: []` and the
 * key being absent are valid — agents should treat both as "no
 * rules currently linked".
 */
export interface TagDefinitionDetailResponse extends TagDefinitionResponse {
  readonly linked_rules?: readonly LinkedRule[];
}

export type UpdateTagDefinitionRequest = Pick<
  S["UpdateTagDefinitionRequest"],
  "display_name" | "description" | "visibility" | "severity"
>;

// ── Custom rules ──────────────────────────────────────────────────

export type CustomRuleResponse = Pick<
  S["CustomRuleResponse"],
  | "id"
  | "organization_id"
  | "name"
  | "tag_slug"
  | "rule_type"
  | "config"
  | "target"
  | "is_active"
  | "created_at"
  | "scope"
> & {
  readonly disabled_tags?: readonly string[] | undefined;
  readonly tag_disable_impact?:
    | Readonly<Record<string, readonly { readonly id: string; readonly name: string }[]>>
    | undefined;
  readonly security_tags?: readonly string[] | undefined;
};

export type RuleTestRequest = Pick<
  S["RuleTestRequest"],
  "rule_type" | "config" | "target" | "scan_id"
>;

export type RuleTestResponse = Pick<S["RuleTestResponse"], "matched" | "elapsed_ms"> & {
  /** Per-tag match results (typed loosely — the API ships full per-tag detail). */
  readonly tags: readonly Readonly<{ tag_slug: string; detail?: string | null }>[];
};

export type RuleTestBatchRequest = S["RuleTestBatchRequest"];

export type RuleTestBatchResponse = S["RuleTestBatchResponse"];

/**
 * API source has `tag_slug` and `target` as required strings (with
 * defaults "" and "page"). Agent ergonomics — surface them as optional.
 */
export type CreateCustomRuleRequest = Pick<
  S["CreateCustomRuleRequest"],
  "name" | "rule_type" | "config"
> & {
  readonly tag_slug?: string;
  readonly target?: string;
};

export type UpdateCustomRuleRequest = Pick<
  S["UpdateCustomRuleRequest"],
  "name" | "tag_slug" | "config" | "target" | "is_active"
>;

// ── Policy sets ───────────────────────────────────────────────────

export type PolicySetResponse = Pick<
  S["PolicySetResponse"],
  | "id"
  | "name"
  | "description"
  | "organization_id"
  | "visibility"
  | "is_approved"
  | "is_default"
  | "entries"
  | "created_at"
>;

/**
 * `GET /api/v1/policy-sets` returns a slim per-item shape that
 * intentionally OMITS `entries` (the API exposes `PolicySetListItem`
 * for paginated list views — entries are loaded on demand via
 * `getPolicySet(id)`). Using the full `PolicySetResponse` for list
 * items would fail zod parse on every real call because `entries`
 * is required there but absent in the list payload.
 */
export type PolicySetListItemResponse = Pick<
  S["PolicySetListItem"],
  | "id"
  | "name"
  | "description"
  | "organization_id"
  | "visibility"
  | "is_approved"
  | "is_default"
  | "created_at"
>;

/**
 * Sum-type policy rule. Discriminated by ``rule_type``; exactly one
 * value-block is populated per row:
 *
 *   - ``tag``             -> ``tag_slug``
 *   - ``iab_v3``          -> ``iab_v3`` (IAB Content Taxonomy V3 prefix, tier1..4)
 *   - ``brand``           -> ``brand`` (case-insensitive equality)
 *   - ``ai_category``     -> ``ai_category`` (freeform LLM-generated prefix)
 *   - ``custom_taxonomy`` -> ``custom_taxonomy`` (per-org node prefix)
 *
 * The remaining blocks are ``null``. Agents that only care about one
 * kind can branch on ``rule_type`` and ignore the rest. ``country_codes``
 * narrows the rule to specific ISO countries; an empty list means all.
 */
export type PolicyEntryResponse = Pick<
  S["PolicyEntryResponse"],
  | "id"
  | "rule_type"
  | "tag_slug"
  | "iab_v3"
  | "brand"
  | "ai_category"
  | "custom_taxonomy"
  | "country_codes"
>;

export type CreatePolicySetRequest = Pick<
  S["CreatePolicySetRequest"],
  "name" | "description" | "entries"
>;

export type UpdatePolicySetRequest = Pick<
  S["UpdatePolicySetRequest"],
  "name" | "description" | "entries"
>;

/** One campaign bound to a policy set. */
export type LinkedCampaignResponse = Pick<
  S["LinkedCampaignResponse"],
  "id" | "name" | "is_archived"
>;

export type AttachCampaignsRequest = Pick<S["AttachCampaignsRequest"], "campaign_ids">;

export type DetachCampaignsRequest = Pick<
  S["DetachCampaignsRequest"],
  "campaign_ids" | "detach_all"
>;

export interface ListPolicySetCampaignsFilters {
  readonly q?: string;
  readonly page: number;
  readonly limit: number;
}

// ── Custom taxonomies ─────────────────────────────────────────────

/**
 * Per-org custom classification taxonomy. Slim summary used by the
 * list endpoint (`GET /api/v1/custom-taxonomies`); the full tree is
 * fetched separately via `getCustomTaxonomy` to keep the list page
 * token-cheap for orgs with many taxonomies.
 */
export type CustomTaxonomyListItem = Pick<
  S["CustomTaxonomyListItem"],
  | "id"
  | "name"
  | "slug"
  | "description"
  | "is_active"
  | "show_in_public_report"
  | "version"
  | "node_count"
  | "created_at"
  | "updated_at"
>;

/**
 * One node inside a custom taxonomy tree. ``parent_id`` is null for
 * top-level nodes; ``level`` is 1-based; ``position`` is the
 * 0-indexed sibling order. Exactly one node per taxonomy is marked
 * ``is_default`` — that's the fallback for scans the LLM cannot
 * confidently classify into the rest of the tree.
 */
export type TaxonomyNodeResponse = Pick<
  S["TaxonomyNodeResponse"],
  "id" | "parent_id" | "level" | "position" | "name" | "description" | "is_default"
>;

/**
 * Full custom taxonomy with its tree. Returned by getCustomTaxonomy,
 * createCustomTaxonomy, updateCustomTaxonomy, restoreCustomTaxonomy.
 *
 * `nodes` is narrowed to the agent-facing `TaxonomyNodeResponse`
 * Pick. The OpenAPI envelope already lists the full schema; we keep
 * the same field set on the wire and a thinner public type.
 *
 * The non-`nodes` fields use `Pick<S["CustomTaxonomyResponse"], …>`
 * so a future API rename / removal fails this file at `tsc`
 * immediately on the next regen.
 */
export type CustomTaxonomyResponse = Pick<
  S["CustomTaxonomyResponse"],
  | "id"
  | "organization_id"
  | "name"
  | "slug"
  | "description"
  | "is_active"
  | "show_in_public_report"
  | "version"
  | "created_at"
  | "updated_at"
> & {
  readonly nodes: readonly TaxonomyNodeResponse[];
};

/**
 * Request shape for one node when creating or updating a taxonomy.
 *
 * ``client_id`` and ``parent_client_id`` are arbitrary strings the
 * caller chooses to express the parent-child relationship in a flat
 * array (the API stitches the tree from these). They never persist —
 * after the request returns, ``id`` (UUID) is the canonical handle.
 */
export type TaxonomyNodeRequest = Pick<
  S["TaxonomyNodeRequest"],
  "client_id" | "parent_client_id" | "name" | "description" | "is_default"
>;

export type CreateCustomTaxonomyRequest = Pick<
  S["CreateCustomTaxonomyRequest"],
  "name" | "description" | "show_in_public_report" | "nodes"
>;

export type UpdateCustomTaxonomyRequest = Pick<
  S["UpdateCustomTaxonomyRequest"],
  "name" | "description" | "show_in_public_report" | "nodes"
>;

export type ParseTaxonomyTextRequest = Pick<S["ParseTaxonomyTextRequest"], "text">;

/** One node parsed from free-form text — agents finish the tree by setting is_default + parent links. */
export type ParsedTaxonomyNode = Pick<S["ParsedTaxonomyNode"], "level" | "name" | "description">;

/**
 * Result of `POST /api/v1/custom-taxonomies/parse-text`. Always a
 * preview — nothing is persisted until the agent calls
 * `createCustomTaxonomy` with the returned nodes (after picking a
 * default). Warnings list any rows the parser had to skip / repair.
 *
 * `nodes` is narrowed to the agent-facing `ParsedTaxonomyNode` Pick;
 * `warnings` keeps the upstream `string[]` shape.
 */
export type ParseTaxonomyTextResponse = Pick<S["ParseTaxonomyTextResponse"], "warnings"> & {
  readonly nodes: readonly ParsedTaxonomyNode[];
};

// ── Alerts ────────────────────────────────────────────────────────

/**
 * Alert row.
 *
 * `rule_type` is the kind of policy rule that triggered the alert
 * (one of: ``tag``, ``iab_v3``, ``brand``, ``ai_category``,
 * ``custom_taxonomy``). `matched_value` is the canonical text the
 * scan matched against the rule (e.g. tag display name, IAB tier
 * path, brand string, taxonomy node path) — null only for legacy
 * rows produced before COOP-13940 P3.
 *
 * `tag_slug` / `tag_display_name` remain populated for legacy
 * tag-kind alerts; for non-tag kinds inspect `matched_value`.
 */
export type AlertResponse = Pick<
  S["AlertResponse"],
  | "id"
  | "scan_id"
  | "campaign_id"
  | "policy_set_id"
  | "violation_rule_id"
  | "rule_type"
  | "matched_value"
  | "tag_slug"
  | "tag_display_name"
  | "country_code"
  | "status"
  | "closed_by"
  | "scan_url"
  | "offer_url"
  | "created_at"
  | "updated_at"
  | "delivery"
  | "last_status_change"
>;

export type AlertStatsResponse = Pick<
  S["AlertStatsResponse"],
  "open" | "escalated" | "resolved" | "dismissed"
>;

export type UpdateAlertStatusRequest = Pick<S["UpdateAlertStatusRequest"], "status">;

/** `GET /api/v1/alerts/{alert_id}/logs` (KAMIAD-191). */
export type AlertLogsResponse = Pick<
  S["AlertLogsResponse"],
  "deliveries" | "not_sent_events" | "status_history"
>;
export type AlertDeliveryLogEntry = Pick<
  S["AlertDeliveryLogEntryResponse"],
  | "event_type"
  | "alert_status"
  | "occurred_at"
  | "channel"
  | "destination_name"
  | "destination_target"
  | "destination_deleted"
  | "status"
  | "attempts"
  | "failure_reason"
  | "finished_at"
>;

export type BulkUpdateAlertStatusRequest = Pick<
  S["BulkUpdateAlertStatusRequest"],
  | "status"
  | "ids"
  | "all_matching"
  | "filter_status"
  | "filter_campaign_id"
  | "filter_policy_set_ids"
  | "filter_tag_slugs"
  | "filter_country_codes"
  | "filter_date_from"
  | "filter_date_to"
  | "filter_timezone"
  | "filter_delivery"
  | "filter_scan_id"
>;

export type BulkUpdateAlertStatusResponse = Pick<
  S["BulkUpdateAlertStatusResponse"],
  "updated" | "skipped"
>;

// ── Webhooks ──────────────────────────────────────────────────────

export type WebhookResponse = Pick<
  S["WebhookResponse"],
  | "id"
  | "url"
  | "description"
  | "event_types"
  | "campaign_ids"
  | "is_active"
  | "disabled_reason"
  | "disabled_at"
  | "health"
  | "created_at"
  | "updated_at"
>;

/**
 * `POST /api/v1/webhooks` returns a wrapped envelope
 * `{ webhook, secret }`. The `secret` is shown exactly once on
 * creation / rotation; the server stores only a hash thereafter.
 *
 * Defined manually (not via Pick) because the wrapped `webhook` is the
 * narrowed agent-facing `WebhookResponse`, not the full API shape.
 */
export interface WebhookCreatedResponse {
  readonly webhook: WebhookResponse;
  readonly secret: string;
}

export type DeliveryAttemptResponse = Pick<
  S["DeliveryAttemptResponse"],
  | "id"
  | "event_id"
  | "event_type"
  | "response_status"
  | "success"
  | "attempt_number"
  | "error_code"
  | "elapsed_ms"
  | "created_at"
>;

export type EventCatalogEntryResponse = Pick<
  S["EventCatalogEntryResponse"],
  "event_type" | "description"
> & {
  /** Sample payload omitted from agent view (heavy nested JSON). */
  readonly sample_payload?: Readonly<Record<string, unknown>>;
};

/**
 * Wraps a list of {@link EventCatalogEntryResponse}.
 *
 * Defined as a hand-written interface (not `Pick<S["EventCatalogResponse"]>`)
 * because the projected `entries` field references our narrowed
 * `EventCatalogEntryResponse` (sample payloads omitted), which is a
 * structural subtype of the SDK shape but not the same TypeScript type.
 */
export interface EventCatalogResponse {
  readonly entries: readonly EventCatalogEntryResponse[];
}

export type BulkReplayResponse = Pick<S["BulkReplayResponse"], "replayed" | "skipped">;

export type CreateWebhookRequest = Pick<
  S["CreateWebhookRequest"],
  "url" | "description" | "event_types" | "campaign_ids"
>;

export type UpdateWebhookRequest = Pick<
  S["UpdateWebhookRequest"],
  "url" | "description" | "event_types" | "campaign_ids" | "is_active"
> &
  // clear_campaign_ids is required-with-default in the generated type;
  // surface it as optional so omitting it leaves the restriction as-is.
  Partial<Pick<S["UpdateWebhookRequest"], "clear_campaign_ids">>;

export type BulkReplayRequest = Pick<S["BulkReplayRequest"], "from_ts" | "to_ts">;

// ── Billing / invoicing ───────────────────────────────────────────

export type BillingSummaryResponse = Pick<
  S["BillingSummaryResponse"],
  | "balance_micros"
  | "plan_id"
  | "plan_name"
  | "checks_per_period"
  | "checks_used"
  | "period_start"
  | "period_end"
  | "price_per_extra_check_micros"
  | "is_suspended"
  | "can_create_scan"
  | "billing_mode"
  | "current_plan_is_custom"
  | "credit_limit_micros"
  | "effective_minimum_balance_micros"
  | "scheduled_next_plan_id"
  | "scheduled_next_plan_name"
  | "scheduled_effective_at"
> & {
  /**
   * Why scans are blocked, if any.
   *
   * API source narrows this to a specific enum (`no_subscription` |
   * `suspended` | `insufficient_funds`). We surface it as `string |
   * null` for agent ergonomics — new reasons added on the API side
   * surface without an MCP release.
   */
  readonly block_reason: string | null;
};

export type UsageResponse = Pick<
  S["UsageResponse"],
  | "id"
  | "scan_id"
  | "charged_micros"
  | "balance_after_micros"
  | "within_plan"
  | "event_type"
  | "created_at"
>;

export type UsagePeriodSummaryResponse = Pick<
  S["UsagePeriodSummaryResponse"],
  | "period_start"
  | "period_end"
  | "checks"
  | "rechecks"
  | "within_plan"
  | "overage"
  | "charged_micros"
>;

export type BalanceTransactionResponse = Pick<
  S["BalanceTransactionResponse"],
  | "id"
  | "type"
  | "amount_micros"
  | "balance_after_micros"
  | "description"
  | "reference_kind"
  | "reference_id"
  | "actor_user_id"
  | "created_at"
>;

export type InvoiceResponse = Pick<
  S["InvoiceResponse"],
  | "id"
  | "number"
  | "type"
  | "status"
  | "total_micros"
  | "currency"
  | "period_start"
  | "period_end"
  | "issued_at"
  | "paid_at"
  | "voided_at"
  | "has_pdf"
  | "description"
  | "payment_method"
  | "created_at"
> & {
  /** Loose typing on the lifecycle enums — see `block_reason` rationale. */
  readonly type: string;
  readonly status: string;
};

// ── Alert notifications ───────────────────────────────────────────

export type AlertNotificationDestinationResponse = Pick<
  S["AlertNotificationDestinationResponse"],
  | "id"
  | "channel"
  | "name"
  | "is_active"
  | "is_default_target"
  | "version"
  | "consecutive_failures"
  | "last_delivery_at"
  | "last_delivery_status"
  | "slack_workspace_id"
  | "slack_channel_name"
  | "telegram_chat_title"
  | "telegram_chat_type"
  | "email_address"
  | "included_label_keys"
  | "created_at"
  | "updated_at"
> &
  LabelRouteResponse &
  StatusButtonsResponse &
  SeverityFilterResponse &
  MessageFormatResponse;

/**
 * Label-routing fields ship in the same release as the tools that read them,
 * so they are extended as optional rather than picked: `list_alert_destinations`
 * and `get_campaign_alert_overrides` must keep parsing responses of an API that
 * predates them. Same escape hatch as `MaxDiscoveredAdsResponse`.
 */
interface LabelRouteResponse {
  readonly route_label_key?: string | null;
  readonly route_label_values?: readonly string[];
}

/**
 * `status_buttons` is extended as optional for the same reason: an API that
 * predates KAMIAD-270 omits it, and `list_alert_destinations` must still parse.
 */
interface StatusButtonsResponse {
  readonly status_buttons?: readonly string[];
}

/**
 * `included_severities` / `message_format` are optional for the same
 * reason: an API that predates KAMIAD-271 omits them, and
 * `list_alert_destinations` must still parse.
 */
interface SeverityFilterResponse {
  readonly included_severities?: readonly string[];
}

interface MessageFormatResponse {
  readonly message_format?: "full" | "compact";
}

interface RoutingLabelKeyResponse {
  readonly routing_label_key?: string | null;
}

export type CampaignOverridesResponse = Pick<
  S["CampaignOverridesResponse"],
  "campaign_id" | "mode" | "destination_ids"
> &
  RoutingLabelKeyResponse;

// ── Webhook test ───────────────────────────────────────────────────

export type TestWebhookRequest = Pick<S["TestWebhookRequest"], "event_type">;

export type TestWebhookResponse = Pick<
  S["TestWebhookResponse"],
  "success" | "response_status" | "elapsed_ms" | "error_code" | "response_body"
>;

export type SetDestinationVersionRequest = Pick<S["SetDestinationVersionRequest"], "version">;

export type SetDestinationStatusButtonsRequest = Pick<
  S["SetDestinationStatusButtonsRequest"],
  "status_buttons"
>;

export type SetDestinationIncludedSeveritiesRequest = Pick<
  S["SetDestinationIncludedSeveritiesRequest"],
  "included_severities"
>;

export type SetDestinationMessageFormatRequest = Pick<
  S["SetDestinationMessageFormatRequest"],
  "message_format"
>;

export type SetCampaignOverridesRequest = Pick<
  S["SetCampaignOverridesRequest"],
  "mode" | "destination_ids" | "routing_label_key"
>;

// ── Filters (query params, not body schemas) ──────────────────────

/**
 * Filters for `GET /api/v1/scans`. All filter fields are optional;
 * the API applies a 7-day rolling window on `date_from` if no
 * temporal filter is set. `label_*` is a dynamic key family — the
 * gateway whitelists every `label_<key>` from the caller's
 * label-definitions on the request and forwards them verbatim.
 */
export interface ListScansFilters {
  readonly status?: string;
  readonly country_code?: string;
  readonly url?: string;
  readonly scan_id?: string;
  readonly date_from?: string;
  readonly date_to?: string;
  readonly timezone?: string;
  readonly run_id?: string;
  readonly campaign_id?: string;
  readonly group_id?: string;
  readonly parent_scan_id?: string;
  readonly tag?: string;
  /** `any` (default) matches at least one `tag`; `all` requires every one. */
  readonly tag_match?: string;
  readonly ai_category?: string;
  readonly iab_v3_category?: string;
  readonly iab_category?: string;
  readonly brand?: string;
  readonly page: number;
  readonly limit: number;
  /** Dynamic per-org label filters: `label_<key>=<value>`. */
  readonly [labelKey: `label_${string}`]: string | number | undefined;
}

/**
 * Filters for `GET /api/v1/alerts`. `policy_set_id`, `tag` and
 * `country_code` accept comma-separated values and match any of them.
 * `date_from` / `date_to` are inclusive calendar days read in
 * `timezone`; omitting both spans all time.
 */
export interface ListAlertsFilters {
  readonly campaign_id?: string;
  readonly status?: string;
  readonly policy_set_id?: string;
  readonly tag?: string;
  readonly country_code?: string;
  readonly date_from?: string;
  readonly date_to?: string;
  readonly timezone?: string;
  readonly delivery?: S["DeliveryFilter"];
  readonly scan_id?: string;
  readonly page: number;
  readonly limit: number;
}

/** Every {@link ListAlertsFilters} field except `status` + paging. */
export type AlertStatsFilters = Omit<ListAlertsFilters, "status" | "page" | "limit">;

/**
 * Filters for `GET /api/v1/billing/usage`. ``date_from`` /
 * ``date_to`` accept ISO 8601 *datetime* strings (with timezone
 * offset) — the API treats them as inclusive bounds. Plain dates
 * (YYYY-MM-DD) also work; the API normalises to UTC midnight.
 */
export interface ListUsageFilters {
  readonly date_from?: string;
  readonly date_to?: string;
  readonly scan_id?: string;
  readonly page: number;
  readonly limit: number;
}

/**
 * Possible values for ``ListBalanceHistoryFilters.type``.
 *
 * Aliased straight off the generated schema rather than hand-mirrored:
 * a value added on the API side (`card_top_up` was) then reaches this
 * filter on the next `gen:api-types`, and any consumer that still
 * enumerates the old list fails `tsc` instead of silently rejecting the
 * new value locally.
 */
export type BalanceTransactionType = S["BalanceTransactionType"];

export interface ListBalanceHistoryFilters {
  readonly date_from?: string;
  readonly date_to?: string;
  /** Multi-select: pass several values to OR them. */
  readonly type?: readonly BalanceTransactionType[];
  readonly page: number;
  readonly limit: number;
}

/** Possible values for ``ListInvoicesFilters.type`` and ``status``. */
export type InvoiceType = "proforma" | "final";
export type InvoiceStatus = "draft" | "issued" | "paid" | "voided" | "overdue";

/**
 * Filters for `GET /api/v1/invoices`. The OpenAPI spec also lists
 * `organization_id` as a query — it is intentionally NOT exposed via
 * MCP because the public `/api/v1` is always org-scoped to the
 * caller's Bearer token. Cross-tenant queries belong on
 * `/api/admin/*`, which MCP does not consume.
 */
export interface ListInvoicesFilters extends PageFilters {
  readonly type?: InvoiceType;
  readonly status?: InvoiceStatus;
}

export interface ListWebhookDeliveriesFilters extends PageFilters {
  readonly success?: boolean;
  /** ISO 8601 datetime (inclusive). */
  readonly from_ts?: string;
  readonly to_ts?: string;
}

export interface ListTagsFilters {
  readonly category?: string;
  /** Archived definitions are excluded unless this is `true`. */
  readonly include_archived?: boolean;
}

/** Filters for `GET /api/v1/custom-taxonomies` (not paginated). */
export interface ListCustomTaxonomiesFilters {
  /** Soft-deleted taxonomies are excluded unless this is `true`. */
  readonly include_inactive?: boolean;
}

// ── Account labels ────────────────────────────────────────────────

export type LabelDefinitionResponse = Pick<
  S["LabelDefinitionResponse"],
  "key" | "display_name" | "position" | "auto_extract" | "show_in_public_report"
>;

/**
 * Item shape used inside ``UpdateLabelDefinitionsRequest.labels`` —
 * the API derives ``position`` from array order on update.
 */
export type LabelDefinitionItem = Pick<
  S["LabelDefinitionItem"],
  "key" | "display_name" | "auto_extract" | "show_in_public_report"
>;

export type UpdateLabelDefinitionsRequest = Pick<S["UpdateLabelDefinitionsRequest"], "labels">;

// ── Custom roles (write side) ─────────────────────────────────────

export type CreateCustomRoleRequest = Pick<S["CreateCustomRoleRequest"], "name" | "permissions">;

// ── Binary downloads ──────────────────────────────────────────────

/**
 * Raw bytes + content-type returned from a binary endpoint
 * (`GET /scans/.../screenshot`, `GET /invoices/.../pdf`). The bytes
 * stay opaque to the gateway — tools base64-encode them inline when
 * building the MCP `image` / `resource` content block.
 */
export interface BinaryDownload {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

/** One surface of a scan whose sub-resource contents the crawler kept. */
export type ResourceSurface =
  | { readonly kind: "page" }
  | { readonly kind: "creative" }
  | { readonly kind: "landing"; readonly ord: number };

/**
 * One captured script, fetch / XHR response or child-frame document, as
 * listed in a surface's `resource-bodies` artifact. `index` is the row's
 * position in that artifact, stable because the artifact never changes.
 * `skipped` names why the body was not kept (`too_large`, `unavailable`,
 * `budget`); `null` when it was.
 */
export interface CapturedResource {
  readonly index: number;
  readonly url: string;
  readonly resource_type: string;
  readonly content_type: string;
  readonly size: number;
  readonly skipped: string | null;
}

/** A {@link CapturedResource} with its body; `body` is `null` when skipped. */
export interface CapturedResourceBody extends CapturedResource {
  readonly body: string | null;
}

export interface PageFilters {
  readonly page: number;
  readonly limit: number;
}

/**
 * Inclusive calendar-day bounds shared by the campaign and
 * campaign-group lists, read in `timezone` (IANA name, UTC by
 * default). "Last run" is the newest run, so setting either last-run
 * bound excludes anything that has never run.
 */
export interface CampaignDateFilters {
  readonly created_from?: string;
  readonly created_to?: string;
  readonly last_run_from?: string;
  readonly last_run_to?: string;
  readonly timezone?: string;
}

export interface ListCampaignsFilters extends PageFilters, CampaignDateFilters {
  readonly group_id?: string;
  readonly archived?: boolean;
  readonly q?: string;
}

/**
 * Filters for `GET /api/v1/campaign-groups`. The endpoint returns a
 * bare array — no `page` / `limit`.
 */
export interface ListCampaignGroupsFilters extends CampaignDateFilters {
  readonly archived?: boolean;
  readonly q?: string;
}

/**
 * Filters for `GET /api/v1/campaigns/picker` (NOT paginated). The
 * picker returns a bare array capped by `limit` and tuned for
 * autocomplete UIs.
 */
export interface ListCampaignsPickerFilters {
  readonly archived?: boolean;
  readonly group_id?: string;
  readonly q?: string;
  readonly limit?: number;
}

/**
 * Filters for `GET /api/v1/policy-sets` (list).
 *
 * `visibility` narrows the result to one scope:
 *   - `private` — org-owned sets only;
 *   - `public`  — Kaminari Ad-curated sets visible to every org.
 *
 * Omit the field to get **both** combined (the API treats absence as
 * "no filter"). There is no explicit `all` value on the API side.
 */
export interface ListPolicySetsFilters extends PageFilters {
  readonly visibility?: "private" | "public";
}

/**
 * Port for outbound calls to `/api/v1`. Every method maps 1:1 to an
 * MCP tool. Path / body shapes mirror the generated OpenAPI types.
 */
export interface ApiGateway {
  // Account
  getAccount(): Promise<Result<OrgResponse, ApiError>>;
  updateOrg(body: UpdateOrgRequest): Promise<Result<OrgResponse, ApiError>>;
  listOrgUsers(): Promise<Result<readonly UserResponse[], ApiError>>;
  inviteUser(body: InviteUserRequest): Promise<Result<UserResponse, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  updateUserRole(userId: string, body: UpdateUserRoleRequest): Promise<Result<null, ApiError>>;
  removeUser(userId: string): Promise<Result<null, ApiError>>;
  transferOwnership(userId: string): Promise<Result<null, ApiError>>;
  listOrgRoles(): Promise<Result<readonly RoleResponse[], ApiError>>;
  listApiKeys(): Promise<Result<readonly ApiKeyResponse[], ApiError>>;
  createApiKey(body: CreateApiKeyRequest): Promise<Result<ApiKeyCreatedResponse, ApiError>>;
  revokeApiKey(keyId: string): Promise<Result<null, ApiError>>;

  // Scans
  listScans(
    filters: ListScansFilters
  ): Promise<Result<PaginatedResponse<ScanBriefResponse>, ApiError>>;
  getScan(scanId: string): Promise<Result<ScanResponse, ApiError>>;
  listScanChildren(
    scanId: string,
    filters: PageFilters
  ): Promise<Result<PaginatedResponse<ScanBriefResponse>, ApiError>>;
  createScan(body: CreateScanRequest): Promise<Result<ScanResponse, ApiError>>;
  createBulkScans(body: BulkScanRequest): Promise<Result<readonly ScanResponse[], ApiError>>;
  recheckScans(body: RecheckRequest): Promise<Result<RecheckResponse, ApiError>>;
  cancelScan(scanId: string): Promise<Result<CancelPendingResponse, ApiError>>;
  listScanTags(scanId: string): Promise<Result<readonly ScanTagResponse[], ApiError>>;

  // Geos / emulators
  listGeos(): Promise<Result<readonly GeoResponse[], ApiError>>;
  listEmulators(): Promise<Result<readonly EmulatorResponse[], ApiError>>;
  getProxyTargeting(query: ProxyTargetingQuery): Promise<Result<ProxyTargetingResponse, ApiError>>;

  // Campaigns
  listCampaigns(
    filters: ListCampaignsFilters
  ): Promise<Result<PaginatedResponse<CampaignResponse>, ApiError>>;
  getCampaign(id: string): Promise<Result<CampaignResponse, ApiError>>;
  createCampaign(body: CreateCampaignRequest): Promise<Result<CampaignResponse, ApiError>>;
  updateCampaign(
    id: string,
    body: UpdateCampaignRequest
  ): Promise<Result<CampaignResponse, ApiError>>;
  runCampaign(id: string): Promise<Result<RunResponse, ApiError>>;
  archiveCampaign(id: string): Promise<Result<CampaignResponse, ApiError>>;
  unarchiveCampaign(id: string): Promise<Result<CampaignResponse, ApiError>>;
  cancelCampaign(id: string): Promise<Result<CancelPendingResponse, ApiError>>;
  listCampaignRuns(
    campaignId: string,
    filters: PageFilters
  ): Promise<Result<PaginatedResponse<RunResponse>, ApiError>>;
  /**
   * `GET /api/v1/campaigns/picker` — slim per-row list for
   * autocomplete / combobox UIs. Returns a bare array (not paginated)
   * — the API treats picker as a non-paginated lookup table.
   */
  listCampaignsPicker(
    filters?: ListCampaignsPickerFilters
  ): Promise<Result<readonly CampaignPickerItem[], ApiError>>;

  // Runs
  getRun(id: string): Promise<Result<RunResponse, ApiError>>;
  cancelRun(id: string): Promise<Result<CancelPendingResponse, ApiError>>;
  listRunScans(
    runId: string,
    filters: PageFilters
  ): Promise<Result<PaginatedResponse<ScanTileResponse>, ApiError>>;

  // Campaign groups
  /**
   * API returns a bare `CampaignGroupResponse[]` (not paginated) — no
   * `page` / `limit`.
   */
  listCampaignGroups(
    filters?: ListCampaignGroupsFilters
  ): Promise<Result<readonly CampaignGroupResponse[], ApiError>>;
  getCampaignGroup(id: string): Promise<Result<CampaignGroupResponse, ApiError>>;
  createCampaignGroup(
    body: CreateCampaignGroupRequest
  ): Promise<Result<CampaignGroupResponse, ApiError>>;
  updateCampaignGroup(
    id: string,
    body: UpdateCampaignGroupRequest
  ): Promise<Result<CampaignGroupResponse, ApiError>>;
  runCampaignGroup(id: string): Promise<Result<GroupActionResponse, ApiError>>;
  cancelCampaignGroup(id: string): Promise<Result<GroupActionResponse, ApiError>>;
  /** Returns `GroupActionResponse` (action summary), NOT the group entity. */
  archiveCampaignGroup(id: string): Promise<Result<GroupActionResponse, ApiError>>;
  /** Returns `GroupActionResponse` (action summary), NOT the group entity. */
  unarchiveCampaignGroup(id: string): Promise<Result<GroupActionResponse, ApiError>>;
  pauseCampaignGroupSchedule(id: string): Promise<Result<CampaignGroupResponse, ApiError>>;
  resumeCampaignGroupSchedule(id: string): Promise<Result<CampaignGroupResponse, ApiError>>;

  // Tag definitions
  listTags(filters?: ListTagsFilters): Promise<Result<readonly TagDefinitionResponse[], ApiError>>;
  getTagDefinition(slug: string): Promise<Result<TagDefinitionDetailResponse, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  updateTagDefinition(
    slug: string,
    body: UpdateTagDefinitionRequest
  ): Promise<Result<null, ApiError>>;
  deleteTagDefinition(slug: string): Promise<Result<null, ApiError>>;

  // Custom rules
  listCustomRules(
    filters: PageFilters
  ): Promise<Result<PaginatedResponse<CustomRuleResponse>, ApiError>>;
  getCustomRule(id: string): Promise<Result<CustomRuleResponse, ApiError>>;
  createCustomRule(body: CreateCustomRuleRequest): Promise<Result<CustomRuleResponse, ApiError>>;
  updateCustomRule(
    id: string,
    body: UpdateCustomRuleRequest
  ): Promise<Result<CustomRuleResponse, ApiError>>;
  deleteCustomRule(id: string): Promise<Result<null, ApiError>>;
  setCustomRuleDisabledTags(
    id: string,
    slugs: readonly string[]
  ): Promise<Result<CustomRuleResponse, ApiError>>;
  testCustomRule(body: RuleTestRequest): Promise<Result<RuleTestResponse, ApiError>>;
  testCustomRulesBatch(
    body: RuleTestBatchRequest
  ): Promise<Result<RuleTestBatchResponse, ApiError>>;

  // Policy sets
  listPolicySets(
    filters: ListPolicySetsFilters
  ): Promise<Result<PaginatedResponse<PolicySetListItemResponse>, ApiError>>;
  getPolicySet(id: string): Promise<Result<PolicySetResponse, ApiError>>;
  createPolicySet(body: CreatePolicySetRequest): Promise<Result<PolicySetResponse, ApiError>>;
  updatePolicySet(
    id: string,
    body: UpdatePolicySetRequest
  ): Promise<Result<PolicySetResponse, ApiError>>;
  deletePolicySet(id: string): Promise<Result<null, ApiError>>;
  listPolicySetCampaigns(
    id: string,
    filters: ListPolicySetCampaignsFilters
  ): Promise<Result<PaginatedResponse<LinkedCampaignResponse>, ApiError>>;
  /**
   * Incremental bind. API returns 204 No Content; gateway surfaces
   * `null`. Unlike `updatePolicySet`, existing bindings survive.
   */
  attachPolicySetCampaigns(
    id: string,
    body: AttachCampaignsRequest
  ): Promise<Result<null, ApiError>>;
  /** Incremental unbind. API returns 204 No Content. */
  detachPolicySetCampaigns(
    id: string,
    body: DetachCampaignsRequest
  ): Promise<Result<null, ApiError>>;

  // Account labels
  listAccountLabels(): Promise<Result<readonly LabelDefinitionResponse[], ApiError>>;
  /** Replace the org's full label set; returns the new list. */
  updateAccountLabels(
    body: UpdateLabelDefinitionsRequest
  ): Promise<Result<readonly LabelDefinitionResponse[], ApiError>>;

  // Custom roles (write side)
  createCustomRole(body: CreateCustomRoleRequest): Promise<Result<RoleResponse, ApiError>>;

  // Binary downloads
  /** Returns raw WebP bytes (and the inferred content-type from the response). */
  getScanScreenshot(scanId: string, w?: number): Promise<Result<BinaryDownload, ApiError>>;
  getScanCreativeScreenshot(scanId: string, w?: number): Promise<Result<BinaryDownload, ApiError>>;
  getScanLandingScreenshot(
    scanId: string,
    landingOrd: number,
    w?: number
  ): Promise<Result<BinaryDownload, ApiError>>;
  /** Generated creative markup, served as `text/plain` (ad-tag scans). */
  getScanCreativeHtml(scanId: string): Promise<Result<BinaryDownload, ApiError>>;
  /** Stored VAST MediaFile MP4 (VAST scans). */
  getScanCreativeVideo(scanId: string): Promise<Result<BinaryDownload, ApiError>>;
  /** Resolved/unwrapped VAST XML (VAST scans). */
  getScanVastXml(scanId: string): Promise<Result<BinaryDownload, ApiError>>;
  /** Every row of a surface's captured contents, without the bodies. */
  listScanResources(
    scanId: string,
    surface: ResourceSurface
  ): Promise<Result<readonly CapturedResource[], ApiError>>;
  /** One row of a surface's captured contents with its body; `null` past the last row. */
  getScanResourceBody(
    scanId: string,
    surface: ResourceSurface,
    index: number
  ): Promise<Result<CapturedResourceBody | null, ApiError>>;
  getInvoicePdf(invoiceId: string): Promise<Result<BinaryDownload, ApiError>>;

  // Custom taxonomies
  listCustomTaxonomies(
    filters?: ListCustomTaxonomiesFilters
  ): Promise<Result<readonly CustomTaxonomyListItem[], ApiError>>;
  getCustomTaxonomy(id: string): Promise<Result<CustomTaxonomyResponse, ApiError>>;
  createCustomTaxonomy(
    body: CreateCustomTaxonomyRequest
  ): Promise<Result<CustomTaxonomyResponse, ApiError>>;
  updateCustomTaxonomy(
    id: string,
    body: UpdateCustomTaxonomyRequest
  ): Promise<Result<CustomTaxonomyResponse, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  deleteCustomTaxonomy(id: string): Promise<Result<null, ApiError>>;
  restoreCustomTaxonomy(id: string): Promise<Result<CustomTaxonomyResponse, ApiError>>;
  parseCustomTaxonomyText(
    body: ParseTaxonomyTextRequest
  ): Promise<Result<ParseTaxonomyTextResponse, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  requestPolicySetApproval(id: string): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  unpublishPolicySet(id: string): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  setDefaultPolicySet(id: string, isDefault: boolean): Promise<Result<null, ApiError>>;

  // Alerts
  listAlerts(
    filters: ListAlertsFilters
  ): Promise<Result<PaginatedResponse<AlertResponse>, ApiError>>;
  updateAlertStatus(
    alertId: string,
    body: UpdateAlertStatusRequest
  ): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  muteAlert(alertId: string): Promise<Result<null, ApiError>>;
  bulkUpdateAlertStatus(
    body: BulkUpdateAlertStatusRequest
  ): Promise<Result<BulkUpdateAlertStatusResponse, ApiError>>;
  getAlertStats(filters: AlertStatsFilters): Promise<Result<AlertStatsResponse, ApiError>>;
  getAlertLogs(alertId: string): Promise<Result<AlertLogsResponse, ApiError>>;

  // Webhooks
  listWebhooks(): Promise<Result<readonly WebhookResponse[], ApiError>>;
  getWebhook(id: string): Promise<Result<WebhookResponse, ApiError>>;
  createWebhook(body: CreateWebhookRequest): Promise<Result<WebhookCreatedResponse, ApiError>>;
  updateWebhook(id: string, body: UpdateWebhookRequest): Promise<Result<WebhookResponse, ApiError>>;
  deleteWebhook(id: string): Promise<Result<null, ApiError>>;
  testWebhook(
    endpointId: string,
    body: TestWebhookRequest
  ): Promise<Result<TestWebhookResponse, ApiError>>;
  rotateWebhookSecret(endpointId: string): Promise<Result<WebhookCreatedResponse, ApiError>>;
  listWebhookEventTypes(): Promise<Result<EventCatalogResponse, ApiError>>;
  listWebhookDeliveries(
    endpointId: string,
    filters: ListWebhookDeliveriesFilters
  ): Promise<Result<PaginatedResponse<DeliveryAttemptResponse>, ApiError>>;
  replayWebhookDelivery(attemptId: string): Promise<Result<null, ApiError>>;
  bulkReplayWebhook(
    endpointId: string,
    body: BulkReplayRequest
  ): Promise<Result<BulkReplayResponse, ApiError>>;

  // Billing
  getBillingSummary(): Promise<Result<BillingSummaryResponse, ApiError>>;
  listUsage(filters: ListUsageFilters): Promise<Result<PaginatedResponse<UsageResponse>, ApiError>>;
  getUsageSummary(): Promise<Result<UsagePeriodSummaryResponse, ApiError>>;
  listBalanceHistory(
    filters: ListBalanceHistoryFilters
  ): Promise<Result<PaginatedResponse<BalanceTransactionResponse>, ApiError>>;

  // Invoicing
  listInvoices(
    filters: ListInvoicesFilters
  ): Promise<Result<PaginatedResponse<InvoiceResponse>, ApiError>>;

  // Alert notifications
  listAlertDestinations(): Promise<
    Result<readonly AlertNotificationDestinationResponse[], ApiError>
  >;
  deleteAlertDestination(id: string): Promise<Result<null, ApiError>>;
  /**
   * API returns 204 No Content; gateway surfaces `null` on success.
   * Fetch the updated destination via `listAlertDestinations` if
   * the new state is needed.
   */
  setAlertDestinationVersion(
    id: string,
    body: SetDestinationVersionRequest
  ): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  setAlertDestinationStatusButtons(
    id: string,
    body: SetDestinationStatusButtonsRequest
  ): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  setAlertDestinationIncludedSeverities(
    id: string,
    body: SetDestinationIncludedSeveritiesRequest
  ): Promise<Result<null, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  setAlertDestinationMessageFormat(
    id: string,
    body: SetDestinationMessageFormatRequest
  ): Promise<Result<null, ApiError>>;
  getCampaignAlertOverrides(
    campaignId: string
  ): Promise<Result<CampaignOverridesResponse, ApiError>>;
  /** API returns 204 No Content; gateway surfaces `null` on success. */
  setCampaignAlertOverrides(
    campaignId: string,
    body: SetCampaignOverridesRequest
  ): Promise<Result<null, ApiError>>;
}
