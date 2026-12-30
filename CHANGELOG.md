# Changelog

All notable changes to `@kaminari-ad/mcp` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [Unreleased]


## [Unreleased]


## [0.33.0] — unreleased (this MR; 0.31.0 and 0.32.0 went out on main)

> Requires the api release with KAMIAD-231 (`POST /api/v1/alerts/{id}/mute`
> must exist — older api versions answer 404 on `mute_alert`).

### Added

- `mute_alert` tool — dismiss an alert (a terminal one keeps its status) and mute its creative-tag pair: the next scan of the same creative for the same tag creates no alert. A scan still being checked (its tag set is not final yet — mute after it completes) and a scan whose creative cannot be identified both answer 422; a foreign alert answers 404. There is deliberately no public unmute — removing a pair is cabinet-only (the Muted tab of the Alerts page).

## [0.32.0] - 2026-12-29

### Added
- `content_blocked` on scan responses (`get_scan`, `list_scans`, `list_run_scans`,
  `list_scan_children`): `true` means the content gate closed the scan's material —
  screenshot/creative/video URLs and page titles come back empty by design and the
  artifact tools answer not-found. Absent on older APIs (treated as open). Tool
  descriptions and server instructions explain the flag so agents do not report a
  closed scan as a missing capture.

## [0.31.0] - 2026-12-26

### Changed

- KAMIAD-328: tool descriptions (artifact and list tools) and the server instructions document that a scan closed for content reasons returns not-found for its artifacts, and that an empty `public_report_url` means the public report is closed — link users to `report_url` instead. Tool behaviour itself is unchanged; the api release (api v1.105.0) enforces the closure.
- Trivy: bundled npm CVEs in the base image are ignored via `.trivyignore.yaml` (audit allowlist).


## [0.30.0] - 2026-12-16

> Requires the api release with KAMIAD-191 (`delivery`, `last_status_change`
> and `GET /api/v1/alerts/{id}/logs` are mandatory fields of every list item —
> older api versions will fail `list_alerts`).

### Added

- `get_alert_logs` tool — one alert's delivery log (per-attempt status, destination snapshot, failure reason), not-sent events and status history. Without the api caller's alert-notifications view permission: `deliveries[].destination_name` / `destination_target` and `status_history[].destination_label` (plus `last_status_change.destination_label` on `list_alerts`) come back `null`; `failure_reason` is reduced to its catalogue code (free-form provider text is blanked).
- `delivery` and `scan_id` filters on `list_alerts` and `get_alert_stats`; `filter_delivery` / `filter_scan_id` on `bulk_update_alert_status` `all_matching`.
- `delivery` summary and `last_status_change` on `list_alerts` items.


## [0.29.0] - 2026-12-04

> Requires the api release with KAMIAD-271.

### Added

- `set_alert_destination_included_severities` chooses which tag
  severities (high, medium, low) a destination is notified about — at
  least one level must stay selected; classification-rule alerts carry
  no severity and are delivered regardless.
- `set_alert_destination_message_format` switches a Slack or Telegram
  destination between the full layout and the compact one-line summary.
  `list_alert_destinations` also returns `included_severities` and
  `message_format`.

## [0.28.5] - 2026-12-04

> Requires the api release that serves your own rules only (KAMIAD-284).
> Requires adverif/api!443 (stored VAST videos expire 90 days after the scan completes).

### Added

- `set_alert_destination_status_buttons` chooses which of escalate, resolve,
  dismiss and reopen a Slack or Telegram destination shows in its alert
  messages. `list_alert_destinations` also returns `status_buttons`.
  Requires the api release with KAMIAD-270.
- `set_custom_rule_disabled_tags` switches single tags of your own AI rule
  off; the other tags keep working and an off tag keeps its description.
  `list_custom_rules` and `get_custom_rule` also return `disabled_tags`,
  `tag_disable_impact` (your own combo rules that read each tag that is on)
  and `security_tags` (HIGH severity tags that are on).
- `check_publisher_page` on `create_campaign` / `update_campaign` /
  `create_scan` / `create_bulk_scans` (and echoed on campaign / scan
  responses) — whether the publisher page is checked for ad discovery.
  Requires the api release with KAMIAD-262.

### Changed

- `list_tags` and `get_tag_definition` return `is_active`: `false` marks a platform
  tag your organization switched off in the web app (Tags). There is no MCP
  tool for that switch.
- `list_custom_rules` and `get_custom_rule` serve your own rules only;
  System and shared rules are not listed and answer not-found. To stop a
  platform tag, switch it off in the web app (Tags); there is no MCP tool
  for that switch.
- `recheck_scans` says that tags switched off in your own AI rules are
  removed from re-checked scans and that a platform tag switched off in the
  web app is already hidden and needs no recheck.
- `get_scan_creative_video` says the stored copy is kept for 90 days after
  `completed_at`; an older scan answers not-found.

### Security

- `audit:deps` checks only the production dependencies (`npm audit
  --omit=dev`). Dev tooling is not in the image, and picomatch
  (GHSA-fc5q-39xc-vjpf, no patched release) reaches only dev tooling.

## [0.28.0] - 2026-11-08

> Requires API v1.94.0 (adverif/api!437: `GET /api/v1/scans/{id}/resource-bodies`
> and its creative / landing siblings).

### Added

- `list_scan_resources` — the scripts, fetch/XHR responses and iframe
  documents a scan kept for one surface (`page`, `creative`, or a
  `landing` tab by `landing_ord`), with URL, type, size and the skip
  reason, filterable by type and URL text, paginated.
- `get_scan_resource_body` — one of those resources by `index`, in
  chunks of up to 100,000 characters with `next_offset`, so a large
  bundle is read in a few calls instead of through `test_custom_rule`.

### Changed

- `create_custom_rule` / `update_custom_rule` describe `regexp_request_body`
  as searching sub-resources up to 1 MB each (crawler v1.42.0).
- `get_scan` now returns `landings` as `ord`, `final_url` and
  `page_title`, so the landing `ord` that `get_scan_landing_screenshot`
  and the landing surface take can be discovered. `create_scan` and
  `create_bulk_scans` read the same scan shape and carry the field too
  (empty until the scan has landed).

## [0.27.2] - 2026-11-05

### Security

- Dependency updates for published advisories: `zod` 4.6.7 (memory
  exhaustion on oversized constrained collections), `undici` 8.12.3,
  `hono` 4.13.11+, plus patched transitive packages.

### Changed

- Internally migrated to zod 4. Tool input schemas are unchanged for
  agents: ID fields still accept any hex UUID and are still advertised
  as `format: "uuid"`.

## [0.27.1] - 2026-10-19

> Requires the API v1.90.2 deploy first: the documented 409 / 422 codes
> below only exist from that API version on.

### Fixed

- Upstream errors (e.g. HTTP 409) now keep the API's machine-readable
  `code` — `delete_tag_definition` surfaces
  `checking.tag_in_use_by_other_orgs`.
- `create_custom_rule` / `update_custom_rule` no longer suggest a rule
  can register or rename another organization's tag; such a slug now
  returns 422 `checking.slug_owned_by_other_org`.
- `update_tag_definition` / `delete_tag_definition` describe the
  own-organization ownership rule.

## [0.27.0] - 2026-10-13

> Requires the API-side public-report deploy first, for both the npm tag
> and the hosted `mcp.kaminari.ad` deploy. Against an older API the
> taxonomy create/update calls get 422 (the old request schemas forbid
> the new field), `update_account_labels` saves the labels but then
> reports a parse error, and every other taxonomy and label response
> fails to parse, because the parsers now require `show_in_public_report`.
>
> Once the API ships, 0.26.0 and earlier (including the hosted server
> until it is redeployed) send no flag on updates, so every taxonomy or
> label update through them turns public-report visibility off. Deploy
> the hosted MCP right after the API.

### Added

- **`show_in_public_report` on custom taxonomies.** `create_custom_taxonomy`
  and `update_custom_taxonomy` accept it, and every taxonomy response
  carries it. When on, the taxonomy's tiers appear on unauthenticated
  public scan reports. `update_custom_taxonomy` replaces it like every
  other field: omitting it turns it off.
- **`show_in_public_report` on account labels.** `update_account_labels`
  accepts it per label and `list_account_labels` returns it. When on, the
  label's value appears on public scan reports under its display name.
  Omitting it on update turns it off, like `auto_extract`.

### Security

- **`@modelcontextprotocol/sdk` 1.30.0 → 1.32.1** (GHSA-6qxp-vccf-f47h) and
  **`handlebars` 4.7.9 → 4.7.10** (build-time, via `openapi-zod-client`),
  clearing `npm audit`.

## [0.26.0] - 2026-10-06

> Requires the API-side bulk parity deploy. Until it lands, the API
> silently ignores the new `create_bulk_scans` fields. Do not tag this
> release ahead of the API.

### Added

- **`create_bulk_scans` takes the same optional fields as `create_scan`.**
  `campaign_id`, `run_id`, `ad_discovery`, `max_discovered_ads` and
  `ad_formats` apply to every country in the batch. With a `campaign_id`,
  bulk scans can raise alerts.

### Changed

- **`campaign_id` explains that alerts depend on it**, on both scan tools.
  The three shared fields now live in one module, so the two tools'
  descriptions cannot drift. Request schemas are regenerated from the API,
  and country codes are documented as case-insensitive.

## [0.25.0] - 2026-10-04

> Requires the API-side batch rule test deploy. Until it lands, the tool
> gets 404 from `POST /api/v1/custom-rules/test-batch`. Do not tag this
> release ahead of the API.

### Added

- **`test_custom_rules_batch`.** Preview up to 20 unsaved rule definitions
  against up to 50 stored scans in one call, instead of chaining
  `test_custom_rule`. The reply is one cell per rule and scan plus counts.
  A cell that could not run carries `error` and `error_code` without
  failing the rest. `deadline_exceeded` means the call ran out of time
  before that cell, and the agent re-sends just those cells. A
  rate-limited error means the organization already has a batch running.
  Request and response schemas are regenerated from the API. The scan cap
  comes from the generated schema; the 20-rule cap is restated in the tool
  because each rule carries its own agent-facing field descriptions.

## [0.24.2] - 2026-10-03

### Added

- **Listed in the official MCP Registry.** Every release tag now publishes
  `server.json` to `registry.modelcontextprotocol.io` as
  `io.github.kaminari-ad/mcp`, with both the npm package and the hosted
  `https://mcp.kaminari.ad/mcp` endpoint. `package.json` carries the matching
  `mcpName` the registry uses to verify package ownership.

### Fixed

- **README privacy link.** It pointed at `kaminari.ad/legal/privacy`, which
  returns 404; it now points at `kaminari.ad/privacy`.
- **npm homepage** now points at `https://kaminari.ad/mcp` instead of the
  GitHub repository.

## [0.24.1] - 2026-10-02

### Fixed

