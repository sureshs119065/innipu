import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkDelivery } from "@/lib/checkout/delivery";
import { estimateTransitDays } from "@/lib/shop/delivery";
import { getServiceability, shiprocketConfigured } from "@/lib/shiprocket/client";

vi.mock("@/lib/shiprocket/client", () => ({ getServiceability: vi.fn(), shiprocketConfigured: vi.fn() }));

beforeEach(() => {
  vi.stubEnv("SHIPROCKET_PICKUP_PINCODE", "641001");
  vi.mocked(shiprocketConfigured).mockReturnValue(true);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("estimateTransitDays", () => {
  it.each([
    ["641654", 2],
    ["642001", 3],
    ["600001", 4],
    ["110001", 6],
  ])("641001 to %s takes %i days", (pin, days) => {
    expect(estimateTransitDays("641001", pin)).toBe(days);
  });
});

describe("checkDelivery", () => {
  const estimate = { serviceable: true, transitDays: 6, codAvailable: true };

  it("estimates when Shiprocket is not configured", async () => {
    vi.mocked(shiprocketConfigured).mockReturnValue(false);
    expect(await checkDelivery("110001", 1)).toEqual(estimate);
    expect(getServiceability).not.toHaveBeenCalled();
  });

  it("uses the Shiprocket answer", async () => {
    const sr = { serviceable: false, transitDays: 5, codAvailable: false };
    vi.mocked(getServiceability).mockResolvedValue(sr);
    expect(await checkDelivery("110001", 1)).toEqual(sr);
    expect(getServiceability).toHaveBeenCalledWith("641001", "110001", 1, true);
  });

  it("fills in missing transit days", async () => {
    vi.mocked(getServiceability).mockResolvedValue({ serviceable: true, transitDays: null, codAvailable: false });
    expect(await checkDelivery("110001", 1)).toEqual({ ...estimate, codAvailable: false });
  });

  it("falls back to the estimate when Shiprocket fails", async () => {
    vi.mocked(getServiceability).mockRejectedValue(new Error("timeout"));
    expect(await checkDelivery("110001", 1)).toEqual(estimate);
  });
});
