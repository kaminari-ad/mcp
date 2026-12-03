import { describe, expect, it } from "vitest";

import { setAlertDestinationStatusButtonsTool } from "../../../../src/application/tools/alert-notifications/set-alert-destination-status-buttons.tool.js";
import { createFakeApiGateway, err, makeApiError } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const DID = "00000000-0000-0000-0000-000000000999";

describe("setAlertDestinationStatusButtonsTool", () => {
  it("is named and idempotent", () => {
    expect(setAlertDestinationStatusButtonsTool.name).toBe("set_alert_destination_status_buttons");
    expect(setAlertDestinationStatusButtonsTool.annotations.idempotentHint).toBe(true);
  });

  it.each([[["resolve", "reopen"]], [[]]] as const)(
    "forwards %j on the call body and returns { updated: true } on 204",
    async (buttons) => {
      const api = createFakeApiGateway();
      const r = await setAlertDestinationStatusButtonsTool.handler(
        { destination_id: DID, status_buttons: [...buttons] },
        makeToolContext({ api })
      );
      expect(r._unsafeUnwrap()).toEqual({ updated: true });
      const call = api.state.calls[0];
      if (call?.method !== "setAlertDestinationStatusButtons") throw new Error("wrong call");
      expect(call.id).toBe(DID);
      expect(call.body).toEqual({ status_buttons: [...buttons] });
    }
  );

  it("rejects an alert-status word before calling the API", () => {
    const parsed = setAlertDestinationStatusButtonsTool.inputSchema.safeParse({
      destination_id: DID,
      status_buttons: ["open"],
    });
    expect(parsed.success).toBe(false);
  });

  it("maps an API error", async () => {
    const api = createFakeApiGateway();
    api.state.responses.setAlertDestinationStatusButtons = err(makeApiError("not-found", "x"));
    const r = await setAlertDestinationStatusButtonsTool.handler(
      { destination_id: DID, status_buttons: ["resolve"] },
      makeToolContext({ api })
    );
    expect(r.isErr()).toBe(true);
  });
});