- **`GET /` on the hosted HTTP endpoint redirects to the landing page.** The
  bare `mcp.kaminari.ad` used to answer `404 Not found`, a dead end for people
  and crawlers arriving from MCP directories. It now returns `301` to
  `https://kaminari.ad/mcp` (override with `KAMINARI_AD_MCP_LANDING_URL`). No
  auth, no API call; `/mcp`, `/healthz` and the OAuth discovery document are
  unchanged.

## [0.24.0] - 2026-09-30

> Requires the API release with campaign `notifications` and label routing.
> Until it lands, production ignores the new body fields and omits the new
> response fields. Do not tag this release ahead of the API.

### Added

- **`notifications` on `create_campaign` and `update_campaign`.** A campaign's
  alert routing (`mode`, `destination_ids`, `routing_label_key`) is saved in
  the same request as the campaign. The API validates the block before it
  writes anything, so an invalid block leaves the campaign untouched. Omit it
  to keep the current routing (update) or inherit the org defaults (create).
- **Label routing.** `set_campaign_alert_overrides` accepts
  `routing_label_key` on top of `inherit` / `override`: each scan also reaches
  the destinations whose label rule matches its value for that key (one DSP's
  chat in a shared campaign). `get_campaign_alert_overrides` returns the key,
  and `list_alert_destinations` returns each destination's rule as
  `route_label_key` + `route_label_values`. The mode / destination / key
  combination rules are checked locally before the call.

### Changed

- Regenerated `openapi.ts` / `zod-schemas.ts` from the current API, which also
  picks up response fields added since the last regen (`ad_formats`,
  `network_host`, `creative_redirect_chain`).
- `set_campaign_alert_overrides` now replaces the label routing along with the
  mode: a call without `routing_label_key` clears a key set earlier. Read
  `get_campaign_alert_overrides` first to keep it.

### Security

- `brace-expansion` 5.0.12, `fast-uri` 3.1.8 and `axios` 1.20.0 (transitive)
  for GHSA-q2hr-2g5m-vwhr, GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p,
  GHSA-hrr3-gc8f-f4qj and the axios 1.19 advisories (GHSA-vh66-26gq-q6x8 et al.).

## [0.23.0] - 2026-09-29

> Requires the API-side ad-format deploy. Until it lands, production
> silently ignores `ad_formats` as an unknown body field: a `['pop']` request
> checks and bills every format and reads back without the field. Do not tag
> this release ahead of the API.

### Added

- **`ad_formats` on `create_scan`, `create_campaign` and `update_campaign`.**
  An ad-discovery run can now be narrowed to some formats: any of
  `banner`, `video` and `pop` (pop-unders and tab-unders). A format left out
  is neither captured nor billed, so `['pop']` checks a publisher's pops
  without screenshotting or clicking every banner on the page. Omit the
  field to check every format; on `update_campaign`, pass `null` to go back
  to every format.

  `ScanResponse` and `CampaignResponse` echo the selection (`null` for
  every format). The read side is parsed as plain strings rather than the
  request enum, so a format added on the API side cannot fail a whole
  `get_scan` / `get_campaign` call. The generated schemas were left alone:
  the field is declared through the port's escape hatch until the next
  regen against the deployed API, like `max_discovered_ads` before it.

### Security

- `undici` 8.10.0 → 8.11.2 (GHSA-3wwx-pv8p-q78v, WebSocket
  permessage-deflate DoS) and transitive `ip-address` 10.4.0 → 10.7.2
  (link-local and NAT64 classification bypasses), which were failing
  `audit:deps`.

## [0.22.0] - 2026-09-15

### Changed

- **`regexp_request_url` and `regexp_request_body` accept the creative
  surface.** Both were rejected locally with anything but `target='page'`,
  which made the rule that catches an exploit kit embedded in a banner
  unauthorable: that kit is a script inside the creative's own iframe and
  appears on no landing page's request list. Both now take `'page'`,
  `'creative'` or `'creative_and_page'` (evaluated on each surface, every
  match reporting the one it came from), matching what the API validates.
  Tool descriptions updated with it, since an agent picks the target from
  them.

  Requires the API-side deploy that widens the same validator. Until it
  lands, production rejects the two new targets with HTTP 422.

## [0.21.0] - 2026-09-14

> Requires the API-side KAMIAD-177 deploy. Until it lands, production
> rejects `ignore_first_n_domains` as an unknown body field, so do not tag
> this release ahead of the API.

### Added

- **`ignore_first_n_domains` on `create_campaign`, `update_campaign`,
  `create_scan` and `create_bulk_scans`.** A check that enters through the
  caller's own click or tracking domains used to have those domains rated
  by every domain checker, so a reputation hit on the caller's own
  infrastructure tagged the material and raised an alert that said nothing
  about the offer. The new field (0-5, default 0) drops the first N unique
  domains of the redirect chain, counted from the entry point, from
  detection and tagging. Domains fold to their registrable form, so
  `www.example.com` and `example.com` consume one slot between them, and
  sub-requests made from a skipped domain are excluded too.

  Deliberately NOT nullable, unlike `referrer` and `max_discovered_ads`
  next to it: `0` is both the default and the reset, so a nullable variant
  would only offer an agent a second spelling the API answers with a 422.
  The shared `.describe()` text warns that a skipped domain is checked by
  nothing, because the failure mode of guessing high is a hidden finding
  rather than an error.

  `CampaignResponse` and `ScanResponse` both echo the field, so an agent can
  read back what a campaign will do and how much of a finished scan's chain
  was excluded — the latter is the only way to answer that once the campaign
  behind the scan has been edited. Parsed as optional rather than defaulted
  to 0: an api that predates the field says nothing, and inventing a 0 would
  claim the scan skipped nothing when the truth is unknown.

  The generated schemas were left alone: the field is declared through the
  same port-side intersection `max_discovered_ads` uses, because
  `gen:api-types` reads the DEPLOYED spec and cannot see an unshipped
  field. The next regen absorbs it and the intersections can go.

## [0.20.0] - 2026-09-13

### Added

- **`set_default_policy_set`** — mark or clear an owned policy set as
  the organization's default for new campaigns (`POST /api/v1/policy-sets/{id}/set-default`).
  `list_policy_sets` / `get_policy_set` now surface `is_default`. Omit
  `policy_set_id` on `create_campaign` to bind that default; pass
  `null` to create an unbound campaign.

## [0.19.1] - 2026-09-10

> Requires the API-side KAMIAD-104 deploy. Until it lands, production
> rejects `invoice_payment_adjustment` as an unknown query enum (422,
> surfaced as an `invalid_input` tool error), so do not tag this release
> ahead of the API.

### Fixed

- **`list_balance_history` can filter on `invoice_payment_adjustment`.**
  The API gained this `BalanceTransactionType` upstream (KAMIAD-104):
  correcting an already-settled invoice appends a signed correction row
  rather than editing the original `invoice_settlement`. Once the API
  ships, an unfiltered call will return such rows without a parser change
  — the response schema holds `type` as a plain string — but the filter
  enum rejected the value, so an agent could neither select nor exclude
  corrections. Same class of gap as `card_top_up` in 0.13.0, hence a
  patch. No tool signature changed.

  The two generated schemas were hand-edited rather than regenerated,
  because `gen:api-types` defaults to the production spec and would drag
  in unrelated drift that is not on this branch. Each hunk was verified
  byte-equivalent to what a regen against the branch spec produces.

### Security

- Cleared the three advisory clusters that `audit:deps` flagged, taking
  `npm audit` from 9 findings (5 high, 4 moderate) to zero. `vitest` and
  its `@vitest/*` siblings 4.1.6 → 4.1.11 (GHSA-82fw-gwwq-j7x9) and the
  `js-yaml` override 4.3.1 → 4.3.2 (GHSA-2883-xcg3-v3hh) are both
  dev-only. The new `hono` override (`^4.13.7`, three advisories) is
  **not**: `hono` reaches the runtime tree through
  `@modelcontextprotocol/sdk`, on the streamable-HTTP transport's request
  path, so this changes what the HTTP deployment resolves. The published
  bundle is unaffected — the SDK stays external — and npm `overrides` do
  not propagate to consumers, so a consumer pinning a vulnerable `hono`
  needs its own bump.

## [0.19.0] - 2026-09-08

### Changed

- **`network` on a discovered ad is now the ad network's NAME, and its
  domain moved to `network_host`.** The API used to put whichever ad host
  matched first into `network`, so an agent reading it got
  `cdn.tsyndicate.com` where a name belongs — and sometimes
  `www.googletagmanager.com`, which is not an ad network at all. Upstream
  (KAMIAD-133) `network` became a display name resolved from a domain
  catalog and is **empty when the ad server is not recognised**, while the
  observed domain travels in the new `network_host`.

  Both fields are exposed on every tool that returns a scan shape:
  `get_scan`, `list_scans`, `list_scan_children`, `create_scan` and
  `create_bulk_scans`. (`list_run_scans` returns the slim run tile, which
  carries no network fields at all.) An
  agent that identified networks by `network` should read `network_host`
  when `network` is empty; one that treated `network` as a hostname needs
  to stop. Scans created before the upstream release keep a hostname in
  `network` and have an empty `network_host`, so a network breakdown is
  only sound over scans created after it.

  Ads served from infrastructure (tag managers, analytics, measurement,
  DMPs) and from a publisher's own creative CDN are still found, scanned
  and billed exactly as before — they simply no longer claim a network
  name.

  `network_host` is declared on the port rather than picked from the
  generated types, the same escape hatch `max_discovered_ads` uses: the
  generated files are regenerated off the DEPLOYED spec, and this field
  ships in the release it describes. The next regen absorbs it.

## [0.17.1] - 2026-09-03

### Fixed

- **The screenshot tools said PNG; the API has only ever sent WebP.**
  `get_scan_screenshot` and `get_scan_creative_screenshot` advertised
  "base64-encoded PNG", while every screenshot route on the API side
  hardcodes `image/webp` — the crawler writes WebP and the legacy `.png`
  keys were backfilled long ago. `get_scan_landing_screenshot` named no
  format at all. All three now name WebP and say outright that the
  client has to be able to decode it.

  No transcoding was added, deliberately: this server does no image
  processing at all — it base64-encodes the bytes it received and passes
  the response's own content type through. A client that cannot read
  WebP has to handle that on its own side, and an error such as
  `webp codec not registered: registerWebpCodec() must be called by a
  Node server` comes from the client, not from here and not from the
  API.

## [0.17.0] - 2026-09-03

### Added

- **`regexp_request_body` — rules can match what a page's sub-resources
  contain.** The three custom-rule writers (`create_custom_rule`,
  `update_custom_rule`, `test_custom_rule`) now accept the new rule type
  and enforce its contract locally: the same `{pattern, flags}` config as
  `regexp_request_url` and the same fixed `page` target, rejected before
  the request leaves the process.

  It exists because address-based matching stopped being enough. The
  malvertising kits rotate every filename on every visit, so a
  `regexp_request_url` pattern matches the names it was written against
  and nothing after; the code inside those files changes far more slowly.

  Two limits the tool descriptions now state, because both look like a
  non-match when they bite: only the scripts, fetch/XHR responses and
  iframe documents are captured (never images, video, fonts or
  stylesheets), up to 400 resources, 128 KB each and 8 MB per scan — and
  the captured contents are kept for **one day**, so
  `test_custom_rule` against an older scan reports no match with nothing
  left to read.

  Needs the api and crawler sides deployed first.

