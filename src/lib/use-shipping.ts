"use client";
import { useEffect, useState } from "react";
import { DEFAULT_SHIPPING_CLIENT, type ShippingSettings } from "@/lib/shipping-defaults";

export function useShippingSettings(): ShippingSettings {
  const [s, setS] = useState<ShippingSettings>(DEFAULT_SHIPPING_CLIENT);
  useEffect(() => {
    fetch("/api/settings/shipping")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setS(j))
      .catch(() => {});
  }, []);
  return s;
}
