import { describe, expect, it } from "vitest";

import { setAlertDestinationMessageFormatTool } from "../../../../src/application/tools/alert-notifications/set-alert-destination-message-format.tool.js";
import { createFakeApiGateway, err, makeApiError } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const DID = "00000000-0000-0000-0000-000000000999";

describe("setAlertDestinationMessageFormatTool", () => {
  it("is named and idempotent", () => {
    expect(setAlertDestinationMessageFormatTool.name).toBe("set_alert_destination_message_format");
    expect(setAlertDestinationMessageFormatTool.annotations.idempotentHint).toBe(true);
  });

  it.each(["full", "compact"] as const)(
    "forwards %s and returns { updated: true } on 204",
    async (message_format) => {
      const api = createFakeApiGateway();
      const r = await setAlertDestinationMessageFormatTool.handler(
        { destination_id: DID, message_format },
        makeToolContext({ api })
      );
      expect(r._unsafeUnwrap()).toEqual({ updated: true });
      const call = api.state.calls[0];
      if (call?.method !== "setAlertDestinationMessageFormat") throw new Error("wrong call");
      expect(call.id).toBe(DID);
      expect(call.body).toEqual({ message_format });
    }
  );

  it("rejects an unknown format before calling the API", () => {
    const parsed = setAlertDestinationMessageFormatTool.inputSchema.safeParse({
      destination_id: DID,
      message_format: "tiny",
    });
    expect(parsed.success).toBe(false);
  });

  it("maps an API error", async () => {
    const api = createFakeApiGateway();
    api.state.responses.setAlertDestinationMessageFormat = err(makeApiError("not-found", "x"));
    const r = await setAlertDestinationMessageFormatTool.handler(
      { destination_id: DID, message_format: "compact" },
      makeToolContext({ api })
    );
    expect(r.isErr()).toBe(true);
  });
});