### Changed

- The internal request-URL rule guard is now a shared pattern-rule guard
  covering both types, so their contracts cannot drift apart.

## [0.16.0] - 2026-08-26

### Added

- **`unpublish_policy_set` — publication is no longer a one-way door
  (KAMIAD-167).** `request_policy_set_approval` had no inverse, so an
  agent could put a set into the shared catalog but never take it out;
  the only escape was asking a human to reject it, and that worked only
  while the request was still pending. The new tool returns a set to
  private from either state — approved or awaiting review — and is
  idempotent on a set that is already private. It is annotated
  `destructiveHint: true` because other organizations lose access to a
  set they may be browsing. Campaigns already bound to the set keep
  running against it; going private blocks new attachments instead.

  Needs the API side deployed first: it wraps
  `POST /api/v1/policy-sets/{id}/unpublish`, added in `adverif/api!378`.

### Changed

- **`get_campaign_alert_overrides` validates `mode` strictly — this
  actually shipped in 0.15.0, undocumented.** That release's regen
  narrowed `CampaignOverridesResponse.mode` from a bare `string` to the
  generated `CampaignOverrideMode` enum (`inherit | override |
  silence`), and the response parser enforces it, so a fourth value
  from the API now surfaces as an `upstream` error instead of passing
  through. That is the intent — the api types the field, so drift
  should fail loudly — but it is a behaviour change and 0.15.0 recorded
  only "regenerated openapi.ts / zod-schemas.ts".
- `set_campaign_alert_overrides` now takes its `mode` input from that
  same generated enum instead of a hand-written `z.enum` with identical
  values. Behaviour is unchanged; the point is that `check-tool-enum-drift`
  can finally catch future value changes on this field, so its
  exemption is gone.

### Removed

- The two `/api/forms/*` entries in `check-api-coverage`'s
  `EXEMPT_OPERATIONS`. Those routes are `include_in_schema=False` and
  dropped out of the spec in the 0.15.0 regen, so the exemptions had
  become dead config — exactly as their own comment predicted.

## [0.15.0] - 2026-08-24

### Added

- **`get_proxy_targeting` — the accepted proxy values, instead of
  guesswork.** A scan's `proxy` block takes a region, city, and ISP whose
  valid values come from our upstream network provider's catalogue, so
  they cannot be an enum in the schema: they differ per country and per
  connection type. Until now an agent had to guess, and a wrong guess
  came back as a 422 with a prose message. The new tool wraps
  `GET /api/v1/proxy/targeting` and returns the accepted regions,
  cities, and ISPs for a country, ordered by pool size so the agent can
  prefer values likely to yield an exit node. Anything it lists is
  accepted by `create_scan`.

  Two things the tool's description makes explicit, because both are
  easy to get wrong: pass `proxy_type: "mobile"` when the scan is mobile
  (the two networks are separate pools — in the US that is 1500+ ISPs
  against roughly a dozen carriers), and take a city from the same
  response that produced the region, since a region and a city that do
  not belong together leave the provider nothing to route through.

- **The write tools now point at it.** A tool nobody is told about is a
  tool nobody calls, and an agent starts from `create_scan`, not from the
  catalogue. The `proxy` fields on `create_scan` / `create_bulk_scans`
  and the `proxy_*` fields on `create_campaign` / `update_campaign` now
  name `get_proxy_targeting` and carry the same two warnings. The
  campaign `proxy_region` description previously said "free-text", which
  told the agent to invent a value — precisely the behaviour that
  produces the 422 this release exists to remove.

### Changed

- **Regenerated `openapi.ts` / `zod-schemas.ts`** against the API
  release that adds `/api/v1/proxy/targeting`.

- **A rejected field value now arrives as a `detail` array.** The API
  changed 422 responses for values checked against a runtime vocabulary
  (`proxy.region`, `proxy.city`, `proxy.isp`, `country_code`,
  `emulator_id`) from a prose string to the `HTTPValidationError`
  array its OpenAPI schema always declared. No change was needed here —
  `toApiError` has handled both shapes since the parser-drift work — and
  the agent-visible message is now `body.proxy.region: Unsupported proxy
  region …` instead of an undifferentiated sentence.

## [0.14.1] - 2026-08-24

### Changed

- **Three tag tools described archived tags as still reachable
  (KAMIAD-120).** The API now retires an archived tag everywhere: it is
  no longer assigned to scans, no longer raises alerts, and an archived
  platform tag is gone from the catalogue entirely. `list_tags` told the
  agent the opposite — to pass `include_archived` "when resolving a slug
  seen on an older scan", which now returns nothing for exactly those
  slugs. `get_tag_definition` now documents the 404, and
  `list_scan_tags` that a scan can report fewer tags than when it ran.
  Descriptions only; no schema or shape change, so
  `src/shared/api/{openapi,zod-schemas}.ts` are unaffected — the two
  stale JSDoc lines about `include_archived` are regenerated from the
  live spec once the API side is deployed.

## [0.14.0] - 2026-08-23

Resyncs the tool surface with `/api/v1` (KAMIAD-158). The generated
types were already current; the hand-written gateway and tool schemas
were not, so this release is mostly about the drift between them — plus
two gates so the next one fails CI instead of reaching a user.

### Fixed

- **Artifact downloads were unbounded.** `binaryGet` called
  `arrayBuffer()` with no ceiling, so one oversized MediaFile decided
  how much memory the hosted server used — the API caps none of these
  endpoints. It now refuses on an oversized `content-length` and
  counts bytes while reading the stream, cancelling past the limit
  (256 KiB text, 8 MiB binary). The cap covers the screenshot and
  invoice-PDF tools too, which had the same exposure.
- **`attach_policy_set_campaigns` described a side effect it does not
  have.** A campaign belongs to exactly one policy set, so attaching
  one that is bound elsewhere MOVES it; the tool said existing
  bindings survive. Now flagged `destructiveHint: true` and the
  description says so.
- **`bulk_update_alert_status` forwarded `filter_*` alongside `ids`**,
  which the API rejects. Refused locally with the offending field
  names.
- **`list_campaign_groups` advertised `last_run_at`** while the
  response projection stripped it, so the new last-run filters could
  not be interpreted. Projected now.
- **`set_campaign_alert_overrides` accepted values the API rejects.**
  `mode` was `inherit | include | exclude`; the API has only ever
  accepted `inherit | override | silence`. Every value the schema
  allowed was refused upstream and every value the API wanted was
  refused locally, so an agent could not change campaign alert routing
  at all. `mode` now matches the API, `destination_ids` is refused
  locally unless `mode` is `override` (mirroring the API's
  `notifications.invalid_override_combination`), and the setter's
  description explains that "route everywhere except these" does not
  exist — invert the list under `override` instead.
- **`list_custom_taxonomies` claimed soft-deleted taxonomies were
  listed.** They are excluded unless the new `include_inactive` is
  `true`, so an agent looking for one to restore concluded it was gone.
- `list_scans` now documents `rechecking` as a filterable status.

### Added

- **`bulk_update_alert_status`** — `POST /api/v1/alerts/bulk-status`.
  Select with `ids` (max 1000) or `all_matching: true` plus `filter_*`
  fields; returns `updated` / `skipped`.
- **`list_policy_set_campaigns`**, **`attach_policy_set_campaigns`**,
  **`detach_policy_set_campaigns`** — policy-set membership, which was
  previously not editable through MCP at all: `update_policy_set` sends
  only name, description and rules. Attach warns that a campaign bound
  to another set is moved rather than rejected, since a campaign can
  belong to only one set.
- **`get_scan_creative_html`**, **`get_scan_vast_xml`** — creative
  markup and the resolved VAST document, returned as text the model
  reads directly. **`get_scan_creative_video`** — the MP4 as a resource
  block. All three refuse oversized payloads (256 KiB text, 8 MiB
  binary) rather than inlining them.
- Filters the API had grown and the tools never picked up:
  `list_alerts` and `get_alert_stats` take `policy_set_id`, `tag`,
  `country_code`, `date_from`, `date_to`, `timezone` (`get_alert_stats`
  previously took no arguments at all, so its counts could not be
  reconciled with a filtered list); `list_scans` takes `tag_match` and
  `parent_scan_id`; `list_campaigns` and `list_campaign_groups` take
  `created_from`/`created_to`/`last_run_from`/`last_run_to`/`timezone`,
  and `list_campaign_groups` also takes `q`; `list_tags` takes
  `include_archived`.
- **`check:api-coverage`** — asserts every `/api/v1` path + method in
  the generated `openapi.ts` is reachable from the gateway, and that
  each of their query parameters is representable by the gateway
  method. The parameter half is the point: a path-only gate would have
  passed on the state this release fixes.
- **`check:tool-enum-drift`** — every `z.enum` in a tool must have the
  same value set as a generated enum, or carry a justified exemption.
  Reintroducing the `mode` bug now fails CI. Equality rather than
  subset: with 68 values across the generated enums, "subset of any"
  accepted almost anything (`z.enum(["open"])` passed as a subset of
  `AlertStatus`). A `z.enum` whose argument is not an inline array of
  literals is reported rather than skipped, since an unreadable enum
  is how a wrong value set would slip past.

### Changed

- `npm run gen:api-types` formats its output with Prettier. The raw
  generator emits 4-space TypeScript while `format:check` covers
  `src/**`, so a no-op regen used to produce a ~17k-line indentation
  diff and a failing gate.
- `.prettierignore` no longer lists `src/infrastructure/api/openapi.ts`
  — the generated files moved to `src/shared/api/` long ago, so the
  entry was dead and pointed at the wrong policy.

## [0.13.0] - 2026-08-20

### Added

- Added `regexp_request_url` support to `create_custom_rule`,
  `test_custom_rule`, and `update_custom_rule`. Create and preview inputs
  validate the strict config (`pattern`, optional `flags: "" | "i"`) and fixed
  `page` target before dispatch; update documents the API-enforced,
  full-replacement contract because its immutable rule type is not part of the
  update payload. Fresh scans evaluate up to 5,000 captured URLs; stored-scan
  tests and rechecks reconstruct a reduced request tree and are best-effort.

## [0.12.0] - 2026-08-07

### Security

- **Bump `undici` 8.5.0 to 8.10.0** to clear the npm-audit gate after the
  upstream disclosure of one high-severity advisory
  (GHSA-4cwx-7wf7-3272 — a malformed `private` Cache-Control directive
  makes a shared cache store a per-user response and serve it to other
  users) and four medium ones (GHSA-jr45-8vmc-qm54,
  GHSA-m8rv-5g2x-5cg5, GHSA-8xcm-r25x-g524, GHSA-v3r7-h72x-cjcm). All
  five are fixed in 8.9.0. `undici` is a direct dependency.

### Changed

