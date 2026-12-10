export type QuoteResponse = {
  lines: { name: string; label: string; qty: number; totalPaise: number }[];
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  codFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  couponCode: string | null;
  couponError: string | null;
  transitDays: number | null;
  codAvailable: boolean;
  blocked: string | null;
};
