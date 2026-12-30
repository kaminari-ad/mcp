import { describe, expect, it } from "vitest";

import {
  parseScan,
  parseScanArray,
} from "../../../../../src/infrastructure/api/parsers/parse-scan.js";

// Schema-valid fixture: openapi-zod-client treats `default` openapi
// values as required-with-default; nullable fields are union-typed.
const VALID = {
  id: "00000000-0000-0000-0000-000000000bbb",
  url: "https://example.com/landing",
  country_code: "US",
  emulator_id: "default",
  status: "completed",
  offer_url: "https://example.com/offer",
  screenshot_url:
    "https://app.kaminari.ad/api/v1/scans/00000000-0000-0000-0000-000000000bbb/screenshot",
  report_url: "https://app.kaminari.ad/scans/00000000-0000-0000-0000-000000000bbb",
  public_report_url: "https://app.kaminari.ad/public/scans/00000000-0000-0000-0000-000000000bbb",
  ad_tag: null,
  creative_screenshot_url: "",
  page_title: "Example",
  elapsed_ms: 1234,
  error: "",
  labels: { campaign: "spring" },
  campaign_id: "00000000-0000-0000-0000-000000000ccc",
  campaign_name: "Spring",
  created_at: "2026-05-17T00:00:00Z",
  completed_at: "2026-05-17T00:00:05Z",
};