- **Requires api >= v1.33.0 for the webhook tools.** The regenerated zod
  schemas make `failing_since` and `paused_until` required on
  `EndpointHealthResponse`, and the webhook parser picks the whole nested
  `health` object, so against an older API every webhook tool
  (`list_webhooks`, `get_webhook`, `create_webhook`, `update_webhook`,
  `rotate_webhook_secret`) fails with
  `upstream: malformed webhook: health.failing_since: Invalid input`.
- **README tool list matches the registry again.** It documented 83 tools
  and had drifted 15 behind: the custom-taxonomy domain, the three
  screenshot fetchers, `get_invoice_pdf`, `list_scan_children`,
  `create_custom_role`, and the two account-label tools were all
  registered but undocumented — and the screenshot fetchers and invoice
  PDF were still listed as deliberately not exposed.
- **`get_alert_stats` counts all time.** The API used to count only the last
  30 days when no dates were given, while `list_alerts` listed all time, so
  the four buckets never summed to the list's `total`. The API now defaults
  both to all time; the tool description says so, so a model comparing the
  two no longer has to guess which window it got. Requires the API deploy
  that ships the new default — against an older API the counts still cover
  30 days.
- **Regenerated `/api/v1` types and zod schemas.** Picks up the new alert
  filters (`policy_set_id`, `tag`, `country_code`, `date_from`, `date_to`,
  `timezone` on list + stats, and the matching `filter_*` fields on
  bulk-status), `policy_set_name` on `AlertResponse`, plus drift that had
  accumulated since the last regen: `last_run_at` on campaign groups,
  campaign/group date filters, and `failing_since` / `paused_until` on
  webhook endpoint health.

## [0.11.0] - 2026-07-28

### Added

- **Combo-rule match scope.** `create_custom_rule`, `update_custom_rule`, and
  `test_custom_rule` now document the rule-level `config.match_scope` key used
  by `rule_type='combo'`: `"scan"` (the default, and the behaviour when the key
  is absent) counts conditions across the union of all tags on the scan, while
  `"url"` requires every condition to be satisfied by tags on the same link and
  assigns the output tag to that link. The description warns about the traps a
  per-link rule falls into: a combo built only from link-less tags (AI verdicts,
  crawler behaviour) has no link to attach to and never matches, AI verdicts and
  per-link detections are not evaluated together today, and a per-link rule needs
  at least one positive condition. Any other `match_scope` value is rejected
  before the request is sent, so a misspelled scope surfaces as a tool-input
  error instead of a round trip; the API validates `match_scope` on create,
  update, and the rule-test preview as well, so this is early feedback rather
  than the durable guarantee. The rest of a combo config is still validated only
  for admin-authored system rules, which is why the per-link traps are documented
  rather than enforced. `get_custom_rule` and `list_custom_rules` now flag that
  the returned `config` may carry `match_scope` and that it must be resent
  verbatim, since `update_custom_rule` replaces `config` wholesale.
- **`referrer` on scan and campaign creation.** `create_scan`,
  `create_bulk_scans`, `create_campaign`, and `update_campaign` accept an
  optional http(s) page URL the check is performed from. With `ad_tag` or
  `vast_tag` it is the publisher page the tag is embedded in: the browser
  commits the page document on that URL without fetching the publisher, so the
  creative renders as if embedded there. With `url` or `ad_discovery` it is
  where the visitor came from, sent as the `Referer` of the page request.
  `update_campaign` also accepts `referrer: null` to clear a stored one.
  Scan and campaign responses surface `referrer` too, so an agent can confirm
  what a scan actually ran with.

  **Release ordering — this depends on an unreleased API.** The snapshots were
  generated from api `feat/scan-referrer`
  ([api!341](https://gitlab.sdev.pw/adverif/api/-/merge_requests/341)). API
  request DTOs are `extra="ignore"`, so an API without the field drops
  `referrer` silently: no 422, the scan runs with no referrer, and the response
  carries no `referrer` key — the agent gets a green result for a check it
  believes ran from a publisher page. **Do not cut the npm tag or the
  `kaminariad-mcp` image until api!341 is merged and deployed to
  `kaminariadprod1`.** Nothing automated enforces this.

### Changed

- Regenerated the OpenAPI type + zod-schema snapshots so the `/api/v1` surface
  they describe carries `referrer`. That field is their only delta versus the
  0.10.0 snapshots.

## [0.10.0] - 2026-07-28

### Added

- **Repeats and retries.** `create_scan`, `create_bulk_scans`,
  `create_campaign`, and `update_campaign` accept `repeat_count` (1-20),
  `repeat_mode` (`isolated` | `shared`), and `retry_max_attempts` (0-5).
  `repeat_count` multiplies the scans created — and billed — per
  `url x country x device` combination; `shared` runs a combination's repeats
  in one browser behind one IP with cookies carried over (rejected with 422
  together with ad discovery); `retry_max_attempts` re-crawls the same scan
  after a transient failure without billing twice.
- **Repeat / retry fields on the read side.** Scan detail surfaces
  `repeat_index`, `repeat_total`, `repeat_session_id`, `repeat_scan_ids`,
  `retry_attempt`, and `retry_max_attempts`; the scan-list brief carries all of
  those except `repeat_scan_ids`; campaign responses echo `repeat_count`,
  `repeat_mode`, and `retry_max_attempts`.

### Fixed

- **`list_balance_history` can filter on `card_top_up`.** The API has emitted
  that transaction type for a while — an unfiltered call already returned the
  rows — but the tool's own enum stopped at `crypto_top_up`, so
  `type: ["card_top_up"]` was rejected locally and never reached the API. The
  filter's length cap was one short for the same reason.
  `BalanceTransactionType` is now aliased off the generated schema instead of
  hand-mirrored, so the next regen turns a new value into a compile error.

### Changed

- Regenerated the OpenAPI type + zod-schema snapshots against `/api/v1`
  v1.27.0. Besides the repeat / retry fields this picks up the
  `creative-html` / `creative-video` / `vast-xml` artifact endpoints,
  `video.click_through`, `creative_kind` as an enum, `tag_visibility` on custom
  rules, the `card_top_up` balance-transaction type, and the `tag_match` scan
  filter.
- `creative_kind` is surfaced as an open string rather than the regenerated
  `banner | video` enum, following the same forward-compat policy as
  `block_reason`. A creative kind added on the API side now degrades that one
  field instead of failing the entire `get_scan` / `create_scan` /
  `create_bulk_scans` response until an MCP release ships.
- `get_scan_screenshot` and `get_scan_landing_screenshot` warn that a resized
  capture is top-cropped past 2.5x its width, and to omit `width` when the
  whole page matters. `get_scan_creative_screenshot` never crops and is
  unchanged.
- `get_campaign` and `list_campaigns` describe the repeat / retry settings they
  echo, `list_scan_children` explains why those fields are always neutral on a
  discovered-ad child, and `get_scan` documents the creative's `click_through`
  destination.

## [0.8.0] - 2026-07-10

### Added

- **VAST video-ad support.** `create_scan`, `create_bulk_scans`,
  `create_campaign` (new `vast` campaign type), and `update_campaign` now
  accept a `vast_tag` — an http(s) URL of a VAST endpoint or raw VAST XML —
  mutually exclusive with `url` / `ad_tag`. Scan responses surface
  `creative_kind` (`banner` | `video`) plus a `video` block (duration,
  media-file URL, VAST version, ad system, VPAID flag, wrapper depth), and the
  scan-list brief carries `is_vast`. Regenerated the OpenAPI type + zod-schema
  snapshots against the updated `/api/v1` surface.

## [0.6.0] - 2026-06-30

### Changed

- **HTTP transport is now stateless** (`StreamableHTTPServerTransport` with
  `sessionIdGenerator: undefined`). The server no longer issues an
  `Mcp-Session-Id`; it builds a fresh, single-use MCP server + transport per
  request and authenticates each request independently by its own Bearer. This
  lets `mcp.kaminari.ad` run multiple replicas behind a round-robin load
  balancer with no sticky sessions and no shared session store — fixing the
  mid-session failures that appeared after the Traefik edge cutover. It aligns
  with the MCP stateless direction (SEP-2575 / SEP-2567) and improves
  ChatGPT-connector compatibility (the connector opens a new session per tool
  call, which a stateful server handles poorly).

### Removed

- In-memory session store, the session-id <-> bearer binding, and the
  `KAMINARI_AD_SESSION_TTL_SEC` env var — all obsolete in stateless mode. The
  only remaining mutable store is the per-bearer rate limiter.

## [0.5.2] - 2026-06-20

### Security

- **Bump `undici` 8.3.0 to 8.5.0** to clear the npm-audit gate after the
  upstream disclosure of seven high-severity advisories (TLS validation
  bypass, shared-cache disclosure, Set-Cookie SameSite downgrade, header
  injection, WebSocket DoS). `undici` is a direct dependency.

### Added

- **Security response headers on the HTTP transport.** Every HTTP
  response now carries `Strict-Transport-Security`,
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: no-referrer`, and `Permissions-Policy`. These moved
  off the upstream edge proxy so `mcp.kaminari.ad` is self-contained. No
  CORS and no org-identifying headers are added (tenant-isolation rules).

> `0.5.1` was tagged prematurely (before the version bump) and is
> superseded by `0.5.2`; it was never published to npm.

## [0.5.0] - 2026-06-17

### Added

- **Ready-made scan report links.** `get_scan`, `list_scans`, and
  `list_run_scans` now surface `report_url` (authenticated dashboard
  report) and `public_report_url` (shareable, no-login) for every scan,
  and `screenshot_url` / `creative_screenshot_url` are absolute URLs.
  The agent links to a scan using these fields verbatim instead of
  hand-building URLs (it previously guessed the apex host instead of the
  `app.kaminari.ad` SPA host). A new MCP server `instructions` string
  (advertised on both transports during `initialize`) reinforces the
  rule: never construct scan/app URLs — use the ones the API returns.
- **OAuth 2.0 Protected Resource discovery.** The HTTP transport now
  serves `GET /.well-known/oauth-protected-resource` (RFC 9728) and
  returns `WWW-Authenticate: Bearer resource_metadata="…", scope="…"`
  on unauthenticated `/mcp` requests (the 401s produced by the
  Bearer-extraction layer). The metadata document points at the
  Kaminari Ad Authorization Server (`https://app.kaminari.ad` by
  default) and advertises the `mcp:*` scope catalogue. This is the
  discovery path Anthropic's Claude clients use when adding the
  server as a directory connector. API-key authentication remains
  fully supported — OAuth Bearer tokens are an additive, parallel
  flavour for agents that prefer per-app consent + revocation.
- **Operator config:** `KAMINARI_AD_OAUTH_PROTECTED_RESOURCE`,
  `KAMINARI_AD_OAUTH_PROTECTED_RESOURCE_METADATA_URL`,
  `KAMINARI_AD_OAUTH_AUTHORIZATION_SERVER_URL`, and
  `KAMINARI_AD_OAUTH_SCOPES` (space-separated) for staging/local
  overrides. Defaults match the production deployment.
- **Campaign emulator/proxy/schedule parity.** `create_campaign` and
  `update_campaign` now expose the full device + proxy + schedule
  surface the API has always supported: `emulator_specific_ids`
  (pin exact device slugs, e.g.
  `samsung_galaxy_s23_ultra_android16`), `emulator_mode`
  (`random` = 1 device per category, `all` = every device),
  `proxy_type`/`proxy_region`/`proxy_city`/`proxy_isp`, and a real
  schedule definition (`schedule_type` `weekly`/`interval`,
  `schedule_weekly`, `schedule_interval_seconds`,
  `schedule_timezone`). `update_campaign` additionally accepts `url`,
  `ad_tag`, and `group_id`. Campaign read responses
  (`get_campaign` / `list_campaigns`) now include `emulator_selection`,
  the proxy fields, and the detailed schedule.
- **Scan proxy targeting.** `create_scan` and `create_bulk_scans`
  accept an optional `proxy` object (`proxy_type` + `region` / `city`
  / `isp`).
- **`update_webhook`** now accepts `description`, `campaign_ids`, and
  `clear_campaign_ids` (relabel an endpoint or change its
  campaign-restriction after creation).
- **`get_billing_summary`** now surfaces `credit_limit_micros`,
  `effective_minimum_balance_micros`, `current_plan_is_custom`, and
  the scheduled-plan-change fields (`scheduled_next_plan_id`,
  `scheduled_next_plan_name`, `scheduled_effective_at`).
- **`invite_user`** accepts an optional `timezone`; `list_org_users`
  now returns each member's `role_id` (so `update_user_role` no
  longer needs a guessed UUID).

