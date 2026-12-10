import { estimateTransitDays } from "@/lib/shop/delivery";
import { getServiceability, shiprocketConfigured } from "@/lib/shiprocket/client";

export type Delivery = { serviceable: boolean; transitDays: number | null; codAvailable: boolean };

export async function checkDelivery(pincode: string, weightKg: number): Promise<Delivery> {
  const pickup = process.env.SHIPROCKET_PICKUP_PINCODE || "641001";
  if (shiprocketConfigured()) {
    try {
      const sr = await getServiceability(pickup, pincode, weightKg, true);
      return { ...sr, transitDays: sr.transitDays ?? estimateTransitDays(pickup, pincode) };
    } catch {
      /* fall through to the estimate */
    }
  }
  return { serviceable: true, transitDays: estimateTransitDays(pickup, pincode), codAvailable: true };
}
