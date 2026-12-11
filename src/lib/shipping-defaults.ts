import { COD_FEE_PAISE, FLAT_SHIPPING_PAISE, FREE_SHIPPING_MIN_PAISE } from "@/lib/checkout/constants";
export type ShippingSettings = { flatPaise: number; freeMinPaise: number; codFeePaise: number };
export const DEFAULT_SHIPPING_CLIENT: ShippingSettings = { flatPaise: FLAT_SHIPPING_PAISE, freeMinPaise: FREE_SHIPPING_MIN_PAISE, codFeePaise: COD_FEE_PAISE };