### Removed

- **Phantom tool inputs that the API silently ignored.**
  `update_campaign_group` no longer advertises `schedule_paused`
  (use `pause_campaign_group_schedule` /
  `resume_campaign_group_schedule` instead), and `update_org` no
  longer advertises `settings` (the API accepts only `name`). Both
  were no-ops; removing them is non-breaking (unknown keys were
  already stripped by input validation).

### Security

- **Cleared the `audit:deps` gate (5 advisories).** `npm audit fix`
  resolved form-data (high), vite (high), and `@babel/core`; `js-yaml`
  is forced to `4.2.0` via `overrides` (transitive through the dev-only
  `@redocly/openapi-core`). Runtime dependencies are unchanged.

## [0.3.0] - 2026-05-20

Major-feature release — full parity with the API surface added in
COOP-13940 Phase 3 (custom taxonomies + 5-kind policy rules + binary
downloads). **Contains breaking changes for existing agents** —
review the migration notes below before upgrading.

### Breaking

- **`update_tag_definition`**: input field `show_in_public_report`
  (boolean) was removed; replaced by `visibility` (enum:
  `hidden | internal | public`). Old payloads now fail zod
  validation locally with a typed `invalid-input` error before
  hitting the API. Migration: replace `show_in_public_report: true`
  → `visibility: "public"`, and `show_in_public_report: false` →
  `visibility: "internal"` (or `"hidden"` if you want the tag
  fully suppressed).
- **`list_alerts`**: `status` filter no longer accepts the legacy
  values `"ack"` / `"ignored"`. The canonical four are
  `"open"`, `"acknowledged"`, `"resolved"`, `"dismissed"`. Mapping:
  `"ack"` → `"acknowledged"`, `"ignored"` → `"dismissed"`.
- **`create_policy_set` / `update_policy_set`**: `entries[]` is now
  a discriminated union over **five rule kinds**. Existing tag-only
  callers MUST add `rule_type: "tag"` to every entry. Other kinds:
  `"iab_v3"` (with `iab_v3: { tier1, tier2?, tier3?, tier4? }`),
  `"brand"` (with `brand: string`), `"ai_category"` (with
  `ai_category: { tier1, tier2?, tier3?, tier4? }`),
  `"custom_taxonomy"` (with `custom_taxonomy: { taxonomy_id, tier1,
  tier2?, tier3?, tier4? }`).
  `country_codes` now accepts both ISO alpha-2 and alpha-3 (the
  API normalises).

### Added

- **`custom_taxonomies` tool suite (7 tools).** Per-org
  classification trees with an `is_default` fallback node:
  `list_custom_taxonomies`, `get_custom_taxonomy`,
  `create_custom_taxonomy`, `update_custom_taxonomy`,
  `delete_custom_taxonomy` (soft-delete), `restore_custom_taxonomy`,
  `parse_custom_taxonomy_text` (no-persistence preview).
- **Account labels.** `list_account_labels` + `update_account_labels`
  for the per-org metadata schema that backs `list_scans.labels`
  filters. `update_account_labels` is hinted destructive — passing
  `labels: []` wipes the catalogue.
- **`create_custom_role`** for `/api/v1/account/roles` POST.
- **Binary downloads** — `get_invoice_pdf` (MCP `resource` block),
  `get_scan_screenshot`, `get_scan_creative_screenshot`,
  `get_scan_landing_screenshot` (MCP `image` blocks). All four
  return inline base64 with the API-supplied `mimeType` so agents
  can save / forward without a second call.
- **`list_alerts` rule_type + matched_value.** Each alert row now
  carries `rule_type` (one of the five kinds) and `matched_value`
  (the canonical text the scan matched against). Lets agents
  branch on rule kind without re-fetching the scan.
- **`list_policy_sets.visibility` filter.** Narrow to
  `private` (org-owned) or `public` (Kaminari Ad-curated). Omit
  the filter to see both combined.
- **`list_scans` filters.** Added `run_id`, `campaign_id`,
  `group_id`, `timezone`, `ai_category`, `iab_v3_category`,
  `iab_category`, `brand`, plus a typed `labels` record that
  expands to `label_<key>=<value>` query params (snake_case keys
  enforced by zod).
- **Misc query filters.** `list_campaigns` + `list_campaigns_picker`
  gained `archived` / `q`; `list_invoices` gained `type` / `status`
  enums; `list_balance_history` gained multi-select `type`;
  `list_webhook_deliveries` gained `success` / `from_ts` / `to_ts`;
  `list_usage` switched to ISO 8601 datetime bounds; `list_tags`
  gained `category`.

### Changed

- **OpenAPI types regenerated.** `src/shared/api/openapi.ts` and
  `src/shared/api/zod-schemas.ts` are rebuilt from the prod API and
  capture every Phase 3 schema (custom-taxonomies, 5-kind
  PolicyEntry, AlertResponse `rule_type` / `matched_value`, tag
  visibility rename).
- **Tool descriptions.** Policy-sets, alerts, and tag tools updated
  to mention the new fields. `get_alert_stats` description uses the
  canonical AlertStatus names.
- **Branding.** All user-visible tool descriptions and JSDoc use the
  canonical `Kaminari Ad` (with space) per the updated branding
  rule. The dotted form `Kaminari.Ad` is deprecated.

### Quality gates

- 705 unit tests (was 623). Coverage 100% statements / 100% lines /
  100% functions / 97.89% branches (gate is 95% branches). Every
  new tool has at least 3 cases (success / api-error /
  zod-rejection); policy-set tools cover all five rule kinds with
  per-kind missing-block rejection tests.
- All existing gates pass: lint, format, typecheck, tool-naming,
  file-sizes (8 grandfathered, every new file <200 effective
  lines), check-imports, check-shared-state,
  check-no-handwritten-parsers.

## [0.2.2] - 2026-05-20

Minor release — adds one-click install paths for Cursor and Claude
Desktop. No tool surface change, no breaking API behaviour change.

### Added

- **Claude Desktop `.mcpb` extension bundle.** Each tag release now
  builds a single-file `kaminari-ad-mcp.mcpb` (via the new
  `tsup.mcpb.config.ts` + `mcpb pack`) and uploads it to the GitHub
  Release. Stable download URL:
  <https://github.com/kaminari-ad/mcp/releases/latest/download/kaminari-ad-mcp.mcpb>.
  Double-click installs into Claude Desktop with a config form for
  the API key and a ToS-acceptance checkbox.
- **Cursor one-click install badge.** README and the Kaminari Ad
  marketing site link the official Cursor "Install in Cursor" badge
  to a trampoline page (`https://kaminari.ad/mcp/install`) that
  redirects to the `cursor://anysphere.cursor-deeplink/mcp/install`
  URL with the npx-based stdio config pre-encoded.
- **`server.json`** for [registry.modelcontextprotocol.io][mcp-reg]
  listing. Surface (npm stdio package, env vars) mirrors what the
  README documents.

[mcp-reg]: https://registry.modelcontextprotocol.io

## [0.2.1] - 2026-05-18

Patch release — clear Node-version error message, correct `engines`
declaration, and the default API URL is now the real API host. No
tool surface change.

### Fixed

- **Default `KAMINARI_AD_API_URL` pointed at the wrong host.**
  v0.2.0 defaulted to `https://kaminari.ad`, which is the marketing
  landing page — `kaminari.ad` does NOT serve `/api/v1/*` routes
  (returns HTTP 404 for every tool call). The actual API host is
  `https://app.kaminari.ad` (note the `app.` subdomain).
  Users who set `KAMINARI_AD_API_URL` explicitly were unaffected;
  users who relied on the default got 404 on every tool call. The
  internal `gen-api-types` script already used the correct host
  (`app.kaminari.ad`) for OpenAPI generation — only the runtime
  default drifted. Now corrected here, in `.env.example`, and pinned
  by a unit test against future regressions.
- **Cryptic `webidl.util.markAsUncloneable is not a function`
  startup crash on Node < 22.19.** The underlying `undici@8.x`
  removed feature probes in v8.0.3 and now imports `markAsUncloneable`
  unconditionally — that symbol only exists on Node 22.19+. v0.2.0
  declared `engines.node = ">=22.13.0"`, so npm warned but did not
  block install on Node 22.13–22.18 or Node 20; users hit the
  cryptic webidl error at first invocation.
  - `engines.node` bumped to `>=22.19.0` to match the real floor.
    Consumers with `engine-strict=true` (or `npm install
    --engine-strict`) are now blocked at install time with a clear
    `EBADENGINE` message.
  - New runtime preflight in `bin.ts::main()` catches the case where
    install slipped through (npx pulls fresh on every run; npx does
    not honour `engine-strict` by default). Prints a clean message
    and exits with code 2, BEFORE any dynamic import pulls undici:

    ```
    @kaminari-ad/mcp requires Node.js >=22.19.0 (you have v20.x.x).
    The underlying undici 8.x HTTP client uses markAsUncloneable
    from node:worker_threads, available only on Node 22.19+.
    Older Node crashes at import time with the cryptic message
    `webidl.util.markAsUncloneable is not a function`.

    Please upgrade Node and re-run: https://nodejs.org/en/download
    ```

### Internal

- `tsup.config.ts` flipped to `splitting: true`. Required for the
  preflight to actually run before undici loads: without splitting
  esbuild inlines every dynamic `await import("./presentation/...")`
  call into the top-level bundle, eagerly importing undici/MCP SDK/
  pino at startup. With splitting on, transport bootstraps stay as
  separate chunks loaded only after `main()` runs the Node check.
