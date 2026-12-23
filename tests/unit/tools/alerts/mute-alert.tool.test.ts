import { describe, expect, it } from "vitest";

import { muteAlertTool } from "../../../../src/application/tools/alerts/mute-alert.tool.js";
import { createFakeApiGateway, err, makeApiError } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const AID = "00000000-0000-0000-0000-000000000aaa";

describe("muteAlertTool", () => {
  it("name + requires a valid alert UUID", () => {
    expect(muteAlertTool.name).toBe("mute_alert");
    expect(() => muteAlertTool.inputSchema.parse({ alert_id: "not-a-uuid" })).toThrow();
    expect(muteAlertTool.inputSchema.parse({ alert_id: AID })).toEqual({ alert_id: AID });
  });
  it("forwards the alert id with no body", async () => {
    const api = createFakeApiGateway();
    const result = await muteAlertTool.handler({ alert_id: AID }, makeToolContext({ api }));
    if (result.isErr()) throw new Error("expected ok");
    const call = api.state.calls[0];
    if (call?.method !== "muteAlert") throw new Error("wrong");
    expect(call.alertId).toBe(AID);
    expect(result.value).toEqual({ muted: true });
  });
  it("maps error", async () => {
    const api = createFakeApiGateway();
    api.state.responses.muteAlert = err(makeApiError("invalid-input", "x"));
    expect((await muteAlertTool.handler({ alert_id: AID }, makeToolContext({ api }))).isErr()).toBe(
      true
    );
  });
});
