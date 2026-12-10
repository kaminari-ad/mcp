import { describe, expect, it } from "vitest";

import { getAlertLogsTool } from "../../../../src/application/tools/alerts/get-alert-logs.tool.js";
import { createFakeApiGateway, err, makeApiError } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const ALERT_ID = "00000000-0000-0000-0000-00000000a111";

describe("getAlertLogsTool", () => {
  it("name + guid input validation (inv14)", () => {
    expect(getAlertLogsTool.name).toBe("get_alert_logs");
    expect(getAlertLogsTool.inputSchema.parse({ alert_id: ALERT_ID }).alert_id).toBe(ALERT_ID);
    expect(() => getAlertLogsTool.inputSchema.parse({ alert_id: "not-a-uuid" })).toThrow();
  });

  it("forwards the alert id as one call (inv14)", async () => {
    const api = createFakeApiGateway();
    const ctx = makeToolContext({ api });
    const result = await getAlertLogsTool.handler({ alert_id: ALERT_ID }, ctx);
    if (result.isErr()) throw new Error("expected ok");
    const call = api.state.calls[0];
    if (call?.method !== "getAlertLogs") throw new Error("wrong method");
    expect(call.alertId).toBe(ALERT_ID);
    // Three answers stay distinct (W12): a delivered row is not an error.
    expect(result.value).toEqual({
      deliveries: [],
      not_sent_events: [],
      status_history: [],
    });
  });

  it("maps an upstream 404 to a tool error (inv9)", async () => {
    const api = createFakeApiGateway();
    api.state.responses.getAlertLogs = err(makeApiError("not-found", "alert not found"));
    const ctx = makeToolContext({ api });
    const result = await getAlertLogsTool.handler({ alert_id: ALERT_ID }, ctx);
    expect(result.isErr()).toBe(true);
  });
});
