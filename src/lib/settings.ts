import { unstable_cache } from "next/cache";
import { getAdminClient } from "@/lib/supabase/admin";
import { COD_FEE_PAISE, FLAT_SHIPPING_PAISE, FREE_SHIPPING_MIN_PAISE } from "@/lib/checkout/constants";

export type ShippingSettings = { flatPaise: number; freeMinPaise: number; codFeePaise: number };

export const DEFAULT_SHIPPING: ShippingSettings = {
  flatPaise: FLAT_SHIPPING_PAISE,
  freeMinPaise: FREE_SHIPPING_MIN_PAISE,
  codFeePaise: COD_FEE_PAISE,
};

/** Admin-editable shipping rules; falls back to the constants if the table is missing or unreadable. */
async function readShippingSettings(): Promise<ShippingSettings> {
  try {
    const { data } = await getAdminClient()
      .from("shipping_settings")
      .select("flat_shipping_paise,free_shipping_min_paise,cod_fee_paise")
      .eq("id", 1)
      .maybeSingle();
    if (!data) return DEFAULT_SHIPPING;
    return { flatPaise: data.flat_shipping_paise, freeMinPaise: data.free_shipping_min_paise, codFeePaise: data.cod_fee_paise };
  } catch {
    return DEFAULT_SHIPPING;
  }
}

export const getShippingSettings = unstable_cache(readShippingSettings, ["shipping-settings"], { revalidate: 60, tags: ["shipping"] });
