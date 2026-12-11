type RzpInstance = { open: () => void; on: (event: string, cb: (r: unknown) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RzpInstance;
  }
}

export type RzpSuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

function loadScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

type Opts = {
  keyId: string;
  orderId: string;
  amountPaise: number;
  method: "upi" | "card";
  name: string;
  phone: string;
  email?: string;
};

/** Opens Razorpay checkout. UPI is listed first unless the customer picked card. */
export async function payWithRazorpay(o: Opts): Promise<RzpSuccess> {
  if (!(await loadScript()) || !window.Razorpay) throw new Error("Could not load the payment window. Check your connection.");
  const Rzp = window.Razorpay;
  return new Promise((resolve, reject) => {
    const rzp = new Rzp({
      key: o.keyId,
      order_id: o.orderId,
      amount: o.amountPaise,
      currency: "INR",
      name: "Mother Select",
      image: `${typeof window !== "undefined" ? window.location.origin : ""}/logo.png`,
      description: "South Indian sweets",
      prefill: { name: o.name, contact: o.phone, email: o.email || undefined },
      theme: { color: "#10B981" },
      method: { upi: true, card: true, netbanking: false, wallet: false, emi: false, paylater: false },
      config: {
        display: {
          blocks: {
            upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] },
            card: { name: "Pay with card", instruments: [{ method: "card" }] },
          },
          sequence: o.method === "upi" ? ["block.upi", "block.card"] : ["block.card", "block.upi"],
          preferences: { show_default_blocks: false },
        },
      },
      handler: (r: RzpSuccess) => resolve(r),
      modal: { ondismiss: () => reject(new Error("dismissed")), confirm_close: true },
    });
    rzp.on("payment.failed", () => {
      /* Razorpay shows its own retry; the order stays reserved until it expires. */
    });
    rzp.open();
  });
}