describe("parseScan", () => {
  it("Ok valid", () => {
    const r = parseScan(VALID);
    expect(r.isOk()).toBe(true);
    expect(r._unsafeUnwrap().country_code).toBe("US");
  });
  it("preserves the absolute report deep-links + screenshot URL", () => {
    const v = parseScan(VALID)._unsafeUnwrap();
    expect(v.report_url).toBe("https://app.kaminari.ad/scans/00000000-0000-0000-0000-000000000bbb");
    expect(v.public_report_url).toBe(
      "https://app.kaminari.ad/public/scans/00000000-0000-0000-0000-000000000bbb"
    );
    expect(v.screenshot_url).toContain("/api/v1/scans/");
  });
  it("Ok valid with null nullable fields", () => {
    const r = parseScan({
      ...VALID,
      campaign_id: null,
      campaign_name: null,
      completed_at: null,
    });
    expect(r._unsafeUnwrap().campaign_id).toBeNull();
  });
  it("keeps only ord, final_url and page_title of each landing", () => {
    const v = parseScan({
      ...VALID,
      landings: [
        {
          ord: 1,
          final_url: "https://offer.example/",
          page_title: "Offer",
          screenshot_url: "/api/v1/scans/x/landings/1/screenshot",
          redirect_chain: [],
          created_at: "2026-05-17T00:00:03Z",
        },
      ],
    })._unsafeUnwrap();
    expect(v.landings).toEqual([
      { ord: 1, final_url: "https://offer.example/", page_title: "Offer" },
    ]);
  });
  it("rejects on missing required (id)", () => {
    const { id: _omit, ...withoutId } = VALID;
    expect(parseScan(withoutId).isErr()).toBe(true);
  });
  it("surfaces VAST fields (vast_tag, creative_kind, video)", () => {
    const r = parseScan({
      ...VALID,
      url: "",
      ad_tag: null,
      vast_tag: "https://ad.server/vast?id=1",
      creative_kind: "video",
      video: {
        duration_ms: 15000,
        mediafile_url: "https://cdn.example/ad.mp4",
        vast_version: "4.0",
        ad_system: "AdServer",
        is_vpaid: false,
        wrapper_depth: 1,
      },
    });
    const scan = r._unsafeUnwrap();
    expect(scan.vast_tag).toBe("https://ad.server/vast?id=1");
    expect(scan.creative_kind).toBe("video");
    expect(scan.video?.vast_version).toBe("4.0");
  });
  it("surfaces the referrer the scan actually ran with", () => {
    const scan = parseScan({
      ...VALID,
      referrer: "https://publisher.example/news/article-1",
    })._unsafeUnwrap();
    expect(scan.referrer).toBe("https://publisher.example/news/article-1");
  });
  it("accepts a null referrer and an absent one alike", () => {
    expect(parseScan({ ...VALID, referrer: null })._unsafeUnwrap().referrer).toBeNull();
    expect(parseScan(VALID)._unsafeUnwrap().referrer ?? null).toBeNull();
  });
  it("defaults creative_kind to banner and video to absent for non-VAST scans", () => {
    const scan = parseScan(VALID)._unsafeUnwrap();
    expect(scan.creative_kind).toBe("banner");
    expect(scan.video ?? null).toBeNull();
  });
  it("passes through a creative_kind the generated enum does not know", () => {
    // Forward-compat policy (see `ScanResponse.creative_kind`): a new API
    // value must degrade one field, not fail the whole scan parse.
    const r = parseScan({ ...VALID, creative_kind: "html" });
    expect(r.isOk()).toBe(true);
    expect(r._unsafeUnwrap().creative_kind).toBe("html");
  });
  it("surfaces the creative's click_through destination", () => {
    const scan = parseScan({
      ...VALID,
      creative_kind: "video",
      video: {
        duration_ms: 15000,
        mediafile_url: "https://cdn.example/ad.mp4",
        click_through: "https://advertiser.example/offer",
        vast_version: "4.0",
        ad_system: "AdServer",
        is_vpaid: false,
        wrapper_depth: 1,
      },
    })._unsafeUnwrap();
    expect(scan.video?.click_through).toBe("https://advertiser.example/offer");
  });
  it("keeps the repeat / retry block through the pick whitelist", () => {
    const scan = parseScan({
      ...VALID,
      repeat_index: 2,
      repeat_total: 5,
      repeat_session_id: "00000000-0000-0000-0000-0000000005e5",
      repeat_scan_ids: [
        "00000000-0000-0000-0000-000000000ab1",
        "00000000-0000-0000-0000-000000000ab2",
      ],
      retry_attempt: 1,
      retry_max_attempts: 3,
    })._unsafeUnwrap();
    expect(scan.repeat_index).toBe(2);
    expect(scan.repeat_total).toBe(5);
    expect(scan.repeat_session_id).toBe("00000000-0000-0000-0000-0000000005e5");
    expect(scan.repeat_scan_ids).toEqual([
      "00000000-0000-0000-0000-000000000ab1",
      "00000000-0000-0000-0000-000000000ab2",
    ]);
    expect(scan.retry_attempt).toBe(1);
    expect(scan.retry_max_attempts).toBe(3);
  });
  it("distinguishes an empty repeat_scan_ids from an absent one", () => {
    // The API declares `list[UUID] = []`, so list and detail responses send
    // `[]` rather than omitting the key. The spec still marks it optional
    // (defaulted), and the generated schema carries no zod default, so an
    // omitted key must parse cleanly and simply not appear — never `[]`
    // invented here, never a failed parse.
    expect(parseScan({ ...VALID, repeat_scan_ids: [] })._unsafeUnwrap().repeat_scan_ids).toEqual(
      []
    );
    const absent = parseScan(VALID);
    expect(absent.isOk()).toBe(true);
    expect("repeat_scan_ids" in absent._unsafeUnwrap()).toBe(false);
  });
  it("defaults the repeat / retry block to a single un-retried scan", () => {
    const scan = parseScan(VALID)._unsafeUnwrap();
    expect(scan.repeat_index).toBe(0);
    expect(scan.repeat_total).toBe(1);
    expect(scan.repeat_session_id ?? null).toBeNull();
    expect(scan.retry_attempt).toBe(0);
    expect(scan.retry_max_attempts).toBe(0);
  });
  it("keeps the ad cap, which the generated schema does not know about yet", () => {
    // Extended onto the pick rather than picked: `.strip()` would drop it,
    // and an agent that just created a 25-ad scan would read back a scan
    // with no cap on it.
    const scan = parseScan({
      ...VALID,
      ad_discovery: true,
      max_discovered_ads: 25,
    })._unsafeUnwrap();
    expect(scan.max_discovered_ads).toBe(25);
  });
  it("keeps the ad-server domain, which the generated schema does not know yet", () => {
    // Same escape hatch as the ad cap: `.strip()` would drop it, and an agent
    // reading an unrecognised network would be left with two empty fields.
    const scan = parseScan({
      ...VALID,
      network: "",
      network_host: "syndicate.contentsserved.com",
    })._unsafeUnwrap();
    expect(scan.network_host).toBe("syndicate.contentsserved.com");
  });
  it("accepts a scan with no ad-server domain at all", () => {
    // A pop, and every scan created before the split. Asserted as absent
    // rather than empty: `?? ""` would pass even if the key were stripped.
    const scan = parseScan(VALID)._unsafeUnwrap();
    expect("network_host" in scan).toBe(false);
  });
  it("keeps the leading-domain skip, which the generated schema does not know yet", () => {
    // Same escape hatch as the ad cap. Without it `.strip()` would drop the
    // value and an agent could set a skip on a scan but never read it back.
    const scan = parseScan({
      ...VALID,
      ignore_first_n_domains: 2,
    })._unsafeUnwrap();
    expect(scan.ignore_first_n_domains).toBe(2);
  });
  it("accepts a scan from an api that predates the skip", () => {
    // Asserted as absent rather than 0: `?? 0` would pass even if stripped.
    expect("ignore_first_n_domains" in parseScan(VALID)._unsafeUnwrap()).toBe(false);
  });
  it("keeps the ad-format selection, null included", () => {
    const scan = parseScan({ ...VALID, ad_discovery: true, ad_formats: ["pop"] })._unsafeUnwrap();
    expect(scan.ad_formats).toEqual(["pop"]);
    expect(parseScan({ ...VALID, ad_formats: null })._unsafeUnwrap().ad_formats).toBeNull();
  });
  it("accepts a null ad cap and an absent one alike", () => {
    expect(
      parseScan({ ...VALID, max_discovered_ads: null })._unsafeUnwrap().max_discovered_ads
    ).toBeNull();
    expect(parseScan(VALID)._unsafeUnwrap().max_discovered_ads ?? null).toBeNull();
  });
  it("keeps check_publisher_page so create/get can echo the flag", () => {
    // Same pre-regen escape hatch as the ad cap / domain skip. Without it
    // `.strip()` drops the field and an agent cannot confirm what was stored.
    const scan = parseScan({
      ...VALID,
      ad_discovery: true,
      check_publisher_page: false,
    })._unsafeUnwrap();
    expect(scan.check_publisher_page).toBe(false);
  });
  it("accepts a scan from an api that predates check_publisher_page", () => {
    expect("check_publisher_page" in parseScan(VALID)._unsafeUnwrap()).toBe(false);
  });
});

