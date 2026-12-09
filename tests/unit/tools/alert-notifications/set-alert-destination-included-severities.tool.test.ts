import { describe, expect, it } from "vitest";

import { setAlertDestinationIncludedSeveritiesTool } from "../../../../src/application/tools/alert-notifications/set-alert-destination-included-severities.tool.js";
import { createFakeApiGateway, err, makeApiError } from "../../../fakes/fake-api-gateway.js";
import { makeToolContext } from "../../../fakes/make-tool-context.js";

const DID = "00000000-0000-0000-0000-000000000999";

describe("setAlertDestinationIncludedSeveritiesTool", () => {
  it("is named and idempotent", () => {
    expect(setAlertDestinationIncludedSeveritiesTool.name).toBe(
      "set_alert_destination_included_severities"
    );
    expect(setAlertDestinationIncludedSeveritiesTool.annotations.idempotentHint).toBe(true);
  });

  it.each([[["high"]], [["high", "medium", "low"]]] as const)(
    "forwards %j and returns { updated: true } on 204",
    async (severities) => {
      const api = createFakeApiGateway();
      const r = await setAlertDestinationIncludedSeveritiesTool.handler(
        { destination_id: DID, included_severities: [...severities] },
        makeToolContext({ api })
      );
      expect(r._unsafeUnwrap()).toEqual({ updated: true });
      const call = api.state.calls[0];
      if (call?.method !== "setAlertDestinationIncludedSeverities") throw new Error("wrong call");
      expect(call.id).toBe(DID);
      expect(call.body).toEqual({ included_severities: [...severities] });
    }
  );

  it("rejects an empty set before calling the API (it would mute the destination)", () => {
    const parsed = setAlertDestinationIncludedSeveritiesTool.inputSchema.safeParse({
      destination_id: DID,
      included_severities: [],
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects an unknown severity word before calling the API", () => {
    const parsed = setAlertDestinationIncludedSeveritiesTool.inputSchema.safeParse({
      destination_id: DID,
      included_severities: ["critical"],
    });
    expect(parsed.success).toBe(false);
  });

  it("maps an API error", async () => {
    const api = createFakeApiGateway();
    api.state.responses.setAlertDestinationIncludedSeverities = err(makeApiError("not-found", "x"));
    const r = await setAlertDestinationIncludedSeveritiesTool.handler(
      { destination_id: DID, included_severities: ["high"] },
      makeToolContext({ api })
    );
    expect(r.isErr()).toBe(true);
  });
});
