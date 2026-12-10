import { describe, expect, it } from "vitest";

import { getAlertStatsTool } from "../../../../src/application/tools/alerts/get-alert-stats.tool.js";
import { createFakeApiGateway, err, makeApiError, ok } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const SCAN_ID = "00000000-0000-0000-0000-000000000111";
const CID = "00000000-0000-0000-0000-000000000ccc";

describe("getAlertStatsTool", () => {
  it("read-only", () => {
    expect(getAlertStatsTool.name).toBe("get_alert_stats");
    expect(getAlertStatsTool.annotations.readOnlyHint).toBe(true);
  });
  // Counts only reconcile with `list_alerts` when both take the same
  // filters, so the two schemas must stay in step. Comparing the key
  // sets catches a filter added to one and not the other, which the
  // previous assertions on description prose did not.
  it("accepts exactly the list filters, minus status and paging", async () => {
    const { listAlertsTool } = await import(
      "../../../../src/application/tools/alerts/list-alerts.tool.js"
    );
    const listKeys = Object.keys(listAlertsTool.inputSchema.shape).filter(
      (k) => !["status", "page", "limit"].includes(k)
    );
    expect(Object.keys(getAlertStatsTool.inputSchema.shape).sort()).toEqual(listKeys.sort());
  });
  it("returns stats", async () => {
    const api = createFakeApiGateway();
    api.state.responses.getAlertStats = ok({
      open: 3,
      escalated: 1,
      resolved: 5,
      dismissed: 0,
    });
    const r = await getAlertStatsTool.handler({}, makeToolContext({ api }));
    expect(r._unsafeUnwrap().open).toBe(3);
    expect(r._unsafeUnwrap().escalated).toBe(1);
    expect(r._unsafeUnwrap().resolved).toBe(5);
    expect(r._unsafeUnwrap().dismissed).toBe(0);
    expect(api.state.calls).toEqual([{ method: "getAlertStats", filters: {} }]);
  });

  // The endpoint accepts every list filter except `status`; the tool
  // used to accept none, so an agent could not size a filtered
  // selection before acting on it.
  it("forwards every supported filter", async () => {
    const api = createFakeApiGateway();
    await getAlertStatsTool.handler(
      {
        campaign_id: CID,
        policy_set_id: "p1,p2",
        tag: "malware,phishing",
        country_code: "DE,US",
        date_from: "2026-08-01",
        date_to: "2026-08-31",
        timezone: "Europe/Berlin",
        delivery: "has_failures",
        scan_id: SCAN_ID,
      },
      makeToolContext({ api })
    );
    expect(api.state.calls[0]).toEqual({
      method: "getAlertStats",
      filters: {
        campaign_id: CID,
        policy_set_id: "p1,p2",
        tag: "malware,phishing",
        country_code: "DE,US",
        date_from: "2026-08-01",
        date_to: "2026-08-31",
        timezone: "Europe/Berlin",
        delivery: "has_failures",
        scan_id: SCAN_ID,
      },
    });
  });
  it("rejects an unknown delivery value instead of forwarding it", () => {
    expect(() => getAlertStatsTool.inputSchema.parse({ delivery: "bounced" })).toThrow();
  });
  it("omits absent filters instead of sending undefined", async () => {
    const api = createFakeApiGateway();
    await getAlertStatsTool.handler({ tag: "malware" }, makeToolContext({ api }));
    const call = api.state.calls[0];
    if (call?.method !== "getAlertStats") throw new Error("wrong");
    expect(call.filters).toEqual({ tag: "malware" });
    expect("campaign_id" in call.filters).toBe(false);
  });
  it("does not accept a status filter — the response buckets by status", () => {
    const parsed = getAlertStatsTool.inputSchema.safeParse({ status: "open" });
    expect(parsed.success).toBe(true);
    expect(parsed.success && "status" in parsed.data).toBe(false);
  });
  it("maps error", async () => {
    const api = createFakeApiGateway();
    api.state.responses.getAlertStats = err(makeApiError("forbidden", "x"));
    expect((await getAlertStatsTool.handler({}, makeToolContext({ api }))).isErr()).toBe(true);
  });
});