- `scripts/check-bundle-size.ts` rewritten to aggregate every
  runtime `.js` chunk under `dist/` instead of just `dist/bin.js`.
  With splitting on, `bin.js` is a thin ~5 KB preflight + dispatch
  shim and the actual shipping cost lives in the transport / vendor
  chunks. Total artifact: 173 KB across 5 chunks (smaller than
  v0.2.0's 218 KB monolithic bundle thanks to tree-shaking now seeing
  each chunk in isolation). Limit unchanged at 500 KB.
- `src/shared/check-node-version.ts` — pure function extracted from
  `bin.ts` so the version preflight can be unit-tested without
  `process.exit` side effects. Test pins all boundary cases (22.18 /
  22.19 / 22.20 / 23.x / 20.x / prerelease tags / garbage input).

## [0.2.0] - 2026-05-17

Comprehensive parser-drift sweep across all `/api/v1/*` list
endpoints, a new tool for slim campaign selection, an MCP-client
interop fix, and small docs polish. Semver-minor because three list
tools changed output shape (breaking) and one new tool was added.

The MCP audit covered every `/api/v1/*` list endpoint. The MCP
already wrapped 21 of them — 18 were correctly wired, 3 had drift
(now fixed: `list_run_scans`, `list_custom_rules`, `list_policy_sets`).
One additional list endpoint (`/campaigns/picker`) had no MCP wrapper
and was added as the new `list_campaigns_picker` tool. The detail
endpoint `get_tag_definition` was also fixed to surface
`linked_rules`. See [MIGRATION_0_2.md](https://github.com/kaminari-ad/mcp/blob/main/MIGRATION_0_2.md)
for the agent-side migration notes.

### Breaking

- **`list_run_scans` output element type:** `ScanBriefResponse` →
  `ScanTileResponse`. The slim DTO drops `url` / `created_at` /
  `labels` / `campaign_id` / `campaign_name` / `is_ad_tag` and adds
  `error`. The tool no longer fails on prod data with `malformed
  scans page: items.0.url: Required`; agents needing full scan
  details should call `get_scan` per tile.
- **`list_custom_rules` output shape:** `readonly CustomRuleResponse[]`
  → `PaginatedResponse<CustomRuleResponse>`. New optional
  `page` / `limit` inputs (defaults `1` / `50`). Previously the tool
  silently dropped pagination metadata; orgs with > 50 rules
  appeared to have exactly 50.
- **`list_policy_sets` output shape:** `readonly PolicySetListItemResponse[]`
  → `PaginatedResponse<PolicySetListItemResponse>`. New optional
  `page` / `limit` inputs (defaults `1` / `50`). Same pagination
  drop as `list_custom_rules`.

### Fixed

- **`list_run_scans` failed with `malformed scans page:
  items.0.url: Required`.** Parser wired the wrong DTO
  (`ScanBriefResponse`) for an endpoint that returns
  `ScanTileResponse`. Same drift class as `list_policy_sets` v0.1.1.
- **`list_custom_rules` / `list_policy_sets` silently dropped
  pagination metadata.** Now expose `total` / `page` / `limit` so
  agents iterate correctly past the default page size.
- **`get_tag_definition` now returns `linked_rules`** (the custom
  rules currently producing this tag — `id` / `name` / `is_active`).
  Previously silently dropped because the parser reused the list-row
  schema. Agents no longer need to grep `list_custom_rules` by
  `tag_slug` themselves.
- **`invalid-input` (HTTP 400 / 422) error responses now preserve
  the API's machine-readable `code` field.** Forward-compat for
  `delete_policy_set` growing `code: "policies.in_use"` — agents
  can branch programmatically as soon as the API ships the code,
  no MCP release required.

### Added

- **`list_campaigns_picker`** (83rd tool — was 82, now 83) — slim
  per-row campaign list for selection UIs (id, name, group_id,
  is_archived). Cheaper than `list_campaigns` for orgs with thousands
  of campaigns. Use `get_campaign(id)` after a selection.
- **Server now declares empty `resources` and `prompts` capabilities
  with handlers returning `[]`.** Cursor / Claude Desktop / Cline
  probe these at session start; previously the SDK responded with
  `-32601 Method not found`, which Cursor's client mistranslated
  as a misleading `"MCP error -32000: Connection closed"` warning.
  Functional impact was zero (all tools remained callable) but
  downstream agent logs filled with false positives once per session
  per server. Now clean.

### Docs

- **README:** replaced the fictional `kad_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
  API-key placeholder with `<your-kaminari-ad-api-key>` + a note
  that keys are opaque (no required prefix or fixed length).
- **`create_custom_rule` / `update_custom_rule` / `test_custom_rule`:**
  the `target` parameter description no longer claims a stale
  `page | offer_url | html` enum (OpenAPI declares it as a freeform
  string; `html` may not be currently valid). Defers to API docs.
- **`delete_policy_set`:** description now explicitly mentions the
  API returns `HTTP 400` if campaigns are bound, and suggests the
  unbind-via-`update_campaign` workflow before retry.

### Internal

- Comprehensive parser-drift audit across all `/api/v1/*` list
  endpoints (run via parallel `explore` subagents covering API + MCP
  sides). 21 endpoints already had MCP wrappers — 18 clean, 3 with
  drift (now fixed); 1 additional list endpoint had no wrapper and
  was added as a new tool. No remaining drift.
- New parser modules: `parse-run-scan-page.ts`, `parse-custom-rule-page.ts`,
  `parse-policy-set-page.ts`, `parse-campaign-picker.ts`. The old
  defensive bare-or-envelope helpers (`parseCustomRuleArray`,
  `parsePolicySetList`) are gone; their files now expose only the
  per-entity parsers. `parseTagDetail` moved out of `parse-generic.ts`
  into `parse-tag.ts` because it now needs the detail schema's
  `linked_rules` field which the list schema doesn't have.
- New shared helper `presentation/shared/declare-empty-caps.ts`
  used by both stdio and HTTP bootstraps. Unit test against an
  in-memory `Client` + `InMemoryTransport.createLinkedPair()` pair,
  plus an end-to-end probe in the CLI smoke that hits a real HTTP
  RPC after the `initialize` handshake.

## [0.1.5] - 2026-05-17

Re-release of v0.1.4 — the Corepack-based npm upgrade in v0.1.4
reported `Preparing npm@^11 for immediate activation...` but the
shell still showed bundled `npm 10.9.7`, because Corepack shims
were not in PATH priority. Publish failed at the same point (404).

### Fixed

- **Release workflow pinned to Node 24** (instead of .nvmrc Node 22)
  so the bundled npm is 11.x, which has built-in Trusted Publisher
  OIDC publish support. CI and local dev keep .nvmrc Node 22 — only
  the release job overrides. Added an explicit `npm --version` gate
  that fails the build if npm < 11.5.1 (defense against future Node
  releases bundling older npm).

## [0.1.4] - 2026-05-17

Re-release of v0.1.3 — that release's `npm install -g npm@^11`
step broke mid-upgrade with `Cannot find module 'promise-retry'`
(npm 10 → 11 in-place self-upgrade leaves a broken state because
newer arborist references modules the old bundled tree never had).

### Fixed

- **Upgrade npm via Corepack instead of in-place self-upgrade.**
  Corepack (bundled with Node 22+) manages the npm install via a
  separate symlink layer and avoids the self-upgrade race. The
  publish step now reliably runs against npm 11.x with full OIDC
  Trusted Publisher support.

## [0.1.3] - 2026-05-17

Re-release of 0.1.1 / 0.1.2 (both failed at the npm publish step).
The 0.1.2 OIDC debug step revealed every JWT claim matches the
Trusted Publisher config perfectly — the failure was elsewhere.

### Fixed

- **npm CLI version too old for OIDC publishing.** GitHub Actions
  Node 22 LTS runner ships with **npm 10.x bundled**, but npm
  Trusted Publisher OIDC publish was introduced in **npm 11.5.1**
  (Aug 2025). Without it, `npm publish --provenance` signs the
  sigstore attestation BUT sends the actual PUT to the registry
  unauthenticated → npm replies HTTP 404 "not found" (security
  obscurity for "no auth"). Workflow now runs
  `npm install -g npm@^11` before `npm ci` / publish, pinning the
  latest npm 11.x line.

## [0.1.2] - 2026-05-17

Re-release of v0.1.1 — that tag's release pipeline failed at the
npm publish step (HTTP 404 — npm Trusted Publisher OIDC subject
mismatch we couldn't pre-diagnose). No 0.1.1 tarball ever landed
on the registry; users skip straight from 0.1.0 to 0.1.2. Bin
alias fix and OIDC switch from 0.1.1 carry forward; this release
adds a diagnostic step that prints the GitHub OIDC subject claim
before the publish attempt, so any future Trusted Publisher
mismatch is visible in workflow logs (not silently 404'd).

### Added

- `release.yml` "Debug OIDC subject claim" step — fetches the
  `npm:registry.npmjs.org`-audience OIDC token, decodes the JWT
  payload, prints the `sub` / `repository` / `workflow` /
  `environment` claims. Sensitive data is the signed token itself
  (logged claims are public metadata).

## [0.1.1] - 2026-05-17

### Fixed

- **`npx -y @kaminari-ad/mcp` failed with `command not found`.** npx
  defaults the bin name to the **basename of the package** (`mcp` for
  a scoped `@kaminari-ad/mcp`), but v0.1.0 declared bin
  `kaminari-ad-mcp` only — so the documented Cursor / Claude Desktop
  config in README literally did not start the server. Added `"mcp":
  "./dist/bin.js"` as a second bin entry; both names now work
  (`npx -y @kaminari-ad/mcp` and `npx -y -p @kaminari-ad/mcp
  kaminari-ad-mcp`). No other changes — pure ergonomics.

### Changed

- **npm publish now uses GitHub Actions OIDC + provenance** instead
  of a static `NPM_TOKEN`. Restored `publishConfig.provenance: true`
  and `--provenance` flag in `release.yml`; the `npm-publish`
  GitHub Environment + the Trusted Publisher registered on the npm
  package settings page produce signed sigstore attestations
  reachable from the npm package page.

## [0.1.0] - 2026-05-17

First public release of `@kaminari-ad/mcp`.

Bundles the full pre-release development arc that lived on a private
GitLab instance: HTTP + stdio transports, 82 MCP tools spanning scans /
campaigns / policies / alerts / webhooks / billing / accounts, tenant-
isolation suite, schema-backed parsers, openapi-fetch gateway, the
`prod:smoke` CI job, and the OSS bootstrap (LICENSE, SECURITY,
CONTRIBUTING, CODE_OF_CONDUCT, issue / PR templates).

See the GitHub release notes for the auto-generated commit summary;
the per-area changelog entries below capture the substantive engineering
work since the project was scaffolded.

### Fixed (parser-drift phase 5 — post-review hardening)

- **`list_policy_sets` regression introduced by phase 2b.** The
  schema-strict parser required `entries`, but `GET /api/v1/policy-sets`
  returns `PolicySetListItem` (a slim per-item shape WITHOUT entries —
  entries are loaded on demand via `get_policy_set(id)`). Every real
  list call after the phase 2b roll-out returned
  `"malformed policy-sets: 0.entries: Required"`. Now:
  - New port DTO `PolicySetListItemResponse` (no `entries`).
  - New `PolicySetListItemSchema` in `parse-policy-set.ts` backed by
    the generated `schemas.PolicySetListItem`.
  - `list_policy_sets` tool now exposes the slim shape and its
    description tells the agent to follow up with `get_policy_set`
    when it needs the entries.
  - HTTP gateway test stub + fake fixture updated to the slim shape.
  - Verified against prod API via end-to-end smoke against a sandbox
    org: parser now accepts the real response.
- **`set_alert_destination_version` was parsing a 204 No Content as
  JSON.** Pre-existing on `main` but surfaced more loudly under strict
  zod. Now uses `parseEmpty`; port returns `Result<null>`; tool emits
  `{ updated: true }` like the other 204 mutators. HTTP gateway test
  updated to a 204 stub (the previous 200-with-body fixture masked
  the real contract).
- **`create_api_key` rejected `expires_at: null`.** Common JSON-client
  convention is to send `null` explicitly for "no expiry". Input
  schema now accepts both `null` and omit; the gateway sees them as
  equivalent (no `expires_at` field on the request body).
- **Dist bundle ~770 KB → ~210 KB.** The `openapi-zod-client`
  generator emits a Zodios endpoints catalogue + `axios` client at
  the tail of `zod-schemas.ts`. We use only the `schemas` bag for
  runtime validation; the MCP gateway is `openapi-fetch`-based, not
  Zodios. `scripts/gen-api-types.ts` now post-processes the generated
  output to strip the Zodios runtime (imports, `endpoints` array,
  `api` instance, `createApiClient` helper). Axios + `form-data` (which
  use CJS `require("util")`) no longer reach the bundle — this also
  fixes a `"Dynamic require of util is not supported"` crash on
  `node dist/bin.js` startup that the integration smoke test caught.
  `check:bundle-size` reverted to the original 500 KB ceiling.
- **`{set_id}` path templates corrected to `{policy_set_id}`** in
  `http-api-gateway.ts` to match the OpenAPI spec. Runtime URLs are
  identical (openapi-fetch substitutes by key name), but the literal
  now lines up with the spec for future-readers.
- **CONTRIBUTING.md "Tenant isolation" §9** added — the pinned 5-key
  outbound header allowlist (authorization / content-type / accept /
  user-agent / x-request-id) is now an explicit numbered rule, not
  an implicit one referenced from inline comments. Stale §8/§11
  references in `http-api-gateway.ts`, `pino-logger.ts`, and the
  isolation test headers updated to point at the correct sections.
- **Empty-body JSDocs filled in.** `parse-empty.ts::parseEmpty` and
  `parse-count-envelope.ts::parseIntField` now document the contract
  (204 No Content vs single-int envelope) instead of shipping
  placeholder `/** * */` stubs.
- **Tool-test success-payload assertions.** Several 204-mutator tool
  tests (`set_alert_destination_version`, `set_campaign_alert_overrides`,
  `request_policy_set_approval`, `update_user_role`) only asserted
  `isOk()` and never checked the synthetic `{ updated: true }` /
  `{ requested: true }` payload — a regression that silently changed
  the success shape would have slipped through. Each now asserts
  both the call body AND the success payload.
- **Per-DTO parser error coverage gaps closed.** `parseScanTag`,
  `parseUsage`, `parseUsageSummary`, `parseBalanceTx`, `parseInvoice`,
  `parseAlertDestination`, `parseBulkReplay` were happy-path only.
  Added missing-required + wrong-type cases to each. Coverage stays
  100% lines + 100% statements + 98.48% branches.

### Fixed (parser-drift phase 1)

Production smoke against a fresh test org found 8 of the 82 tools
broken on 4 distinct root-cause patterns. All fixed; the global
masking bug that hid the real failure mode is fixed too.

- **API returns 204 No Content, parser expected entity.** Four tools
  hit this — `set_campaign_alert_overrides`, `request_policy_set_approval`,
  `update_tag_definition`, `update_user_role` — with errors like
  `malformed user` / `malformed tag detail` / `malformed policy-set`.
  Parsers now use `parseEmpty`; port DTOs return `null`; the tool
  output is `{ updated: true }` / `{ requested: true }` so JSON output
  stays a plain object. Tool descriptions updated to point at the
  follow-up GET when the caller needs the new state echoed.
- **Action endpoint returns `GroupActionResponse` summary, parser
  expected the group entity.** `archive_campaign_group` and
  `unarchive_campaign_group` both POST endpoints return
  `{ group_id, affected_campaigns, cancelled_count, run_ids,
  failures }` like `run_campaign_group` / `cancel_campaign_group`.
  Parsers now use the existing `parseGroupAction`; port DTO is
  `GroupActionResponse`.
- **Paginated envelope vs bare array (inverted from last week).**
  `list_campaign_groups` — OpenAPI documents the response as a bare
  `CampaignGroupResponse[]` but the parser was `parseCampaignGroupPage`
  expecting `{items, total, page, limit}`. New
  `parseCampaignGroupArray` accepts both shapes defensively (same
  `unwrapItems` pattern used in `parsePolicySetList`). Tool DTO becomes
  `readonly CampaignGroupResponse[]` and the bogus `page` / `limit`
  query params (the endpoint only documents `archived?`) are dropped.
- **Missing required request body + ignored response.** `test_webhook`
  sent `undefined` body, but the API requires `{event_type: string}`
  (422 without). The rich `TestWebhookResponse` was dropped via
  `parseEmpty`. The gateway now sends the body; new
  `parseTestWebhookResponse` decodes
  `{ success, response_status, elapsed_ms, error_code, response_body }`
  so the agent can diagnose a receiver failure from one call.
- **`error-mapping.ts::detail()` only handled string `detail`.**
  FastAPI 422 returns `detail: ValidationError[]`. Every 422 across
  every tool degraded to opaque `"Upstream error"` — which masked the
  real `test_webhook` failure mode. The detail extractor now walks
  the array, formats each entry as `"<loc>: <msg>"`, joins with
  `; `, surfaces field-level RCA in the tool error string.

### Added (parser-drift phase 2a — infrastructure for the rest)

- **Generated zod runtime schemas** at `src/shared/api/zod-schemas.ts`.
  `scripts/gen-api-types.ts` now emits both
  `src/shared/api/openapi.ts` (types, via `openapi-typescript`) and
  `src/shared/api/zod-schemas.ts` (runtime schemas + Zodios endpoint
  catalogue, via `openapi-zod-client`) from the SAME live OpenAPI
  document — so the two files cannot drift relative to each other,
  and the existing CI drift-check on the committed copies covers
  both. Source URL changed from `https://kaminari.ad/openapi.json`
  (returns a Next.js 404) to `https://app.kaminari.ad/openapi.json`
  (the actual API host).
- **`parseWithSchema` helper** at
  `src/infrastructure/api/parsers/parse-with-schema.ts` — wraps
  `schema.safeParse()` with typed `ApiError` failure mapping AND
  strips explicit-`undefined` keys from the parsed object so the
  output matches the port DTO's `exactOptionalPropertyTypes` style.
  Foundation for Phase 2b (converting each hand-written
  `parse-*.ts` to a one-liner backed by `schemas.X.pick({...})`).

### Added (parser-drift phase 4 — production observability)

- **`scripts/prod-smoke.ts`** + **`npm run prod:smoke`** + a manual
  `prod:smoke` GitLab CI job. Fires a read-only subset of MCP tools
  at the hosted endpoint using a long-lived sandbox-org bearer
  (`KAMINARI_AD_MCP_PROD_TOKEN` CI variable, Masked + Protected).
  Catches drifts that escape compile-time gates — API shape changes,
  feature-flag-gated routes flipping on/off, parser regressions.
  Manual trigger by default; flip to a daily schedule once the
  sandbox org + token are provisioned.

### Added (parser-drift phase 2b — full conversion)

- **Every `parse-*.ts` rewritten as a `parseWithSchema(schemas.X.pick
  ({...}).strip())` one-liner.** All 17 hand-written parsers now
  delegate to zod schemas generated from the live OpenAPI spec. A
  field rename / removal upstream surfaces as a `tsc` error on the
  `.pick({…})` mask (drift fails at compile time, not at the first
  production request). A wrong-shape runtime payload degrades to a
  typed `upstream` MCP error with the zod issue chain — never to an
  `undefined.x` crash.
- **Test fixtures hardened.** ~30 fixtures across
  `tests/unit/infrastructure/api/**` migrated from the old loose
  hand-parser stubs (`id: "u1"`, `created_at: "t"`,
  `status: "done"`) to schema-valid values
  (`id: "00000000-0000-0000-0000-…"`, ISO datetimes, enum members
  from the OpenAPI source like `"completed"` / `"api"`). Tests now
  assert the same contract the production API enforces.
- **Two exempt files**, both documented in
  `scripts/check-no-handwritten-parsers.ts`:
  - `parse-empty.ts` — `204 No Content`, no body to validate.
  - `parse-count-envelope.ts::parseIntField(raw, "x")` — generic
    one-field-int extractor used by ad-hoc envelopes like
    `{queued_count}` / `{cancelled_count}` that have no dedicated DTO
    in the spec.

### Added (parser-drift phase 3 — typed HTTP client)

- **`src/infrastructure/api/http-api-gateway.ts` ported to
  `openapi-fetch`.** Every endpoint path is now a literal type
  constrained by `paths` from `src/shared/api/openapi.ts`; path /
  query / body shapes are validated by the same generated types,
  with the agent-facing `Pick<S[K], …>` projections in
  `domain/ports/api-gateway.ts` narrowing the surface. Renaming or
  removing an endpoint on the API side fails the gateway at
  `tsc --noEmit` immediately — no runtime drift.
- **Tenant-isolation contract preserved.** Pinned 5-key outbound
  header allowlist (authorization / content-type / accept /
  user-agent / x-request-id) — same shape the existing
  `tests/isolation/header-injection-e2e.test.ts` AST gate already
  enforces. Per-request `Dispatcher` injection (used by tests with
  `MockAgent`; production uses the global agent) is forwarded through
  a thin `fetchImpl` wrapper that splices `input.headers` /
  `input.body` from openapi-fetch's `Request` onto the undici init
  bag — without this the auth header silently vanishes (because
  undici.fetch ignores `Request` and reads only `init`).
- **Removed `buildQuery` and the manual `${enc(id)}` interpolation.**
  Query / path params now go through openapi-fetch's typed
  `params.query` / `params.path` — typed key names per endpoint,
  enforced at compile time (`scan_id` for `/scans/{scan_id}`,
  `endpoint_id` for `/webhooks/{endpoint_id}`, etc.). A key typo
  fails `tsc` rather than producing a silently-wrong URL.

### Added (parser-drift phase 4 — production observability)

- **`scripts/prod-smoke.ts`** + **`npm run prod:smoke`** + a manual
  `prod:smoke` GitLab CI job (description retained from phase 2a).
- **`npm run check:no-handwritten-parsers`** + new
  `check:no-handwritten-parsers` GitLab CI job in `arch_gates`.
  Belt-and-suspenders gate: parses every `src/infrastructure/api/
  parsers/*.ts` and fails if a parser does NOT import `{ schemas }
  from "../../shared/api/zod-schemas"` (or one of the two documented
  exemptions). A future contributor who adds a hand-rolled
  `typeof raw === "object" && "field" in raw` parser hits this gate
  immediately, with a pointer to `parse-org` / `parse-scan` as the
  canonical schema-backed shape.

### Changed (breaking — pre-release, no API consumers yet)

- **Env vars now carry the `KAMINARI_AD_` namespace prefix.** Generic
  names (`API_BASE_URL`, `LOG_LEVEL`, `HTTP_PORT`, `SESSION_TTL_SEC`,
  `RATE_LIMIT_RPM`, `TRANSPORT`) were trivially poisonable by any
  other tool in the same shell or container that set the same name.
  All env vars are now `KAMINARI_AD_*`:
  - `API_BASE_URL` → `KAMINARI_AD_API_URL`
  - `LOG_LEVEL` → `KAMINARI_AD_LOG_LEVEL`
  - `HTTP_PORT` → `KAMINARI_AD_HTTP_PORT`
  - `SESSION_TTL_SEC` → `KAMINARI_AD_SESSION_TTL_SEC`
  - `RATE_LIMIT_RPM` → `KAMINARI_AD_RATE_LIMIT_RPM`
  - `TRANSPORT` → `KAMINARI_AD_TRANSPORT`
  - `KAMINARI_AD_API_KEY` — unchanged.
  Old unprefixed names are no longer read. `env | grep KAMINARI_AD_`
  now enumerates every config input.

### Added

- **`KAMINARI_AD_LOG_FORMAT`** env var (`pretty` | `json`) — was
  previously hard-coded per transport (stdio = pretty, http = json).
  Now operator-controllable. Default remains transport-dependent.
  MCP hosts that capture stderr (Cursor, Claude Desktop) should set
  this to `json` for parseable structured logs.
- **`pino-pretty`** moved to runtime `dependencies` so the default
  `stdio + pretty` path no longer crashes on `npx -y @kaminari-ad/mcp`
  with "unable to determine transport target".
- **Pino sink hardening**: `pretty` format now uses a sync
  `pino-pretty` write stream wired to `process.stderr` directly,
  instead of the `transport` worker option. The worker silently
  ignores any `destination` argument and defaults to stdout, which
  would corrupt the MCP JSON-RPC channel in stdio mode.

### Fixed

- **Paginated list parsers (custom-rules, policy-sets) accept the
  FastAPI envelope.** Both `parseCustomRuleArray` and
  `parsePolicySetList` expected a bare `T[]`, but the API returns the
  standard `{ items, total, page, limit, pages }` envelope — every
  call to `list_custom_rules` / `list_policy_sets` returned `Upstream
  error: expected array of …`. Parsers now accept both shapes
  (envelope is unwrapped to the inner array; pagination metadata is
  discarded since the tool DTOs return `readonly T[]`). Bug
  surfaced by a real-org smoke run against a fresh
  `/api/v1/custom-rules` instance. Other list parsers
  (`parseScanPage`, `parseCampaignPage`, `parseAlertPage`) were
  already envelope-aware; this brings the remaining two in line.

- **HTTP transport: Streamable HTTP session continuity.** The
  per-request handler used to spin up a fresh `McpServer` +
  `StreamableHTTPServerTransport` on every POST, so the SDK state
  built by `initialize` evaporated before `initialized` arrived and
  every subsequent request returned 400 "Server not initialized".
  The handler now caches the SDK transport keyed by session id and
  swaps a per-request `ApiGateway` into a `ctxRef` indirection so the
  bearer stays request-scoped (tenant-isolation rule #9 enforced via
  the existing `SessionStore` bearer-hash equality check). Refactored
  into three files (`http-request-handler.ts`,
  `session-resolver.ts`, `mcp-session-factory.ts`) to stay under the
  200-effective-line cap.
- **HTTP transport: SIGTERM/SIGINT crash on startup.** Both
  bootstraps used `import * as process from "node:process"`; the
  namespace import does not expose `process.once` (it's on the
  default export only), so the HTTP transport crashed immediately
  with "process.once is not a function" — and no unit/isolation test
  caught it because none of them spawned the real bootstrap.
  Switched all three entrypoints (`bin.ts`, `stdio-bootstrap.ts`,
  `http-bootstrap.ts`) to default `import process from "node:process"`
  and added a CLI-smoke integration test that boots the built
  `dist/bin.js` and probes `/healthz` + the full
  `initialize → initialized → tools/list` session flow.
- **stdio transport: pretty logs polluted the JSON-RPC stdout channel.**
  Pino's `transport: { target: "pino-pretty" }` option spawns a worker
  that defaults to `process.stdout` and ignores the destination
  argument we passed to `pino()`. In stdio mode (MCP host reads
  JSON-RPC from stdout) this corrupted every response. The pretty
  format now uses a synchronous `pino-pretty` write stream wired to
  `process.stderr` directly.
- `pino-pretty` moved from `devDependencies` to `dependencies` so a
  fresh `npx -y @kaminari-ad/mcp` install no longer crashes with
  "unable to determine transport target".
- `zod` pinned to `3.25.76` (was `3.24.1`). MCP SDK 1.29 ships a
  transitive `zod-to-json-schema` that imports `zod/v3`, an export
  introduced in zod 3.25 — the old pin would crash any consumer on
  first import with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

## [0.1.0] - TBD

Initial public release. The first version that ships to npm under
`@kaminari-ad/mcp`.

### Added

- **MCP server** with two transports:
  - **stdio** for local clients (Cursor, Claude Desktop, Cline, ...).
    API key from `KAMINARI_AD_API_KEY` env var.
  - **Streamable HTTP** for the hosted endpoint at
    `https://mcp.kaminari.ad/mcp`. Per-request Bearer, per-request
    `ApiGateway` closure, in-memory session store keyed by `SessionId`
    (value: `sha256(bearer)`), leaky-bucket rate limit keyed by
    `sha256(bearer)`.
- **82 tools** spanning most of the `/api/v1` surface — account,
  scans, campaigns, runs, campaign-groups, tag-definitions,
  custom-rules, policy-sets, alerts, alert-notifications, webhooks,
  billing, invoicing, geos, emulators. Every tool carries the
  Anthropic Software Directory annotations (`title`, `readOnlyHint`,
  `destructiveHint`, `idempotentHint`, `openWorldHint`).
- **Tenant-isolation discipline** for the hosted HTTP mode, codified
  as 16 rules in `CONTRIBUTING.md` and enforced by `tests/isolation/`
  (bearer-swap, header-injection, env-fallback disabled, missing
  auth, concurrent bearers, no-shared-state AST gate, token-not-in-
  logs, error-path isolation).
- **Type-safety**: every port DTO is a `Pick<components["schemas"][X],
  ...>` projection over the generated `src/shared/api/openapi.ts`. A
  future API field rename surfaces as a compile error in the parser.
- **Quality gates** (all enforced by CI):
  - TypeScript strict + 8 ESLint plugins.
  - 4 custom architecture gates: file size (200 LOC), import
    boundaries (dependency-cruiser with `tsPreCompilationDeps`),
    no-shared-state (ts-morph AST walk), tool-naming.
  - 100% lines / 100% functions / 100% statements coverage,
    97% branches.
  - Bundle size cap (500 KB on `dist/bin.js`, currently ~180 KB).
  - `npm audit` with 0 vulnerabilities.
- **Packaging**: ESM dist with shebang for `npx`, sourcemaps, type
  declarations, npm provenance on release.

### Security

- `KAMINARI_AD_API_KEY` env var is **rejected on startup** in HTTP
  mode (stdio only) — no fallback token can exist on a hosted server.
- Bearer tokens are **never logged**. The `BearerToken` value object
  overrides `toString` / `toJSON` /
  `Symbol.for("nodejs.util.inspect.custom")` to return
  `[BearerToken redacted]`.
- pino is configured with redaction paths covering
  `authorization` / `bearer` / `*.token` etc.
- Outbound API calls carry an **explicit 5-key header allowlist**
  (`authorization`, `content-type`, `accept`, `user-agent`,
  `x-request-id`). No spread of inbound request headers.

### Not yet (tracked as follow-ups)

- **OAuth 2.1 + Dynamic Client Registration + PKCE** on the hosted
  `mcp.kaminari.ad` endpoint, required by the Anthropic Software
  Directory (§5.D) for remote MCP servers. v0.1.0 ships with raw
  Bearer; OAuth lands in a follow-up MR.
- Binary scan-screenshot fetchers (`/api/v1/scans/{id}/screenshot`
  etc.) — agents rarely consume images directly. Reach out if you
  need them.
- Invoice PDF fetcher — same reason.

[Unreleased]: https://github.com/kaminari-ad/mcp/compare/v0.31.0...HEAD
[0.31.0]: https://github.com/kaminari-ad/mcp/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/kaminari-ad/mcp/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/kaminari-ad/mcp/compare/v0.28.5...v0.29.0
[0.28.5]: https://github.com/kaminari-ad/mcp/compare/v0.28.0...v0.28.5
[0.28.0]: https://github.com/kaminari-ad/mcp/compare/v0.27.2...v0.28.0
[0.15.0]: https://github.com/kaminari-ad/mcp/compare/v0.14.1...v0.15.0
[0.14.1]: https://github.com/kaminari-ad/mcp/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/kaminari-ad/mcp/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/kaminari-ad/mcp/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/kaminari-ad/mcp/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/kaminari-ad/mcp/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/kaminari-ad/mcp/compare/v0.8.0...v0.10.0
[0.8.0]: https://github.com/kaminari-ad/mcp/compare/v0.6.0...v0.8.0
[0.6.0]: https://github.com/kaminari-ad/mcp/compare/v0.5.2...v0.6.0
[0.5.2]: https://github.com/kaminari-ad/mcp/compare/v0.5.0...v0.5.2
[0.5.0]: https://github.com/kaminari-ad/mcp/compare/v0.3.0...v0.5.0
[0.3.0]: https://github.com/kaminari-ad/mcp/compare/v0.2.2...v0.3.0
[0.2.2]: https://github.com/kaminari-ad/mcp/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/kaminari-ad/mcp/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/kaminari-ad/mcp/compare/v0.1.5...v0.2.0
[0.1.5]: https://github.com/kaminari-ad/mcp/compare/v0.1.0...v0.1.5
[0.1.4]: https://github.com/kaminari-ad/mcp/compare/v0.1.0...v0.1.4
[0.1.3]: https://github.com/kaminari-ad/mcp/compare/v0.1.0...v0.1.3
[0.1.2]: https://github.com/kaminari-ad/mcp/compare/v0.1.0...v0.1.2
[0.1.1]: https://github.com/kaminari-ad/mcp/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/kaminari-ad/mcp/releases/tag/v0.1.0