describe("parseScanArray", () => {
  it("Ok valid", () => {
    expect(parseScanArray([VALID]).isOk()).toBe(true);
  });
  it("Ok empty", () => {
    expect(parseScanArray([]).isOk()).toBe(true);
  });
  it("rejects non-array", () => {
    expect(parseScanArray({}).isErr()).toBe(true);
  });
});

describe("parseScan: content gate flag (KAMIAD-329, inv14)", () => {
  it("passes content_blocked: true through", () => {
    const r = parseScan({ ...VALID, content_blocked: true });
    expect(r.isOk()).toBe(true);
    expect(r._unsafeUnwrap().content_blocked).toBe(true);
  });
  it("passes content_blocked: false through (operator hide ≠ gate)", () => {
    const r = parseScan({ ...VALID, content_blocked: false });
    expect(r._unsafeUnwrap().content_blocked).toBe(false);
  });
  it("works without the field — older API responses stay open", () => {
    const r = parseScan(VALID);
    expect(r.isOk()).toBe(true);
    // Generated schema defaults the field to false (open), same
    // convention as `screenshot_url` etc.
    expect(r._unsafeUnwrap().content_blocked).toBe(false);
  });
  it("rejects a non-boolean value", () => {
    const r = parseScan({ ...VALID, content_blocked: "yes" });
    expect(r.isErr()).toBe(true);
  });
  it("carries the flag through the bulk array parser", () => {
    const r = parseScanArray([{ ...VALID, content_blocked: true }]);
    expect(r._unsafeUnwrap()[0]?.content_blocked).toBe(true);
  });
});
