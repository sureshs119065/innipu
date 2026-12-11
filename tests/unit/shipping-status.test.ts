import { describe, expect, it } from "vitest";
import { mapShipStatus } from "@/lib/shiprocket/client";
import { mergeStatus } from "@/lib/account/ship-rank";

describe("mapShipStatus", () => {
  it("maps courier labels", () => {
    expect(mapShipStatus("PICKED UP")).toBe("picked_up");
    expect(mapShipStatus("IN TRANSIT")).toBe("in_transit");
    expect(mapShipStatus("OUT FOR DELIVERY")).toBe("out_for_delivery");
    expect(mapShipStatus("DELIVERED")).toBe("delivered");
    expect(mapShipStatus("UNDELIVERED")).toBe("in_transit");
    expect(mapShipStatus("RTO INITIATED")).toBe("returned");
    expect(mapShipStatus("PICKUP SCHEDULED")).toBe("pending");
  });
});

describe("mergeStatus", () => {
  it("moves forward", () => expect(mergeStatus("picked_up", "in_transit")).toBe("in_transit"));
  it("ignores a late older update", () => expect(mergeStatus("out_for_delivery", "in_transit")).toBe("out_for_delivery"));
  it("never leaves delivered", () => {
    expect(mergeStatus("delivered", "in_transit")).toBe("delivered");
    expect(mergeStatus("delivered", "returned")).toBe("delivered");
  });
  it("allows return from transit", () => expect(mergeStatus("in_transit", "returned")).toBe("returned"));
});
